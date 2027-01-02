// =========================================================================
// AMPLIX — Gateway de E-mail Integrado ao Gmail por Unidade (/api/email/*)
// Isolado fisicamente por unidade (Matriz / cada Filial tem sua própria caixa)
// =========================================================================
import { verifyToken, sanitizeUnidadeId, scopedPath, fbFetch } from './cloud.js';

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function gerarAssinaturaHtmlAmplix(cfg) {
  const nome = escHtml(cfg.nomeRemetente || 'AMPLIX Climatização');
  const cargo = escHtml(cfg.cargoAssinatura || 'Atendimento & Engenharia HVAC');
  const unidade = escHtml(cfg.unidadeAssinatura || 'AMPLIX Climatização & Sistemas HVAC');
  const tel = escHtml(cfg.telefoneAssinatura || '(11) 99869-5746');
  const emailExib = escHtml(cfg.aliasEmail || 'contato@grupoamplix.com.br');
  const siteRaw = String(cfg.siteAssinatura || 'www.grupoamplix.com.br').trim();
  const siteHref = /^https?:\/\//i.test(siteRaw) ? siteRaw : `https://${siteRaw}`;
  const telDig = String(cfg.telefoneAssinatura || '5511998695746').replace(/\D/g, '');
  const waHref = `https://wa.me/${telDig.startsWith('55') ? telDig : '55' + telDig}`;

  return `
<div style="margin-top:24px;padding-top:16px;border-top:1px solid #e2e8f0;font-family:Arial,Helvetica,sans-serif;">
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;max-width:520px;">
    <tr>
      <td style="padding-right:16px;vertical-align:middle;">
        <div style="background:#000000;padding:10px 14px;border-radius:10px;display:inline-block;">
          <img src="https://www.grupoamplix.com.br/imgamplix/logo-amplix.png" alt="AMPLIX" width="110" style="display:block;height:auto;border:0;" />
        </div>
      </td>
      <td style="border-left:3px solid #0ea5e9;padding-left:14px;vertical-align:middle;line-height:1.45;">
        <div style="font-size:15px;font-weight:800;color:#0b1324;">${nome}</div>
        <div style="font-size:12px;font-weight:700;color:#0284c7;">${cargo}</div>
        <div style="font-size:11.5px;color:#475569;margin-top:3px;">${unidade}</div>
        <div style="font-size:11.5px;color:#334155;margin-top:5px;">
          📱 <a href="${waHref}" style="color:#0f172a;text-decoration:none;font-weight:700;">${tel}</a>
          &nbsp;•&nbsp;
          ✉️ <a href="mailto:${emailExib}" style="color:#0284c7;text-decoration:none;">${emailExib}</a>
        </div>
        <div style="font-size:11px;margin-top:2px;">
          🌐 <a href="${escHtml(siteHref)}" style="color:#0284c7;text-decoration:none;font-weight:700;">${escHtml(siteRaw)}</a>
        </div>
      </td>
    </tr>
  </table>
</div>`.trim();
}

