import { test, expect } from '@playwright/test';
const nav = (page: any, name: string) => page.getByRole('navigation', { name: test.info().project.name === 'mobile' ? 'Mobile navigation' : 'Main navigation', exact: true }).getByRole('button', { name, exact: true });
test('translate a phrase, save it, show large text, and reply', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /A little less lost/ })).toBeVisible();
  await page.getByRole('button', { name: 'A little water', exact: true }).click();
  await expect(page.locator('.translated-text')).toHaveText('お水をいただけますか？');
  await expect(page.locator('.output-area')).toContainText('Offline phrase');
  await page.getByRole('button', { name: 'Save translation', exact: true }).click();
  await page.getByRole('button', { name: 'Show large text', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('お水をいただけますか？');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Let them reply in Japanese' }).click();
  await expect(page.getByLabel('I speak', { exact: true })).toHaveValue('ja');
  await expect(page.getByLabel('Translate into', { exact: true })).toHaveValue('en');
  await nav(page, test.info().project.name === 'mobile' ? 'Travel kit' : 'My travel kit').click();
  await expect(page.locator('.saved-card')).toContainText('お水をいただけますか？');
  await page.reload();
  await expect(page.locator('.saved-card')).toContainText('お水をいただけますか？');
});
test('phrasebook filtering, language change, and empty states', async ({ page }) => {
  await page.goto('/#phrases');
  await page.getByLabel('Search phrases').fill('blanket');
  await expect(page.locator('.phrase-card')).toHaveCount(1);
  await expect(page.locator('.phrase-card')).toContainText('毛布');
  await page.getByLabel('Translate into', { exact: true }).selectOption('ko');
  await expect(page.locator('.phrase-card')).toContainText('담요');
  await page.getByLabel('Search phrases').fill('no-such-phrase-xyz');
  await expect(page.getByText('No phrases found.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Browse all phrases' }).click();
  await expect(page.locator('.phrase-card')).toHaveCount(70);
});
test('travel cards create, edit, persist, and delete', async ({ page }) => {
  await page.goto('/#kit');
  await page.getByRole('button', { name: 'Add a card', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('My Tokyo hotel');
  await page.getByLabel('Details', { exact: true }).fill('東京都千代田区\nReservation A123');
  await page.getByRole('button', { name: 'Save travel card' }).click();
  await page.reload();
  await expect(page.locator('.travel-card')).toContainText('Reservation A123');
  await page.getByRole('button', { name: 'Edit My Tokyo hotel' }).click();
  await page.getByLabel('Title', { exact: true }).fill('Updated hotel');
  await page.getByRole('button', { name: 'Save travel card' }).click();
  await page.getByRole('button', { name: 'Delete Updated hotel' }).click();
  await page.getByRole('button', { name: 'Delete card', exact: true }).click();
  await expect(page.locator('.travel-card')).toHaveCount(0);
});
test('reload works offline and new unsupported text fails clearly', async ({ page, context }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'Translator', { value: undefined, configurable: true }); });
  await page.goto('/');
  await expect(page.getByText('70 travel phrases ready', { exact: true })).toBeVisible({ timeout: 25000 });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'A little water', exact: true }).click();
  await expect(page.locator('.translated-text')).toHaveText('お水をいただけますか？');
  await page.getByLabel('Your message').fill('This sentence was never translated before.');
  await page.getByRole('main').getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('downloaded AI pack');
  await nav(page, 'Phrasebook').click();
  await expect(page.locator('.phrase-card')).toHaveCount(70);
});
test.describe('online provider handling', () => {
  test.use({ serviceWorkers: 'block' });

test('provider failure shows an actionable error, not a fake translation', async ({ page }) => {
  await page.route('https://api.mymemory.translated.net/**', route => route.fulfill({ json: { responseStatus: 200, quotaFinished: true, responseData: { translatedText: 'MYMEMORY WARNING' } } }));
  await page.goto('/');
  await page.evaluate(() => { Object.defineProperty(window, 'Translator', { value: undefined, configurable: true }); });
  await page.getByLabel('Your message').fill('My train leaves tomorrow at seven.');
  await page.getByRole('main').getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('daily limit');
  await expect(page.locator('.translated-text')).toHaveCount(0);
});
test('online translation, history, and offline cache use', async ({ page, context }) => {
  let requests = 0;
  await page.route('https://api.mymemory.translated.net/**', route => { requests++; return route.fulfill({ json: { responseStatus: 200, responseData: { translatedText: '明日の朝、赤い傘が必要です。' } } }); });
  await page.goto('/');
  await page.evaluate(() => { Object.defineProperty(window, 'Translator', { value: undefined, configurable: true }); });
  await page.getByLabel('Your message').fill('I need a red umbrella tomorrow morning.');
  await page.getByRole('main').getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.locator('.translated-text')).toHaveText('明日の朝、赤い傘が必要です。');
  await expect(page.locator('.output-area')).toContainText('Online · MyMemory');
  await page.getByRole('button', { name: 'Save translation', exact: true }).click();
  await page.getByLabel('Your message').fill('I need a red umbrella tomorrow morning. ');
  await context.setOffline(true);
  await page.getByRole('main').getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.locator('.output-area')).toContainText('Saved on device');
  expect(requests).toBe(1);
});
});

