// Site-wide health checks: broken links, sideways scrolling on phones,
// and an automated accessibility scan. They cover every page in the repo.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const PAGES = [
  '/',
  '/thanks.html',
  '/computer-help/',
  '/samples/coffee/',
  '/demos/jhll-farm/',
  '/demos/jhll-farm/story.html',
  '/demos/jhll-farm/pricing.html',
  '/demos/jhll-farm/bundles.html',
  '/demos/jhll-farm/bulk.html',
  '/demos/jhll-farm/consulting.html',
  '/demos/jhll-farm/faqs.html',
  '/demos/jhll-farm/contact.html',
];

// Outside sites are not fetched: they are slow, can block bots, and a failure
// there is not something this repo can fix. Only links to this site are checked.
function isOwnSite(url, base) {
  return new URL(url).origin === new URL(base).origin;
}

for (const path of PAGES) {
  test.describe(path, () => {
    test('links, images and in-page anchors all work', async ({ page, request, baseURL }) => {
      await page.goto(path);
      const refs = await page.evaluate(() => {
        const out = [];
        for (const a of document.querySelectorAll('a[href]')) out.push({ kind: 'link', url: a.href, raw: a.getAttribute('href') });
        for (const img of document.querySelectorAll('img[src]')) out.push({ kind: 'image', url: img.src, raw: img.getAttribute('src') });
        for (const l of document.querySelectorAll('link[href]')) {
          if (/icon|stylesheet|manifest/.test(l.rel)) out.push({ kind: 'asset', url: l.href, raw: l.getAttribute('href') });
        }
        return out;
      });

      const problems = [];
      const checked = new Set();
      for (const ref of refs) {
        if (!/^https?:/.test(ref.url)) continue; // tel:, mailto:, sms:
        const url = new URL(ref.url);

        // Anchor on this same page: the target id must exist.
        if (url.hash && url.origin + url.pathname === new URL(page.url()).origin + new URL(page.url()).pathname) {
          const id = decodeURIComponent(url.hash.slice(1));
          if (id && !(await page.locator(`[id="${id}"]`).count())) problems.push(`${ref.raw}: no element with id "${id}"`);
          continue;
        }

        if (!isOwnSite(ref.url, baseURL)) continue;
        const target = url.origin + url.pathname;
        if (checked.has(target)) continue;
        checked.add(target);
        const res = await request.get(target);
        if (res.status() >= 400) problems.push(`${ref.kind} ${ref.raw}: HTTP ${res.status()}`);
      }
      expect(problems, problems.join('\n')).toEqual([]);
    });

    test('no sideways scrolling on a phone', async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 375, height: 800 } });
      const page = await context.newPage();
      await page.goto(path);
      const { scroll, width } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        width: document.documentElement.clientWidth,
      }));
      await context.close();
      expect(scroll, `page is ${scroll}px wide on a ${width}px screen`).toBeLessThanOrEqual(width);
    });

    test('passes an automated accessibility scan', async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const summary = results.violations.map((v) =>
        `${v.id} (${v.impact}): ${v.help}\n` + v.nodes.slice(0, 5).map((n) => `    ${n.target.join(' ')}`).join('\n'));
      expect(results.violations.length, summary.join('\n')).toBe(0);
    });
  });
}
