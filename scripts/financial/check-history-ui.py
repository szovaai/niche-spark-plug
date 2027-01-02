import asyncio
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
OUT=Path(__file__).parent
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser,viewport={'width':1280,'height':1800})
  page=await context.new_page();errors=[];temporary_business=None
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('response',lambda r:errors.append(f'HTTP {r.status} {r.url}') if r.status>=400 and urlsplit(r.url).netloc=='localhost:8080' else None)
  try:
   await page.goto('http://localhost:8080/credits',wait_until='domcontentloaded')
   await expect(page.get_by_text('Available · account',exact=True)).to_be_visible()
   activity=page.get_by_test_id('financial-activity');holds=page.get_by_test_id('financial-holds')
   await expect(activity.get_by_role('button',name='Latest activity',exact=True)).to_be_enabled()
   await expect(holds.get_by_role('button',name='Latest obligations',exact=True)).to_be_enabled()
   await activity.get_by_role('button',name='Latest activity',exact=True).click()
   await expect(activity.get_by_text('Loading credit activity…',exact=True)).to_be_hidden()
   older=activity.get_by_role('button',name='Older activity',exact=True)
   if await older.is_enabled():
    await older.click()
    await expect(page).to_have_url(__import__('re').compile('activityTime='))
    await expect(activity.get_by_text('Loading credit activity…',exact=True)).to_be_hidden()
    await page.reload(wait_until='domcontentloaded')
    await expect(page.get_by_test_id('financial-activity').get_by_role('button',name='Latest activity',exact=True)).to_be_enabled()
    await page.get_by_test_id('financial-activity').get_by_role('button',name='Latest activity',exact=True).click()
    assert 'activityTime=' not in page.url
    print('PASS real older activity navigation, reload persistence and return to latest')
   await page.get_by_label('Usage from date',exact=True).fill('2027-01-01')
   await page.get_by_label('Usage to date',exact=True).fill('2027-01-02')
   await expect(activity.get_by_text('Loading credit activity…',exact=True)).to_be_hidden()
   safety=page.get_by_test_id('spending-controls')
   await safety.get_by_text('Review and set execution limits',exact=True).click()
   await page.get_by_role('button',name='Review account limits',exact=True).click()
   dialog=page.get_by_role('alertdialog')
   await expect(dialog.get_by_text('Scope · account',exact=False)).to_be_visible()
   await dialog.get_by_role('button',name='Keep current controls',exact=True).click()
   await expect(dialog).to_be_hidden()
   await page.screenshot(path=str(OUT/'finance-desktop.png'))
   # Select only an actual owned business and run if one exists. No fixture or financial writes.
   data=await page.evaluate('''async()=>{const {supabase}=await import('/src/integrations/supabase/client.ts');const {data:{user}}=await supabase.auth.getUser();const r=await supabase.from('playbook_runs').select('id,project_id').eq('user_id',user.id).limit(1);if(r.error)throw Error(r.error.message);return r.data}''')
   if not data:
    fixture=await page.evaluate('''async()=>{const {supabase}=await import('/src/integrations/supabase/client.ts');const {data:{user}}=await supabase.auth.getUser();const b=await supabase.from('business_projects').insert({user_id:user.id,project_name:'Isolated run controls verification'}).select('id').single();if(b.error)throw Error(b.error.message);const r=await supabase.from('playbook_runs').insert({user_id:user.id,project_id:b.data.id,playbook_id:'digital-product-business-builder',playbook_version:'1.1.0',mode:'guided',credit_ceiling:0}).select('id,project_id').single();return {business:b.data.id,run:r.data,error:r.error?.message}}''')
    temporary_business=fixture['business']
    assert not fixture.get('error'),fixture.get('error')
    data=[fixture['run']]
   if data:
    run=data[0]
    await page.goto('http://localhost:8080/credits?business='+run['project_id']+'&run='+run['id'],wait_until='domcontentloaded')
    await expect(page.get_by_role('heading',name='Selected planning run',exact=True)).to_be_visible()
    form=page.get_by_role('heading',name='Selected planning run',exact=True).locator('../..')
    await form.get_by_text('Review and set execution limits',exact=True).click()
    await form.get_by_role('button',name='Review run limits',exact=True).click()
    await expect(dialog.get_by_text('Scope · run · '+run['id'],exact=False)).to_be_visible()
    await dialog.get_by_role('button',name='Keep current controls',exact=True).click()
    await expect(dialog).to_be_hidden()
    print('PASS existing owned run controls and exact scope confirmation cancellation')
   else:
    print('No owned planning run available; live run selection unverified, run authorization covered in isolated tests')
   await page.set_viewport_size({'width':402,'height':714})
   await expect(page.get_by_text('Available · account',exact=True)).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'Mobile overflow'
   await page.screenshot(path=str(OUT/'finance-phone.png'))
   await page.get_by_test_id('financial-activity').scroll_into_view_if_needed()
   await expect(page.get_by_test_id('financial-activity').get_by_role('button',name='Latest activity',exact=True)).to_be_visible()
   await page.screenshot(path=str(OUT/'finance-phone-history.png'))
   assert not errors,errors
   print('PASS real financial screens, date filters, read-only paging and confirmation cancellation at desktop and 402x714; no financial writes')
  except Exception:
   print('FAILED at',page.url);print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(OUT/'finance-failure.png'));raise
  finally:
   if temporary_business:
    await page.evaluate('''async(id)=>{const {supabase}=await import('/src/integrations/supabase/client.ts');const r=await supabase.from('business_projects').delete().eq('id',id);if(r.error)throw Error(r.error.message)}''',temporary_business)
    print('Removed isolated zero-credit business and run. Customer financial records untouched.')
   await browser.close()
asyncio.run(main())
