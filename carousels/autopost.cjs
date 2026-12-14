/**
 * UltraOrça — publicação automática no Instagram (@ultraorcabr)
 *
 *   node carousels/autopost.cjs --slot story            → publica o story de hoje
 *   node carousels/autopost.cjs --slot feed             → publica o post de hoje no feed
 *   node carousels/autopost.cjs --slot feed --date 2027-01-05 --dry-run
 *        → só gera as imagens em carousels/output/, não publica nada
 *
 * Variáveis (GitHub Secrets, ou carousels/.env para rodar no PC):
 *   IG_USER_ID, META_ACCESS_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_KEY
 *
 * O que já foi publicado fica no Supabase Storage (instagram/_estado/publicados.json),
 * então o mesmo post nunca sai duas vezes.
 */
const fs = require('fs');
const path = require('path');
const { Renderer } = require('./lib/render.cjs');
const { Instagram } = require('./lib/instagram.cjs');
const storage = require('./lib/storage.cjs');
const { todayBR } = require('./plan.cjs');

const DIR = __dirname;

function loadEnvFile() {
  const file = path.join(DIR, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

function args() {
  const a = process.argv.slice(2);
  const get = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  return { slot: get('--slot'), date: get('--date') || todayBR(), dryRun: a.includes('--dry-run') };
}

function need(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Falta a variável ${name}. Veja carousels/SETUP.md.`);
  return v;
}

async function main() {
  loadEnvFile();
  const { slot, date, dryRun } = args();
  if (!['story', 'feed'].includes(slot)) throw new Error('Use --slot story ou --slot feed');

  const { items } = JSON.parse(fs.readFileSync(path.join(DIR, 'schedule.json'), 'utf8'));
  const item = items.find((i) => i.date === date && i.slot === slot);
  if (!item) { console.log(`Nada agendado para ${date} (${slot}).`); return; }

  let supaUrl; let supaKey; let ig; let posted = {};
  if (!dryRun) {
    supaUrl = need('SUPABASE_URL').replace(/\/$/, '');
    supaKey = need('SUPABASE_SERVICE_KEY');
    ig = new Instagram(need('IG_USER_ID'), need('META_ACCESS_TOKEN'));
    await storage.ensureBucket(supaUrl, supaKey);
    posted = await storage.loadState(supaUrl, supaKey);
    if (posted[item.id]) { console.log(`Já publicado: ${item.id} → ${posted[item.id].permalink || posted[item.id].media_id}`); return; }
  }

  console.log(`📅 ${date} · ${slot} · ${item.title}`);
  const renderer = await new Renderer().open();
  let images;
  try {
    images = await renderer.item(item);
  } finally {
    await renderer.close();
  }
  renderer.warnings.forEach((w) => console.warn('⚠ ' + w));
  console.log(`🖼  ${images.length} imagem(ns) gerada(s)`);

  const outDir = path.join(DIR, 'output', item.id);
  fs.mkdirSync(outDir, { recursive: true });
  images.forEach((b, k) => fs.writeFileSync(path.join(outDir, `${String(k + 1).padStart(2, '0')}.jpg`), b));
  if (item.caption) fs.writeFileSync(path.join(outDir, 'legenda.txt'), item.caption);

  if (dryRun) { console.log(`🧪 Teste: nada publicado. Imagens em carousels/output/${item.id}/`); return; }

  const names = [];
  const urls = [];
  for (let k = 0; k < images.length; k++) {
    const name = `${item.id}-${Date.now()}-${k + 1}.jpg`;
    urls.push(await storage.upload(supaUrl, supaKey, name, images[k]));
    names.push(name);
  }
  console.log('⬆  Imagens no ar (Supabase Storage)');

  let mediaId;
  try {
    if (slot === 'story') mediaId = await ig.story(urls[0]);
    else if (urls.length > 1) mediaId = await ig.carousel(urls, item.caption);
    else mediaId = await ig.image(urls[0], item.caption);
  } finally {
    await storage.remove(supaUrl, supaKey, names);
  }

  const permalink = await ig.permalink(mediaId);
  posted[item.id] = { media_id: mediaId, permalink, at: new Date().toISOString() };
  await storage.saveState(supaUrl, supaKey, posted);
  console.log(`✅ Publicado: ${permalink || mediaId}`);
}

main().catch((e) => { console.error('❌ ' + e.message); process.exit(1); });
