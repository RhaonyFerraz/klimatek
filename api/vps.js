export async function handleVps(request, env, url) {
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

  return null;
}
