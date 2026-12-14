/**
 * Gera os 30 stories clássicos (slides/stories.html) em carousels/output/stories/.
 *   node carousels/screenshot-stories.cjs
 */
const fs = require('fs');
const path = require('path');
const { Renderer } = require('./lib/render.cjs');

(async () => {
  const r = await new Renderer().open();
  try {
    const out = path.join(__dirname, 'output', 'stories');
    fs.mkdirSync(out, { recursive: true });
    const imgs = await r.fromSlidesFile('stories.html');
    imgs.forEach((b, k) => fs.writeFileSync(path.join(out, `story-${String(k + 1).padStart(2, '0')}.jpg`), b));
    console.log(`${imgs.length} stories em carousels/output/stories/`);
  } finally {
    await r.close();
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
