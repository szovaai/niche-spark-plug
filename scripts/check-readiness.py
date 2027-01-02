import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

ROOT=Path(__file__).parent
expect.set_options(timeout=15000)
CLIENT='const {supabase: db} = await import("/src/integrations/supabase/client.ts");'
async def query(page, body, args=None):
    result=await page.evaluate('async (args) => {'+CLIENT+body+'}',args)
    return result
async def require(result):
    if result.get('error'): raise AssertionError(result['error'])
    return result.get('data')
async def main():
    projects=[]; errors=[]
    async with async_playwright() as p:
        browser=await p.chromium.launch(headless=True)
        context=await signed_in_context(browser,viewport={'width':1280,'height':1800})
        context.on('page',lambda page: page.on('pageerror',lambda e: errors.append(str(e))))
        page=await context.new_page()
        try:
            await page.goto('http://localhost:8080/hq',wait_until='domcontentloaded')
            await expect(page.get_by_role('heading',name='Welcome to your Empire.',exact=True)).to_be_visible()
            initial=await query(page,"const r=await db.from('credit_ledger').select('id',{count:'exact',head:true}); return {count:r.count,error:r.error?.message};")
            for name in ['Phase 2.1 isolated readiness test','Phase 2.1 isolated second business']:
                row=await require(await query(page,"const {data:{user}}=await db.auth.getUser(); const r=await db.from('business_projects').insert({user_id:user.id,project_name:args}).select('id').single(); return {data:r.data,error:r.error?.message};",name))
                projects.append(row['id'])
            project=projects[0]
            await page.goto(f'http://localhost:8080/hq?business={project}',wait_until='domcontentloaded')
            board=page.get_by_test_id('production-assignments')
            await expect(board.get_by_role('button',name='Create readiness assignment',exact=True)).to_be_visible()
            await board.get_by_role('button',name='Create readiness assignment',exact=True).click()
            detail=page.get_by_test_id('assignment-detail')
            await expect(detail.get_by_role('button',name='Approve and run · 0 credits',exact=True)).to_be_visible()
            jobid=await query(page,"const r=await db.from('execution_jobs').select('id,input_version').eq('project_id',args).single(); if(r.error) throw new Error(r.error.message);return r.data;",project)
            await detail.get_by_role('button',name='Pause assignment',exact=True).click()
            await expect(detail.get_by_role('button',name='Resume for approval',exact=True)).to_be_visible()
            forbidden=await query(page,"const r=await db.rpc('decide_readiness_assignment',{_job_id:args.id,_input_version:args.input_version,_action:'approve'}); return {error:r.error?.message,data:r.data};",jobid)
            assert forbidden.get('error'), 'Paused job approved'
            await detail.get_by_role('button',name='Resume for approval',exact=True).click()
            await expect(detail.get_by_role('button',name='Approve and run · 0 credits',exact=True)).to_be_visible()
            await detail.get_by_role('button',name='Request changes',exact=True).click()
            await expect(detail.get_by_role('button',name='Refresh proposal',exact=True)).to_be_visible()
            await detail.get_by_role('button',name='Refresh proposal',exact=True).click()
            await expect(detail.get_by_role('button',name='Approve and run · 0 credits',exact=True)).to_be_visible()
            print('check 1 ok: real owner creation, pause/resume and change request require fresh approval')
            # Change authorized source after the proposal: the old approval must not execute.
            bp=await require(await query(page,"const {data:{user}}=await db.auth.getUser(); const r=await db.from('business_blueprints').insert({project_id:args,user_id:user.id,niche:'  ',price:-1}).select('id').single();return {data:r.data,error:r.error?.message};",project))
            await detail.get_by_role('button',name='Approve and run · 0 credits',exact=True).click()
            await expect(detail.get_by_text('Changes required',exact=True)).to_be_visible()
            await expect(detail.get_by_role('button',name='Refresh proposal',exact=True)).to_be_visible()
            old=jobid['input_version']
            await detail.get_by_role('button',name='Refresh proposal',exact=True).click()
            await expect(detail.get_by_role('button',name='Approve and run · 0 credits',exact=True)).to_be_visible()
            stale=await query(page,"const r=await db.rpc('decide_readiness_assignment',{_job_id:args.id,_input_version:args.input_version,_action:'approve'});return {error:r.error?.message};",jobid)
            assert stale.get('error'), 'Old version accepted'
            # The server continues the small transaction without an open HQ tab.
            jobid=await query(page,"const r=await db.from('execution_jobs').select('id,input_version').eq('id',args).single();if(r.error)throw new Error(r.error.message);return r.data;",jobid['id'])
            await detail.get_by_role('button',name='Approve and run · 0 credits',exact=True).click()
            report=page.get_by_test_id('readiness-report')
            await expect(report.get_by_role('heading',name='Verified saved readiness report',exact=True)).to_be_visible()
            await expect(report.get_by_text('8 decisions need attention.',exact=True)).to_be_visible()
            saved=await query(page,"const r=await db.from('execution_jobs').select('status,output_json,actual_credits,quality_status').eq('id',args).single();if(r.error)throw new Error(r.error.message);return r.data;",jobid['id'])
            assert saved['status']=='completed' and saved['quality_status']=='verified' and saved['actual_credits']==0
            assert saved['output_json']['missing_information']==['Niche','Target audience','Customer problem','Desired outcome','Product concept','Product promise','Offer summary','Product price']
            assert not saved['output_json']['ready_to_plan_product']
            assert 'Does not verify market demand' in saved['output_json']['limitations']
            await detail.screenshot(path=str(ROOT/'desktop.png'))
            print('check 2 ok: stale source and stale version blocked; eight genuine missing decisions saved at zero credits')
            duplicate=await require(await query(page,"const r=await db.rpc('request_readiness_assignment',{_project_id:args,_idempotency_key:crypto.randomUUID()});return {data:r.data,error:r.error?.message};",project))
            assert duplicate==jobid['id'], 'Same input duplicated'
            repeat=await require(await query(page,"const r=await db.rpc('decide_readiness_assignment',{_job_id:args.id,_input_version:args.input_version,_action:'approve'});return {data:r.data,error:r.error?.message};",jobid))
            assert repeat['already_completed']
            bad=await query(page,"const r=await db.from('execution_jobs').update({status:'queued',actual_credits:10}).eq('id',args);return {error:r.error?.message};",jobid['id'])
            assert bad.get('error'), 'Direct job edit accepted'
            bad=await query(page,"const r=await db.from('execution_events').update({action:'fake completion'}).eq('job_id',args);return {error:r.error?.message};",jobid['id'])
            assert bad.get('error'), 'History edit accepted'
            await page.goto(f'http://localhost:8080/hq?business={projects[1]}&assignment={jobid["id"]}',wait_until='domcontentloaded')
            await expect(page.get_by_text('This assignment is not available for the selected business.',exact=True)).to_be_visible()
            bad=await query(page,"const r=await db.rpc('request_readiness_assignment',{_project_id:crypto.randomUUID(),_idempotency_key:crypto.randomUUID()});return {error:r.error?.message};")
            assert bad.get('error'), 'Unavailable business authorized'
            print('check 3 ok: duplicate execution, direct writes, history edits and cross-business detail blocked')
            # Change source for a fresh report and confirm complete decisions, including a free product price.
            await require(await query(page,"const r=await db.from('business_blueprints').update({niche:'Fitness',target_audience:'Men over 40',customer_problem:'Limited time',desired_outcome:'Plan a routine',product_concept:'Workout workbook',product_promise:'Build a routine',offer_summary:'Printable workbook',price:0}).eq('id',args);return {data:r.data,error:r.error?.message};",bp['id']))
            await page.goto(f'http://localhost:8080/hq?business={project}',wait_until='domcontentloaded')
            await expect(board.get_by_role('button',name='Create readiness assignment',exact=True)).to_be_visible()
            await board.get_by_role('button',name='Create readiness assignment',exact=True).click()
            await expect(detail.get_by_role('button',name='Approve and run · 0 credits',exact=True)).to_be_visible()
            await detail.get_by_role('button',name='Approve and run · 0 credits',exact=True).click()
            await expect(report.get_by_text('All eight planning decisions are recorded.',exact=True)).to_be_visible()
            await page.reload(wait_until='domcontentloaded')
            await expect(report.get_by_text('All eight planning decisions are recorded.',exact=True)).to_be_visible()
            await expect(page.get_by_test_id('atlas-panel').get_by_role('link',name='Review saved readiness report',exact=True)).to_be_visible()
            events=await query(page,"const r=await db.from('execution_events').select('action').eq('job_id',args).order('id');if(r.error)throw new Error(r.error.message);return r.data;",jobid['id'])
            assert [e['action'] for e in events][-5:]==['status_approved','status_queued','status_processing','status_awaiting_review','status_completed']
            print('check 4 ok: complete blueprint saved and survives reload without inference or a second charge')
            await page.set_viewport_size({'width':402,'height':714})
            await expect(report.get_by_text('All eight planning decisions are recorded.',exact=True)).to_be_visible()
            assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Mobile page overflow'
            await report.screenshot(path=str(ROOT/'mobile.png'))
            final=await query(page,"const r=await db.from('credit_ledger').select('id',{count:'exact',head:true});return {count:r.count,error:r.error?.message};")
            assert final['count']==initial['count'], 'Credits changed'
            # Real cancellation in the second isolated business, and terminal refusal.
            cancelled=await require(await query(page,"const r=await db.rpc('request_readiness_assignment',{_project_id:args,_idempotency_key:crypto.randomUUID()});return {data:r.data,error:r.error?.message};",projects[1]))
            cj=await query(page,"const r=await db.from('execution_jobs').select('id,input_version').eq('id',args).single();return r.data;",cancelled)
            await require(await query(page,"const r=await db.rpc('decide_readiness_assignment',{_job_id:args.id,_input_version:args.input_version,_action:'cancel'});return {data:r.data,error:r.error?.message};",cj))
            bad=await query(page,"const r=await db.rpc('decide_readiness_assignment',{_job_id:args.id,_input_version:args.input_version,_action:'approve'});return {error:r.error?.message};",cj)
            assert bad.get('error'), 'Cancelled job restarted'
            print('check 5 ok: mobile fit, cancelled restart refusal and unchanged credit ledger')
            # Anonymous access has no rows and no mutation privileges.
            anon=await browser.new_context()
            ap=await anon.new_page()
            await ap.goto('http://localhost:8080/auth',wait_until='domcontentloaded')
            bad=await query(ap,"const r=await db.rpc('request_readiness_assignment',{_project_id:args,_idempotency_key:crypto.randomUUID()});return {error:r.error?.message};",project)
            assert bad.get('error'), 'Anonymous request accepted'
            await anon.close()
            assert not errors, errors
            print('check 6 ok: anonymous execution denied; no browser runtime errors')
        except Exception:
            print('FAILED at',page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(ROOT/'failure.png'))
            raise
        finally:
            for project in projects:
                result=await query(page,"const r=await db.from('business_projects').delete().eq('id',args);return {error:r.error?.message};",project)
                if result.get('error'): raise AssertionError('Isolated test cleanup failed: '+result['error'])
            if projects: print('cleanup ok: only test-created businesses and cascading assignments removed')
            await browser.close()
asyncio.run(main())
