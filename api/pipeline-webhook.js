// =========================================================================
// AMPLIX — Receptor de Webhook CRM / Pipeline de Leads (/api/pipeline/*)
// Compatível com Pipeline Lusófono (HMAC-SHA256), Pipedrive, Make, Zapier, n8n
// Isolado fisicamente por unidade (Matriz ou qualquer Filial)
// =========================================================================
import { verifyToken, sanitizeUnidadeId, scopedPath, fbFetch } from './cloud.js';

function gerarSegredoHex() {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return 'axpipe_' + Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function calcularHmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualStr(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (!sa || sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

function primeiroTexto(...vals) {
  for (const v of vals) {
    if (v === null || v === undefined) continue;
    const s = String(v).trim();
    if (s) return s;
  }
  return '';
}

function formatarMoedaSimples(val) {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'string' && val.includes('R$')) return val.trim();
  const num = Number(String(val).replace(/[^\d.,-]/g, '').replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return '';
  return 'R$ ' + num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function extrairDadosPayloadPipeline(payload, eventHeader) {
  const data = (payload && typeof payload.data === 'object' && payload.data) ? payload.data : (payload || {});
  const contact = (data.contact || data.person || data.lead || payload.contact || payload.person || payload.lead || {});
  const org = (data.organization || data.company || data.account || payload.organization || payload.company || {});
  const deal = (data.deal || data.opportunity || payload.deal || {});
  const noteObj = (data.note || data.activity || data.call || payload.note || payload.activity || {});

  const event = primeiroTexto(eventHeader, payload.event, payload.type, data.event, 'pipeline.sync').slice(0, 60);
  const nomeContato = primeiroTexto(
    contact.name, contact.full_name, contact.nome,
    data.contact_name, data.person_name, data.lead_name, data.nome, data.name,
    org.name, org.nome, data.company_name, data.organization_name,
    deal.title, deal.name, payload.name, payload.nome
  ).slice(0, 100);

  const empresa = primeiroTexto(
    org.name, org.nome, contact.company, contact.organization,
    data.company_name, data.organization_name, data.empresa
  ).slice(0, 100);

  const nomeFinal = (nomeContato && empresa && !nomeContato.toLowerCase().includes(empresa.toLowerCase()))
    ? `${nomeContato} (${empresa})`.slice(0, 100)
    : (nomeContato || empresa);

  const telefone = primeiroTexto(
    contact.phone, contact.whatsapp, contact.telefone, contact.mobile,
    data.phone, data.whatsapp, data.telefone,
    Array.isArray(contact.phones) ? (contact.phones[0]?.value || contact.phones[0]) : ''
  ).slice(0, 30);

  const email = primeiroTexto(
    contact.email, data.email,
    Array.isArray(contact.emails) ? (contact.emails[0]?.value || contact.emails[0]) : ''
  ).slice(0, 120);

  const endereco = primeiroTexto(
    contact.city, contact.cidade, contact.location, contact.address, contact.endereco,
    org.address, org.city, data.city, data.cidade, data.location, data.endereco
  ).slice(0, 140);

  const etapa = primeiroTexto(
    deal.stage, deal.stage_name, data.stage, data.etapa, data.status, contact.stage
  ).slice(0, 60);

  const nota = primeiroTexto(
    typeof noteObj === 'string' ? noteObj : '',
    noteObj.content, noteObj.text, noteObj.summary, noteObj.body, noteObj.subject,
    data.note_text, data.summary, data.message, data.mensagem, data.obs, data.notes, payload.message
  ).slice(0, 700);

  const valorFmt = formatarMoedaSimples(
    deal.value ?? deal.amount ?? data.value ?? data.valor ?? data.valorPotencial ?? ''
  );

  const interesse = primeiroTexto(
    deal.title, data.aparelhos, data.servico, data.interest, data.product,
    etapa ? `Pipeline: ${etapa}` : ''
  ).slice(0, 140);

  const lowStage = `${event} ${etapa}`.toLowerCase();
  let statusFunil = 'lead';
  if (/won|ganho|fechado|ativo|cliente|customer/.test(lowStage)) statusFunil = 'ativo';
  else if (/deal|negoc|proposta|orcamento|orçamento|reuni|meeting|takeover|qualified/.test(lowStage)) statusFunil = 'orcamento';

  const tipoPessoa = (empresa || /ltda|s\.?a\.?|eireli|me\b|corp|inc|studio|group|grupo|cl[ií]nica|hotel|condom[ií]nio/i.test(nomeFinal)) ? 'PJ' : 'PF';

  return {
    event,
    nome: nomeFinal,
    telefone,
    email,
    endereco,
    etapa,
    nota,
    valorPotencial: valorFmt || 'A avaliar',
    aparelhos: interesse || 'Lead via Pipeline',
    statusFunil,
    tipoPessoa
  };
}

function ehAcordoFechadoPipeline(payload, extraido) {
  const data = (payload && typeof payload.data === 'object' && payload.data) ? payload.data : (payload || {});
  const etapaRaw = String(extraido.etapa || data.stage || data.etapa || data.status || '').toLowerCase();
  const eventoRaw = String(extraido.event || '').toLowerCase();
  const dealObj = data.deal || payload?.deal || null;
  const dealStatus = String(dealObj?.status || data.deal_status || '').toLowerCase();

  // Etapas frias/intermediárias explícitas nunca entram como acordo fechado
  if (/mapeado|1[ºo]?\s*contato|2[ºo]?\s*contato|respondeu|em\s*conversa|negocia[cç][aã]o|arquivad|perdido|lost/.test(etapaRaw) && !/takeover|fechado|won|ganho|closed/.test(etapaRaw)) {
    return false;
  }

  if (/takeover|fechado|registrado|won|ganho|closed|acordo/.test(etapaRaw)) return true;
  if (/takeover|deal\.won|deal_won|deal\.closed|fechado|won|ganho/.test(eventoRaw)) return true;
  if (/won|ganho|fechado|closed/.test(dealStatus)) return true;
  if (dealObj && (dealObj.won === true || dealObj.closed === true)) return true;
  return false;
}

function resolverUnidadeAuth(sess, request) {
  const hdr = request.headers.get('X-Amplix-Unidade') || '';
  if (sess.isMatriz && hdr) return sanitizeUnidadeId(hdr);
  return sanitizeUnidadeId(sess.unidadeId || 'matriz');
}

export async function handlePipelineWebhook(request, env, url) {
  const path = url.pathname;

  // 1) GET /api/pipeline/config — Lê configuração, URL e histórico de envios da unidade
  if (path === '/api/pipeline/config' && request.method === 'GET') {
    const sess = await verifyToken(request, env);
    if (!sess || sess.role !== 'gerente') {
      return Response.json({ ok: false, error: 'Apenas Gerência pode acessar a integração do Pipeline.' }, { status: 403 });
    }
    const uid = resolverUnidadeAuth(sess, request);
    const cfgPath = scopedPath(uid, 'amplix_pipeline_config');
    const logPath = scopedPath(uid, 'amplix_pipeline_logs');

    const [rCfg, rLogs] = await Promise.all([
      fbFetch(env, cfgPath, 'GET'),
      fbFetch(env, logPath, 'GET')
    ]);

    let cfg = (rCfg.ok && rCfg.data && typeof rCfg.data === 'object') ? rCfg.data : {};
    if (!cfg.secret) {
      cfg = {
        ativo: true,
        somenteFechado: true,
        exigirAssinatura: false,
        secret: gerarSegredoHex(),
        criadoEm: new Date().toISOString()
      };
      await fbFetch(env, cfgPath, 'PUT', cfg);
    }

    const logs = (rLogs.ok && Array.isArray(rLogs.data)) ? rLogs.data.filter(Boolean).slice(0, 40) : [];
    const origin = url.origin.replace(/^http:/i, 'https:');
    return Response.json({
      ok: true,
      unidadeId: uid,
      webhookUrl: `${origin}/api/pipeline/webhook?unidade=${encodeURIComponent(uid)}`,
      secret: cfg.secret,
      ativo: cfg.ativo !== false,
      somenteFechado: cfg.somenteFechado !== false,
      exigirAssinatura: Boolean(cfg.exigirAssinatura),
      logs
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 2) POST /api/pipeline/config — Atualiza opções ou regenera chave secreta HMAC
  if (path === '/api/pipeline/config' && request.method === 'POST') {
    const sess = await verifyToken(request, env);
    if (!sess || sess.role !== 'gerente') {
      return Response.json({ ok: false, error: 'Apenas Gerência pode alterar a integração do Pipeline.' }, { status: 403 });
    }
    let body = {};
    try { body = await request.json(); } catch {}
    const uid = resolverUnidadeAuth(sess, request);
    const cfgPath = scopedPath(uid, 'amplix_pipeline_config');
    const rCfg = await fbFetch(env, cfgPath, 'GET');
    const atual = (rCfg.ok && rCfg.data && typeof rCfg.data === 'object') ? rCfg.data : {};

    const novoCfg = {
      ativo: typeof body.ativo === 'boolean' ? body.ativo : (atual.ativo !== false),
      somenteFechado: typeof body.somenteFechado === 'boolean' ? body.somenteFechado : (atual.somenteFechado !== false),
      exigirAssinatura: typeof body.exigirAssinatura === 'boolean' ? body.exigirAssinatura : Boolean(atual.exigirAssinatura),
      secret: (body.regenerarSecret || !atual.secret) ? gerarSegredoHex() : atual.secret,
      atualizadoEm: new Date().toISOString()
    };

    await fbFetch(env, cfgPath, 'PUT', novoCfg);
    const origin = url.origin.replace(/^http:/i, 'https:');
    return Response.json({
      ok: true,
      unidadeId: uid,
      webhookUrl: `${origin}/api/pipeline/webhook?unidade=${encodeURIComponent(uid)}`,
      secret: novoCfg.secret,
      ativo: novoCfg.ativo,
      somenteFechado: novoCfg.somenteFechado,
      exigirAssinatura: novoCfg.exigirAssinatura
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 3) POST /api/pipeline/webhook — Recebe leads, notas, ligações e negócios do Pipeline / CRM externo
  if (path === '/api/pipeline/webhook') {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-Pipeline-Event, X-Pipeline-Timestamp, X-Pipeline-Signature, X-Webhook-Secret, Authorization'
        }
      });
    }
    if (request.method === 'GET') {
      return Response.json({ ok: true, service: 'AMPLIX CRM Pipeline Webhook Receptor', status: 'ready' });
    }
    if (request.method !== 'POST') {
      return Response.json({ ok: false, error: 'Método não suportado.' }, { status: 405 });
    }

    const uid = sanitizeUnidadeId(url.searchParams.get('unidade') || 'matriz');
    const cfgPath = scopedPath(uid, 'amplix_pipeline_config');
    const logPath = scopedPath(uid, 'amplix_pipeline_logs');
    const crmPath = scopedPath(uid, 'klimatek_crm_db');

    const rawBody = await request.text();
    const rCfg = await fbFetch(env, cfgPath, 'GET');
    const cfg = (rCfg.ok && rCfg.data && typeof rCfg.data === 'object') ? rCfg.data : { ativo: true, exigirAssinatura: false, secret: '' };

    if (cfg.ativo === false) {
      return Response.json({ ok: false, error: 'Integração Webhook desativada nesta unidade.' }, { status: 403 });
    }

    // Verificação HMAC-SHA256 (suporta X-Pipeline-Signature: sha256=... ou hex puro, com ou sem timestamp)
    const sigHeader = String(request.headers.get('X-Pipeline-Signature') || '').trim();
    const tsHeader = String(request.headers.get('X-Pipeline-Timestamp') || '').trim();
    const secretHeader = String(request.headers.get('X-Webhook-Secret') || url.searchParams.get('secret') || '').trim();

    let assinaturaValida = false;
    if (cfg.secret) {
      if (secretHeader && timingSafeEqualStr(secretHeader, cfg.secret)) {
        assinaturaValida = true;
      } else if (sigHeader) {
        const sigLimpa = sigHeader.replace(/^sha256=/i, '').toLowerCase();
        const esperadoBody = await calcularHmacSha256Hex(cfg.secret, rawBody);
        if (timingSafeEqualStr(sigLimpa, esperadoBody)) {
          assinaturaValida = true;
        } else if (tsHeader) {
          const esperadoTs = await calcularHmacSha256Hex(cfg.secret, `${tsHeader}.${rawBody}`);
          if (timingSafeEqualStr(sigLimpa, esperadoTs)) assinaturaValida = true;
        }
      }
    }

    if (cfg.exigirAssinatura && cfg.secret && !assinaturaValida) {
      return Response.json({ ok: false, error: 'Assinatura HMAC-SHA256 ausente ou inválida.' }, { status: 401 });
    }

    let payload = {};
    try { payload = rawBody ? JSON.parse(rawBody) : {}; } catch {
      return Response.json({ ok: false, error: 'JSON inválido no corpo do webhook.' }, { status: 400 });
    }

    const eventHeader = request.headers.get('X-Pipeline-Event') || '';
    const extraido = extrairDadosPayloadPipeline(payload, eventHeader);
    const agoraISO = new Date().toISOString();
    const hojeISO = agoraISO.split('T')[0];

    const gravarLog = async (entry) => {
      try {
        const rL = await fbFetch(env, logPath, 'GET');
        const lista = (rL.ok && Array.isArray(rL.data)) ? rL.data.filter(Boolean) : [];
        lista.unshift(entry);
        await fbFetch(env, logPath, 'PUT', lista.slice(0, 50));
      } catch {}
    };

    // Evento de teste de conexão ("Testar Conexão" do Pipeline) — nunca cria lead fake no CRM
    const ehTeste = Boolean(payload.test || payload.ping) || /test|ping|health|verify/i.test(extraido.event);
    if (ehTeste) {
      await gravarLog({
        dataHora: agoraISO,
        event: extraido.event,
        contato: 'Teste de Conexão (Pipeline)',
        acao: 'ping_ok',
        hmacOk: assinaturaValida
      });
      return Response.json({
        ok: true,
        status: 'connected',
        unidadeId: uid,
        hmacVerified: assinaturaValida,
        message: 'AMPLIX CRM conectado com sucesso!'
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    // Regra de ouro: só entra no CRM da AMPLIX quando fechar acordo (Takeover / Deal / Fechado)
    const somenteFechado = cfg.somenteFechado !== false;
    const acordoFechado = ehAcordoFechadoPipeline(payload, extraido);
    if (somenteFechado && !acordoFechado) {
      await gravarLog({
        dataHora: agoraISO,
        event: extraido.event,
        contato: extraido.nome || extraido.telefone || extraido.email || '(Em prospecção)',
        acao: 'aguardando_fechamento',
        etapa: extraido.etapa || '',
        hmacOk: assinaturaValida
      });
      return Response.json({
        ok: true,
        ignored: true,
        reason: 'aguardando_fechamento',
        message: 'Empresa ainda em prospecção no Pipeline. Será gravada no CRM AMPLIX automaticamente ao fechar acordo (Takeover / Deal).'
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (!extraido.nome && !extraido.telefone && !extraido.email) {
      await gravarLog({
        dataHora: agoraISO,
        event: extraido.event,
        contato: '(Payload sem contato)',
        acao: 'ignorado',
        hmacOk: assinaturaValida
      });
      return Response.json({
        ok: true,
        ignored: true,
        message: 'Payload recebido, mas sem nome/telefone/e-mail para gravar no CRM.'
      });
    }

    const rCrm = await fbFetch(env, crmPath, 'GET');
    const listaCRM = (rCrm.ok && Array.isArray(rCrm.data)) ? rCrm.data.filter(Boolean) : [];

    const telDig = extraido.telefone.replace(/\D/g, '');
    const emailLow = extraido.email.toLowerCase();
    const nomeLow = (extraido.nome || '').toLowerCase();

    const idxExist = listaCRM.findIndex(c => {
      if (!c) return false;
      const cTel = String(c.telefone || '').replace(/\D/g, '');
      const cEmail = String(c.email || '').trim().toLowerCase();
      const cNome = String(c.nome || '').trim().toLowerCase();
      return (telDig.length >= 8 && cTel && cTel.endsWith(telDig.slice(-8)))
        || (emailLow && cEmail === emailLow)
        || (nomeLow && cNome === nomeLow);
    });

    const resumoNota = (`[Pipeline ${hojeISO} • ${extraido.event}]` +
      (extraido.etapa ? ` Etapa: ${extraido.etapa}.` : '') +
      (extraido.nota ? ` ${extraido.nota}` : '')).replace(/workflow\s*alchemy/gi, 'Pipeline');

    let acao = 'created';
    let clienteId = '';

    if (idxExist !== -1) {
      acao = 'updated';
      const cli = listaCRM[idxExist];
      clienteId = cli.id;
      if (extraido.telefone && !cli.telefone) cli.telefone = extraido.telefone;
      if (extraido.email && !cli.email) cli.email = extraido.email;
      if (extraido.endereco && !cli.endereco) cli.endereco = extraido.endereco;
      if (extraido.valorPotencial && extraido.valorPotencial !== 'A avaliar') cli.valorPotencial = extraido.valorPotencial;
      if (extraido.aparelhos && extraido.aparelhos !== 'Lead via Pipeline') cli.aparelhos = extraido.aparelhos;
      if (acordoFechado) {
        cli.statusFunil = 'ativo';
      } else if (cli.statusFunil === 'lead' && extraido.statusFunil !== 'lead') {
        cli.statusFunil = extraido.statusFunil;
      }
      cli.obs = (cli.obs ? cli.obs + '\n' : '') + resumoNota;
    } else {
      clienteId = 'CRM-PIPE-' + Date.now();
      listaCRM.unshift({
        id: clienteId,
        nome: extraido.nome || extraido.email || extraido.telefone,
        tipoPessoa: extraido.tipoPessoa,
        telefone: extraido.telefone,
        email: extraido.email,
        endereco: extraido.endereco,
        statusFunil: acordoFechado ? 'ativo' : extraido.statusFunil,
        aparelhos: extraido.aparelhos,
        valorPotencial: extraido.valorPotencial,
        origem: acordoFechado ? 'Pipeline (Acordo Fechado)' : 'Pipeline de Leads',
        dataCadastro: hojeISO,
        obs: resumoNota,
        osHistorico: [],
        etiquetaNovo: true,
        pubCiclo: 0,
        pubProximaData: '',
        pubUltimaData: '',
        pubHistorico: []
      });
    }

    await fbFetch(env, crmPath, 'PUT', listaCRM);
    await gravarLog({
      dataHora: agoraISO,
      event: extraido.event,
      contato: extraido.nome || extraido.telefone || extraido.email,
      acao,
      clienteId,
      hmacOk: assinaturaValida
    });

    return Response.json({
      ok: true,
      action: acao,
      clienteId,
      unidadeId: uid,
      event: extraido.event,
      hmacVerified: assinaturaValida
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  return null;
}
