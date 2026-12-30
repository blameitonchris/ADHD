import { test, expect } from '@playwright/test'

test.use({ hasTouch: true, reducedMotion: 'reduce' })
for (const tour of ['Quick Tour', 'Complete Guided Tour']) {
  for (const [width, height] of [[320, 568], [390, 844], [1024, 437]]) {
    test(tour + ' practice trail at ' + width, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', e => errors.push(e.message))
      await page.setViewportSize({ width, height })
      await page.goto('/')
      const hit = (name: string) => page.getByRole('button', { name, exact: true }).click()
      await hit('Show Me Around')
      await page.getByRole('checkbox', { name: 'Hands-on practice' }).check()
      await hit(tour)
      const quick = tour === 'Quick Tour'
      if (!quick) for(let i=0;i<4;i++) await page.locator('.coachActions .primary').click()
      if (quick) {
        await page.locator('.coachActions .primary').click()
        await page.locator('.coachActions .primary').click()
      }
      const open = page.locator(quick ? '.previewButton' : '.tourRing')
      await open.click()
      const panel = page.locator('dialog[data-practice][open]')
      const tap = (name: string) => panel.getByRole('button', { name, exact: true }).tap()
      const title = (name: string) => expect(panel).toHaveAttribute('aria-label', name)
      await title('Quick actions')
      const back = panel.locator('.practiceBack')
      await expect(back).toHaveText('Back')
      await expect(back).toHaveCSS('text-decoration-line', 'underline')
      await expect(back).toHaveCSS('border-top-width', '0px')
      await expect(back).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(back).toHaveCSS('box-shadow', 'none')
      expect(await back.evaluate(b => {
        const a = b.getBoundingClientRect()
        const r = b.nextElementSibling!.getBoundingClientRect()
        return a.right <= r.left && Math.abs(a.top - r.top) < 2 && r.right <= innerWidth
      })).toBe(true)
      await tap('At a Glance')
      await title('At a Glance')
      await expect(panel.locator('[data-guide=current7]')).toBeVisible()
      await expect(panel.locator('[data-guide=next7]')).toBeVisible()
      await tap('Always in View settings')
      await title('Always in View')
      await back.tap()
      await title('At a Glance')
      await back.tap()
      await title('Quick actions')
      await expect(panel.getByRole('button', { name: 'At a Glance' })).toBeFocused()
      const offset = await panel.evaluate(el => {
        el.scrollTop = 60
        return el.scrollTop
      })
      await tap('My Life')
      await panel.getByRole('button', { name: /Life Compass/ }).tap()
      await title('Life Compass')
      await back.tap()
      await title('My Life')
      await back.tap()
      await title('Quick actions')
      expect(await panel.evaluate(el => el.scrollTop)).toBe(offset)
      await back.tap()
      const lesson = page.locator('.coachFoot')
      await expect(lesson).toContainText(quick ? 'Step 3 of' : 'Step 5 of')
      await open.click()
      await tap('My Life')
      await tap('Return to tour')
      await expect(lesson).toContainText(quick ? 'Step 3 of' : 'Step 5 of')
      expect(errors).toEqual([])
    })
  }
}
