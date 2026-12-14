/**
 * Gera o calendário (schedule.json + CALENDARIO.md) a partir de lib/content.cjs.
 *
 *   node carousels/plan.cjs                     → de amanhã até 31/12/2027
 *   node carousels/plan.cjs 2027-01-01 2027-06-30
 *
 * Ritmo:
 *   Stories, todo dia às 07:00 (Brasília)
 *     seg dica de preço · ter recurso do app · qua story clássico
 *     qui dica de cliente · sex pergunta · sáb story clássico · dom frase
 *     Data comemorativa substitui o story do dia.
 *   Feed, terça e quinta às 18:30
 *     ter carrossel · qui post único (recurso do app ou dica, alternando)
 *     Data de profissão com `feed: true` sai no próprio dia e ocupa a vaga
 *     mais próxima da semana, para manter 2 posts por semana.
 *
 * O que já foi publicado fica em posted.json, então gerar de novo não repete post.
 */
const fs = require('fs');
const path = require('path');
const C = require('./lib/content.cjs');

const DIR = __dirname;

function todayBR() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}
function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const weekday = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay(); // 0 = domingo
const mondayOf = (iso) => addDays(iso, -((weekday(iso) + 6) % 7));
const pick = (arr, i) => arr[i % arr.length];

const WEEKDAY_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

function hashtags(i, extra = '') {
  return [extra, pick(C.HASHTAG_SETS, i), '#ultraorca'].filter(Boolean).join(' ');
}

function featureCaption(f, i) {
  return `${f.title}\n\nComo fazer no UltraOrça:\n${f.steps.map((s, n) => `${n + 1}. ${s}`).join('\n')}\n\n`
    + `Grátis: 5 orçamentos por mês, sem cartão. Link na bio.\n\n${hashtags(i)}`;
}
function tipCaption([headline, body], i) {
  return `${headline}\n\n${body}\n\n${pick(C.CTAS, i)}\n\n${hashtags(i)}`;
}
function dateCaption(d, i) {
  return `${d.title} Hoje é ${d.name}.\n\n${d.text}\n\nMarca aqui alguém da profissão 👇\n\n${hashtags(i, d.tags)}`;
}

