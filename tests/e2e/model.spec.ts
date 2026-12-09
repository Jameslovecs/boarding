import { test as base, expect } from '@playwright/test';
const test = base.extend({
  context: async ({ playwright }, use, testInfo) => {
    const context = await playwright.chromium.launchPersistentContext(testInfo.outputPath('model-profile'), { channel: 'chrome', headless: true, viewport: { width: 1440, height: 1050 } });
    await use(context);
    await context.close();
  },
});
test.skip(process.env.BOARDING_MODEL_QA !== '1', 'Explicit large-model QA only');
// Opt-in integration check: downloads ~650 MB. Never run in the normal suite.
test('universal model survives an offline reload and translates new text', async ({ page, context }) => {
  test.skip(process.env.BOARDING_MODEL_QA !== '1' || test.info().project.name !== 'desktop', 'Explicit large-model QA only');
  test.setTimeout(1200000);
  await page.goto('/#offline');
  await page.getByRole('button', { name: 'Download universal pack', exact: true }).click();
  await Promise.race([
    page.getByText('Ready for offline text', { exact: true }).waitFor({ state: 'visible', timeout: 1100000 }),
    page.getByRole('alert').waitFor({ state: 'visible', timeout: 1100000 }).then(async () => { throw new Error(await page.getByRole('alert').innerText()); }),
  ]);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Translate', exact: true }).click();
  for (const [language, text, script] of [
    ['zh', 'I need a taxi to the airport.', /[\u4e00-\u9fff]/],
    ['ko', 'The train arrives at three.', /[\uac00-\ud7af]/],
    ['ja', 'I would like a cup of hot tea.', /[\u3040-\u30ff\u4e00-\u9fff]/],
  ] as const) {
    await page.getByLabel('Translate into', { exact: true }).selectOption(language);
    await page.getByLabel('Your message', { exact: true }).fill(text);
    await page.getByRole('main').getByRole('button', { name: 'Translate', exact: true }).click();
    await expect(page.locator('.translated-text')).toHaveText(script, { timeout: 120000 });
    await expect(page.locator('.output-area')).toContainText('On-device AI · universal');
    console.log(language, await page.locator('.translated-text').innerText());
  }
});
