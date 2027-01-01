// =========================================================================
// AMPLIX — Integração Oficial Trello API Gratuita por Unidade (/api/trello/*)
// Isolado fisicamente por unidade (Matriz / cada Filial conecta seu Trello)
// =========================================================================
import { verifyToken, sanitizeUnidadeId, scopedPath, fbFetch } from './cloud.js';

const TRELLO_API = 'https://api.trello.com/1';

async function trelloFetch(cfg, endpoint, method = 'GET', params = {}) {
  if (!cfg || !cfg.apiKey || !cfg.token) {
    return { ok: false, notConfigured: true, error: 'Trello da unidade ainda não conectado.' };
  }
  const u = new URL(`${TRELLO_API}${endpoint}`);
  u.searchParams.set('key', cfg.apiKey);
  u.searchParams.set('token', cfg.token);
  if (method === 'GET' || method === 'DELETE') {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, String(v));
    });
  }
  const init = { method, headers: { Accept: 'application/json' } };
  if (method === 'POST' || method === 'PUT') {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(params || {});
  }
  try {
    const res = await fetch(u.toString(), init);
    const txt = await res.text();
    let data = null;
    try { data = JSON.parse(txt); } catch { data = txt; }
    if (!res.ok) {
      const msg = typeof data === 'string' ? data : (data?.message || `Erro Trello HTTP ${res.status}`);
      return { ok: false, status: res.status, error: msg };
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: 'Falha de conexão com a API do Trello: ' + (err?.message || 'rede') };
  }
}

