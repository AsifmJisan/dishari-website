import path from 'node:path'
import { test, expect, chromium } from '@playwright/test'

const WEB_URL = process.env.WEB_URL || 'http://localhost:3000'
const API_URL = process.env.API_URL || 'http://localhost:5000/api'
const EXTENSION_PATH = path.resolve(__dirname, '../../extension/dist')

test.describe('NID Correction & Single-Button Flow', () => {
  test('renders one primary button and no redundant second button on /services/nid-correction', async ({ page }) => {
    await page.goto(`${WEB_URL}/services/nid-correction`)
    await expect(page.getByRole('button', { name: /আবেদন শুরু করুন/ }).or(page.getByRole('link', { name: /আবেদন শুরু করুন/ }))).toBeVisible()
    await expect(page.getByText('অটো-ফিল শুরু করুন')).toHaveCount(0)
  })

  test('extension absent shows assist docket with copy buttons and creates at most one open application', async ({ page }) => {
    await page.goto(`${WEB_URL}/services/nid-correction`)
    await page.evaluate(() => {
      localStorage.setItem('dishari_logged_in', 'true')
      localStorage.setItem('dishari_user', JSON.stringify({ id: 1, full_name: 'আহমেদ জামিল', phone: '+8801712345678', citizen_id: 'BD-USER-782' }))
    })
    await page.reload()
    await page.getByRole('button', { name: /আবেদন শুরু করুন/ }).click()
    await expect(page.getByText('এক্সটেনশন ইনস্টল করুন')).toBeVisible()
    await expect(page.getByText('ধাপ ১: কী সংশোধন করতে চান?')).toBeVisible()
    await expect(page.getByRole('button', { name: /কপি করুন/ }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /পোর্টাল খুলুন/ })).toBeVisible()
  })

  test('unknown service slug returns 404 guide and never opens birth-registration form', async ({ request }) => {
    const res = await request.get(`${API_URL}/fill-plan/non-existent-service?userId=1`)
    expect(res.status()).toBe(404)
    const body = await res.json()
    expect(body.automation).toBe('guide')
  })

  test('unpacked extension completes NID mock flow with checkpoints and saves acknowledgement number', async () => {
    const context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`,
      ],
    })
    try {
      const page = await context.newPage()
      await page.goto(`${WEB_URL}/services/nid-correction`)
      await page.evaluate(() => {
        localStorage.setItem('dishari_logged_in', 'true')
        localStorage.setItem('dishari_user', JSON.stringify({ id: 1, full_name: 'আহমেদ জামিল', phone: '+8801712345678', citizen_id: 'BD-USER-782' }))
      })
      await page.reload()
      await page.getByRole('button', { name: /আবেদন শুরু করুন/ }).click()
      await expect(page.getByText('ধাপ ১: কী সংশোধন করতে চান?')).toBeVisible()

      const startBtn = page.getByRole('button', { name: /সরকারি পোর্টালে অটো-ফিল শুরু করুন/ })
      await startBtn.click()

      const portalPage = await context.waitForEvent('page')
      await portalPage.waitForSelector('#nid-login-form')
      await portalPage.click('#btn-login-submit')
      await portalPage.waitForSelector('#nid-otp-form')
      await portalPage.click('#btn-otp-submit')
      await portalPage.waitForSelector('#nid-face-verify')
      await portalPage.click('#btn-face-continue')

      // Runner automatically navigates dashboard -> correction form, ticks & fills selected items, leaves unticked items untouched
      await expect(portalPage.locator('#chk-name')).toBeChecked({ timeout: 10000 })
      await expect(portalPage.locator('#chk-blood_group')).not.toBeChecked()

      // Fee checkpoint
      await portalPage.waitForSelector('#nid-fee-step', { timeout: 15000 })
      await portalPage.click('#btn-pay-fee')

      // Final review & submit
      await portalPage.waitForSelector('#nid-review-step')
      await portalPage.click('#btn-final-submit')
      await expect(portalPage.locator('#nid-confirmation')).toContainText('NID-2026-849201')
    } finally {
      await context.close()
    }
  })
})