function gerarCodigoAppsScript(secretSugerido) {
  return `// === CONECTOR GMAIL AMPLIX (Google Apps Script — 100% Gratuito) ===
// 1. Acesse https://script.google.com logado no Gmail da unidade
// 2. Clique em "Novo projeto", apague tudo e cole este código
// 3. Clique em "Implantar" > "Nova implantação" > Tipo: "App da Web"
//    - Executar como: "Eu" | Quem pode acessar: "Qualquer pessoa"
// 4. Copie a URL gerada (termina em /exec) e cole no painel E-mail da AMPLIX!

const AMPLIX_SECRET = '${secretSugerido || 'SUA_CHAVE_SECRETA_AQUI'}';

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!req.secret || req.secret !== AMPLIX_SECRET) {
      return jsonOut({ ok: false, error: 'Chave secreta inválida.' });
    }
    const action = String(req.action || 'list');

    if (action === 'list') {
      const pasta = String(req.pasta || 'inbox');
      const q = String(req.q || '').trim();
      const max = Math.min(30, Number(req.max || 20));
      let query = '';
      if (pasta === 'sent') query = 'in:sent';
      else if (pasta === 'unread') query = 'in:inbox is:unread';
      else query = 'in:inbox';
      if (q) query += ' ' + q;

      const threads = GmailApp.search(query, 0, max);
      const unreadTotal = GmailApp.getInboxUnreadCount();
      const aliases = GmailApp.getAliases();
      const items = threads.map(th => {
        const msgs = th.getMessages();
        const ult = msgs[msgs.length - 1];
        const plain = String(ult.getPlainBody() || '').replace(/\\s+/g, ' ').trim().slice(0, 140);
        return {
          id: th.getId(),
          subject: th.getFirstMessageSubject() || '(Sem assunto)',
          from: ult.getFrom(),
          to: ult.getTo(),
          date: ult.getDate().toISOString(),
          snippet: plain,
          unread: th.isUnread(),
          count: msgs.length
        };
      });
      return jsonOut({ ok: true, items, unreadTotal, aliases, account: Session.getActiveUser().getEmail() });
    }

    if (action === 'thread') {
      const th = GmailApp.getThreadById(String(req.id || ''));
      if (!th) return jsonOut({ ok: false, error: 'Conversa não encontrada.' });
      if (th.isUnread()) th.markRead();
      const msgs = th.getMessages().map(m => ({
        id: m.getId(),
        from: m.getFrom(),
        to: m.getTo(),
        date: m.getDate().toISOString(),
        subject: m.getSubject(),
        bodyText: String(m.getPlainBody() || '').slice(0, 25000),
        attachments: m.getAttachments().map(a => ({ name: a.getName(), size: a.getSize(), type: a.getContentType() }))
      }));
      return jsonOut({
        ok: true,
        thread: {
          id: th.getId(),
          subject: th.getFirstMessageSubject() || '(Sem assunto)',
          messages: msgs
        },
        unreadTotal: GmailApp.getInboxUnreadCount()
      });
    }

    if (action === 'send') {
      const to = String(req.to || '').trim();
      const subject = String(req.subject || '').trim();
      const bodyText = String(req.bodyText || '');
      const htmlBody = String(req.htmlBody || '');
      const fromAlias = String(req.fromAlias || '').trim();
      const threadId = String(req.threadId || '').trim();

      const opts = {};
      if (htmlBody) opts.htmlBody = htmlBody;
      if (req.name) opts.name = String(req.name);
      if (fromAlias) {
        const aliases = GmailApp.getAliases();
        if (aliases.indexOf(fromAlias) !== -1) opts.from = fromAlias;
        else opts.replyTo = fromAlias;
      }

      if (threadId) {
        const th = GmailApp.getThreadById(threadId);
        if (!th) return jsonOut({ ok: false, error: 'Conversa não encontrada para resposta.' });
        th.reply(bodyText, opts);
        return jsonOut({ ok: true, replied: true });
      }
      if (!to || !subject) return jsonOut({ ok: false, error: 'Informe destinatário e assunto.' });
      GmailApp.sendEmail(to, subject, bodyText, opts);
      return jsonOut({ ok: true, sent: true });
    }

    if (action === 'trash' || action === 'markRead' || action === 'markUnread') {
      const th = GmailApp.getThreadById(String(req.id || ''));
      if (!th) return jsonOut({ ok: false, error: 'Conversa não encontrada.' });
      if (action === 'trash') th.moveToTrash();
      else if (action === 'markRead') th.markRead();
      else if (action === 'markUnread') th.markUnread();
      return jsonOut({ ok: true, unreadTotal: GmailApp.getInboxUnreadCount() });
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

async function chamarPonteGmail(cfg, payload) {
  if (!cfg || !cfg.bridgeUrl || !cfg.bridgeSecret) {
    return { ok: false, notConfigured: true, error: 'Gmail da unidade ainda não conectado.' };
  }
  const url = String(cfg.bridgeUrl).trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec/i.test(url)) {
    return { ok: false, error: 'URL do conector inválida. Deve começar com https://script.google.com/macros/s/.../exec' };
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
      return { ok: false, error: `Falha ao comunicar com o Gmail (HTTP ${res.status}). Verifique se o Apps Script foi implantado para "Qualquer pessoa".` };
    }
    return data;
  } catch (err) {
    return { ok: false, error: 'Erro de conexão com o conector Gmail: ' + (err?.message || 'rede') };
  }
}

export async function handleEmailGmail(request, env, url) {
  const path = url.pathname;
  if (!path.startsWith('/api/email/')) return null;

  const sess = await verifyToken(request, env);
  if (!sess || sess.role !== 'gerente') {
    return Response.json({ ok: false, error: 'Acesso exclusivo da Gerência da unidade.' }, { status: 403 });
  }

  const hdrUnidade = request.headers.get('X-Amplix-Unidade') || '';
  const effectiveUnidadeId = (sess.isMatriz && hdrUnidade)
    ? sanitizeUnidadeId(hdrUnidade)
    : sanitizeUnidadeId(sess.unidadeId);
  const cfgPath = scopedPath(effectiveUnidadeId, 'amplix_email_cfg');

  // 1) Obter configuração de e-mail da unidade (sem vazar bridgeSecret)
  if (path === '/api/email/config' && request.method === 'GET') {
    const r = await fbFetch(env, cfgPath, 'GET');
    const c = (r.ok && r.data && typeof r.data === 'object') ? r.data : {};
    return Response.json({
      ok: true,
      unidadeId: effectiveUnidadeId,
      config: {
        bridgeUrl: c.bridgeUrl || '',
        hasSecret: Boolean(c.bridgeSecret),
        aliasEmail: c.aliasEmail || '',
        nomeRemetente: c.nomeRemetente || sess.nome || 'AMPLIX Climatização',
        cargoAssinatura: c.cargoAssinatura || 'Atendimento & Engenharia HVAC',
        unidadeAssinatura: c.unidadeAssinatura || sess.unidadeNome || 'AMPLIX Climatização & Sistemas HVAC',
        telefoneAssinatura: c.telefoneAssinatura || '',
        siteAssinatura: c.siteAssinatura || 'www.grupoamplix.com.br',
        assinaturaAtiva: c.assinaturaAtiva !== false
      },
      appsScriptCode: gerarCodigoAppsScript('AMPLIX-' + effectiveUnidadeId.toUpperCase().slice(0, 12) + '-2027')
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 2) Salvar configuração de e-mail da unidade
  if (path === '/api/email/config' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Response.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
    }
    const atualRes = await fbFetch(env, cfgPath, 'GET');
    const atual = (atualRes.ok && atualRes.data && typeof atualRes.data === 'object') ? atualRes.data : {};
    const novoSecret = String(body.bridgeSecret || '').trim() || atual.bridgeSecret || '';
    const novoCfg = {
      bridgeUrl: String(body.bridgeUrl || '').trim(),
      bridgeSecret: novoSecret,
      aliasEmail: String(body.aliasEmail || '').trim(),
      nomeRemetente: String(body.nomeRemetente || '').trim() || 'AMPLIX Climatização',
      cargoAssinatura: String(body.cargoAssinatura || '').trim() || 'Atendimento & Engenharia HVAC',
      unidadeAssinatura: String(body.unidadeAssinatura || '').trim() || sess.unidadeNome || 'AMPLIX Climatização',
      telefoneAssinatura: String(body.telefoneAssinatura || '').trim(),
      siteAssinatura: String(body.siteAssinatura || '').trim() || 'www.grupoamplix.com.br',
      assinaturaAtiva: body.assinaturaAtiva !== false,
      atualizadoEm: new Date().toISOString()
    };
    const saveRes = await fbFetch(env, cfgPath, 'PUT', novoCfg);
    if (!saveRes.ok) {
      return Response.json({ ok: false, error: 'Falha ao salvar configuração na nuvem.' }, { status: 500 });
    }
    return Response.json({ ok: true, conectado: Boolean(novoCfg.bridgeUrl && novoCfg.bridgeSecret) });
  }

  // Carrega config da unidade para operações no Gmail
  const rCfg = await fbFetch(env, cfgPath, 'GET');
  const cfg = (rCfg.ok && rCfg.data && typeof rCfg.data === 'object') ? rCfg.data : null;

  // 3) Listar caixa de entrada / não lidos / enviados
  if (path === '/api/email/listar' && request.method === 'GET') {
    const pasta = url.searchParams.get('pasta') || 'inbox';
    const q = url.searchParams.get('q') || '';
    const data = await chamarPonteGmail(cfg, { action: 'list', pasta, q, max: 25 });
    return Response.json(data, { status: data.ok ? 200 : (data.notConfigured ? 200 : 502), headers: { 'Cache-Control': 'no-store' } });
  }

  // 4) Abrir conversa (thread)
  if (path === '/api/email/thread' && request.method === 'GET') {
    const id = url.searchParams.get('id') || '';
    if (!id) return Response.json({ ok: false, error: 'ID ausente.' }, { status: 400 });
    const data = await chamarPonteGmail(cfg, { action: 'thread', id });
    return Response.json(data, { status: data.ok ? 200 : 502, headers: { 'Cache-Control': 'no-store' } });
  }

  // 5) Enviar novo e-mail ou responder thread (com assinatura oficial AMPLIX automática)
  if (path === '/api/email/enviar' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Response.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
    }
    const texto = String(body.bodyText || '').trim();
    if (!texto) return Response.json({ ok: false, error: 'Escreva a mensagem do e-mail.' }, { status: 400 });

    const htmlTexto = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#0f172a;line-height:1.6;">${escHtml(texto).replace(/\r?\n/g, '<br>')}</div>`;
    const usarAss = cfg && cfg.assinaturaAtiva !== false;
    const htmlBody = usarAss ? (htmlTexto + gerarAssinaturaHtmlAmplix(cfg)) : htmlTexto;
    const textoComAss = usarAss
      ? `${texto}\n\n--\n${cfg.nomeRemetente || 'AMPLIX Climatização'}\n${cfg.cargoAssinatura || ''}\n${cfg.unidadeAssinatura || ''}\nWhatsApp: ${cfg.telefoneAssinatura || ''} | ${cfg.siteAssinatura || 'www.grupoamplix.com.br'}`
      : texto;

    const data = await chamarPonteGmail(cfg, {
      action: 'send',
      to: String(body.to || '').trim(),
      subject: String(body.subject || '').trim(),
      threadId: String(body.threadId || '').trim(),
      bodyText: textoComAss,
      htmlBody,
      fromAlias: (cfg && cfg.aliasEmail) || '',
      name: (cfg && cfg.nomeRemetente) || 'AMPLIX Climatização'
    });
    return Response.json(data, { status: data.ok ? 200 : 502 });
  }

  // 6) Ações rápidas (lixeira / marcar lido / não lido)
  if (path === '/api/email/acao' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const acao = String(body?.action || '');
    const id = String(body?.id || '');
    if (!['trash', 'markRead', 'markUnread'].includes(acao) || !id) {
      return Response.json({ ok: false, error: 'Ação inválida.' }, { status: 400 });
    }
    const data = await chamarPonteGmail(cfg, { action: acao, id });
    return Response.json(data, { status: data.ok ? 200 : 502 });
  }

  return null;
}
