/**
 * Gera as imagens de todos os carrosséis em carousels/output/carrosseis/,
 * caso você queira postar algum na mão.   node carousels/screenshot.cjs
 */
const fs = require('fs');
const path = require('path');
const { Renderer } = require('./lib/render.cjs');

(async () => {
  const r = await new Renderer().open();
  try {
    const files = fs.readdirSync(path.join(__dirname, 'slides')).filter((f) => /^carousel\d+\.html$/.test(f));
    for (const f of files) {
      const out = path.join(__dirname, 'output', 'carrosseis', f.replace('.html', ''));
      fs.mkdirSync(out, { recursive: true });
      const imgs = await r.fromSlidesFile(f);
      imgs.forEach((b, k) => fs.writeFileSync(path.join(out, `slide-${String(k + 1).padStart(2, '0')}.jpg`), b));
      console.log(`${f}: ${imgs.length} slides`);
    }
  } finally {
    await r.close();
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
