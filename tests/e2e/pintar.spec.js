import { expect, test } from '@playwright/test'

async function mockApi(page) {
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/auth/csrf-cookie')) {
      await route.fulfill({ status: 204, body: '' })
      return
    }
    if (url.pathname.endsWith('/bootstrap')) {
      await route.fulfill({ json: { participants: [], authenticated: false, role: null } })
      return
    }
    await route.fulfill({ json: {} })
  })
}

test.describe('PINTAR browser smoke and visual regression', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page)
  })

  test('landing page renders without horizontal overflow', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Administrasi magang, lebih mudah dan tertata/i })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow).toBe(false)
  })

  test('participant login exposes registration and forgot-password flows', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Selamat datang kembali' })).toBeVisible()
    await page.getByRole('button', { name: /Lupa kata sandi/i }).click()
    await expect(page.getByRole('heading', { name: 'Lupa Kata Sandi' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Kirim Instruksi/i })).toBeVisible()
  })

  test('admin login page renders its security entry point', async ({ page }) => {
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: /Masuk sebagai Admin/i })).toBeVisible()
    await expect(page.getByLabel('Email')).toBeVisible()
  })

  test('captures landing visual artifact', async ({ page }, testInfo) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Administrasi magang, lebih mudah dan tertata/i })).toBeVisible()
    await page.screenshot({
      path: testInfo.outputPath('landing-' + testInfo.project.name + '.png'),
      fullPage: true,
    })
  })
})
