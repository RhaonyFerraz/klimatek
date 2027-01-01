// =========================================================================
// AMPLIX — Módulo Google Drive Integrado por Unidade (/api/gdrive/*)
// Suporta: (1) Pasta Oficial Kit Franqueado (Matriz) + (2) Drive da Unidade
// com modo rápido (link de pasta) OU conector Apps Script (upload/pastas privadas)
// =========================================================================
import { verifyToken, sanitizeUnidadeId, scopedPath, fbFetch } from './cloud.js';

function extrairFolderIdDrive(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m1 = s.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (m1) return m1[1];
  const m2 = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m2) return m2[1];
  if (/^[a-zA-Z0-9_-]{10,}$/.test(s)) return s;
  return '';
}

function gerarCodigoAppsScriptDrive(secretSugerido, folderIdSugerido) {
  return `// === CONECTOR GOOGLE DRIVE AMPLIX (Google Apps Script — 100% Gratuito) ===
// 1. Acesse https://script.google.com logado na conta Google da unidade
// 2. Clique em "Novo projeto", apague tudo e cole este código
// 3. Clique em "Implantar" > "Nova implantação" > Tipo: "App da Web"
//    - Executar como: "Eu" | Quem pode acessar: "Qualquer pessoa"
// 4. Copie a URL gerada (/exec) e cole no painel Google Drive da AMPLIX!

const AMPLIX_SECRET = '${secretSugerido || 'SUA_CHAVE_DRIVE_AQUI'}';
const ROOT_FOLDER_ID = '${folderIdSugerido || ''}'; // Opcional: ID da pasta raiz da unidade

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!req.secret || req.secret !== AMPLIX_SECRET) {
      return jsonOut({ ok: false, error: 'Chave secreta inválida.' });
    }
    const action = String(req.action || 'list');
    const folderId = String(req.folderId || ROOT_FOLDER_ID || '').trim();
    const pasta = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();

    if (action === 'list') {
      const q = String(req.q || '').trim().toLowerCase();
      const folders = [];
      const fIt = pasta.getFolders();
      while (fIt.hasNext() && folders.length < 60) {
        const f = fIt.next();
        if (q && f.getName().toLowerCase().indexOf(q) === -1) continue;
        folders.push({
          id: f.getId(),
          name: f.getName(),
          url: f.getUrl(),
          updated: f.getLastUpdated().toISOString()
        });
      }
      const files = [];
      const aIt = pasta.getFiles();
      while (aIt.hasNext() && files.length < 80) {
        const a = aIt.next();
        if (q && a.getName().toLowerCase().indexOf(q) === -1) continue;
        files.push({
          id: a.getId(),
          name: a.getName(),
          mime: a.getMimeType(),
          size: a.getSize(),
          url: a.getUrl(),
          downloadUrl: 'https://drive.google.com/uc?export=download&id=' + a.getId(),
          updated: a.getLastUpdated().toISOString()
        });
      }
      folders.sort((a, b) => a.name.localeCompare(b.name));
      files.sort((a, b) => b.updated.localeCompare(a.updated));
      return jsonOut({
        ok: true,
        folder: { id: pasta.getId(), name: pasta.getName(), url: pasta.getUrl() },
        folders,
        files
      });
    }

    if (action === 'mkdir') {
      const nome = String(req.name || '').trim();
      if (!nome) return jsonOut({ ok: false, error: 'Informe o nome da pasta.' });
      const nova = pasta.createFolder(nome);
      return jsonOut({ ok: true, folder: { id: nova.getId(), name: nova.getName(), url: nova.getUrl() } });
    }

    if (action === 'upload') {
      const nome = String(req.name || 'arquivo').trim();
      const mime = String(req.mime || 'application/octet-stream');
      const base64 = String(req.base64 || '');
      if (!base64) return jsonOut({ ok: false, error: 'Conteúdo do arquivo ausente.' });
      const bytes = Utilities.base64Decode(base64);
      const blob = Utilities.newBlob(bytes, mime, nome);
      const criado = pasta.createFile(blob);
      return jsonOut({
        ok: true,
        file: { id: criado.getId(), name: criado.getName(), url: criado.getUrl(), size: criado.getSize() }
      });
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

async function chamarPonteDrive(cfg, payload) {
  if (!cfg || !cfg.bridgeUrl || !cfg.bridgeSecret) {
    return { ok: false, notConfigured: true, error: 'Conector Apps Script do Drive não configurado.' };
  }
  const url = String(cfg.bridgeUrl).trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec/i.test(url)) {
    return { ok: false, error: 'URL do conector inválida (deve terminar em /exec).' };
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, secret: cfg.bridgeSecret }),
      redirect: 'follow'
    });
    const txt = await res.text();
    let data = null;
    try { data = JSON.parse(txt); } catch { data = null; }
    if (!res.ok || !data) {
      return { ok: false, error: `Falha ao comunicar com o Google Drive (HTTP ${res.status}).` };
    }
    return data;
  } catch (err) {
    return { ok: false, error: 'Erro de conexão com o Google Drive: ' + (err?.message || 'rede') };
  }
}

export async function handleGDrive(request, env, url) {
  const path = url.pathname;
  if (!path.startsWith('/api/gdrive/')) return null;

  const sess = await verifyToken(request, env);
  if (!sess || sess.role !== 'gerente') {
    return Response.json({ ok: false, error: 'Acesso exclusivo da Gerência da unidade.' }, { status: 403 });
  }

  const hdrUnidade = request.headers.get('X-Amplix-Unidade') || '';
  const effectiveUnidadeId = (sess.isMatriz && hdrUnidade)
    ? sanitizeUnidadeId(hdrUnidade)
    : sanitizeUnidadeId(sess.unidadeId);
  const cfgPath = scopedPath(effectiveUnidadeId, 'amplix_gdrive_cfg');
  const kitGlobalPath = 'amplix_gdrive_kit_franqueado';

  // 1) Obter config da unidade + pasta global "Kit Franqueado AMPLIX" (da Matriz)
  if (path === '/api/gdrive/config' && request.method === 'GET') {
    const [rUnid, rKit] = await Promise.all([
      fbFetch(env, cfgPath, 'GET'),
      fbFetch(env, kitGlobalPath, 'GET')
    ]);
    const c = (rUnid.ok && rUnid.data && typeof rUnid.data === 'object') ? rUnid.data : {};
    const kit = (rKit.ok && rKit.data && typeof rKit.data === 'object') ? rKit.data : {};
    return Response.json({
      ok: true,
      isMatriz: Boolean(sess.isMatriz),
      config: {
        folderUrl: c.folderUrl || '',
        folderId: c.folderId || '',
        bridgeUrl: c.bridgeUrl || '',
        hasSecret: Boolean(c.bridgeSecret),
        kitFolderUrl: kit.folderUrl || '',
        kitFolderId: kit.folderId || '',
        kitTitulo: kit.titulo || 'Kit Oficial do Franqueado AMPLIX'
      },
      appsScriptCode: gerarCodigoAppsScriptDrive('AMPLIX-DRV-' + effectiveUnidadeId.toUpperCase().slice(0, 10), c.folderId || '')
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 2) Salvar config da unidade (e se for Matriz, também pode salvar a pasta Kit Franqueado global)
  if (path === '/api/gdrive/config' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Response.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
    }
    const rAtual = await fbFetch(env, cfgPath, 'GET');
    const atual = (rAtual.ok && rAtual.data && typeof rAtual.data === 'object') ? rAtual.data : {};

    const folderUrl = String(body.folderUrl || '').trim();
    const folderId = extrairFolderIdDrive(folderUrl);
    const bridgeUrl = String(body.bridgeUrl || '').trim();
    const bridgeSecret = String(body.bridgeSecret || '').trim() || atual.bridgeSecret || '';

    const novoCfg = {
      folderUrl,
      folderId,
      bridgeUrl,
      bridgeSecret,
      atualizadoEm: new Date().toISOString()
    };
    await fbFetch(env, cfgPath, 'PUT', novoCfg);

    // Somente a Matriz pode atualizar a pasta global do Kit Franqueado
    if (sess.isMatriz && body.kitFolderUrl !== undefined) {
      const kitUrl = String(body.kitFolderUrl || '').trim();
      const kitId = extrairFolderIdDrive(kitUrl);
      await fbFetch(env, kitGlobalPath, 'PUT', {
        folderUrl: kitUrl,
        folderId: kitId,
        titulo: String(body.kitTitulo || 'Kit Oficial do Franqueado AMPLIX').trim(),
        atualizadoEm: new Date().toISOString()
      });
    }

    return Response.json({ ok: true, folderId, hasBridge: Boolean(bridgeUrl && bridgeSecret) });
  }

  // Carrega config da unidade para chamadas via Apps Script
  const rCfg = await fbFetch(env, cfgPath, 'GET');
  const cfg = (rCfg.ok && rCfg.data && typeof rCfg.data === 'object') ? rCfg.data : null;

  // 3) Listar arquivos/pastas via Apps Script
  if (path === '/api/gdrive/listar' && request.method === 'GET') {
    const folderId = url.searchParams.get('folderId') || (cfg && cfg.folderId) || '';
    const q = url.searchParams.get('q') || '';
    const data = await chamarPonteDrive(cfg, { action: 'list', folderId, q });
    return Response.json(data, { status: data.ok ? 200 : (data.notConfigured ? 200 : 502), headers: { 'Cache-Control': 'no-store' } });
  }

  // 4) Criar nova pasta via Apps Script
  if (path === '/api/gdrive/pasta' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const name = String(body?.name || '').trim();
    const folderId = String(body?.folderId || (cfg && cfg.folderId) || '').trim();
    if (!name) return Response.json({ ok: false, error: 'Informe o nome da pasta.' }, { status: 400 });
    const data = await chamarPonteDrive(cfg, { action: 'mkdir', folderId, name });
    return Response.json(data, { status: data.ok ? 200 : 502 });
  }

  // 5) Upload de arquivo para o Google Drive da unidade via Apps Script (até ~8 MB)
  if (path === '/api/gdrive/upload' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const name = String(body?.name || '').trim();
    const mime = String(body?.mime || 'application/octet-stream');
    const base64 = String(body?.base64 || '');
    const folderId = String(body?.folderId || (cfg && cfg.folderId) || '').trim();
    if (!name || !base64) return Response.json({ ok: false, error: 'Arquivo inválido.' }, { status: 400 });
    if (base64.length > 11 * 1024 * 1024) {
      return Response.json({ ok: false, error: 'Arquivo muito grande (máximo ~8 MB pelo painel). Para arquivos maiores, clique em "Abrir no Google Drive".' }, { status: 413 });
    }
    const data = await chamarPonteDrive(cfg, { action: 'upload', folderId, name, mime, base64 });
    return Response.json(data, { status: data.ok ? 200 : 502 });
  }

  return null;
}
