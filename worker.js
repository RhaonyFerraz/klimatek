import { handleMercadoPago } from './api/mercadopago.js';
import { handleVps } from './api/vps.js';
import { handleIA } from './api/ia.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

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

    // Serve static assets for all other routes
    return env.ASSETS.fetch(request);
  }
};
