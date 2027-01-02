// =========================================================================
// AMPLIX — Integração WhatsApp Oficial via Evolution API v2 (/api/wpp/*)
// 1 servidor Evolution API na VPS Hostinger atende Matriz + todas as Filiais
// com 1 instância isolada (QR Code próprio) por unidade!
// =========================================================================
import { verifyToken, sanitizeUnidadeId, scopedPath, fbFetch } from './cloud.js';

function normalizarNumeroWpp(raw) {
  const s = String(raw || '').trim();
  if (s.includes('@')) return s.split('@')[0].replace(/\D/g, '');
  let d = s.replace(/\D/g, '');
  if (!d) return '';
  if (d.length >= 10 && d.length <= 11 && !d.startsWith('55')) d = '55' + d;
  return d;
}

function gerarNomeInstancia(unidadeId) {
  return 'amplix_' + String(unidadeId || 'matriz').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32);
}

async function obterCredenciaisEvo(env, unidadeId) {
  const [rGlobal, rUnid] = await Promise.all([
    fbFetch(env, 'amplix_wpp_evo_server', 'GET'),
    fbFetch(env, scopedPath(unidadeId, 'amplix_wpp_evo_cfg'), 'GET')
  ]);
  const g = (rGlobal.ok && rGlobal.data && typeof rGlobal.data === 'object') ? rGlobal.data : {};
  const u = (rUnid.ok && rUnid.data && typeof rUnid.data === 'object') ? rUnid.data : {};
  const serverUrl = String(u.serverUrl || g.serverUrl || '').trim().replace(/\/+$/, '');
  const apiKey = String(u.apiKey || g.apiKey || '').trim();
  const instanceName = String(u.instanceName || gerarNomeInstancia(unidadeId)).trim();
  return { serverUrl, apiKey, instanceName, hasGlobal: Boolean(g.serverUrl && g.apiKey) };
}

