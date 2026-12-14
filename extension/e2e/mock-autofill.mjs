import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const extPath = path.resolve(process.cwd(), 'dist')
const mockRoot = path.resolve(process.cwd(), '../web/public/mock/bdris')

let serveHardMode = false

function startStaticMockServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0]
      if (reqPath === '/' || reqPath === '/bridge-test') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(`
          <!doctype html>
          <html>
            <body>
              <div id="status">waiting</div>
              <script>
                window.addEventListener('message', (e) => {
                  if (e.data && e.data.type === 'DISHARI_EXTENSION_READY') {
                    document.getElementById('status').textContent = 'connected';
                  }
                });
                window.postMessage({ type: 'DISHARI_PING_EXTENSION' }, window.location.origin);
              </script>
            </body>
          </html>
        `)
        return
      }
      if (reqPath.startsWith('/mock/bdris/')) {
        const rel = reqPath.replace('/mock/bdris/', '') || 'index.html'
        const filePath = path.join(mockRoot, rel)
        if (fs.existsSync(filePath)) {
          const ext = path.extname(filePath)
          const mime = ext === '.js' ? 'application/javascript' : 'text/html; charset=utf-8'
          if (serveHardMode && rel === 'index.html') {
            let html = fs.readFileSync(filePath, 'utf8')
            html = html.replace('<script src="./app.js">', '<script>if(!location.search.includes("hard=1")) history.replaceState(null,"","?hard=1");</script><script src="./app.js">')
            res.writeHead(200, { 'Content-Type': mime })
            res.end(html)
            return
          }
          res.writeHead(200, { 'Content-Type': mime })
          fs.createReadStream(filePath).pipe(res)
          return
        }
      }
      res.writeHead(404)
      res.end('Not found')
    })
    server.on('error', (err) => {
      if (err && err.code === 'EADDRINUSE') {
        resolve(null)
      } else {
        throw err
      }
    })
    server.listen(3000, () => resolve(server))
  })
}

