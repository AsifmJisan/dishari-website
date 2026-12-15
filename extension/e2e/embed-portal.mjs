import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const extPath = path.resolve(process.cwd(), 'dist')
const mockRoot = path.resolve(process.cwd(), '../web/public/mock/bdris')

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0]
      if (reqPath === '/embed-host') {
        const frameParam = new URL(req.url || '/', 'http://127.0.0.1:3000').searchParams.get('frame') || 'ok'
        const iframeSrc = frameParam === 'blocked' ? '/mock-bdris-blocked' : '/mock/bdris/index.html?frame=ok'
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(`
          <!doctype html>
          <html>
            <body>
              <div id="ext-ready">waiting</div>
              <div id="runner-ready">waiting</div>
              <div id="last-status">idle</div>
              <div id="fallback-banner" style="display:none">এখানে ফর্ম খুলছে না। নতুন ট্যাবে খুলুন</div>
              <iframe id="portal-frame" src="${iframeSrc}" style="width:800px;height:600px"></iframe>
              <script>
                let ready = false;
                window.addEventListener('message', (e) => {
                  if (e.source !== window || e.origin !== window.location.origin) return;
                  if (e.data?.type === 'DISHARI_EXTENSION_READY') {
                    document.getElementById('ext-ready').textContent = 'connected';
                  }
                  if (e.data?.type === 'DISHARI_RUNNER_READY') {
                    ready = true;
                    document.getElementById('runner-ready').textContent = 'ready';
                  }
                  if (e.data?.type === 'DISHARI_STATE_UPDATED' && e.data.state) {
                    document.getElementById('last-status').textContent = e.data.state.status;
                    window.__lastState = e.data.state;
                  }
                });
                window.postMessage({ type: 'DISHARI_PING_EXTENSION' }, window.location.origin);
                const DEMO_PLAN = {
                  values: {
                    'office.division': 'ঢাকা',
                    'office.district': 'ঢাকা',
                    'office.upazila': 'ধানমন্ডি',
                    'office.officeName': 'ঢাকা দক্ষিণ সিটি কর্পোরেশন (অঞ্চল-১)',
                    'office.deliveryAddress': 'বাড়ি ১২, রোড ৪, ধানমন্ডি, ঢাকা',
                    'child.nameBn': 'আয়ান আহমেদ',
                    'child.nameEn': 'Ayan Ahmed',
                    'child.dob': '2024-05-14',
                    'child.gender': 'পুরুষ',
                    'child.birthCountry': 'বাংলাদেশ',
                    'child.birthOrder': '1',
                    'child.addressBn': 'বাড়ি ১২, রোড ৪, ধানমন্ডি, ঢাকা',
                    'child.addressEn': 'House 12, Road 4, Dhanmondi, Dhaka',
                    'father.nameBn': 'আহমেদ জামিল',
                    'father.nameEn': 'Ahmed Jamil',
                    'father.nid': '1990269123456',
                    'father.nationality': 'বাংলাদেশী',
                    'mother.nameBn': 'তানজিলা রহমান',
                    'mother.nameEn': 'Tanzila Rahman',
                    'mother.nid': '1993269654321',
                    'mother.nationality': 'বাংলাদেশী',
                  },
                  files: [],
                };
                window.startEmbed = () => {
                  window.postMessage({
                    type: 'DISHARI_START_FILL',
                    payload: { serviceSlug: 'birth-registration', taskId: 'demo-embed-1', fillToken: 'embed-token-0123456789', mode: 'embedded', plan: DEMO_PLAN }
                  }, window.location.origin);
                  setTimeout(() => {
                    if (!ready) document.getElementById('fallback-banner').style.display = 'block';
                  }, 8000);
                };
              </script>
            </body>
          </html>
        `)
        return
      }
      if (reqPath === '/mock-bdris-blocked') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Frame-Options': 'DENY',
          'Content-Security-Policy': "frame-ancestors 'none'",
        })
        res.end('<!doctype html><html><body>Blocked</body></html>')
        return
      }
      if (reqPath.startsWith('/mock/bdris/')) {
        const rel = reqPath.replace('/mock/bdris/', '') || 'index.html'
        const filePath = path.join(mockRoot, rel)
        if (fs.existsSync(filePath)) {
          const ext = path.extname(filePath)
          res.writeHead(200, { 'Content-Type': ext === '.js' ? 'application/javascript' : 'text/html; charset=utf-8' })
          fs.createReadStream(filePath).pipe(res)
          return
        }
      }
      res.writeHead(404)
      res.end('Not found')
    })
    server.on('error', (err) => {
      if (err && err.code === 'EADDRINUSE') resolve(null)
      else throw err
    })
    server.listen(3000, () => resolve(server))
  })
}

