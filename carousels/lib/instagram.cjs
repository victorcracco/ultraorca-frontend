/**
 * Publicação pela Instagram Graph API (Content Publishing).
 * Fluxo: cria o container da mídia → espera ficar FINISHED → publica.
 * Stories: media_type=STORIES (só conta Business/Empresa).
 * Carrossel: um container por imagem (is_carousel_item) + container CAROUSEL.
 */
const HOST = process.env.GRAPH_HOST || 'graph.facebook.com';
const VERSION = process.env.GRAPH_VERSION || 'v25.0';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class Instagram {
  constructor(userId, token) {
    this.userId = userId;
    this.token = token;
  }

  async call(method, pathPart, params = {}) {
    const url = new URL(`https://${HOST}/${VERSION}/${pathPart}`);
    const body = new URLSearchParams({ ...params, access_token: this.token });
    let res;
    if (method === 'GET') {
      body.forEach((v, k) => url.searchParams.set(k, v));
      res = await fetch(url);
    } else {
      res = await fetch(url, { method, body });
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      const e = json.error || {};
      const hint = e.code === 190 ? ' (token expirado ou inválido: gere outro e atualize o segredo META_ACCESS_TOKEN)' : '';
      throw new Error(`Instagram ${pathPart}: ${e.message || res.status}${hint}`);
    }
    return json;
  }

  async waitReady(containerId) {
    for (let i = 0; i < 30; i++) {
      const { status_code: status } = await this.call('GET', containerId, { fields: 'status_code' });
      if (status === 'FINISHED') return;
      if (status === 'ERROR' || status === 'EXPIRED') throw new Error(`Container ${containerId} ficou ${status}`);
      await sleep(4000);
    }
    throw new Error(`Container ${containerId} não ficou pronto em 2 minutos`);
  }

  async publish(containerId) {
    await this.waitReady(containerId);
    const { id } = await this.call('POST', `${this.userId}/media_publish`, { creation_id: containerId });
    return id;
  }

  async story(imageUrl) {
    const { id } = await this.call('POST', `${this.userId}/media`, { media_type: 'STORIES', image_url: imageUrl });
    return this.publish(id);
  }

  async image(imageUrl, caption) {
    const { id } = await this.call('POST', `${this.userId}/media`, { image_url: imageUrl, caption });
    return this.publish(id);
  }

  async carousel(imageUrls, caption) {
    const children = [];
    for (const image_url of imageUrls) {
      const { id } = await this.call('POST', `${this.userId}/media`, { image_url, is_carousel_item: 'true' });
      children.push(id);
    }
    for (const c of children) await this.waitReady(c);
    const { id } = await this.call('POST', `${this.userId}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption });
    return this.publish(id);
  }

  async permalink(mediaId) {
    try {
      const { permalink } = await this.call('GET', mediaId, { fields: 'permalink' });
      return permalink;
    } catch {
      return null;
    }
  }
}

module.exports = { Instagram };
