export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Health / configuration status (never exposes secret)
    if (url.pathname === '/api/mp/status' && request.method === 'GET') {
      return Response.json(
        { configured: Boolean(env && env.MP_ACCESS_TOKEN) },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // Create Mercado Pago Checkout Pro preference with exact quote amount
    if (url.pathname === '/api/mp/checkout' && request.method === 'POST') {
      if (!env || !env.MP_ACCESS_TOKEN) {
        return Response.json(
          { ok: false, notConfigured: true, error: 'MP_ACCESS_TOKEN não configurado na Cloudflare.' },
          { status: 503 }
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
      }

      const refId = String(body.refId || 'KLIMATEK').slice(0, 64).trim();
      const osId = String(body.osId || '').slice(0, 64).trim();
      const cliente = String(body.cliente || 'Cliente').slice(0, 80).trim();
      const valor = Number(body.valor);
      const parcelas = Math.min(12, Math.max(1, parseInt(body.parcelas, 10) || 12));

      if (!Number.isFinite(valor) || valor <= 0 || valor > 500000) {
        return Response.json({ ok: false, error: 'Valor inválido para cobrança.' }, { status: 400 });
      }

      const origin = url.origin;
      const osQuery = osId ? `&os=${encodeURIComponent(osId)}` : '';
      const prefPayload = {
        items: [
          {
            id: refId,
            title: `KLIMATEK Climatização — ${refId}`,
            description: `Proposta / Serviço KLIMATEK (${cliente})`,
            quantity: 1,
            currency_id: 'BRL',
            unit_price: Number(valor.toFixed(2))
          }
        ],
        external_reference: osId || refId,
        payment_methods: {
          installments: parcelas
        },
        back_urls: {
          success: `${origin}/?mp_status=approved&ref=${encodeURIComponent(refId)}${osQuery}`,
          pending: `${origin}/?mp_status=pending&ref=${encodeURIComponent(refId)}${osQuery}`,
          failure: `${origin}/?mp_status=failure&ref=${encodeURIComponent(refId)}${osQuery}`
        },
        auto_return: 'approved',
        statement_descriptor: 'KLIMATEK HVAC'
      };

      try {
        const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${env.MP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(prefPayload)
        });

        const mpData = await mpRes.json();
        if (!mpRes.ok || !mpData.init_point) {
          console.error(JSON.stringify({ event: 'mp_checkout_error', status: mpRes.status, refId, message: mpData.message || 'unknown' }));
          return Response.json(
            { ok: false, error: mpData.message || 'Não foi possível criar o checkout no Mercado Pago.' },
            { status: 502 }
          );
        }

        console.log(JSON.stringify({ event: 'mp_checkout_created', refId, valor: Number(valor.toFixed(2)), prefId: mpData.id }));
        return Response.json({
          ok: true,
          id: mpData.id,
          init_point: mpData.init_point
        });
      } catch (err) {
        console.error(JSON.stringify({ event: 'mp_checkout_exception', refId, error: String(err) }));
        return Response.json({ ok: false, error: 'Falha de comunicação com o Mercado Pago.' }, { status: 502 });
      }
    }

    // ==================== HOSTINGER VPS 100 GB PROXY SEGURO ====================
    const VPS_ORIGIN = 'https://fotos.klimatek.com.br';

    if (url.pathname === '/api/vps/status' && request.method === 'GET') {
      let vpsHealth = null;
      try {
        const hr = await fetch(`${VPS_ORIGIN}/health`);
        if (hr.ok) vpsHealth = await hr.json();
      } catch {}
      return Response.json(
        { configured: Boolean(env && env.VPS_API_KEY), vpsOnline: Boolean(vpsHealth && vpsHealth.ok), health: vpsHealth },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (url.pathname === '/api/vps/upload-foto' && request.method === 'POST') {
      if (!env || !env.VPS_API_KEY) {
        return Response.json({ ok: false, notConfigured: true, error: 'VPS_API_KEY não configurada.' }, { status: 503 });
      }
      try {
        const bodyTxt = await request.text();
        const upRes = await fetch(`${VPS_ORIGIN}/api/upload-foto`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-KlimaTek-Key': env.VPS_API_KEY },
          body: bodyTxt
        });
        const upTxt = await upRes.text();
        return new Response(upTxt, {
          status: upRes.status,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      } catch (err) {
        return Response.json({ ok: false, error: 'Falha ao enviar foto para Hostinger VPS.' }, { status: 502 });
      }
    }

    if (url.pathname === '/api/vps/db' && (request.method === 'GET' || request.method === 'PUT')) {
      if (!env || !env.VPS_API_KEY) {
        return Response.json({ ok: false, notConfigured: true }, { status: 503 });
      }
      try {
        const init = {
          method: request.method,
          headers: { 'X-KlimaTek-Key': env.VPS_API_KEY }
        };
        if (request.method === 'PUT') {
          init.headers['Content-Type'] = 'application/json';
          init.body = await request.text();
        }
        const dbRes = await fetch(`${VPS_ORIGIN}/klimatek_cloud.json`, init);
        const dbTxt = await dbRes.text();
        return new Response(dbTxt, {
          status: dbRes.status,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      } catch {
        return Response.json({ ok: false, error: 'Falha ao acessar banco na Hostinger VPS.' }, { status: 502 });
      }
    }

    const vpsKeyMatch = url.pathname.match(/^\/api\/vps\/db\/([a-zA-Z0-9_-]+)$/);
    if (vpsKeyMatch && (request.method === 'GET' || request.method === 'PUT')) {
      if (!env || !env.VPS_API_KEY) {
        return Response.json({ ok: false, notConfigured: true }, { status: 503 });
      }
      const chave = vpsKeyMatch[1];
      try {
        const init = {
          method: request.method,
          headers: { 'X-KlimaTek-Key': env.VPS_API_KEY }
        };
        if (request.method === 'PUT') {
          init.headers['Content-Type'] = 'application/json';
          init.body = await request.text();
        }
        const dbRes = await fetch(`${VPS_ORIGIN}/klimatek_cloud/${chave}.json`, init);
        const dbTxt = await dbRes.text();
        return new Response(dbTxt, {
          status: dbRes.status,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      } catch {
        return Response.json({ ok: false, error: 'Falha ao salvar coleção na Hostinger VPS.' }, { status: 502 });
      }
    }

    // Serve static assets for all other routes
    return env.ASSETS.fetch(request);
  }
};