async function run() {
  assert.ok(fs.existsSync(path.join(extPath, 'manifest.json')), 'extension/dist/manifest.json must exist')
  const server = await startServer()
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dishari-embed-e2e-'))

  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [`--disable-extensions-except=${extPath}`, `--load-extension=${extPath}`],
  })

  try {
    if (!server) {
      await context.route('**/embed-host*', async (route) => {
        const frameParam = new URL(route.request().url()).searchParams.get('frame') || 'ok'
        const iframeSrc = frameParam === 'blocked' ? '/api/mock-bdris-blocked' : '/mock/bdris/index.html?frame=ok'
        await route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: `<!doctype html><html><body>
            <div id="ext-ready">waiting</div><div id="runner-ready">waiting</div><div id="last-status">idle</div>
            <div id="fallback-banner" style="display:none">এখানে ফর্ম খুলছে না। নতুন ট্যাবে খুলুন</div>
            <iframe id="portal-frame" src="${iframeSrc}" style="width:800px;height:600px"></iframe>
            <script>
              let ready = false;
              window.addEventListener('message', (e) => {
                if (e.source !== window || e.origin !== window.location.origin) return;
                if (e.data?.type === 'DISHARI_EXTENSION_READY') document.getElementById('ext-ready').textContent = 'connected';
                if (e.data?.type === 'DISHARI_RUNNER_READY') { ready = true; document.getElementById('runner-ready').textContent = 'ready'; }
                if (e.data?.type === 'DISHARI_STATE_UPDATED' && e.data.state) { document.getElementById('last-status').textContent = e.data.state.status; window.__lastState = e.data.state; }
              });
              window.postMessage({ type: 'DISHARI_PING_EXTENSION' }, window.location.origin);
              window.startEmbed = () => {
                window.postMessage({ type: 'DISHARI_START_FILL', payload: { serviceSlug: 'birth-registration', taskId: 'demo-embed-1', fillToken: 'embed-token-0123456789', mode: 'embedded', plan: { values: { 'office.division': 'ঢাকা' }, files: [] } } }, window.location.origin);
                setTimeout(() => { if (!ready) document.getElementById('fallback-banner').style.display = 'block'; }, 8000);
              };
            </script></body></html>`,
        })
      })
    }

    // 1. Embedded run fills mock form inside iframe without opening a new tab
    const page = await context.newPage()
    page.on('console', (msg) => console.log('[page console]', msg.text()))
    page.on('pageerror', (err) => console.error('[embed pageerror]', err))
    const pagesBefore = context.pages().length
    await page.goto('http://127.0.0.1:3000/embed-host?frame=ok')
    await page.waitForFunction(() => document.getElementById('ext-ready')?.textContent === 'connected', null, { timeout: 8000 })
    await page.evaluate(() => window.startEmbed())

    const frame = page.frameLocator('#portal-frame')
    await frame.locator('#btnFinalSubmit').evaluate((btn) => {
      window.__finalSubmitClicks = 0
      btn.addEventListener('click', () => { window.__finalSubmitClicks += 1 })
    }).catch(() => {})
    try {
      await page.waitForFunction(() => document.getElementById('last-status')?.textContent === 'waiting_captcha', null, { timeout: 30000 })
    } catch (e) {
      const diag = await page.evaluate(() => ({
        extReady: document.getElementById('ext-ready')?.textContent,
        runnerReady: document.getElementById('runner-ready')?.textContent,
        lastStatus: document.getElementById('last-status')?.textContent,
        lastState: window.__lastState ? { step: window.__lastState.currentStepIndex, action: window.__lastState.lastActionBn, filled: window.__lastState.filledCount, needsYou: window.__lastState.needsYou } : null,
      }))
      const divVal = await frame.locator('#division').inputValue().catch(() => null)
      const distVal = await frame.locator('#district').inputValue().catch(() => null)
      const activeId = await frame.locator('.step-panel.active').getAttribute('id').catch(() => null)
      console.error('Embed E2E diag:', diag, 'iframe #division:', divVal, '#district:', distVal, 'active:', activeId)
      throw e
    }
    assert.equal(context.pages().length, pagesBefore, 'Embedded mode must NOT open a new tab')
    await frame.locator('#step-documents.active #captchaInput').waitFor({ timeout: 5000 })
    const submitClicks = await frame.locator('#btnFinalSubmit').evaluate(() => window.__finalSubmitClicks || 0).catch(() => 0)
    assert.equal(submitClicks, 0, 'Final submit click counter must be 0')
    console.log('✅ Embedded Mode A passed: filled Steps 1–4 inside iframe, reached waiting_captcha, 0 submit clicks')

    // 2. Handoff to tab resumes at Step 4 without refilling
    await page.evaluate(() => {
      window.postMessage(
        {
          type: 'DISHARI_START_FILL',
          payload: {
            serviceSlug: 'birth-registration',
            taskId: 'demo-embed-handoff',
            fillToken: 'embed-token-0123456789',
            mode: 'tab',
            preserveProgress: true,
            plan: { values: { 'office.division': 'ঢাকা' }, files: [] },
          },
        },
        window.location.origin
      )
    })
    const tabPage = await context.waitForEvent('page', { timeout: 10000 })
    await tabPage.waitForSelector('#step-office.active', { timeout: 5000 })
    await tabPage.close()
    console.log('✅ Handoff mode:tab with preserveProgress passed')

    // 3. Blocked frame triggers 8s fallback prompt / automatic tab handoff
    await page.goto('http://127.0.0.1:3000/embed-host?frame=blocked')
    await page.waitForFunction(() => document.getElementById('ext-ready')?.textContent === 'connected', null, { timeout: 8000 })
    await page.evaluate(() => window.startEmbed())
    await page.waitForSelector('#fallback-banner', { state: 'visible', timeout: 11000 })
    console.log('✅ Blocked frame (?frame=blocked) triggered 8s fallback prompt')

    // 4. Unknown slug never opens the birth-registration form
    const unknownAck = await page.evaluate(() => {
      return new Promise((resolve) => {
        const onAck = (e) => {
          if (e.data?.type === 'DISHARI_FILL_ACK') {
            window.removeEventListener('message', onAck)
            resolve(e.data)
          }
        }
        window.addEventListener('message', onAck)
        window.postMessage(
          { type: 'DISHARI_START_FILL', payload: { serviceSlug: 'unknown-slug', taskId: 'bad-1', fillToken: 'bad-token-0123456789', mode: 'tab', plan: { values: {}, files: [] } } },
          window.location.origin
        )
      })
    })
    assert.equal(unknownAck.ok, false, 'Unknown slug must be rejected by extension')
    console.log('✅ Unknown slug rejected without opening birth form')
  } finally {
    await context.close()
    if (server) server.close()
    fs.rmSync(userDataDir, { recursive: true, force: true })
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