async function run() {
  assert.ok(fs.existsSync(path.join(extPath, 'manifest.json')), 'extension/dist/manifest.json must exist')
  const server = await startStaticMockServer()
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dishari-ext-e2e-'))

  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      `--disable-extensions-except=${extPath}`,
      `--load-extension=${extPath}`,
    ],
  })

  try {
    if (!server) {
      await context.route('**/bridge-test', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: `<!doctype html><html><body><div id="status">waiting</div><script>window.addEventListener('message', (e) => { if (e.data && e.data.type === 'DISHARI_EXTENSION_READY') document.getElementById('status').textContent = 'connected'; }); window.postMessage({ type: 'DISHARI_PING_EXTENSION' }, window.location.origin);</script></body></html>`,
        })
      })
      await context.route('**/mock/bdris/index.html*', async (route) => {
        let html = fs.readFileSync(path.join(mockRoot, 'index.html'), 'utf8')
        if (serveHardMode) {
          console.log('[route] serving hard mode index.html')
          html = html.replace('<script src="./app.js">', '<script>if(!location.search.includes("hard=1")) history.replaceState(null,"","?hard=1");</script><script src="./app.js">')
        }
        await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
      })
    }
    // 1. Verify bridge handshake on http://127.0.0.1:3000/bridge-test
    const page = await context.newPage()
    await page.goto('http://127.0.0.1:3000/bridge-test')
    await page.waitForFunction(
      () => document.getElementById('status')?.textContent === 'connected',
      null,
      { timeout: 8000 }
    )

    // 2. Trigger START_FILL via bridge
    await page.evaluate(() => {
      window.postMessage(
        {
          type: 'DISHARI_START_FILL',
          payload: {
            serviceSlug: 'birth-registration',
            taskId: 'demo-e2e-1',
            fillToken: 'demo-e2e-token',
          },
        },
        window.location.origin
      )
    })

    // 3. Wait for extension to open the mock BDRIS tab and reach Step 4 CAPTCHA
    const mockPage = await context.waitForEvent('page', { timeout: 10000 })
    mockPage.on('console', (m) => console.log('[mockPage console]', m.text()))
    mockPage.on('pageerror', (err) => console.error('[mockPage error]', err))
    try {
      await mockPage.waitForSelector('#step-documents.active #captchaInput', { timeout: 15000 })
    } catch (e) {
      const diag = await mockPage.evaluate(() => ({
        url: window.location.href,
        activeStep: document.querySelector('.step-panel.active')?.id || null,
        division: document.getElementById('division')?.value || null,
        upazila: document.getElementById('upazila')?.value || null,
        officeName: document.getElementById('officeName')?.value || null,
        deliveryAddress: document.getElementById('deliveryAddress')?.value || null,
        childNameBn: document.getElementById('childNameBn')?.value || null,
      }))
      console.error('Mock page diagnostic:', diag)
      throw e
    }

    // Verify file was attached on Step 4 by runner
    await mockPage.waitForFunction(
      () => document.getElementById('hospitalCertStatus')?.textContent?.includes('hospital-birth-cert.png'),
      null,
      { timeout: 5000 }
    )

    // 4. Human solves CAPTCHA and clicks Next
    await mockPage.fill('#captchaInput', '7K4M9')
    await mockPage.click('#btnNextStep4')

    // 5. Verify extension pauses at Review (never auto-clicks final submit)
    await mockPage.waitForSelector('#step-review.active #btnFinalSubmit', { timeout: 5000 })
    await mockPage.waitForTimeout(1000)
    const stillOnReview = await mockPage.isVisible('#step-review.active')
    assert.equal(stillOnReview, true, 'Runner must NOT auto-click final submit')

    // 6. Human clicks Final Submit -> confirmation tracking number shown
    await mockPage.click('#btnFinalSubmit')
    await mockPage.waitForSelector('#step-confirmation.active #trackingNumber', { timeout: 5000 })
    const tracking = (await mockPage.textContent('#trackingNumber')) || ''
    assert.match(tracking, /BDRIS-\d{4}-\d{6}/)

    console.log('✅ Normal E2E passed: Bridge handshake + Steps 1–4 autofill + human CAPTCHA + review pause + tracking:', tracking)
    await mockPage.close()

    // 7. Hard mode (?hard=1) E2E: dependent dropdown (1.5s), ambiguous choice, readonly date assist, reload Step 2->3, validation error
    serveHardMode = true
    const sw = context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'))
    const extId = sw.url().split('/')[2]
    const panelPage = await context.newPage()
    await panelPage.goto(`chrome-extension://${extId}/sidepanel.html`)

    await page.bringToFront()
    await page.evaluate(() => {
      window.postMessage(
        {
          type: 'DISHARI_START_FILL',
          payload: {
            serviceSlug: 'birth-registration',
            taskId: 'demo-hard-1',
            fillToken: 'demo-hard-token',
            mockHard: true,
            plan: {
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
              files: [
                {
                  key: 'documents.hospital_certificate',
                  url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
                  fileName: 'hospital-birth-cert.png',
                  mimeType: 'image/png',
                },
              ],
            },
          },
        },
        window.location.origin
      )
    })

    const hardPage = await context.waitForEvent('page', { timeout: 10000 })
    // Choice prompt appears for ambiguous district ("ঢাকা উত্তর" vs "ঢাকা দক্ষিণ")
    try {
      await panelPage.waitForSelector('button:has-text("ঢাকা উত্তর")', { timeout: 15000 })
    } catch (e) {
      const diag = await hardPage.evaluate(() => ({
        url: window.location.href,
        activeStep: document.querySelector('.step-panel.active')?.id || null,
        division: document.getElementById('division')?.value || null,
        districtOpts: Array.from(document.getElementById('district')?.options || []).map((o) => o.text),
      }))
      const panelText = await panelPage.evaluate(() => document.body.innerText)
      console.error('Hard E2E diag:', diag, 'Panel text:', panelText)
      throw e
    }
    await panelPage.click('button:has-text("ঢাকা উত্তর")')

    // Assist mode triggers for readonly #childDob
    await panelPage.waitForSelector('button:has-text("চালিয়ে যান")', { timeout: 15000 })
    await hardPage.evaluate(() => {
      const dob = document.getElementById('childDob')
      if (dob) { dob.readOnly = false; dob.value = '2024-05-14'; }
    })
    await panelPage.click('button:has-text("চালিয়ে যান")')

    // Wait for reload between Step 2 and Step 3, then Step 4 CAPTCHA
    await hardPage.waitForSelector('#step-documents.active #captchaInput', { timeout: 20000 })
    await hardPage.fill('#captchaInput', '7K4M9')
    await hardPage.click('#btnNextStep4')
    await hardPage.waitForSelector('#step-review.active #btnFinalSubmit', { timeout: 5000 })
    await hardPage.click('#btnFinalSubmit')
    await hardPage.waitForSelector('#step-confirmation.active #trackingNumber', { timeout: 5000 })
    const hardTracking = (await hardPage.textContent('#trackingNumber')) || ''
    assert.match(hardTracking, /BDRIS-\d{4}-\d{6}/)
    console.log('✅ Hard-mode (?hard=1) E2E passed: dependent dropdown + choice + readonly assist + reload resume + tracking:', hardTracking)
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
