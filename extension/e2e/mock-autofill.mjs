import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const extPath = path.resolve(process.cwd(), 'dist')
const mockRoot = path.resolve(process.cwd(), '../web/public/mock/bdris')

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
          res.writeHead(200, { 'Content-Type': mime })
          fs.createReadStream(filePath).pipe(res)
          return
        }
      }
      res.writeHead(404)
      res.end('Not found')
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
      () => document.getElementById('hospitalCertStatus')?.textContent?.includes('hospital-birth-cert.txt'),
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

    console.log('✅ E2E passed: Bridge handshake + Steps 1–4 autofill + human CAPTCHA + review pause + tracking:', tracking)
  } finally {
    await context.close()
    server.close()
    fs.rmSync(userDataDir, { recursive: true, force: true })
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
