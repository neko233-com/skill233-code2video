import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const origin = 'https://scene.invalid',
  root = fs.realpathSync('.');
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.C2V_BROWSER || undefined,
  args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
});
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.on('pageerror', (e) => console.error(e));
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels'))
      console.error(m.text());
  });
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset=utf-8><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><body></body>',
      });
    try {
      const pathname = decodeURIComponent(url.pathname);
      const bases = [root];
      // node_modules may be a junction/symlink pointing outside the project root
      if (pathname.startsWith('/node_modules/')) {
        try {
          bases.push(fs.realpathSync(path.resolve(root, 'node_modules')));
        } catch {}
      }
      for (const base of bases) {
        try {
          const rel0 =
            pathname.startsWith('/node_modules/') && base !== root
              ? pathname.slice('/node_modules'.length)
              : pathname;
          const file = fs.realpathSync(path.resolve(base, '.' + rel0));
          const rel = path.relative(base, file);
          if (!rel.startsWith('..') && !path.isAbsolute(rel) && fs.statSync(file).isFile())
            return route.fulfill({ path: file });
        } catch {}
      }
      return route.fulfill({ status: 404, body: 'Missing local asset' });
    } catch {
      return route.fulfill({ status: 404, body: 'Missing local asset' });
    }
  });
  await page.goto(origin + '/');
  await page.evaluate(async (cfg) => {
    const mod = await import('./' + cfg.scene);
    const { width: W, height: H, scale, frames, fps, samples, shutter } = cfg;
    const w = Math.max(1, Math.round(W * scale)),
      h = Math.max(1, Math.round(H * scale));
    const canvas = (x, y) => Object.assign(document.createElement('canvas'), { width: x, height: y });
    const layer = canvas(w, h),
      mix = canvas(W, H),
      ctx = layer.getContext('2d', { alpha: true }),
      result = mix.getContext('2d', { alpha: true });
    if (!ctx || !result) throw Error('Canvas allocation failed');
    result.imageSmoothingQuality = 'high';
    const frame = await mod.create({ ...cfg, w, h, canvas, ctx });
    await document.fonts.ready;
    window.paint = async (i) => {
      result.clearRect(0, 0, W, H);
      for (let j = 0; j < samples; j++) {
        const t = Math.max(0, (i + shutter * ((j + 0.5) / samples - 0.5)) / fps);
        ctx.reset();
        await frame({ i, t, p: t / cfg.seconds, dt: 1 / fps, subsample: j });
        result.globalCompositeOperation = cfg.alpha && samples > 1 ? 'lighter' : 'source-over';
        result.globalAlpha = cfg.alpha ? 1 / samples : 1 / (j + 1);
        result.drawImage(layer, 0, 0, W, H);
      }
      const data = mix.toDataURL(
        cfg.quality === 'draft' && cfg.still == null ? 'image/jpeg' : 'image/png',
        0.96,
      );
      if (data.length < 50) throw Error('Canvas limit exceeded. Reduce resolution or scale.');
      return data.slice(data.indexOf(',') + 1);
    };
  }, cfg);
  const snap = async (i) => Buffer.from(await page.evaluate((i) => window.paint(i), i), 'base64');
  if (cfg.still != null) fs.writeFileSync(process.argv[3], await snap(cfg.still));
  else
    for (let i = 0; i < cfg.frames; i++) {
      if (!process.stdout.write(await snap(i))) await once(process.stdout, 'drain');
      if ((i + 1) % Math.max(1, Math.ceil(cfg.frames / 10)) === 0)
        console.error(i + 1 + '/' + cfg.frames);
    }
} finally {
  await browser.close();
}
