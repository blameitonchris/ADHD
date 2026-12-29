import { expect, test, type Page } from '@playwright/test'
const hit = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
for (const [width, height] of [
  [320, 568],
  [375, 812],
  [390, 844],
  [430, 932],
]) {
  test('favorites, comeback and support at ' + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height })
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await p.goto('/')
    await hit(p, 'Settings')
    await hit(p, width === 320 || width === 390 ? 'Dark' : 'Light')
    if (width === 320 || width === 430) await p.getByRole('switch', { name: 'Larger text' }).click()
    await hit(p, 'Today')
    await hit(p, 'Edit My Favorites')
    const fit = async () =>
      expect(await p.locator('dialog').evaluate((x) => x.scrollWidth <= x.clientWidth + 1)).toBe(
        true,
      )
    await fit()
    await hit(p, 'Move up Smart Errand Bundling')
    await hit(p, 'Remove Focus Rescue')
    await p.getByLabel('Pin a tool').selectOption('Brain Dump')
    await hit(p, 'Save favorites')
    await expect(p.locator('.pins8 .outline')).toHaveText([
      'Smart Errand Bundling',
      'Talk It Out',
      'Brain Dump',
    ])
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready
      localStorage.setItem('direction.lastActive', String(Date.now() - 4 * 86400000))
    })
    await p.context().setOffline(true)
    await p.reload()
    await hit(p, 'Review what still matters')
    await fit()
    await hit(p, 'Continue my normal day')
    await p.reload()
    await expect(p.locator('.pins8 .outline')).toHaveText([
      'Smart Errand Bundling',
      'Talk It Out',
      'Brain Dump',
    ])
    await expect(p.getByText('Welcome back', { exact: true })).toHaveCount(0)
    await hit(p, 'Edit My Favorites')
    await p.getByRole('switch', { name: /Hide My Favorites/ }).click()
    await hit(p, 'Save favorites')
    await expect(p.locator('.pins8')).toHaveCount(0)
    await hit(p, 'Settings')
    await hit(p, 'My Favorites')
    await hit(p, 'Restore suggested favorites')
    await hit(p, 'Save favorites')
    await hit(p, 'Report a Problem')
    await p.getByLabel('What happened?').fill('The list would not open')
    await fit()
    const file = p.waitForEvent('download')
    await hit(p, 'Save report')
    const stream = await (await file).createReadStream()
    let text = ''
    for await (const chunk of stream) text += chunk
    expect(text).toBe("All Days Have Direction · Something isn't saving\nThe list would not open")
    await hit(p, 'Close')
    await hit(p, 'Sync & Devices')
    await expect(p.getByText(/Cloud sync unavailable/)).toBeVisible()
    await fit()
    await hit(p, 'Close')
    await hit(p, 'About Apple Calendar')
    await expect(p.getByText(/Requires the native/)).toBeVisible()
    await hit(p, 'Close')
    await hit(p, 'Today')
    await expect(p.locator('.pins8 .outline')).toHaveText([
      'Talk It Out',
      'Smart Errand Bundling',
      'Focus Rescue',
    ])
  })
}
test('find stage 8 by everyday questions', async ({ page: p }) => {
  await p.goto('/')
  await hit(p, 'Settings')
  await hit(p, "What's New")
  for (const phrase of [
    'How do I check off groceries?',
    'Where are my favorite tools?',
    "I haven't used the app in a while.",
    'Help me restart my day.',
    'How do I report a bug?',
    'Connect Apple Calendar.',
    'Why are my tasks not syncing?',
    'Did my changes save?',
    'How do I use ADHD on multiple devices?',
  ]) {
    await p.getByLabel('Find a feature').fill(phrase)
    await expect(p.locator('.discovery'), phrase).toHaveCount(1)
  }
})

test('feedback shares only the user-reviewed text after an explicit action', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const messages: string[] = []
    Object.assign(window, { messages })
    Object.defineProperty(navigator, 'share', {
      value: async ({ text }: { text: string }) => messages.push(text),
    })
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => messages.push(text) },
    })
  })
  await p.goto('/')
  await hit(p, 'Settings')
  await hit(p, 'Report a Problem')
  await p.getByLabel('Problem category').selectOption('Shopping list problem')
  await p.getByLabel('What happened?').fill('Original private draft')
  await p.getByLabel('What happened?').fill('Checkmark missing')
  await p.getByRole('switch', { name: /Include app/ }).click()
  const preview = await p.locator('dialog .prose').textContent()
  expect(preview).toContain('Stage 10 · Web')
  expect(preview).toContain('Checkmark missing')
  expect(preview).not.toContain('private draft')
  const messages = () => p.evaluate(() => Reflect.get(window, 'messages'))
  expect(await messages()).toEqual([])
  await hit(p, 'Copy report')
  await hit(p, 'Share report')
  expect(await messages()).toEqual([preview, preview])
})
test('a hidden tool is skipped and the comeback prompt can be disabled', async ({ page: p }) => {
  await p.goto('/')
  await hit(p, 'Settings')
  await hit(p, 'Gentle Comeback')
  await p.getByLabel('Offer a welcome back after').selectOption('0')
  await hit(p, 'Close')
  await p.getByRole('switch', { name: 'Smart Errand Bundling', exact: true }).click()
  await hit(p, 'Today')
  await expect(p.locator('.pins8 .outline')).toHaveCount(2)
  await p.evaluate(() =>
    localStorage.setItem('direction.lastActive', String(Date.now() - 20 * 86400000)),
  )
  await p.reload()
  await expect(p.locator('.pins8 .outline')).toHaveCount(2)
  await expect(p.getByText('Welcome back', { exact: true })).toHaveCount(0)
  await hit(p, 'Favorite · Talk It Out')
  await expect(p.getByRole('dialog', { name: 'Talk It Out' })).toBeVisible()
})
