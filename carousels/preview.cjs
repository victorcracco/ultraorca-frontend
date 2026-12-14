/**
 * Gera as imagens dos próximos dias sem publicar nada, para conferir.
 *
 *   node carousels/preview.cjs                 → próximos 14 dias
 *   node carousels/preview.cjs 2027-01-01 30   → 30 dias a partir de 01/01/2027
 *
 * Saída: carousels/output/preview/ (abra o index.html no navegador).
 */
const fs = require('fs');
const path = require('path');
const { Renderer } = require('./lib/render.cjs');
const { todayBR, addDays } = require('./plan.cjs');

async function main() {
  const start = process.argv[2] || todayBR();
  const days = Number(process.argv[3] || 14);
  const end = addDays(start, days - 1);
  const { items } = JSON.parse(fs.readFileSync(path.join(__dirname, 'schedule.json'), 'utf8'));
  const chosen = items.filter((i) => i.date >= start && i.date <= end);
  const out = path.join(__dirname, 'output', 'preview');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const r = await new Renderer().open();
  const cards = [];
  try {
    for (const it of chosen) {
      const imgs = await r.item(it);
      const names = imgs.map((buf, k) => {
        const name = `${it.id}-${String(k + 1).padStart(2, '0')}.jpg`;
        fs.writeFileSync(path.join(out, name), buf);
        return name;
      });
      cards.push({ it, names });
      console.log(`✓ ${it.date} ${it.slot.padEnd(5)} ${it.title} (${imgs.length} ${imgs.length > 1 ? 'imagens' : 'imagem'})`);
    }
  } finally {
    await r.close();
  }
  r.warnings.forEach((w) => console.warn('⚠ ' + w));

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Prévia Instagram</title>
<style>body{font-family:system-ui,sans-serif;margin:24px;background:#f1f5f9}section{background:#fff;border-radius:12px;padding:16px;margin:0 0 16px}
.row{display:flex;gap:8px;overflow-x:auto}img{height:360px;border-radius:6px}pre{white-space:pre-wrap;font:14px/1.4 system-ui;color:#334155}</style>
${cards.map(({ it, names }) => `<section><h3>${it.date} · ${it.slot === 'story' ? 'Story 07:00' : 'Feed 18:30'} · ${esc(it.title)}</h3>
<div class="row">${names.map((n) => `<img src="${n}">`).join('')}</div>${it.caption ? `<pre>${esc(it.caption)}</pre>` : ''}</section>`).join('\n')}`);
  console.log(`\nPrévia em ${path.relative(process.cwd(), out)}/index.html`);
}

main().catch((e) => { console.error('❌', e.message); process.exit(1); });
