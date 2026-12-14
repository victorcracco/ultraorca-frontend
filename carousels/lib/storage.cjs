/**
 * Supabase Storage (bucket público "instagram"):
 *  - hospeda cada imagem só até o Instagram publicar (depois é apagada);
 *  - guarda _estado/publicados.json, a lista do que já foi publicado.
 * Guardar o estado aqui evita o robô fazer commit no seu repositório.
 */
const BUCKET = process.env.SUPABASE_BUCKET || 'instagram';

function headers(key, extra = {}) {
  return { Authorization: `Bearer ${key}`, apikey: key, ...extra };
}

async function ensureBucket(url, key) {
  const res = await fetch(`${url}/storage/v1/bucket/${BUCKET}`, { headers: headers(key) });
  if (res.ok) return;
  const create = await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers: headers(key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true, file_size_limit: 8 * 1024 * 1024, allowed_mime_types: ['image/jpeg', 'application/json'] }),
  });
  if (!create.ok && create.status !== 409) {
    throw new Error(`Não consegui criar o bucket "${BUCKET}" no Supabase (${create.status}): ${await create.text()}`);
  }
}

async function upload(url, key, name, buffer, contentType = 'image/jpeg') {
  const res = await fetch(`${url}/storage/v1/object/${BUCKET}/${name}`, {
    method: 'POST',
    headers: headers(key, { 'Content-Type': contentType, 'x-upsert': 'true', 'Cache-Control': 'no-cache' }),
    body: buffer,
  });
  if (!res.ok) throw new Error(`Upload no Supabase falhou (${res.status}): ${await res.text()}`);
  return `${url}/storage/v1/object/public/${BUCKET}/${name}`;
}

const STATE = '_estado/publicados.json';

async function loadState(url, key) {
  const res = await fetch(`${url}/storage/v1/object/authenticated/${BUCKET}/${STATE}`, { headers: headers(key) });
  if (res.status === 400 || res.status === 404) return {};
  if (!res.ok) throw new Error(`Não consegui ler ${STATE} no Supabase (${res.status})`);
  return res.json();
}

async function saveState(url, key, state) {
  await upload(url, key, STATE, Buffer.from(JSON.stringify(state, null, 2)), 'application/json');
}

async function remove(url, key, names) {
  if (!names.length) return;
  await fetch(`${url}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: headers(key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ prefixes: names }),
  }).catch(() => {});
}

module.exports = { ensureBucket, upload, remove, loadState, saveState, BUCKET };
