// End-to-end tests for the contact form. FormSubmit is mocked, so these
// tests never send a real email. See live.spec.js for the real thing.
const { test, expect } = require('@playwright/test');

const ENDPOINT = 'https://formsubmit.co/eric@iowacitywebsiteguy.com';

async function mockFormSubmit(page) {
  const sent = [];
  await page.route('https://formsubmit.co/**', async (route) => {
    const req = route.request();
    sent.push({ url: req.url(), method: req.method(), fields: Object.fromEntries(new URLSearchParams(req.postData() || '')) });
    const next = new URLSearchParams(req.postData() || '').get('_next');
    await route.fulfill({ status: 302, headers: { location: next } });
  });
  return sent;
}

test('form is set up to send to FormSubmit', async ({ page }) => {
  await page.goto('/');
  const form = page.locator('form.contact-form');
  await expect(form).toHaveAttribute('action', ENDPOINT);
  await expect(form).toHaveAttribute('method', 'post');
  await expect(form.locator('input[name="_subject"]')).toHaveValue(/iowacitywebsiteguy\.com/);
  // The page points _next at its own thanks page, wherever it is hosted.
  await expect(form.locator('input[name="_next"]')).toHaveValue(new URL('/thanks.html', page.url()).href);
});

test('a filled-in form is sent and the visitor lands on the thanks page', async ({ page }) => {
  const sent = await mockFormSubmit(page);
  await page.goto('/');
  await page.getByLabel('Your name').fill('Test Person');
  await page.getByLabel('Your business or website').fill('testbakery.com');
  await page.getByLabel('Phone or email').fill('test@example.com');
  await page.getByLabel('What does your website need?').fill('A menu page');
  await page.getByRole('button', { name: 'Ask for my free mockup' }).click();

  await expect(page).toHaveURL(/\/thanks\.html$/);
  await expect(page.getByRole('heading', { name: 'Thanks, got it.' })).toBeVisible();

  expect(sent).toHaveLength(1);
  expect(sent[0].url).toBe(ENDPOINT);
  expect(sent[0].method).toBe('POST');
  expect(sent[0].fields).toMatchObject({
    name: 'Test Person',
    business: 'testbakery.com',
    contact: 'test@example.com',
    message: 'A menu page',
  });
});

test('business or website field is optional', async ({ page }) => {
  const sent = await mockFormSubmit(page);
  await page.goto('/');
  await page.getByLabel('Your name').fill('Test Person');
  await page.getByLabel('Phone or email').fill('319-555-0100');
  await page.getByRole('button', { name: 'Ask for my free mockup' }).click();
  await expect(page).toHaveURL(/\/thanks\.html$/);
  expect(sent[0].fields.business).toBe('');
});

test('required fields stop an empty form from sending', async ({ page }) => {
  const sent = await mockFormSubmit(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Ask for my free mockup' }).click();
  await page.waitForTimeout(500);
  expect(sent).toHaveLength(0);
  await expect(page).not.toHaveURL(/thanks/);
});

test('thanks page links back home and shows the phone number', async ({ page }) => {
  await page.goto('/thanks.html');
  await expect(page.getByRole('link', { name: 'Back to the homepage' })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: '(319) 382-2960' })).toHaveAttribute('href', 'tel:+13193822960');
});

test('Brightfield case study card shows its image and links out', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('#work .work-card').filter({ hasText: 'Brightfield Studio' });
  await expect(card.getByRole('link', { name: 'Brightfield Studio' })).toHaveAttribute('href', 'https://brightfield.studio');
  const loaded = await card.locator('img').evaluate(async (img) => { img.loading = 'eager'; await img.decode(); return img.naturalWidth; });
  expect(loaded).toBeGreaterThan(0);
});

test('Habitat Solar card shows its image and links out', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('#work .work-card').filter({ hasText: 'Habitat Solar' });
  await expect(card.getByRole('link', { name: 'Habitat Solar' })).toHaveAttribute('href', 'https://habitatsolar.org');
  const loaded = await card.locator('img').evaluate(async (img) => { img.loading = 'eager'; await img.decode(); return img.naturalWidth; });
  expect(loaded).toBeGreaterThan(0);
  await expect(page.locator('#work')).not.toContainText('Little Bend Coffee');
});

test('farm demo card is labeled as a demo and opens the demo site', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('#work .work-card').filter({ hasText: 'Johnson Heritage' });
  await expect(card.getByText('Demo concept')).toBeVisible();
  const link = card.getByRole('link', { name: 'Johnson Heritage Land & Livestock' });
  await expect(link).toHaveAttribute('href', 'demos/jhll-farm/');
  await page.goto('/demos/jhll-farm/');
  await expect(page.getByText("This is not the farm's live website")).toBeVisible();
});

test('share card and favicons are present', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://iowacitywebsiteguy.com/share.png');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  for (const file of ['/share.png', '/favicon.ico', '/favicon.svg', '/apple-touch-icon.png']) {
    expect((await request.get(file)).status(), file).toBe(200);
  }
});

test('computer help form sends with its own subject and lands on the thanks page', async ({ page }) => {
  const sent = await mockFormSubmit(page);
  await page.goto('/tech-help/');
  await page.getByLabel('Your name').fill('Test Person');
  await page.getByLabel('Phone or email').fill('319-555-0100');
  await page.getByLabel('Your town').fill('Coralville');
  await page.getByLabel('What do you need help with?').fill('Printer');
  await page.getByRole('button', { name: 'Ask Eric for help' }).click();
  await expect(page).toHaveURL(/\/thanks\.html$/);
  expect(sent).toHaveLength(1);
  expect(sent[0].fields).toMatchObject({
    _subject: 'Home computer help request from iowacitywebsiteguy.com',
    name: 'Test Person', contact: '319-555-0100', town: 'Coralville', message: 'Printer',
  });
});

test('homepage links to computer help, which has its own share image', async ({ page, request }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'I do that too.' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tech trouble?');
  expect((await request.get('/tech-help/share.png')).status()).toBe(200);
});

// The old address is in the QR code on printed flyers, so it has to keep working.
for (const old of ['/computer-help', '/computer-help/']) {
  test(`${old} redirects to the tech help page`, async ({ page }) => {
    await page.goto(old);
    await expect(page).toHaveURL(/\/tech-help\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Tech trouble?');
  });
}
