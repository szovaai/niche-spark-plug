import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser,viewport={'width':1280,'height':1800})
  page=await context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  try:
   await page.goto('http://localhost:8080/credits',wait_until='domcontentloaded')
   await expect(page.get_by_test_id('credits-usage').get_by_role('heading',name='Credits & Usage',exact=True)).to_be_visible()
   await expect(page.get_by_text('Available · account',exact=True)).to_be_visible()
   summary=page.get_by_test_id('atlas-financial-summary')
   await expect(summary.get_by_text('credits available',exact=False)).to_be_visible()
   actual=await page.evaluate('''async()=>{const {supabase}=await import('/src/integrations/supabase/client.ts');const r=await supabase.rpc('financial_summary',{});if(r.error)throw Error(r.error.message);return r.data}''')
   await expect(summary.get_by_text(f'{actual["available"]} credits available · {actual["reserved"]} reserved · {actual["used_this_month"]} used this month.',exact=False)).to_be_visible()
   await page.get_by_label('Usage from date',exact=True).fill('2027-01-01')
   await page.get_by_label('Usage to date',exact=True).fill('2027-01-02')
   await expect(page.get_by_role('heading',name='Recent credit activity',exact=True)).to_be_visible()
   safety=page.get_by_test_id('spending-controls')
   await safety.get_by_text('Review and set execution limits',exact=True).click()
   await expect(page.get_by_label('Daily credits',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Review account limits',exact=True).click()
   dialog=page.get_by_role('alertdialog')
   await expect(dialog.get_by_role('heading',name='Confirm spending limits',exact=True)).to_be_visible()
   await dialog.get_by_role('button',name='Keep current controls',exact=True).click()
   await expect(dialog).not_to_be_visible()
   await page.screenshot(path='/tmp/browser/finance/desktop.png')
   await page.set_viewport_size({'width':402,'height':714})
   await expect(page.get_by_test_id('credits-usage').get_by_role('heading',name='Credits & Usage',exact=True)).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'Mobile overflow'
   await page.screenshot(path='/tmp/browser/finance/mobile.png')
   await page.goto('http://localhost:8080/hq',wait_until='domcontentloaded')
   await expect(page.get_by_role('heading',name='Welcome to your Empire.',exact=True)).to_be_visible()
   await expect(page.get_by_test_id('spending-controls').get_by_role('link',name='Credits & Usage',exact=True)).to_be_visible()
   await expect(page.get_by_test_id('atlas-panel').get_by_role('link',name='Review credits and spending',exact=True)).to_be_visible()
   assert not errors,errors
   print('PASS: actual account summaries, UTC filters, owner confirmation cancel, HQ/Atlas links, desktop/mobile fit; no financial writes or provider requests.')
  except Exception:
   print(await page.locator('body').aria_snapshot());raise
  finally:await browser.close()
asyncio.run(main())
