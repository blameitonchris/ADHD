import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for (const theme of ['Light', 'Dark']) {
  test(
    'Stage 8 dialogs and checklist with keyboard and larger text · ' + theme,
    async ({ page: p }) => {
      test.setTimeout(125000)
      await p.setViewportSize({ width: 375, height: 812 })
      await p.emulateMedia({ reducedMotion: 'reduce' })
      const hit = (name: string) => p.getByRole('button', { name, exact: true }).click()
      async function inspect(label: string) {
        const dialog = p.getByRole('dialog')
        await expect(dialog).toBeVisible()
        await expect
          .poll(() => dialog.evaluate((d) => d.contains(document.activeElement)))
          .toBe(true)
        const result = await new AxeBuilder({ page: p })
          .include('dialog[open]')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        expect
          .soft(
            result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
            label,
          )
          .toEqual([])
        for (const [width, height] of [
          [320, 568],
          [375, 812],
          [390, 844],
          [430, 932],
          [844, 390],
        ]) {
          await p.setViewportSize({ width, height })
          expect
            .soft(
              await dialog.evaluate(
                (d) =>
                  d.scrollWidth <= d.clientWidth + 1 &&
                  d.getBoundingClientRect().bottom <= innerHeight + 1,
              ),
              label + ' at ' + width,
            )
            .toBe(true)
        }
        await p.keyboard.press('Escape')
        if (label === 'Checked trip') {
          await expect(dialog).toHaveAccessibleName('Smart Errand Bundling')
          await p.keyboard.press('Escape')
          await expect(dialog).toHaveAccessibleName('My Journey')
          await p.keyboard.press('Escape')
        }
        await expect(dialog).toHaveCount(0)
        await p.setViewportSize({ width: 375, height: 812 })
      }
      await p.goto('/')
      await hit('Settings')
      await hit(theme)
      await p.getByRole('switch', { name: 'Larger text' }).click()
      for (const name of [
        'My Favorites',
        'Gentle Comeback',
        'About Apple Calendar',
        'Report a Problem',
        'Sync & Devices',
      ]) {
        await hit(name)
        await inspect(name)
      }
      await hit('Planner')
      await hit('Smart Errand Bundling')
      await hit('New shopping trip')
      await p.getByLabel('Outing name').fill('Weekend')
      await hit('Add destination')
      await p.getByLabel('Destination', { exact: true }).last().fill('Walmart')
      await hit('Add item')
      await p.getByLabel('Shopping item').last().fill('Dog food')
      await hit('Save outing')
      const box = p.getByRole('checkbox', { name: 'Dog food' })
      await box.press('Space')
      await expect(box).toBeChecked()
      await expect(p.getByRole('progressbar', { name: 'Items collected' })).toHaveAttribute(
        'value',
        '1',
      )
      expect(
        await box.evaluate((b) => b.closest('label')!.getBoundingClientRect().height),
      ).toBeGreaterThanOrEqual(44)
      await inspect('Checked trip')
    },
  )
}