async function evoFetch(creds, endpoint, method = 'GET', bodyObj = undefined) {
  if (!creds.serverUrl || !creds.apiKey) {
    return { ok: false, notConfigured: true, error: 'Servidor Evolution API ainda não configurado pela Matriz.' };
  }
  const url = `${creds.serverUrl}${endpoint}`;
  const init = {
    method,
    headers: {
      apikey: creds.apiKey,
      Accept: 'application/json'
    }
  };
  if (bodyObj !== undefined && method !== 'GET') {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(bodyObj);
  }
  try {
    const res = await fetch(url, init);
    const txt = await res.text();
    let data = null;
    try { data = JSON.parse(txt); } catch { data = txt; }
    if (!res.ok) {
      const msg = (data && typeof data === 'object' && (data.message || data.error || data.response?.message))
        || (typeof data === 'string' && data.slice(0, 180))
        || `Erro Evolution API HTTP ${res.status}`;
      return { ok: false, status: res.status, error: Array.isArray(msg) ? msg.join(' | ') : String(msg), data };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    return { ok: false, error: 'Não foi possível conectar à Evolution API na VPS: ' + (err?.message || 'rede') };
  }
}

export async function handleWhatsAppEvo(request, env, url) {
  const path = url.pathname;
  if (!path.startsWith('/api/wpp/')) return null;

  const sess = await verifyToken(request, env);
  if (!sess || sess.role !== 'gerente') {
    return Response.json({ ok: false, error: 'Acesso exclusivo da Gerência da unidade.' }, { status: 403 });
  }

  const hdrUnidade = request.headers.get('X-Amplix-Unidade') || '';
  const effectiveUnidadeId = (sess.isMatriz && hdrUnidade)
    ? sanitizeUnidadeId(hdrUnidade)
    : sanitizeUnidadeId(sess.unidadeId);

  // 1) Obter configuração (nunca expõe apiKey)
  if (path === '/api/wpp/config' && request.method === 'GET') {
    const creds = await obterCredenciaisEvo(env, effectiveUnidadeId);
    return Response.json({
      ok: true,
      isMatriz: Boolean(sess.isMatriz),
      unidadeId: effectiveUnidadeId,
      instanceName: creds.instanceName,
      serverConfigured: Boolean(creds.serverUrl && creds.apiKey),
      serverUrl: sess.isMatriz ? creds.serverUrl : '',
      hasApiKey: Boolean(creds.apiKey)
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 2) Salvar servidor Evolution API (Matriz configura 1 vez para toda a rede!)
  if (path === '/api/wpp/config' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Response.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
    }
    if (!sess.isMatriz) {
      return Response.json({ ok: false, error: 'Somente a Matriz configura o servidor Evolution API da rede. Na filial basta clicar em "Gerar QR Code"!' }, { status: 403 });
    }
    const rAtual = await fbFetch(env, 'amplix_wpp_evo_server', 'GET');
    const atual = (rAtual.ok && rAtual.data && typeof rAtual.data === 'object') ? rAtual.data : {};
    const serverUrl = String(body.serverUrl || '').trim().replace(/\/+$/, '');
    const apiKey = String(body.apiKey || '').trim() || atual.apiKey || '';
    if (!serverUrl || !/^https?:\/\//i.test(serverUrl)) {
      return Response.json({ ok: false, error: 'Informe a URL completa da Evolution API (ex: https://wpp.grupoamplix.com.br).' }, { status: 400 });
    }
    if (!apiKey) {
      return Response.json({ ok: false, error: 'Informe a Global API Key da Evolution API.' }, { status: 400 });
    }
    await fbFetch(env, 'amplix_wpp_evo_server', 'PUT', {
      serverUrl,
      apiKey,
      atualizadoEm: new Date().toISOString()
    });
    return Response.json({ ok: true, serverConfigured: true });
  }

  const creds = await obterCredenciaisEvo(env, effectiveUnidadeId);
  if (!creds.serverUrl || !creds.apiKey) {
    return Response.json({ ok: false, notConfigured: true, state: 'not_configured', error: 'Servidor Evolution API ainda não configurado.' }, { status: 200 });
  }

  // 3) Status da conexão da instância desta unidade
  if (path === '/api/wpp/status' && request.method === 'GET') {
    const r = await evoFetch(creds, `/instance/connectionState/${encodeURIComponent(creds.instanceName)}`, 'GET');
    if (!r.ok) {
      if (r.status === 404) {
        return Response.json({ ok: true, state: 'close', instanceName: creds.instanceName }, { headers: { 'Cache-Control': 'no-store' } });
      }
      return Response.json({ ok: false, state: 'error', error: r.error }, { status: 200 });
    }
    const st = r.data?.instance?.state || r.data?.state || 'close';
    return Response.json({ ok: true, state: st, instanceName: creds.instanceName }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 4) Criar instância (se não existir) e gerar QR Code para escanear com o celular da unidade
  if (path === '/api/wpp/conectar' && request.method === 'POST') {
    let rConn = await evoFetch(creds, `/instance/connect/${encodeURIComponent(creds.instanceName)}`, 'GET');
    if (!rConn.ok && rConn.status === 404) {
      // Cria a instância automaticamente para esta unidade!
      const rCreate = await evoFetch(creds, '/instance/create', 'POST', {
        instanceName: creds.instanceName,
        integration: 'WHATSAPP-BAILEYS',
        qrcode: true
      });
      if (!rCreate.ok) {
        return Response.json({ ok: false, error: rCreate.error || 'Erro ao criar instância no WhatsApp.' }, { status: 502 });
      }
      const qrBase64 = rCreate.data?.qrcode?.base64 || rCreate.data?.base64 || '';
      if (qrBase64) {
        return Response.json({ ok: true, qrcode: qrBase64, instanceName: creds.instanceName });
      }
      rConn = await evoFetch(creds, `/instance/connect/${encodeURIComponent(creds.instanceName)}`, 'GET');
    }
    if (!rConn.ok) {
      return Response.json({ ok: false, error: rConn.error || 'Não foi possível gerar o QR Code.' }, { status: 502 });
    }
    const qr = rConn.data?.base64 || rConn.data?.qrcode?.base64 || '';
    const state = rConn.data?.instance?.state || (qr ? 'connecting' : 'open');
    return Response.json({ ok: true, qrcode: qr, state, instanceName: creds.instanceName });
  }

  // 5) Desconectar WhatsApp desta unidade
  if (path === '/api/wpp/desconectar' && request.method === 'POST') {
    const r = await evoFetch(creds, `/instance/logout/${encodeURIComponent(creds.instanceName)}`, 'DELETE');
    return Response.json({ ok: r.ok, error: r.error || '' });
  }

  // 6) Listar conversas recentes da unidade
  if (path === '/api/wpp/conversas' && request.method === 'GET') {
    const r = await evoFetch(creds, `/chat/findChats/${encodeURIComponent(creds.instanceName)}`, 'POST', {});
    if (!r.ok) return Response.json({ ok: false, error: r.error }, { status: 502 });
    const raw = Array.isArray(r.data) ? r.data : [];
    const chats = raw
      .filter(c => c && (c.remoteJid || c.id) && !String(c.remoteJid || c.id).endsWith('@g.us') && !String(c.remoteJid || c.id).includes('status@broadcast'))
      .slice(0, 40)
      .map(c => {
        const jid = String(c.remoteJid || c.id || '');
        const num = jid.split('@')[0];
        return {
          jid,
          number: num,
          name: c.pushName || c.name || num,
          unreadCount: Number(c.unreadCount || 0),
          updatedAt: c.updatedAt || c.lastMessageTimestamp || ''
        };
      });
    return Response.json({ ok: true, chats }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 7) Ler mensagens de uma conversa
  if (path === '/api/wpp/mensagens' && request.method === 'GET') {
    const jid = String(url.searchParams.get('jid') || '').trim();
    if (!jid) return Response.json({ ok: false, error: 'jid ausente.' }, { status: 400 });
    const r = await evoFetch(creds, `/chat/findMessages/${encodeURIComponent(creds.instanceName)}`, 'POST', {
      where: { key: { remoteJid: jid } },
      limit: 40
    });
    if (!r.ok) return Response.json({ ok: false, error: r.error }, { status: 502 });
    const recs = Array.isArray(r.data?.messages?.records)
      ? r.data.messages.records
      : (Array.isArray(r.data) ? r.data : []);
    const msgs = recs
      .map(m => {
        const msgObj = m.message || {};
        const text =
          msgObj.conversation ||
          msgObj.extendedTextMessage?.text ||
          msgObj.imageMessage?.caption ||
          msgObj.documentMessage?.caption ||
          (msgObj.imageMessage ? '📷 [Imagem]' : '') ||
          (msgObj.audioMessage ? '🎤 [Áudio]' : '') ||
          (msgObj.documentMessage ? '📎 [Documento]' : '') ||
          '';
        return {
          id: m.key?.id || m.id || '',
          fromMe: Boolean(m.key?.fromMe),
          text,
          ts: Number(m.messageTimestamp || 0)
        };
      })
      .filter(m => m.text)
      .sort((a, b) => a.ts - b.ts);
    return Response.json({ ok: true, messages: msgs }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 8) Enviar mensagem de texto direto pelo WhatsApp da unidade
  if (path === '/api/wpp/enviar' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const numero = normalizarNumeroWpp(body?.number || body?.jid || '');
    const text = String(body?.text || '').trim();
    if (!numero || !text) {
      return Response.json({ ok: false, error: 'Informe o número e o texto da mensagem.' }, { status: 400 });
    }
    const r = await evoFetch(creds, `/message/sendText/${encodeURIComponent(creds.instanceName)}`, 'POST', {
      number: numero,
      text
    });
    return Response.json({ ok: r.ok, error: r.error || '', data: r.data }, { status: r.ok ? 200 : 502 });
  }

  return null;
}
