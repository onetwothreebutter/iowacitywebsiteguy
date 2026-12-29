# iowacitywebsiteguy.com

Static site for Iowa City Website Guy. Plain HTML, no build step.

- `index.html`, `eric.jpg`: the homepage
- `tech-help/`: in-home computer help page, with its own share image
- `vercel.json`: redirects the page's old address, `/computer-help`, to `/tech-help/` (it is in the QR code on printed flyers, so keep it)
- `samples/coffee/`: a labeled sample site for a made-up coffee shop
- `demos/jhll-farm/`: a labeled, noindex demo redesign for a prospect (Johnson Heritage Land & Livestock), eight static pages

## Tests

End-to-end tests use Playwright and run on GitHub Actions on every push and pull request.

- `tests/contact-form.spec.js`: the contact form, thanks page, work cards, favicons
- `tests/site-health.spec.js`: on every page (homepage, thanks, coffee sample, all farm demo pages): no broken links, images or anchors to this site; no sideways scrolling at 375px wide; an axe-core accessibility scan (WCAG 2.1 A and AA). Add new pages to `PAGES` in that file.

```sh
npm install
npx playwright install chromium
npm test                      # all tests above, FormSubmit mocked (no email sent)
LIVE_URL=https://iowacitywebsiteguy.com npm run test:live   # submits the real form, sends a real email
```

The live test can also be run from GitHub: Actions → E2E tests → Run workflow → tick "live".
