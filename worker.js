import { handleMercadoPago } from './api/mercadopago.js';
import { handleVps } from './api/vps.js';
import { handleIA } from './api/ia.js';
import { handleCloud } from './api/cloud.js';
import { handleLoja } from './api/loja.js';
import { handleLaudoVisitaPublico } from './api/laudo-visita.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname.toLowerCase();

    // Blindagem: bloqueia acesso público a arquivos internos de build, código-fonte modular e configs
    if (
      p.startsWith('/src/') ||
      p.startsWith('/vps-fotos/') ||
      p.startsWith('/.wrangler') ||
      p.startsWith('/.git') ||
      p.startsWith('/.env') ||
      p.startsWith('/node_modules/') ||
      (p.startsWith('/api/') && p.endsWith('.js')) ||
      p === '/build.js' ||
      p === '/worker.js' ||
      p === '/wrangler.jsonc' ||
      p === '/wrangler.toml' ||
      p === '/package.json' ||
      p === '/package-lock.json' ||
      p === '/readme.md' ||
      p === '/.assetsignore'
    ) {
      return new Response('Not Found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }

    if (url.pathname.startsWith('/api/mp/')) {
      const mpRes = await handleMercadoPago(request, env, url);
      if (mpRes) return mpRes;
    }

    if (url.pathname.startsWith('/api/vps/')) {
      const vpsRes = await handleVps(request, env, url);
      if (vpsRes) return vpsRes;
    }

    if (url.pathname.startsWith('/api/ai/')) {
      const iaRes = await handleIA(request, env, url);
      if (iaRes) return iaRes;
    }

    if (url.pathname.startsWith('/api/cloud/')) {
      const cloudRes = await handleCloud(request, env, url);
      if (cloudRes) return cloudRes;
    }

    if (url.pathname.startsWith('/api/loja/')) {
      const lojaRes = await handleLoja(request, env, url);
      if (lojaRes) return lojaRes;
    }

    if (url.pathname.startsWith('/laudo-visita/')) {
      const lvRes = await handleLaudoVisitaPublico(request, env, url);
      if (lvRes) return lvRes;
    }

    // Link especial da Loja (/loja ou /?loja=1): entrega Open Graph exclusivo da Loja KLIMATEK p/ WhatsApp, Instagram e Facebook
    if (p === '/loja' || p === '/loja/' || (p === '/' && url.searchParams.get('loja') === '1')) {
      const idxUrl = new URL('/', url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(idxUrl.toString(), { method: 'GET', headers: request.headers }));
      let html = await assetRes.text();
      const lojaTitle = '🛒 Loja Oficial KLIMATEK — Ar-Condicionado Inverter, Piso Teto, Cassete e Multi Split';
      const lojaDesc = 'Confira nossa Loja Oficial KLIMATEK com aparelhos Inverter das melhores marcas, preços atualizados, opção de instalação profissional e garantia digital via QR Code!';
      const lojaUrl = 'https://klimatek.com.br/loja';
      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${lojaTitle}</title>`)
        .replace(/<meta property="og:url"[^>]*>/i, `<meta property="og:url" content="${lojaUrl}" />`)
        .replace(/<meta property="og:title"[^>]*>/i, `<meta property="og:title" content="${lojaTitle}" />`)
        .replace(/<meta property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${lojaDesc}" />`)
        .replace(/<meta name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${lojaTitle}" />`)
        .replace(/<meta name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${lojaDesc}" />`);
      return new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=UTF-8',
          'Cache-Control': 'public, max-age=120'
        }
      });
    }

    // Serve static assets for all other routes
    return env.ASSETS.fetch(request);
  }
};