export async function handleTrello(request, env, url) {
  const path = url.pathname;
  if (!path.startsWith('/api/trello/')) return null;

  const sess = await verifyToken(request, env);
  if (!sess || sess.role !== 'gerente') {
    return Response.json({ ok: false, error: 'Acesso exclusivo da Gerência da unidade.' }, { status: 403 });
  }

  const hdrUnidade = request.headers.get('X-Amplix-Unidade') || '';
  const effectiveUnidadeId = (sess.isMatriz && hdrUnidade)
    ? sanitizeUnidadeId(hdrUnidade)
    : sanitizeUnidadeId(sess.unidadeId);
  const cfgPath = scopedPath(effectiveUnidadeId, 'amplix_trello_cfg');

  // 1) Ler configuração (nunca devolve apiKey/token ao navegador)
  if (path === '/api/trello/config' && request.method === 'GET') {
    const r = await fbFetch(env, cfgPath, 'GET');
    const c = (r.ok && r.data && typeof r.data === 'object') ? r.data : {};
    return Response.json({
      ok: true,
      config: {
        hasCredentials: Boolean(c.apiKey && c.token),
        boardId: c.boardId || '',
        boardName: c.boardName || '',
        boardUrl: c.boardUrl || ''
      }
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 2) Salvar credenciais ou quadro selecionado
  if (path === '/api/trello/config' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Response.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
    }
    const rAtual = await fbFetch(env, cfgPath, 'GET');
    const atual = (rAtual.ok && rAtual.data && typeof rAtual.data === 'object') ? rAtual.data : {};
    const apiKey = String(body.apiKey || '').trim() || atual.apiKey || '';
    const token = String(body.token || '').trim() || atual.token || '';
    if (!apiKey || !token) {
      return Response.json({ ok: false, error: 'Informe a API Key e o Token do Trello.' }, { status: 400 });
    }

    // Valida credenciais listando os quadros abertos do usuário
    const testBoards = await trelloFetch({ apiKey, token }, '/members/me/boards', 'GET', {
      filter: 'open',
      fields: 'name,url,shortUrl'
    });
    if (!testBoards.ok) {
      return Response.json({ ok: false, error: 'Credenciais do Trello inválidas: ' + (testBoards.error || 'verifique API Key e Token') }, { status: 400 });
    }
    const boards = Array.isArray(testBoards.data) ? testBoards.data : [];
    const reqBoardId = String(body.boardId || '').trim();
    const chosen = boards.find(b => b.id === reqBoardId) || boards.find(b => b.id === atual.boardId) || boards[0] || null;

    const novoCfg = {
      apiKey,
      token,
      boardId: chosen ? chosen.id : '',
      boardName: chosen ? chosen.name : '',
      boardUrl: chosen ? (chosen.shortUrl || chosen.url || '') : '',
      atualizadoEm: new Date().toISOString()
    };
    await fbFetch(env, cfgPath, 'PUT', novoCfg);
    return Response.json({
      ok: true,
      boards: boards.map(b => ({ id: b.id, name: b.name, url: b.shortUrl || b.url || '' })),
      selectedBoardId: novoCfg.boardId,
      selectedBoardName: novoCfg.boardName,
      selectedBoardUrl: novoCfg.boardUrl
    });
  }

  // Carrega credenciais salvas da unidade
  const rCfg = await fbFetch(env, cfgPath, 'GET');
  const cfg = (rCfg.ok && rCfg.data && typeof rCfg.data === 'object') ? rCfg.data : null;
  if (!cfg || !cfg.apiKey || !cfg.token) {
    return Response.json({ ok: false, notConfigured: true, error: 'Trello ainda não conectado.' }, { status: 200 });
  }

  // 3) Listar quadros abertos
  if (path === '/api/trello/boards' && request.method === 'GET') {
    const r = await trelloFetch(cfg, '/members/me/boards', 'GET', {
      filter: 'open',
      fields: 'name,url,shortUrl'
    });
    if (!r.ok) return Response.json(r, { status: 502 });
    return Response.json({
      ok: true,
      boards: (Array.isArray(r.data) ? r.data : []).map(b => ({ id: b.id, name: b.name, url: b.shortUrl || b.url || '' })),
      selectedBoardId: cfg.boardId || ''
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 4) Carregar listas + cartões de um quadro
  if (path === '/api/trello/quadro' && request.method === 'GET') {
    const boardId = String(url.searchParams.get('boardId') || cfg.boardId || '').trim();
    if (!boardId) {
      return Response.json({ ok: false, error: 'Nenhum quadro selecionado. Crie um quadro no Trello primeiro.' }, { status: 400 });
    }
    const [rBoard, rLists, rCards] = await Promise.all([
      trelloFetch(cfg, `/boards/${encodeURIComponent(boardId)}`, 'GET', { fields: 'name,url,shortUrl' }),
      trelloFetch(cfg, `/boards/${encodeURIComponent(boardId)}/lists`, 'GET', { filter: 'open', fields: 'name,pos' }),
      trelloFetch(cfg, `/boards/${encodeURIComponent(boardId)}/cards`, 'GET', {
        filter: 'open',
        fields: 'name,desc,idList,due,dueComplete,labels,shortUrl,isTemplate,badges,pos'
      })
    ]);
    if (!rLists.ok) return Response.json({ ok: false, error: rLists.error || 'Erro ao carregar listas do Trello.' }, { status: 502 });

    // Salva última seleção de quadro se mudou
    if (boardId !== cfg.boardId && rBoard.ok && rBoard.data?.id) {
      await fbFetch(env, cfgPath, 'PUT', {
        ...cfg,
        boardId: rBoard.data.id,
        boardName: rBoard.data.name || cfg.boardName,
        boardUrl: rBoard.data.shortUrl || rBoard.data.url || cfg.boardUrl
      });
    }

    return Response.json({
      ok: true,
      board: rBoard.ok ? { id: rBoard.data.id, name: rBoard.data.name, url: rBoard.data.shortUrl || rBoard.data.url || '' } : { id: boardId, name: cfg.boardName, url: cfg.boardUrl },
      lists: Array.isArray(rLists.data) ? rLists.data : [],
      cards: Array.isArray(rCards.data) ? rCards.data : []
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 5) Criar cartão (ou clonar de um Template do Trello via idCardSource)
  if (path === '/api/trello/cartao' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const idList = String(body?.idList || '').trim();
    const name = String(body?.name || '').trim();
    if (!idList || !name) {
      return Response.json({ ok: false, error: 'Informe a lista e o título do cartão.' }, { status: 400 });
    }
    const payload = { idList, name, pos: 'bottom' };
    if (body.desc) payload.desc = String(body.desc).trim();
    if (body.due) payload.due = String(body.due).trim();
    if (body.idCardSource) {
      payload.idCardSource = String(body.idCardSource).trim();
      payload.keepFromSource = 'checklists,labels';
    }
    const r = await trelloFetch(cfg, '/cards', 'POST', payload);
    return Response.json(r, { status: r.ok ? 200 : 502 });
  }

  // 6) Mover cartão de coluna ou atualizar
  if (path === '/api/trello/mover' && request.method === 'PUT') {
    const body = await request.json().catch(() => null);
    const cardId = String(body?.cardId || '').trim();
    if (!cardId) return Response.json({ ok: false, error: 'cardId ausente.' }, { status: 400 });
    const payload = {};
    if (body.idList) payload.idList = String(body.idList).trim();
    if (body.name !== undefined) payload.name = String(body.name).trim();
    if (body.desc !== undefined) payload.desc = String(body.desc).trim();
    if (body.dueComplete !== undefined) payload.dueComplete = Boolean(body.dueComplete);
    const r = await trelloFetch(cfg, `/cards/${encodeURIComponent(cardId)}`, 'PUT', payload);
    return Response.json(r, { status: r.ok ? 200 : 502 });
  }

  // 7) Arquivar cartão
  if (path === '/api/trello/cartao' && request.method === 'DELETE') {
    const cardId = String(url.searchParams.get('id') || '').trim();
    if (!cardId) return Response.json({ ok: false, error: 'ID ausente.' }, { status: 400 });
    const r = await trelloFetch(cfg, `/cards/${encodeURIComponent(cardId)}`, 'PUT', { closed: true });
    return Response.json(r, { status: r.ok ? 200 : 502 });
  }

  // 8) Criar colunas padrão (Para Fazer, Fazendo, Feito) ou nova lista
  if (path === '/api/trello/lista' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const boardId = String(body?.boardId || cfg.boardId || '').trim();
    if (!boardId) return Response.json({ ok: false, error: 'Quadro não selecionado.' }, { status: 400 });
    const nomes = Array.isArray(body?.nomes) && body.nomes.length
      ? body.nomes
      : [String(body?.name || '').trim()].filter(Boolean);
    if (!nomes.length) return Response.json({ ok: false, error: 'Informe o nome da lista.' }, { status: 400 });

    const criadas = [];
    for (const nome of nomes) {
      const r = await trelloFetch(cfg, '/lists', 'POST', { name: nome, idBoard: boardId, pos: 'bottom' });
      if (r.ok && r.data) criadas.push(r.data);
    }
    return Response.json({ ok: true, lists: criadas });
  }

  return null;
}
