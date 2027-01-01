// =========================================================================
// AMPLIX — Integração Google Agenda (Google Calendar) por Unidade (/api/gcal/*)
// Isolado fisicamente por unidade (Matriz / cada Filial conecta sua Agenda)
// =========================================================================
import { verifyToken, sanitizeUnidadeId, scopedPath, fbFetch } from './cloud.js';

function gerarCodigoAppsScriptCalendar(secretSugerido) {
  return `// === CONECTOR GOOGLE AGENDA AMPLIX (Google Apps Script — 100% Gratuito) ===
// 1. Acesse https://script.google.com logado na conta Google da unidade
// 2. Clique em "Novo projeto", apague tudo e cole este código
// 3. Clique em "Implantar" > "Nova implantação" > Tipo: "App da Web"
//    - Executar como: "Eu" | Quem pode acessar: "Qualquer pessoa"
// 4. Copie a URL gerada (/exec) e cole em Agenda > Conectar Google Agenda!

const AMPLIX_SECRET = '${secretSugerido || 'SUA_CHAVE_AGENDA_AQUI'}';

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!req.secret || req.secret !== AMPLIX_SECRET) {
      return jsonOut({ ok: false, error: 'Chave secreta inválida.' });
    }
    const action = String(req.action || 'list');
    const calId = String(req.calendarId || 'primary').trim();
    const cal = (calId && calId !== 'primary') ? CalendarApp.getCalendarById(calId) : CalendarApp.getDefaultCalendar();
    if (!cal) return jsonOut({ ok: false, error: 'Agenda não encontrada.' });

    if (action === 'list') {
      const dias = Math.min(60, Math.max(1, Number(req.dias || 14)));
      const inicio = new Date();
      inicio.setHours(0, 0, 0, 0);
      const fim = new Date(inicio.getTime() + dias * 86400000);
      const evs = cal.getEvents(inicio, fim);
      const items = evs.map(ev => ({
        id: ev.getId(),
        title: ev.getTitle(),
        description: ev.getDescription() || '',
        location: ev.getLocation() || '',
        start: ev.getStartTime().toISOString(),
        end: ev.getEndTime().toISOString(),
        allDay: ev.isAllDayEvent()
      }));
      return jsonOut({ ok: true, calendarName: cal.getName(), items });
    }

    if (action === 'create') {
      const title = String(req.title || '').trim();
      const startIso = String(req.start || '').trim();
      const endIso = String(req.end || '').trim();
      if (!title || !startIso) return jsonOut({ ok: false, error: 'Título e data/hora são obrigatórios.' });
      const ini = new Date(startIso);
      const fim = endIso ? new Date(endIso) : new Date(ini.getTime() + 90 * 60000);
      const ev = cal.createEvent(title, ini, fim, {
        description: String(req.description || ''),
        location: String(req.location || '')
      });
      return jsonOut({ ok: true, id: ev.getId(), title: ev.getTitle() });
    }

    if (action === 'syncOS') {
      const lista = Array.isArray(req.eventos) ? req.eventos : [];
      let criados = 0;
      let atualizados = 0;
      const agora = new Date();
      const janelaIni = new Date(agora.getTime() - 7 * 86400000);
      const janelaFim = new Date(agora.getTime() + 90 * 86400000);
      const existentes = cal.getEvents(janelaIni, janelaFim);

      lista.forEach(item => {
        if (!item || !item.osId || !item.start) return;
        const tag = '[AMPLIX:' + item.osId + ']';
        const ini = new Date(item.start);
        const fim = item.end ? new Date(item.end) : new Date(ini.getTime() + 2 * 3600000);
        const desc = (item.description || '') + '\\n\\n' + tag;
        let achou = null;
        for (let i = 0; i < existentes.length; i++) {
          const d = existentes[i].getDescription() || '';
          if (d.indexOf(tag) !== -1) { achou = existentes[i]; break; }
        }
        if (achou) {
          achou.setTitle(item.title);
          achou.setTime(ini, fim);
          achou.setLocation(item.location || '');
          achou.setDescription(desc);
          atualizados++;
        } else {
          cal.createEvent(item.title, ini, fim, { location: item.location || '', description: desc });
          criados++;
        }
      });
      return jsonOut({ ok: true, criados, atualizados, total: lista.length });
    }

    return jsonOut({ ok: false, error: 'Ação desconhecida.' });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;
}

async function chamarPonteGCal(cfg, payload) {
  if (!cfg || !cfg.bridgeUrl || !cfg.bridgeSecret) {
    return { ok: false, notConfigured: true, error: 'Google Agenda ainda não conectado.' };
  }
  const url = String(cfg.bridgeUrl).trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec/i.test(url)) {
    return { ok: false, error: 'URL do conector inválida (deve terminar em /exec).' };
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, calendarId: cfg.calendarId || 'primary', secret: cfg.bridgeSecret }),
      redirect: 'follow'
    });
    const txt = await res.text();
    let data = null;
    try { data = JSON.parse(txt); } catch { data = null; }
    if (!res.ok || !data) {
      return { ok: false, error: `Falha ao comunicar com o Google Agenda (HTTP ${res.status}).` };
    }
    return data;
  } catch (err) {
    return { ok: false, error: 'Erro de conexão com o Google Agenda: ' + (err?.message || 'rede') };
  }
}

export async function handleGCal(request, env, url) {
  const path = url.pathname;
  if (!path.startsWith('/api/gcal/')) return null;

  const sess = await verifyToken(request, env);
  if (!sess || (sess.role !== 'gerente' && sess.role !== 'tecnico')) {
    return Response.json({ ok: false, error: 'Faça login no sistema AMPLIX para acessar o Google Agenda.' }, { status: 401 });
  }

  const hdrUnidade = request.headers.get('X-Amplix-Unidade') || '';
  const effectiveUnidadeId = (sess.isMatriz && sess.role === 'gerente' && hdrUnidade)
    ? sanitizeUnidadeId(hdrUnidade)
    : sanitizeUnidadeId(sess.unidadeId);

  // Gerente usa a agenda da unidade; Técnico usa a própria agenda pessoal isolada dentro da unidade!
  const userSlug = String(sess.sub || 'tec').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  const cfgKey = sess.role === 'gerente' ? 'amplix_gcal_cfg' : `amplix_gcal_cfg_tec_${userSlug}`;
  const cfgPath = scopedPath(effectiveUnidadeId, cfgKey);

  if (path === '/api/gcal/config' && request.method === 'GET') {
    const r = await fbFetch(env, cfgPath, 'GET');
    const c = (r.ok && r.data && typeof r.data === 'object') ? r.data : {};
    return Response.json({
      ok: true,
      role: sess.role,
      config: {
        bridgeUrl: c.bridgeUrl || '',
        hasSecret: Boolean(c.bridgeSecret),
        calendarId: c.calendarId || 'primary'
      },
      appsScriptCode: gerarCodigoAppsScriptCalendar('AMPLIX-CAL-' + (sess.role === 'gerente' ? effectiveUnidadeId : userSlug).toUpperCase().slice(0, 10))
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  if (path === '/api/gcal/config' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Response.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
    }
    const rAtual = await fbFetch(env, cfgPath, 'GET');
    const atual = (rAtual.ok && rAtual.data && typeof rAtual.data === 'object') ? rAtual.data : {};
    const novoCfg = {
      bridgeUrl: String(body.bridgeUrl || '').trim(),
      bridgeSecret: String(body.bridgeSecret || '').trim() || atual.bridgeSecret || '',
      calendarId: String(body.calendarId || 'primary').trim() || 'primary',
      atualizadoEm: new Date().toISOString()
    };
    await fbFetch(env, cfgPath, 'PUT', novoCfg);
    return Response.json({ ok: true, conectado: Boolean(novoCfg.bridgeUrl && novoCfg.bridgeSecret) });
  }

  const rCfg = await fbFetch(env, cfgPath, 'GET');
  const cfg = (rCfg.ok && rCfg.data && typeof rCfg.data === 'object') ? rCfg.data : null;

  if (path === '/api/gcal/listar' && request.method === 'GET') {
    const dias = Number(url.searchParams.get('dias') || 14);
    const data = await chamarPonteGCal(cfg, { action: 'list', dias });
    return Response.json(data, { status: data.ok ? 200 : (data.notConfigured ? 200 : 502), headers: { 'Cache-Control': 'no-store' } });
  }

  if (path === '/api/gcal/evento' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const data = await chamarPonteGCal(cfg, {
      action: 'create',
      title: body?.title,
      start: body?.start,
      end: body?.end,
      location: body?.location,
      description: body?.description
    });
    return Response.json(data, { status: data.ok ? 200 : 502 });
  }

  if (path === '/api/gcal/sincronizar-os' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const eventos = Array.isArray(body?.eventos) ? body.eventos.slice(0, 60) : [];
    const data = await chamarPonteGCal(cfg, { action: 'syncOS', eventos });
    return Response.json(data, { status: data.ok ? 200 : 502 });
  }

  return null;
}