function build(start, end) {
  const items = [];
  const n = { price: 0, client: 0, feature: 0, question: 0, quote: 0, classic: 0, carousel: 0, single: 0, feedFeature: 4, feedTip: 6 };
  const datesByMd = Object.fromEntries(C.DATES.map((d) => [d.md, d]));

  // Stories
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const wd = weekday(d);
    const special = datesByMd[d.slice(5)];
    let it;
    if (special) {
      it = { kind: 'template', template: 'date', title: special.name, data: { md: special.md, title: special.title, name: special.name, text: special.text, photo: special.photo } };
    } else if (wd === 1) {
      const i = n.price++;
      const [headline, body] = pick(C.TIPS_PRICE, i);
      const photo = i % 3 === 2 ? pick(['celular', 'ferramentas', 'obra'], Math.floor(i / 3)) : null;
      it = { kind: 'template', template: 'tip', title: headline, data: { tag: 'Dica de preço', headline, body, palette: pick(['navy', 'white', 'green'], i), photo } };
    } else if (wd === 2) {
      const f = pick(C.FEATURES, n.feature++);
      it = { kind: 'template', template: 'feature', title: f.title, data: f };
    } else if (wd === 4) {
      const i = n.client++;
      const [headline, body] = pick(C.TIPS_CLIENT, i);
      const photo = i % 3 === 1 ? pick(['obra', 'celular', 'ferramentas'], Math.floor(i / 3)) : null;
      it = { kind: 'template', template: 'tip', title: headline, data: { tag: 'Dica de cliente', headline, body, palette: pick(['white', 'navy', 'green'], i), photo } };
    } else if (wd === 5) {
      const i = n.question++;
      const [headline, options] = pick(C.QUESTIONS, i);
      it = { kind: 'template', template: 'question', title: headline, data: { headline, options, palette: pick(['sky', 'sand'], i) } };
    } else if (wd === 0) {
      const i = n.quote++;
      it = { kind: 'template', template: 'quote', title: pick(C.QUOTES, i), data: { text: pick(C.QUOTES, i), palette: pick(['navy', 'green', 'blue'], i) } };
    } else {
      const index = n.classic++ % C.CLASSIC_STORIES;
      it = { kind: 'classic', index, title: `Story clássico ${index + 1}` };
    }
    items.push({ id: `${d}-story`, date: d, slot: 'story', ...it });
  }

  // Feed, semana a semana
  for (let mon = mondayOf(start); mon <= end; mon = addDays(mon, 7)) {
    const week = Array.from({ length: 7 }, (_, k) => addDays(mon, k));
    const regular = [addDays(mon, 1), addDays(mon, 3)]; // terça, quinta
    const specials = week.filter((d) => datesByMd[d.slice(5)]?.feed);
    for (const s of specials) {
      if (!regular.length) break;
      let best = 0;
      regular.forEach((r, k) => {
        const dist = Math.abs(new Date(r) - new Date(s));
        const bestDist = Math.abs(new Date(regular[best]) - new Date(s));
        if (dist < bestDist || (dist === bestDist && r > regular[best])) best = k;
      });
      regular.splice(best, 1);
    }
    for (const s of specials) {
      if (s < start || s > end) continue;
      const d = datesByMd[s.slice(5)];
      const i = n.single++;
      items.push({ id: `${s}-feed`, date: s, slot: 'feed', kind: 'template', template: 'date', title: d.name,
        data: { md: d.md, title: d.title, name: d.name, text: d.text, photo: d.photo }, caption: dateCaption(d, i) });
    }
    for (const r of regular) {
      if (r < start || r > end) continue;
      if (weekday(r) === 2) {
        const c = pick(C.CAROUSELS, n.carousel++);
        const caption = c.caption.includes('#') ? c.caption : `${c.caption}\n\n${hashtags(n.carousel)}`;
        items.push({ id: `${r}-feed`, date: r, slot: 'feed', kind: 'carousel', carousel: c.id, title: c.title, caption });
      } else {
        const i = n.single++;
        if (i % 2 === 0) {
          const f = pick(C.FEATURES, n.feedFeature++);
          items.push({ id: `${r}-feed`, date: r, slot: 'feed', kind: 'template', template: 'feature', title: f.title, data: f, caption: featureCaption(f, i) });
        } else {
          const k = n.feedTip++;
          const tipPair = k % 2 === 0 ? pick(C.TIPS_PRICE, k >> 1) : pick(C.TIPS_CLIENT, k >> 1);
          const [headline, body] = tipPair;
          items.push({ id: `${r}-feed`, date: r, slot: 'feed', kind: 'template', template: 'tip', title: headline,
            data: { tag: k % 2 === 0 ? 'Dica de preço' : 'Dica de cliente', headline, body, palette: pick(['navy', 'white', 'green', 'navy'], k), photo: k % 3 === 0 ? pick(['ferramentas', 'celular', 'obra'], k) : null },
            caption: tipCaption(tipPair, i) });
        }
      }
    }
  }

  items.sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
  return items;
}

function writeCalendarMd(items, file) {
  const lines = ['# Calendário do Instagram — @ultraorcabr', '',
    'Gerado por `node carousels/plan.cjs`. Stories às 07:00 e feed às 18:30 (Brasília).', '',
    '| Data | Dia | Onde | Post |', '|---|---|---|---|'];
  for (const it of items) {
    const [y, m, d] = it.date.split('-');
    const where = it.slot === 'story' ? 'Story' : (it.kind === 'carousel' ? 'Feed (carrossel)' : 'Feed');
    lines.push(`| ${d}/${m}/${y} | ${WEEKDAY_PT[weekday(it.date)]} | ${where} | ${it.title.replace(/\|/g, '/')} |`);
  }
  fs.writeFileSync(file, lines.join('\n') + '\n');
}

if (require.main === module) {
  const start = process.argv[2] || addDays(todayBR(), 1);
  const end = process.argv[3] || '2027-12-31';
  const items = build(start, end);
  const schedule = {
    version: 2,
    instagram: '@ultraorcabr',
    timezone: 'America/Sao_Paulo',
    times: { story: '07:00', feed: '18:30' },
    generated_at: new Date().toISOString(),
    range: { start, end },
    items,
  };
  fs.writeFileSync(path.join(DIR, 'schedule.json'), JSON.stringify(schedule, null, 2) + '\n');
  writeCalendarMd(items, path.join(DIR, 'CALENDARIO.md'));
  const feed = items.filter((i) => i.slot === 'feed').length;
  console.log(`Calendário: ${start} a ${end} — ${items.length - feed} stories e ${feed} posts no feed.`);
}

module.exports = { build, todayBR, addDays };