test('all main views fit the viewport without horizontal scrolling', async ({ page }) => {
  for (const hash of ['', '#phrases', '#kit', '#offline']) {
    await page.goto('/' + hash);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
test('travel kit export and import preserve exact text', async ({ page }) => {
  await page.goto('/#kit');
  const backup = { app: 'boarding', version: 1, saved: [{ id: 'backup-phrase', source: 'My hotel is near the station.', target: 'ホテルは駅の近くです。', from: 'en', to: 'ja', engine: 'Online · MyMemory', at: 123 }], cards: [{ id: 'backup-card', kind: 'Hotel', title: 'Kyoto stay', details: '京都市\nBooking B-32' }] };
  await page.getByLabel('Import travel kit file').setInputFiles({ name: 'boarding-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.locator('.travel-card')).toContainText('Kyoto stay');
  await expect(page.locator('.saved-card')).toContainText('ホテルは駅の近くです。');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export kit', exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toMatch(/^boarding-travel-kit-.*\.json$/);
  await page.getByLabel('Import travel kit file').setInputFiles({ name: 'boarding-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.locator('.travel-card')).toHaveCount(1);
  await page.getByLabel('Import travel kit file').setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"wrong"}') });
  await expect(page.getByRole('status')).toContainText('Boarding travel kit backup');
  await expect(page.locator('.travel-card')).toHaveCount(1);
});
test('offline only blocks new online text and speech input', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'Translator', { value: undefined, configurable: true }); });
  await page.goto('/#offline');
  await page.getByRole('switch', { name: 'Offline only', exact: true }).click();
  await nav(page, 'Translate').click();
  await page.getByLabel('Your message').fill('A new sentence that is not in the phrasebook.');
  await page.getByRole('main').getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('downloaded AI pack');
  await page.getByRole('button', { name: 'Speak', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Type a message');
  await page.reload();
  await expect(page.locator('.translator-top')).toContainText('Offline only');
});
test('untrusted backup content renders as text and never executes', async ({ page }) => {
  await page.goto('/#kit');
  const backup = { app: 'boarding', version: 1, saved: [], cards: [{ id: 'safe', kind: 'Note', title: '<script>alert(1)</script>', details: '<img src=x onerror=alert(1)>' }] };
  let dialogs = 0; page.on('dialog', async d => { dialogs++; await d.dismiss(); });
  await page.getByLabel('Import travel kit file').setInputFiles({ name: 'boarding-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.locator('.travel-card')).toContainText('<img src=x onerror=alert(1)>');
  expect(await page.locator('.travel-card img').count()).toBe(0);
  expect(dialogs).toBe(0);
});
