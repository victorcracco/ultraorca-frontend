/**
 * Transforma um item do calendário em imagens JPG (Buffer), usando o
 * Chromium do Playwright.
 *
 *  - template: página gerada por templates.cjs
 *  - carousel: todos os .slide de slides/carouselN.html
 *  - classic:  um .slide de slides/stories.html
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const { buildHtml, SIZES, font } = require('./templates.cjs');

const SLIDES_DIR = path.join(__dirname, '..', 'slides');

// Os arquivos antigos usavam a fonte do sistema (Segoe UI no Windows). No
// servidor do GitHub ela não existe, então forçamos a Inter que vai junto.
const FONT_OVERRIDE = `
@font-face{font-family:Inter;font-weight:400;src:url(${font('inter-latin-400-normal.woff2')})}
@font-face{font-family:Inter;font-weight:500;src:url(${font('inter-latin-500-normal.woff2')})}
@font-face{font-family:Inter;font-weight:600;src:url(${font('inter-latin-600-normal.woff2')})}
@font-face{font-family:Inter;font-weight:700;src:url(${font('inter-latin-700-normal.woff2')})}
@font-face{font-family:Inter;font-weight:800;src:url(${font('inter-latin-800-normal.woff2')})}
@font-face{font-family:Inter;font-weight:900;src:url(${font('inter-latin-900-normal.woff2')})}
body, body *{font-family:Inter,'Noto Color Emoji',sans-serif !important}
`;

class Renderer {
  async open() {
    const opts = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
    this.browser = await chromium.launch(opts);
    this.tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultraorca-ig-'));
    this.warnings = [];
    return this;
  }

  async close() {
    if (this.browser) await this.browser.close();
    if (this.tmp) fs.rmSync(this.tmp, { recursive: true, force: true });
  }

  async settle(page) {
    await page.evaluate(() => document.fonts.ready);
    // Espera as fotos carregarem (ou falharem) por até 20s.
    await page.waitForFunction(
      () => Array.from(document.images).every((i) => i.complete),
      null, { timeout: 20000 },
    ).catch(() => {});
  }

  async fromTemplate(format, template, data) {
    const [width, height] = SIZES[format];
    const file = path.join(this.tmp, `p${Date.now()}${Math.random().toString(36).slice(2)}.html`);
    fs.writeFileSync(file, buildHtml(format, template, data));
    const page = await this.browser.newPage({ viewport: { width, height } });
    try {
      await page.goto('file://' + file, { waitUntil: 'load', timeout: 30000 }).catch(() => {});
      await this.settle(page);
      const failed = await page.evaluate(() => document.body.dataset.photoFailed === '1'
        || Array.from(document.images).some((i) => i.naturalWidth === 0));
      if (failed) this.warnings.push(`Foto não carregou (${template}); usado o fundo padrão.`);
      return [await page.screenshot({ type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width, height } })];
    } finally {
      await page.close();
    }
  }

  async fromSlidesFile(fileName, pick = null) {
    const file = path.join(SLIDES_DIR, fileName);
    if (!fs.existsSync(file)) throw new Error(`Arquivo não encontrado: slides/${fileName}`);
    const page = await this.browser.newPage({ viewport: { width: 1200, height: 2100 } });
    try {
      await page.goto('file://' + file, { waitUntil: 'load', timeout: 30000 });
      await page.addStyleTag({ content: FONT_OVERRIDE });
      await this.settle(page);
      const slides = await page.$$('.slide');
      const chosen = pick === null ? slides : [slides[pick]];
      if (chosen.some((s) => !s)) throw new Error(`Slide ${pick + 1} não existe em ${fileName}`);
      const out = [];
      for (const s of chosen) out.push(await s.screenshot({ type: 'jpeg', quality: 92 }));
      return out;
    } finally {
      await page.close();
    }
  }

  /** Renderiza um item do schedule.json. Devolve uma lista de JPGs. */
  async item(item) {
    if (item.kind === 'carousel') {
      const imgs = await this.fromSlidesFile(`${item.carousel}.html`);
      return imgs.slice(0, 10); // o Instagram aceita no máximo 10
    }
    if (item.kind === 'classic') return this.fromSlidesFile('stories.html', item.index);
    const format = item.slot === 'story' ? 'story' : 'feed';
    return this.fromTemplate(format, item.template, item.data);
  }
}

module.exports = { Renderer };
