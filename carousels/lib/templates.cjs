/**
 * Templates HTML dos posts. Cada função devolve uma página inteira, que o
 * render.cjs fotografa em JPG. O visual segue os carrosséis e stories antigos
 * (azul-marinho, Inter bem pesada, uma cor de destaque por peça).
 *
 * Story: 1080×1920. O Instagram cobre ~250px em cima e embaixo com a
 * interface, então o texto importante fica no miolo.
 * Feed: 1080×1350 (4:5).
 */
const path = require('path');
const { pathToFileURL } = require('url');
const { PHOTOS } = require('./content.cjs');

const FONT_DIR = path.join(__dirname, '..', 'fonts');
const font = (file) => pathToFileURL(path.join(FONT_DIR, file)).href;

const SIZES = { story: [1080, 1920], feed: [1080, 1350] };

// Fundo, texto e destaque. Cada peça usa uma paleta só.
const PALETTES = {
  navy:  { bg: '#0f172a', fg: '#ffffff', sub: '#94a3b8', accent: '#22c55e', box: 'rgba(255,255,255,0.06)', tagBg: 'rgba(34,197,94,0.15)' },
  white: { bg: '#ffffff', fg: '#0f172a', sub: '#475569', accent: '#2563eb', box: '#eff6ff', tagBg: '#dbeafe' },
  blue:  { bg: 'linear-gradient(155deg,#1e3a8a 0%,#2563eb 62%,#1d4ed8 100%)', fg: '#ffffff', sub: '#dbeafe', accent: '#facc15', box: 'rgba(255,255,255,0.12)', tagBg: 'rgba(255,255,255,0.16)' },
  green: { bg: '#052e16', fg: '#ffffff', sub: '#86efac', accent: '#4ade80', box: 'rgba(255,255,255,0.06)', tagBg: 'rgba(74,222,128,0.15)' },
  sky:   { bg: '#eff6ff', fg: '#0f172a', sub: '#334155', accent: '#2563eb', box: '#ffffff', tagBg: '#dbeafe' },
  sand:  { bg: '#fefce8', fg: '#0f172a', sub: '#44403c', accent: '#ca8a04', box: '#ffffff', tagBg: '#fef08a' },
};

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function photoUrl(key) {
  const id = PHOTOS[key];
  if (!id) return null;
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1400`;
}

const LOGO = `<svg viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" d="M497.9 142.1l-46.1 46.1c-4.7 4.7-12.3 4.7-17 0l-111-111c-4.7-4.7-4.7-12.3 0-17l46.1-46.1c18.7-18.7 49.1-18.7 67.9 0l60.1 60.1c18.8 18.7 18.8 49.1 0 67.9zM284.2 99.8L21.6 362.4.4 483.9c-2.9 16.4 11.4 30.6 27.8 27.8l121.5-21.3 262.6-262.6c4.7-4.7 4.7-12.3 0-17l-111-111c-4.8-4.7-12.4-4.7-17.1 0zM124.1 339.9c-5.5-5.5-5.5-14.3 0-19.8l154-154c5.5-5.5 14.3-5.5 19.8 0s5.5 14.3 0 19.8l-154 154c-5.5 5.5-14.3 5.5-19.8 0z"/></svg>`;

function page(format, pal, inner, extraCss = '') {
  const [w, h] = SIZES[format];
  const story = format === 'story';
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:400;src:url(${font('inter-latin-400-normal.woff2')})}
@font-face{font-family:Inter;font-weight:500;src:url(${font('inter-latin-500-normal.woff2')})}
@font-face{font-family:Inter;font-weight:600;src:url(${font('inter-latin-600-normal.woff2')})}
@font-face{font-family:Inter;font-weight:700;src:url(${font('inter-latin-700-normal.woff2')})}
@font-face{font-family:Inter;font-weight:800;src:url(${font('inter-latin-800-normal.woff2')})}
@font-face{font-family:Inter;font-weight:900;src:url(${font('inter-latin-900-normal.woff2')})}
@font-face{font-family:'Barlow Condensed';font-weight:800;src:url(${font('barlow-condensed-latin-800-normal.woff2')})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${w}px;height:${h}px;background:#000}
.c{width:${w}px;height:${h}px;position:relative;overflow:hidden;background:${pal.bg};color:${pal.fg};
  font-family:Inter,'Noto Color Emoji',sans-serif;display:flex;flex-direction:column;
  padding:${story ? '220px 90px 230px' : '84px 84px 72px'}}
.tag{display:inline-flex;align-self:flex-start;padding:${story ? '14px 30px' : '12px 26px'};border-radius:999px;background:${pal.tagBg};
  color:${pal.accent};font-weight:700;font-size:${story ? 30 : 26}px;letter-spacing:.5px}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center;gap:${story ? 44 : 34}px}
.h{font-weight:900;letter-spacing:-2px;line-height:1.06;font-size:${story ? 96 : 80}px}
.sub{font-weight:500;color:${pal.sub};line-height:1.45;font-size:${story ? 40 : 34}px}
.box{background:${pal.box};border-left:8px solid ${pal.accent};border-radius:18px;padding:${story ? '36px 40px' : '30px 34px'};
  font-size:${story ? 40 : 34}px;line-height:1.45;font-weight:500;color:${pal.sub}}
.foot{display:flex;align-items:center;justify-content:space-between;font-size:${story ? 30 : 26}px;font-weight:700}
.brand{display:flex;align-items:center;gap:16px}
.mark{width:${story ? 64 : 56}px;height:${story ? 64 : 56}px;border-radius:16px;background:#2563eb;color:#fff;display:grid;place-items:center}
.mark svg{width:56%;height:56%}
.site{opacity:.6;font-weight:600}
${extraCss}
</style></head><body><div class="c">${inner}</div></body></html>`;
}

function footer() {
  return `<div class="foot"><div class="brand"><div class="mark">${LOGO}</div>@ultraorcabr</div><div class="site">ultraorca.com.br</div></div>`;
}

// Foto no topo, esmaecendo para a cor de fundo. Se a foto não carregar,
// o <img> some (onerror) e fica o quadriculado de planta baixa por baixo.
function photoBlock(key, pal, heightPct) {
  const url = photoUrl(key);
  if (!url) return '';
  return `<div class="ph" style="height:${heightPct}%">
  <div class="grid"></div>
  <img src="${url}" alt="" onerror="this.remove();document.body.dataset.photoFailed='1'">
  <div class="fade" style="background:linear-gradient(180deg,rgba(15,23,42,0.05) 0%,rgba(15,23,42,0.15) 45%,${pal.bg.startsWith('#') ? pal.bg : '#0f172a'} 100%)"></div>
</div>`;
}
const PHOTO_CSS = `
.ph{position:absolute;left:0;top:0;width:100%;overflow:hidden}
.ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ph .grid{position:absolute;inset:0;background-color:#1e3a8a;
  background-image:linear-gradient(rgba(255,255,255,.08) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.08) 2px,transparent 2px);
  background-size:60px 60px}
.ph .fade{position:absolute;inset:0}
.c>*{position:relative}
.c>.ph{position:absolute}
`;

// ── Dica (segunda e quinta) ───────────────────────────────────────────────
function tip(format, { tag, headline, body, palette = 'navy', photo = null }) {
  const pal = PALETTES[photo ? 'navy' : palette];
  const story = format === 'story';
  const inner = `
${photo ? photoBlock(photo, pal, story ? 50 : 52) : ''}
<div class="tag">${esc(tag)}</div>
<div class="mid" style="${photo ? `justify-content:flex-end;padding-bottom:${story ? 40 : 20}px` : ''}">
  <div class="h">${esc(headline)}</div>
  <div class="box">${esc(body)}</div>
</div>
${footer()}`;
  return page(format, pal, inner, PHOTO_CSS);
}

// ── Recurso do app (terça) ────────────────────────────────────────────────
function feature(format, { title, steps }) {
  const pal = PALETTES.blue;
  const story = format === 'story';
  const css = `
.steps{display:flex;flex-direction:column;gap:${story ? 22 : 18}px}
.step{background:#fff;color:#0f172a;border-radius:22px;padding:${story ? '30px 34px' : '24px 28px'};display:flex;gap:26px;align-items:center;
  font-size:${story ? 40 : 34}px;font-weight:700;line-height:1.25}
.num{flex:none;width:${story ? 68 : 58}px;height:${story ? 68 : 58}px;border-radius:50%;background:#2563eb;color:#fff;display:grid;place-items:center;font-weight:900}
.free{font-size:${story ? 34 : 28}px;font-weight:600;color:#dbeafe}
.free b{color:#facc15}`;
  const inner = `
<div class="tag">No UltraOrça</div>
<div class="mid">
  <div class="h">${esc(title)}</div>
  <div class="steps">${steps.map((s, i) => `<div class="step"><div class="num">${i + 1}</div><div>${esc(s)}</div></div>`).join('')}</div>
  <div class="free"><b>Grátis:</b> 5 orçamentos por mês, sem cartão.</div>
</div>
${footer()}`;
  return page(format, pal, inner, css);
}

// ── Pergunta (sexta) ──────────────────────────────────────────────────────
function question(format, { headline, options, palette = 'sky' }) {
  const pal = PALETTES[palette];
  const css = `
.opts{display:flex;flex-direction:column;gap:20px}
.opt{display:flex;gap:24px;align-items:center;background:#fff;border:3px solid ${pal.accent}22;border-radius:22px;padding:28px 32px;font-size:42px;font-weight:700;color:#0f172a}
.opt .l{flex:none;width:66px;height:66px;border-radius:50%;background:${pal.accent};color:#fff;display:grid;place-items:center;font-weight:900}
.ask{font-size:36px;font-weight:600;color:${pal.sub}}`;
  const inner = `
<div class="tag">Responde no direct</div>
<div class="mid">
  <div class="h">${esc(headline)}</div>
  <div class="opts">${options.map((o, i) => `<div class="opt"><div class="l">${'ABCD'[i]}</div><div>${esc(o)}</div></div>`).join('')}</div>
  <div class="ask">Manda a letra aqui no direct 👇</div>
</div>
${footer()}`;
  return page(format, pal, inner, css);
}

// ── Frase (domingo) ───────────────────────────────────────────────────────
function quote(format, { text, palette = 'navy' }) {
  const pal = PALETTES[palette];
  const css = `
.q{font-family:'Barlow Condensed',Inter,sans-serif;font-weight:800;font-size:300px;line-height:.6;color:${pal.accent};height:140px}
.h{font-size:92px}
.sun{font-size:36px;font-weight:600;color:${pal.sub}}`;
  const inner = `
<div class="tag">Pra pensar</div>
<div class="mid">
  <div class="q">“</div>
  <div class="h">${esc(text)}</div>
  <div class="sun">Bom domingo e boa semana!</div>
</div>
${footer()}`;
  return page(format, pal, inner, css);
}

// ── Data comemorativa ─────────────────────────────────────────────────────
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function dateCard(format, { md, title, name, text, photo }) {
  const pal = PALETTES.navy;
  const story = format === 'story';
  const [m, d] = md.split('-').map(Number);
  const css = `
.tape{position:absolute;left:0;right:0;height:${story ? 40 : 34}px;
  background:repeating-linear-gradient(-45deg,#facc15 0 34px,#0f172a 34px 68px)}
.day{font-family:'Barlow Condensed',Inter,sans-serif;font-weight:800;color:#facc15;line-height:.95;white-space:nowrap;
  font-size:${story ? 128 : 112}px}
.day small{display:block;margin-top:${story ? 18 : 14}px;font-family:Inter,sans-serif;font-size:${story ? 38 : 32}px;font-weight:700;color:#fff;white-space:normal;line-height:1.3}
.h{font-size:${story ? 88 : 72}px}`;
  const inner = `
${photo ? photoBlock(photo, pal, story ? 52 : 50) : `<div class="ph" style="height:100%"><div class="grid" style="opacity:.55"></div></div>`}
<div class="tape" style="top:${story ? 150 : 0}px"></div>
<div class="mid" style="justify-content:flex-end">
  <div class="day">${d} de ${MONTHS[m - 1]}<small>${esc(name)}</small></div>
  <div class="h">${esc(title)}</div>
  <div class="sub" style="color:#cbd5e1">${esc(text)}</div>
</div>
${footer()}`;
  return page(format, pal, inner, PHOTO_CSS + css);
}

const TEMPLATES = { tip, feature, question, quote, date: dateCard };

function buildHtml(format, template, data) {
  const fn = TEMPLATES[template];
  if (!fn) throw new Error(`Template desconhecido: ${template}`);
  return fn(format, data);
}

module.exports = { buildHtml, SIZES, photoUrl, FONT_DIR, font };
