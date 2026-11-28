// Soundline — print "A Day at Soundline", the twelve-page letter-size booklet.
//
//   node tools/day-booklet.js → print/Soundline-A-Day-at-Soundline-12pp.pdf               letter, pages in order
//                               print/Soundline-A-Day-at-Soundline-12pp-with-bleed.pdf    8.75 x 11.25 in, 1/8 in bleed, for a print shop
//                               print/Soundline-A-Day-at-Soundline-12pp-TABLOID-FOLD.pdf  three tabloid sheets: print double-sided,
//                                                                                          flip on the SHORT edge, fold and staple
//
// Source: print/day-at-soundline.html. Refuses to print if any page overflows.

const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const NAME = 'print/Soundline-A-Day-at-Soundline-12pp';

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const jobs = [
    { q: '', out: NAME + '.pdf', w: 8.5, h: 11 },
    { q: '?bleed=1', out: NAME + '-with-bleed.pdf', w: 8.75, h: 11.25 },
  ];
  for (const j of jobs) {
    const page = await browser.newPage({ viewport: { width: Math.round(j.w * 96), height: Math.round(j.h * 96) } });
    await page.goto('file://' + path.join(ROOT, 'print/day-at-soundline.html') + j.q, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const over = await page.evaluate(() => [...document.querySelectorAll('.page')]
      .map((el, i) => ({ page: i + 1, px: el.scrollHeight - el.clientHeight })).filter((x) => x.px > 2));
    if (over.length) { console.error(`Nothing written for ${j.out}: ` + over.map((o) => `page ${o.page} over by ${o.px}px`).join(', ')); process.exit(1); }
    await page.pdf({ path: path.join(ROOT, j.out), width: j.w + 'in', height: j.h + 'in', printBackground: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
    console.log('printed', j.out);
    await page.close();
  }
  await browser.close();
  console.log(execFileSync('python3', [path.join(ROOT, 'tools/impose.py'), path.join(ROOT, NAME + '.pdf'), path.join(ROOT, NAME + '-TABLOID-FOLD.pdf')]).toString().trim());
})();
