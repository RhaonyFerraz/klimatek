import { handleMercadoPago } from './api/mercadopago.js';
import { handleVps } from './api/vps.js';
import { handleIA } from './api/ia.js';
import { handleCloud } from './api/cloud.js';
import { handleLoja } from './api/loja.js';
import { handleLaudoVisitaPublico } from './api/laudo-visita.js';
import { handleSeoCidades } from './api/seo-cidades.js';
import { handleEmailGmail } from './api/email-gmail.js';
import { handleTrello } from './api/trello.js';
import { handleGDrive } from './api/gdrive.js';
import { handleGCal } from './api/gcal.js';
import { handleWhatsAppEvo } from './api/whatsapp-evo.js';
import { handlePipelineWebhook } from './api/pipeline-webhook.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname.toLowerCase();
    const host = url.hostname.toLowerCase();

    // Redirecionamento 301 permanente para o domínio oficial https://www.grupoamplix.com.br
    // Mantém /api/* funcionando em ambos os domínios para não quebrar webhooks ou sessões ativas
    if (
      (host === 'klimatek.com.br' || host === 'www.klimatek.com.br' || host === 'grupoamplix.com.br') &&
      !p.startsWith('/api/') &&
      (request.method === 'GET' || request.method === 'HEAD')
    ) {
      return Response.redirect(`https://www.grupoamplix.com.br${url.pathname}${url.search}`, 301);
    }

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

    if (url.pathname.startsWith('/api/email/')) {
      const emailRes = await handleEmailGmail(request, env, url);
      if (emailRes) return emailRes;
    }

    if (url.pathname.startsWith('/api/trello/')) {
      const trelloRes = await handleTrello(request, env, url);
      if (trelloRes) return trelloRes;
    }

    if (url.pathname.startsWith('/api/gdrive/')) {
      const gdriveRes = await handleGDrive(request, env, url);
      if (gdriveRes) return gdriveRes;
    }

    if (url.pathname.startsWith('/api/gcal/')) {
      const gcalRes = await handleGCal(request, env, url);
      if (gcalRes) return gcalRes;
    }

    if (url.pathname.startsWith('/api/wpp/')) {
      const wppRes = await handleWhatsAppEvo(request, env, url);
      if (wppRes) return wppRes;
    }

    if (url.pathname.startsWith('/api/pipeline/')) {
      const pipeRes = await handlePipelineWebhook(request, env, url);
      if (pipeRes) return pipeRes;
    }

    if (url.pathname.startsWith('/api/loja/')) {
      const lojaRes = await handleLoja(request, env, url);
      if (lojaRes) return lojaRes;
    }

    if (url.pathname.startsWith('/laudo-visita/')) {
      const lvRes = await handleLaudoVisitaPublico(request, env, url);
      if (lvRes) return lvRes;
    }

    if (p === '/sitemap.xml' || p.startsWith('/ar-condicionado/')) {
      const seoRes = await handleSeoCidades(request, env, url);
      if (seoRes) return seoRes;
    }

    // Link especial de Cursos AMPLIX Academy (/cursos): entrega Open Graph exclusivo p/ WhatsApp, Instagram e Facebook
    if (p === '/cursos' || p === '/cursos/' || (p === '/' && url.searchParams.get('cursos') === '1')) {
      const idxUrl = new URL('/', url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(idxUrl.toString(), { method: 'GET', headers: request.headers }));
      let html = await assetRes.text();
      const curTitle = '🎓 AMPLIX Academy — Cursos de Climatização para Iniciantes e Avançados';
      const curDesc = 'Aprenda na prática do zero ao avançado! Instalação Split, Inverter, VRF, Eletrônica, Laudos Técnicos e PMOC com Certificado AMPLIX.';
      const curUrl = 'https://www.grupoamplix.com.br/cursos';
      const curImg = 'https://www.grupoamplix.com.br/imgamplix/og-cursos-amplix.jpg';
      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${curTitle}</title>`)
        .replace(/<meta property="og:url"[^>]*>/i, `<meta property="og:url" content="${curUrl}" />`)
        .replace(/<meta property="og:title"[^>]*>/i, `<meta property="og:title" content="${curTitle}" />`)
        .replace(/<meta property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${curDesc}" />`)
        .replace(/<meta property="og:image"[^>]*>/i, `<meta property="og:image" content="${curImg}" />`)
        .replace(/<meta property="og:image:secure_url"[^>]*>/i, `<meta property="og:image:secure_url" content="${curImg}" />`)
        .replace(/<meta name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${curTitle}" />`)
        .replace(/<meta name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${curDesc}" />`)
        .replace(/<meta name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${curImg}" />`);
      return new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=UTF-8',
          'Cache-Control': 'public, max-age=120'
        }
      });
    }

    // Link especial de Franquias AMPLIX (/franquias): entrega Open Graph exclusivo p/ WhatsApp, Instagram, LinkedIn e Ads
    if (p === '/franquias' || p === '/franquias/' || (p === '/' && url.searchParams.get('franquias') === '1')) {
      const idxUrl = new URL('/', url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(idxUrl.toString(), { method: 'GET', headers: request.headers }));
      let html = await assetRes.text();
      const frqTitle = '🌎 Seja um Franqueado AMPLIX — Expansão de Norte a Sul do Brasil';
      const frqDesc = 'Leve uma Franquia AMPLIX para a sua cidade! Modelo chave na mão com ERP próprio, IA, Loja Inverter, Locação de Máquinas e Contratos PMOC com Monitoramento 24/7.';
      const frqUrl = 'https://www.grupoamplix.com.br/franquias';
      const frqImg = 'https://www.grupoamplix.com.br/imgamplix/og-franquias-amplix.jpg';
      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${frqTitle}</title>`)
        .replace(/<meta property="og:url"[^>]*>/i, `<meta property="og:url" content="${frqUrl}" />`)
        .replace(/<meta property="og:title"[^>]*>/i, `<meta property="og:title" content="${frqTitle}" />`)
        .replace(/<meta property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${frqDesc}" />`)
        .replace(/<meta property="og:image"[^>]*>/i, `<meta property="og:image" content="${frqImg}" />`)
        .replace(/<meta property="og:image:secure_url"[^>]*>/i, `<meta property="og:image:secure_url" content="${frqImg}" />`)
        .replace(/<meta name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${frqTitle}" />`)
        .replace(/<meta name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${frqDesc}" />`)
        .replace(/<meta name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${frqImg}" />`);
      return new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=UTF-8',
          'Cache-Control': 'public, max-age=120'
        }
      });
    }

    // Link especial de Locação AMPLIX (/locacao): entrega Open Graph exclusivo p/ WhatsApp, Instagram e Facebook
    if (p === '/locacao' || p === '/locacao/' || (p === '/' && url.searchParams.get('locacao') === '1')) {
      const idxUrl = new URL('/', url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(idxUrl.toString(), { method: 'GET', headers: request.headers }));
      let html = await assetRes.text();
      const locTitle = '❄️ AMPLIX Locação — Aluguel de Todos os Tipos de Máquinas de Climatização';
      const locDesc = 'Climatização por Assinatura Corporativa, Eventos e Indústrias. Split Inverter, Piso-Teto, Cassete, VRF e Climatizadores Industriais com manutenção, PMOC e troca rápida inclusos!';
      const locUrl = 'https://www.grupoamplix.com.br/locacao';
      const locImg = 'https://www.grupoamplix.com.br/imgamplix/og-locacao-amplix.jpg';
      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${locTitle}</title>`)
        .replace(/<meta property="og:url"[^>]*>/i, `<meta property="og:url" content="${locUrl}" />`)
        .replace(/<meta property="og:title"[^>]*>/i, `<meta property="og:title" content="${locTitle}" />`)
        .replace(/<meta property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${locDesc}" />`)
        .replace(/<meta property="og:image"[^>]*>/i, `<meta property="og:image" content="${locImg}" />`)
        .replace(/<meta property="og:image:secure_url"[^>]*>/i, `<meta property="og:image:secure_url" content="${locImg}" />`)
        .replace(/<meta name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${locTitle}" />`)
        .replace(/<meta name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${locDesc}" />`)
        .replace(/<meta name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${locImg}" />`);
      return new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=UTF-8',
          'Cache-Control': 'public, max-age=120'
        }
      });
    }

    // Link especial da Loja (/loja ou /?loja=1): entrega Open Graph exclusivo da Loja AMPLIX p/ WhatsApp, Instagram e Facebook
    if (p === '/loja' || p === '/loja/' || (p === '/' && url.searchParams.get('loja') === '1')) {
      const idxUrl = new URL('/', url.origin);
      const assetRes = await env.ASSETS.fetch(new Request(idxUrl.toString(), { method: 'GET', headers: request.headers }));
      let html = await assetRes.text();
      const lojaTitle = '🛒 Loja Oficial AMPLIX — Ar-Condicionado Inverter, Piso Teto, Cassete e Multi Split';
      const lojaDesc = 'Confira nossa Loja Oficial AMPLIX com aparelhos Inverter das melhores marcas, preços atualizados, opção de instalação profissional e garantia digital via QR Code!';
      const lojaUrl = 'https://www.grupoamplix.com.br/loja';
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
