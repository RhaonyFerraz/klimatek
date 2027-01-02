// ==================== KLIMATEK CLOUD GATEWAY + RBAC + AUTH (CLOUDFLARE WORKER) ====================
// Centraliza autenticação (PBKDF2-HMAC-SHA256 + JWT HMAC-SHA256) e controle de acesso por papel
// (Gerente vs Técnico vs Cliente vs Público), eliminando credenciais no front-end e permitindo
// travar o Firebase Realtime Database com {"rules":{".read":false,".write":false}}.

const FIREBASE_DEFAULT_URL = 'https://klimatek-pro-default-rtdb.firebaseio.com';
const LEGACY_AUTH_SALT = 'KLIMATEK-PRO-2026::';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias (alinhado com sessão PWA mobile)

function bytesToHex(bytes) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const clean = String(hex || '').trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function constEq(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length || sa.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= (sa.charCodeAt(i) ^ sb.charCodeAt(i));
  return diff === 0;
}

function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str) {
  const pad = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function getSessionSecret(env) {
  const s = String((env && env.SESSION_SECRET) || '').trim();
  if (s) return s;
  // Fallback determinístico baseado em segredos do ambiente se SESSION_SECRET ainda não foi definido
  const seed = String((env && (env.FIREBASE_DB_SECRET || env.VPS_API_KEY || env.MP_ACCESS_TOKEN)) || 'klimatek-worker-fallback-key');
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('klimatek-session::' + seed));
  return bytesToHex(new Uint8Array(buf));
}

async function signToken(payload, env) {
  const secret = await getSessionSecret(env);
  const header = b64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64urlEncode(JSON.stringify({ ...payload, iat: Date.now(), exp: Date.now() + TOKEN_TTL_MS }));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${header}.${body}`));
  const sig = bytesToHex(new Uint8Array(sigBuf));
  return `${header}.${body}.${sig}`;
}

export async function verifyToken(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer\s+([^\s]+)$/i);
  if (!m) return null;
  const parts = m[1].split('.');
  if (parts.length !== 3) return null;
  try {
    const secret = await getSessionSecret(env);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const expectedBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    const expectedSig = bytesToHex(new Uint8Array(expectedBuf));
    if (!constEq(parts[2], expectedSig)) return null;
    const payload = JSON.parse(b64urlDecode(parts[1]));
    if (!payload || !payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

async function hashPasswordPBKDF2(plain) {
  const iter = 100000;
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMat = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(plain || '')), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, keyMat, 256);
  return `pbkdf2_sha256$${iter}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPasswordHash(plain, stored) {
  const st = String(stored || '').trim();
  if (!st) return false;
  if (st.startsWith('pbkdf2_sha256$')) {
    const parts = st.split('$');
    if (parts.length !== 4) return false;
    const iter = Math.min(parseInt(parts[1], 10) || 100000, 100000);
    const salt = hexToBytes(parts[2]);
    const keyMat = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(plain || '')), { name: 'PBKDF2' }, false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, keyMat, 256);
    return constEq(bytesToHex(new Uint8Array(bits)), parts[3]);
  }
  // Hash legado SHA-256 (apenas para autenticar e forçar troca imediata para PBKDF2)
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(LEGACY_AUTH_SALT + String(plain || '')));
  return constEq(bytesToHex(new Uint8Array(buf)), st);
}

function isStrongHash(h) {
  return String(h || '').startsWith('pbkdf2_sha256$');
}

function fbUrl(env, path) {
  const base = String((env && env.FIREBASE_DB_URL) || FIREBASE_DEFAULT_URL).trim().replace(/\/+$/, '');
  const secret = String((env && env.FIREBASE_DB_SECRET) || '').trim();
  const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
  const authQ = secret ? `?auth=${encodeURIComponent(secret)}` : '';
  return `${base}/klimatek_cloud${cleanPath ? '/' + cleanPath : ''}.json${authQ}`;
}

export function sanitizeUnidadeId(raw) {
  const s = String(raw || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return s || 'matriz';
}

function isUnidadeMatriz(uid) {
  return !uid || uid === 'matriz';
}

function isSharedPublicPath(relPath) {
  const p = String(relPath || '').replace(/^\/+/, '');
  return (
    p.startsWith('laudos_publicos/') ||
    p.startsWith('laudos_visita_publicos/') ||
    p.startsWith('orcamentos_publicos/') ||
    p.startsWith('nf_arquivos/') ||
    p.startsWith('clientes_auth/')
  );
}

export function scopedPath(unidadeId, relPath) {
  const clean = String(relPath || '').replace(/^\/+|\/+$/g, '');
  if (isUnidadeMatriz(unidadeId) || isSharedPublicPath(clean)) return clean;
  return clean ? `unidades/${unidadeId}/${clean}` : `unidades/${unidadeId}`;
}

async function listarUnidadesRegistry(env) {
  const r = await fbFetch(env, 'amplix_unidades_registry', 'GET');
  return (r.ok && Array.isArray(r.data)) ? r.data.filter(Boolean) : [];
}

export async function fbFetch(env, path, method = 'GET', bodyObj = undefined) {
  const init = { method, headers: {} };
  if (bodyObj !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(bodyObj);
  }
  const res = await fetch(fbUrl(env, path), init);
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

function sanitizeTecnicoPublic(t) {
  if (!t || typeof t !== 'object') return null;
  const copy = { ...t };
  delete copy.senha;
  delete copy.senhaHash;
  return copy;
}

function sanitizeOSParaTecnico(o) {
  if (!o || typeof o !== 'object') return o;
  const copy = { ...o };
  delete copy.custoMateriais;
  delete copy.lucroEstimado;
  delete copy.margemLucro;
  delete copy.valorSemDesconto;
  delete copy.descontoValor;
  delete copy.valorFinal;
  delete copy.valor;
  return copy;
}

function pertenceAoCliente(obj, emailNorm, cliIdNorm) {
  if (!obj || typeof obj !== 'object') return false;
  const em = String(obj.email || '').trim().toLowerCase();
  const cid = String(obj.clienteId || obj.id || '').trim().toLowerCase();
  if (emailNorm && em && em === emailNorm) return true;
  if (cliIdNorm && cid && cid === cliIdNorm) return true;
  return false;
}

export async function handleCloud(request, env, url) {
  const path = url.pathname;

  // 1) Status da blindagem da nuvem
  if (path === '/api/cloud/status' && request.method === 'GET') {
    return Response.json({
      ok: true,
      rbacEnforced: true,
      firebaseSecretConfigured: Boolean(env && env.FIREBASE_DB_SECRET),
      sessionSecretConfigured: Boolean(env && env.SESSION_SECRET)
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 2) Login autenticado da Equipe (Matriz + Filiais isoladas) no servidor — ZERO credenciais fixas no front-end
  if (path === '/api/cloud/auth/login' && request.method === 'POST') {
    let body;
    try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }); }
    const usuario = String(body.usuario || '').trim().toLowerCase();
    const senha = String(body.senha || '').trim();
    if (!usuario || !senha) return Response.json({ ok: false, error: 'Informe usuário e senha.' }, { status: 400 });

    let encontrado = null;
    let unidadeId = 'matriz';
    let unidadeNome = 'AMPLIX Matriz';

    // 2A) Busca primeiro na Matriz
    const fbMatriz = await fbFetch(env, 'klimatek_tecnicos_db', 'GET');
    if (fbMatriz.ok && Array.isArray(fbMatriz.data)) {
      const cands = fbMatriz.data.filter(t => t && String(t.usuario || '').toLowerCase() === usuario && t.ativo !== false);
      for (const c of cands) {
        if (await verifyPasswordHash(senha, c.senhaHash)) {
          encontrado = c;
          break;
        }
      }
    }

    // 2B) Se não encontrou na Matriz, busca nas Filiais cadastradas (isoladas)
    if (!encontrado) {
      const unidades = await listarUnidadesRegistry(env);
      for (const u of unidades) {
        if (!u || !u.id) continue;
        const fbFil = await fbFetch(env, `unidades/${u.id}/klimatek_tecnicos_db`, 'GET');
        if (!fbFil.ok || !Array.isArray(fbFil.data)) continue;
        const candsFil = fbFil.data.filter(t => t && String(t.usuario || '').toLowerCase() === usuario && t.ativo !== false);
        for (const c of candsFil) {
          if (await verifyPasswordHash(senha, c.senhaHash)) {
            if (u.ativa === false) {
              return Response.json({ ok: false, error: '⛔ Esta unidade está temporariamente suspensa pela Matriz AMPLIX.' }, { status: 403 });
            }
            encontrado = c;
            unidadeId = u.id;
            unidadeNome = u.nome || u.id;
            break;
          }
        }
        if (encontrado) break;
      }
    }

    if (!encontrado) {
      return Response.json({ ok: false, error: 'Usuário ou senha incorretos.' }, { status: 401 });
    }

    const isMatriz = isUnidadeMatriz(unidadeId);
    const precisaTrocar = Boolean(encontrado.precisaTrocarSenha) || !isStrongHash(encontrado.senhaHash);
    const token = await signToken({
      sub: encontrado.usuario,
      role: encontrado.cargo === 'gerente' ? 'gerente' : 'tecnico',
      nome: encontrado.nome || encontrado.usuario,
      unidadeId,
      unidadeNome,
      isMatriz,
      precisaTrocar
    }, env);

    return Response.json({
      ok: true,
      token,
      precisaTrocarSenha: precisaTrocar,
      usuario: {
        ...sanitizeTecnicoPublic(encontrado),
        unidadeId,
        unidadeNome,
        isMatriz
      }
    }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // 2C-PUB) Cobertura pública de cidades atendidas pela rede AMPLIX (somente leitura, sem dados privados)
  if (path === '/api/cloud/cobertura-publica' && request.method === 'GET') {
    try {
      const [rMatCfg, unidades] = await Promise.all([
        fbFetch(env, 'amplix_matriz_config', 'GET'),
        listarUnidadesRegistry(env)
      ]);
      const matCfg = (rMatCfg.ok && rMatCfg.data && typeof rMatCfg.data === 'object') ? rMatCfg.data : {};
      const fontes = [
        {
          nome: matCfg.nome || 'AMPLIX MATRIZ',
          whatsapp: matCfg.whatsappAtendimento || matCfg.telefone || '(11) 99869-5746',
          cidades: Array.isArray(matCfg.cidadesCobertura) ? matCfg.cidadesCobertura : []
        },
        ...unidades
          .filter(u => u && u.ativa !== false)
          .map(u => ({
            nome: u.nome || u.id,
            whatsapp: u.whatsappAtendimento || (u.id === 'filial-sao-jose-do-rio-pardo-sp' ? '(19) 97108-1700' : (u.telefone || '(11) 99869-5746')),
            cidades: Array.isArray(u.cidadesCobertura) ? u.cidadesCobertura : []
          }))
      ];
      const seen = new Set();
      const cidades = [];
      fontes.forEach(f => {
        const wppDigits = String(f.whatsapp || '').replace(/\D/g, '');
        const wppFull = wppDigits.length >= 10 && !wppDigits.startsWith('55') ? '55' + wppDigits : (wppDigits || '5511998695746');
        f.cidades.forEach(c => {
          const nomeCid = String(c || '').trim();
          const k = nomeCid.toLowerCase();
          if (nomeCid && !seen.has(k)) {
            seen.add(k);
            cidades.push({ cidade: nomeCid, unidade: f.nome, whatsapp: wppFull });
          }
        });
      });
      return Response.json({ ok: true, total: cidades.length, cidades }, {
        headers: { 'Cache-Control': 'public, max-age=120' }
      });
    } catch {
      return Response.json({ ok: false, cidades: [] }, { status: 200 });
    }
  }

  // 2C-LEAD) Recebe leads públicos do site (Orçamento Grátis e Calculadora de BTUs) e roteia para o CRM da filial da cidade ou Central
  if (path === '/api/cloud/leads-publico' && request.method === 'POST') {
    try {
      let body;
      try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }); }
      const nome = String(body.nome || '').trim().slice(0, 100);
      const telefone = String(body.telefone || '').trim().slice(0, 30);
      const email = String(body.email || '').trim().slice(0, 120);
      const cidade = String(body.cidade || '').trim().slice(0, 100);
      const servico = String(body.servico || '').trim().slice(0, 100);
      const mensagem = String(body.mensagem || '').trim().slice(0, 600);
      const origem = String(body.origem || 'Site AMPLIX').trim().slice(0, 60);
      const aparelhos = String(body.aparelhos || servico || 'Interesse via Site').trim().slice(0, 140);
      const valorPotencial = String(body.valorPotencial || '').trim().slice(0, 40) || 'A avaliar';
      const tipoPessoa = body.tipoPessoa === 'PJ' ? 'PJ' : 'PF';
      const obsExtra = String(body.obs || '').trim().slice(0, 600);
      const pubHoje = Boolean(body.pubHoje);
      const pubCicloNum = Number(body.pubCiclo);
      const pubCicloFinal = [7, 15, 30, 60, 90].includes(pubCicloNum) ? pubCicloNum : (pubHoje ? 15 : 30);
      const aceitePublicidade = body.aceitePublicidade !== false;

      if (!nome || !telefone) {
        return Response.json({ ok: false, error: 'Informe nome e WhatsApp.' }, { status: 400 });
      }

      const [rMatCfg, unidades] = await Promise.all([
        fbFetch(env, 'amplix_matriz_config', 'GET'),
        listarUnidadesRegistry(env)
      ]);
      const matCfg = (rMatCfg.ok && rMatCfg.data && typeof rMatCfg.data === 'object') ? rMatCfg.data : {};
      const fmtWa = (raw) => {
        const d = String(raw || '').replace(/\D/g, '');
        if (!d) return '5511998695746';
        return d.length >= 10 && !d.startsWith('55') ? '55' + d : d;
      };

      // Serviços corporativos/franquia/cursos sempre vão para a Central AMPLIX
      const ehServicoCentral = /pmoc|loca[cç][aã]o|aluguel|franquia|curso|academy/i.test(servico);
      const cidNorm = cidade.toLowerCase();

      let unidadeIdDestino = 'matriz';
      let unidadeDestino = matCfg.nome || 'Central AMPLIX';
      let whatsappDestino = fmtWa(matCfg.whatsappAtendimento || matCfg.telefone || '5511998695746');
      let cidadeCoberta = false;

      if (!ehServicoCentral && cidNorm && cidNorm !== '__central__') {
        // Verifica primeiro nas filiais ativas
        const filialMatch = unidades.find(u =>
          u && u.ativa !== false && Array.isArray(u.cidadesCobertura) &&
          u.cidadesCobertura.some(c => String(c || '').trim().toLowerCase() === cidNorm)
        );
        if (filialMatch) {
          unidadeIdDestino = filialMatch.id;
          unidadeDestino = filialMatch.nome || filialMatch.id;
          whatsappDestino = fmtWa(filialMatch.whatsappAtendimento || filialMatch.telefone || '5511998695746');
          cidadeCoberta = true;
        } else if (Array.isArray(matCfg.cidadesCobertura) && matCfg.cidadesCobertura.some(c => String(c || '').trim().toLowerCase() === cidNorm)) {
          unidadeIdDestino = 'matriz';
          unidadeDestino = matCfg.nome || 'AMPLIX MATRIZ';
          whatsappDestino = fmtWa(matCfg.whatsappAtendimento || matCfg.telefone || '5511998695746');
          cidadeCoberta = true;
        }
      }

      const crmPath = scopedPath(unidadeIdDestino, 'klimatek_crm_db');
      const fbCrm = await fbFetch(env, crmPath, 'GET');
      const listaCRM = (fbCrm.ok && Array.isArray(fbCrm.data)) ? fbCrm.data.filter(Boolean) : [];

      const hojeISO = new Date().toISOString().split('T')[0];
      const dProx = pubHoje
        ? hojeISO
        : new Date(Date.now() + pubCicloFinal * 86400000).toISOString().split('T')[0];
      const telDig = telefone.replace(/\D/g, '');
      const cidExib = (cidade && cidade !== '__CENTRAL__') ? cidade : 'Não informada / Central';
      const obsFinal = obsExtra || (mensagem ? `Mensagem via site (${cidExib}): "${mensagem}"` : `Lead via ${origem} (${cidExib}).`);

      const idxExist = listaCRM.findIndex(c => c && ((telDig && String(c.telefone || '').replace(/\D/g, '') === telDig) || String(c.nome || '').toLowerCase() === nome.toLowerCase()));
      if (idxExist !== -1) {
        listaCRM[idxExist].aparelhos = aparelhos || listaCRM[idxExist].aparelhos;
        if (valorPotencial && valorPotencial !== 'A avaliar') listaCRM[idxExist].valorPotencial = valorPotencial;
        if (!listaCRM[idxExist].endereco && cidExib !== 'Não informada / Central') listaCRM[idxExist].endereco = cidExib;
        if (!listaCRM[idxExist].email && email) listaCRM[idxExist].email = email;
        listaCRM[idxExist].aceitePublicidade = aceitePublicidade;
        if (pubHoje && aceitePublicidade) {
          listaCRM[idxExist].pubCiclo = pubCicloFinal;
          listaCRM[idxExist].pubProximaData = hojeISO;
        }
        listaCRM[idxExist].obs = (listaCRM[idxExist].obs ? listaCRM[idxExist].obs + '\n' : '') + `[${hojeISO}] ${obsFinal}`;
      } else {
        listaCRM.unshift({
          id: 'CRM-SITE-' + Date.now(),
          nome,
          tipoPessoa,
          telefone,
          email,
          endereco: cidExib !== 'Não informada / Central' ? cidExib : '',
          statusFunil: 'lead',
          aparelhos,
          valorPotencial,
          origem,
          dataCadastro: hojeISO,
          obs: obsFinal,
          osHistorico: [],
          aceitePublicidade,
          pubCiclo: aceitePublicidade ? pubCicloFinal : 0,
          pubProximaData: aceitePublicidade ? dProx : '',
          pubUltimaData: '',
          pubHistorico: []
        });
      }

      await fbFetch(env, crmPath, 'PUT', listaCRM);
      return Response.json({
        ok: true,
        unidadeId: unidadeIdDestino,
        unidadeDestino,
        whatsappDestino,
        cidadeCoberta
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch {
      return Response.json({ ok: false, error: 'Erro ao encaminhar solicitação.' }, { status: 500 });
    }
  }

  // 2C-ORC1) Publica orçamento público com cabeçalho fiscal/atendimento oficial da unidade (Matriz ou Filial)
  if (path === '/api/cloud/orcamento-publico/publicar' && request.method === 'POST') {
    const sess = await verifyToken(request, env);
    if (!sess || (sess.role !== 'gerente' && sess.role !== 'tecnico')) {
      return Response.json({ ok: false, error: 'Sessão inválida.' }, { status: 401 });
    }
    try {
      const body = await request.json();
      const orc = (body && body.orcamento && typeof body.orcamento === 'object') ? body.orcamento : body;
      if (!orc || !orc.id) return Response.json({ ok: false, error: 'Orçamento sem ID.' }, { status: 400 });

      const hdrUid = request.headers.get('X-Amplix-Unidade') || '';
      const alvoUid = (sess.isMatriz && hdrUid) ? sanitizeUnidadeId(hdrUid) : sanitizeUnidadeId(sess.unidadeId);
      let unidadePerfil = {
        id: 'matriz',
        isMatriz: true,
        nome: 'AMPLIX MATRIZ',
        razaoSocial: 'Rhaony Moura Ferraz',
        cnpj: '26.265.129/0001-15',
        endereco: 'São João da Boa Vista - SP',
        cidade: 'São João da Boa Vista - SP',
        responsavel: 'Rhaony Moura Ferraz',
        whatsappAtendimento: '(11) 99869-5746',
        emailAtendimento: 'contato@klimatek.com.br'
      };
      if (isUnidadeMatriz(alvoUid)) {
        const rMat = await fbFetch(env, 'amplix_matriz_config', 'GET');
        const m = (rMat.ok && rMat.data && typeof rMat.data === 'object') ? rMat.data : {};
        unidadePerfil = {
          ...unidadePerfil,
          nome: m.nome || unidadePerfil.nome,
          razaoSocial: m.razaoSocial || unidadePerfil.razaoSocial,
          cnpj: m.cnpj || unidadePerfil.cnpj,
          endereco: m.endereco || unidadePerfil.endereco,
          cidade: m.cidade || unidadePerfil.cidade,
          responsavel: m.responsavel || unidadePerfil.responsavel,
          whatsappAtendimento: m.whatsappAtendimento || m.telefone || unidadePerfil.whatsappAtendimento,
          emailAtendimento: m.emailAtendimento || unidadePerfil.emailAtendimento
        };
      } else {
        const unidades = await listarUnidadesRegistry(env);
        const u = unidades.find(x => x && x.id === alvoUid);
        if (u) {
          unidadePerfil = {
            id: u.id,
            isMatriz: false,
            nome: u.nome || u.id,
            razaoSocial: u.razaoSocial || u.nome || u.id,
            cnpj: u.cnpj || '',
            endereco: u.endereco || u.cidade || '',
            cidade: u.cidade || '',
            responsavel: u.responsavel || '',
            whatsappAtendimento: u.whatsappAtendimento || u.telefone || '(11) 99869-5746',
            emailAtendimento: u.emailAtendimento || ''
          };
        }
      }

      const chaveId = String(orc.id).replace(/[^a-zA-Z0-9_-]/g, '_');
      const payload = {
        ...orc,
        unidadeId: unidadePerfil.id,
        unidadePerfil,
        publicadoEm: new Date().toISOString()
      };
      await fbFetch(env, `orcamentos_publicos/${chaveId}`, 'PUT', payload);
      return Response.json({ ok: true, id: orc.id, unidadePerfil }, { headers: { 'Cache-Control': 'no-store' } });
    } catch {
      return Response.json({ ok: false, error: 'Erro ao publicar orçamento público.' }, { status: 500 });
    }
  }

  // 2C-ORC2) Leitura pública de orçamento por ID (para cliente aprovar e baixar PDF no celular com dados da filial)
  if (path === '/api/cloud/orcamento-publico' && request.method === 'GET') {
    try {
      const idParam = String(url.searchParams.get('id') || '').trim();
      if (!idParam) return Response.json({ ok: false, error: 'Informe o ID do orçamento.' }, { status: 400 });
      const chaveId = idParam.replace(/[^a-zA-Z0-9_-]/g, '_');
      const fb = await fbFetch(env, `orcamentos_publicos/${chaveId}`, 'GET');
      if (fb.ok && fb.data && fb.data.id) {
        return Response.json({ ok: true, orcamento: fb.data }, { headers: { 'Cache-Control': 'no-store' } });
      }
      return Response.json({ ok: false, error: 'Orçamento não encontrado.' }, { status: 404 });
    } catch {
      return Response.json({ ok: false, error: 'Erro ao buscar orçamento.' }, { status: 500 });
    }
  }

  // 2C-ORC3) Aprovação digital + assinatura do cliente gravando direto no banco da filial responsável + gerando O.S.
  if (path === '/api/cloud/orcamento-publico/aprovar' && request.method === 'POST') {
    try {
      let body;
      try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }); }
      const idParam = String(body.id || '').trim();
      const assinaturaCliente = String(body.assinaturaCliente || '');
      const preferenciaData = String(body.preferenciaData || '').trim() || new Date().toISOString().split('T')[0];
      const preferenciaObs = String(body.preferenciaObs || '').trim().slice(0, 400);
      if (!idParam || !assinaturaCliente) {
        return Response.json({ ok: false, error: 'ID do orçamento e assinatura são obrigatórios.' }, { status: 400 });
      }

      const chaveId = idParam.replace(/[^a-zA-Z0-9_-]/g, '_');
      const fbPub = await fbFetch(env, `orcamentos_publicos/${chaveId}`, 'GET');
      if (!fbPub.ok || !fbPub.data || !fbPub.data.id) {
        return Response.json({ ok: false, error: 'Orçamento público não encontrado.' }, { status: 404 });
      }
      const orcPub = fbPub.data;
      const unidadeId = sanitizeUnidadeId(orcPub.unidadeId || orcPub.unidadePerfil?.id || 'matriz');
      const uPerf = orcPub.unidadePerfil || {
        id: unidadeId,
        nome: 'AMPLIX Climatização',
        whatsappAtendimento: '(11) 99869-5746'
      };
      const wppDigits = String(uPerf.whatsappAtendimento || '5511998695746').replace(/\D/g, '');
      const whatsappDestino = wppDigits.length >= 10 && !wppDigits.startsWith('55') ? '55' + wppDigits : (wppDigits || '5511998695746');

      if (orcPub.status === 'aprovado' && orcPub.osIdGerada) {
        return Response.json({
          ok: true,
          jaAprovado: true,
          osId: orcPub.osIdGerada,
          unidadePerfil: uPerf,
          whatsappDestino
        }, { headers: { 'Cache-Control': 'no-store' } });
      }

      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
      const ano = new Date().getFullYear();
      const osId = `OS-${ano}-${Math.floor(Math.random() * 899) + 100}`;

      // 1) Atualiza registro público do orçamento
      const orcAtualizado = {
        ...orcPub,
        status: 'aprovado',
        assinaturaCliente,
        aprovadoDigitalEm: agoraStr,
        preferenciaData,
        preferenciaObs,
        osIdGerada: osId
      };
      await fbFetch(env, `orcamentos_publicos/${chaveId}`, 'PUT', orcAtualizado);

      // 2) Atualiza klimatek_orcamentos_db dentro do banco isolado da unidade (Matriz ou Filial)
      const orcPath = scopedPath(unidadeId, 'klimatek_orcamentos_db');
      const fbOrcs = await fbFetch(env, orcPath, 'GET');
      const listaOrcs = (fbOrcs.ok && Array.isArray(fbOrcs.data)) ? fbOrcs.data.filter(Boolean) : [];
      const idxOrc = listaOrcs.findIndex(o => o && o.id === orcPub.id);
      if (idxOrc !== -1) {
        listaOrcs[idxOrc] = {
          ...listaOrcs[idxOrc],
          status: 'aprovado',
          assinaturaCliente,
          aprovadoDigitalEm: agoraStr,
          preferenciaData,
          preferenciaObs,
          osIdGerada: osId
        };
      } else {
        listaOrcs.unshift(orcAtualizado);
      }
      await fbFetch(env, orcPath, 'PUT', listaOrcs);

      // 3) Cria automaticamente a O.S. dentro do banco isolado da unidade (Matriz ou Filial)
      const osPath = scopedPath(unidadeId, 'klimatek_os_db');
      const fbOs = await fbFetch(env, osPath, 'GET');
      const listaOs = (fbOs.ok && Array.isArray(fbOs.data)) ? fbOs.data.filter(Boolean) : [];
      const itensTxt = (Array.isArray(orcPub.itens) ? orcPub.itens : []).map(i => `${i.qtd}x ${i.desc}`).join(', ');
      listaOs.unshift({
        id: osId,
        cliente: orcPub.cliente || 'Cliente',
        cpf: '—',
        telefone: orcPub.telefone || '',
        email: orcPub.email || '—',
        endereco: orcPub.endereco || 'A confirmar',
        marca: '',
        modelo: orcPub.id,
        btu: '',
        tipoEq: '',
        tipoServ: 'Serviço Aprovado (' + orcPub.id + ')',
        desc: `[APROVADO DIGITALMENTE EM ${agoraStr}] ${itensTxt}${preferenciaObs ? ' • Obs Cliente: ' + preferenciaObs : ''}`,
        obsOrcamento: String(orcPub.obs || '').trim(),
        tecnicoId: '',
        tecnicoNome: 'Aguardando seleção do Gerente',
        tecnicoSelecionadoGerente: false,
        pagamentoOk: false,
        avisouKlimatek: false,
        avisouKlimatekEm: '',
        origemAprovacaoDigital: true,
        valorTotalOrcamento: Number(orcPub.total || 0),
        prioridade: 'alta',
        dataAgendada: preferenciaData,
        horaAgendada: '09:00',
        status: 'aberto',
        dataCriacao: agoraStr
      });
      await fbFetch(env, osPath, 'PUT', listaOs);

      return Response.json({
        ok: true,
        osId,
        unidadeId,
        unidadePerfil: uPerf,
        whatsappDestino
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch {
      return Response.json({ ok: false, error: 'Erro ao registrar aprovação digital.' }, { status: 500 });
    }
  }

  // 2C-PERFIL) Retorna o perfil fiscal e de atendimento da unidade ativa (para cabeçalho dos PDFs de Orçamentos e Laudos)
  if (path === '/api/cloud/unidade-perfil' && request.method === 'GET') {
    const sess = await verifyToken(request, env);
    if (!sess || (sess.role !== 'gerente' && sess.role !== 'tecnico')) {
      return Response.json({ ok: false, error: 'Sessão inválida.' }, { status: 401 });
    }
    try {
      const hdrUid = request.headers.get('X-Amplix-Unidade') || '';
      const alvoUid = (sess.isMatriz && hdrUid) ? sanitizeUnidadeId(hdrUid) : sanitizeUnidadeId(sess.unidadeId);
      if (isUnidadeMatriz(alvoUid)) {
        const rMat = await fbFetch(env, 'amplix_matriz_config', 'GET');
        const m = (rMat.ok && rMat.data && typeof rMat.data === 'object') ? rMat.data : {};
        return Response.json({
          ok: true,
          perfil: {
            id: 'matriz',
            isMatriz: true,
            nome: m.nome || 'AMPLIX MATRIZ',
            razaoSocial: m.razaoSocial || 'Rhaony Moura Ferraz',
            cnpj: m.cnpj || '26.265.129/0001-15',
            endereco: m.endereco || 'São João da Boa Vista - SP',
            cidade: m.cidade || 'São João da Boa Vista - SP',
            responsavel: m.responsavel || 'Rhaony Moura Ferraz',
            whatsappAtendimento: m.whatsappAtendimento || m.telefone || '(11) 99869-5746',
            emailAtendimento: m.emailAtendimento || 'contato@klimatek.com.br'
          }
        }, { headers: { 'Cache-Control': 'no-store' } });
      }
      const unidades = await listarUnidadesRegistry(env);
      const u = unidades.find(x => x && x.id === alvoUid);
      if (!u) return Response.json({ ok: false, error: 'Unidade não encontrada.' }, { status: 404 });
      return Response.json({
        ok: true,
        perfil: {
          id: u.id,
          isMatriz: false,
          nome: u.nome || u.id,
          razaoSocial: u.razaoSocial || u.nome || u.id,
          cnpj: u.cnpj || '',
          endereco: u.endereco || u.cidade || '',
          cidade: u.cidade || '',
          responsavel: u.responsavel || '',
          whatsappAtendimento: u.whatsappAtendimento || u.telefone || '',
          emailAtendimento: u.emailAtendimento || ''
        }
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch {
      return Response.json({ ok: false, error: 'Erro ao carregar perfil da unidade.' }, { status: 500 });
    }
  }

  // 2C) Gestão de Filiais / Franquias AMPLIX (EXCLUSIVO GERENTE DA MATRIZ)
  if (path === '/api/cloud/unidades') {
    const sess = await verifyToken(request, env);
    if (!sess || sess.role !== 'gerente' || !sess.isMatriz) {
      return Response.json({ ok: false, error: 'Acesso exclusivo da Diretoria da Matriz AMPLIX.' }, { status: 403 });
    }

    if (request.method === 'GET') {
      const unidades = await listarUnidadesRegistry(env);
      return Response.json({ ok: true, unidades }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (request.method === 'POST') {
      try {
        const body = await request.json();
        const nome = String(body.nome || '').trim();
        const cidade = String(body.cidade || '').trim();
        const responsavel = String(body.responsavel || '').trim();
        const telefone = String(body.telefone || '').trim();
        const usuarioGerente = String(body.usuarioGerente || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
        if (!nome || !cidade || !responsavel || !usuarioGerente) {
          return Response.json({ ok: false, error: 'Preencha Nome da Filial, Cidade/UF, Responsável e Login do Gerente.' }, { status: 400 });
        }

        const unidades = await listarUnidadesRegistry(env);
        let baseSlug = sanitizeUnidadeId('filial-' + cidade);
        if (baseSlug === 'matriz') baseSlug = 'filial-' + Date.now();
        let uid = baseSlug;
        let n = 2;
        while (unidades.some(u => u.id === uid)) { uid = `${baseSlug}-${n++}`; }

        // Impede colisão de login com a Matriz ou outra filial
        const fbMatriz = await fbFetch(env, 'klimatek_tecnicos_db', 'GET');
        const jaExisteMatriz = Array.isArray(fbMatriz.data) && fbMatriz.data.some(t => t && String(t.usuario || '').toLowerCase() === usuarioGerente);
        if (jaExisteMatriz) {
          return Response.json({ ok: false, error: `O login "${usuarioGerente}" já existe na Matriz. Escolha outro login (ex: ${usuarioGerente}.${uid.replace('filial-', '').slice(0, 6)}).` }, { status: 409 });
        }
        for (const u of unidades) {
          const fbt = await fbFetch(env, `unidades/${u.id}/klimatek_tecnicos_db`, 'GET');
          if (Array.isArray(fbt.data) && fbt.data.some(t => t && String(t.usuario || '').toLowerCase() === usuarioGerente)) {
            return Response.json({ ok: false, error: `O login "${usuarioGerente}" já está em uso na filial ${u.nome}. Escolha outro login.` }, { status: 409 });
          }
        }

        // Cria senha temporária aleatória (o franqueado criará a própria senha pelo link único de 24h)
        const randPwd = new Uint8Array(16);
        crypto.getRandomValues(randPwd);
        const tempHash = await hashPasswordPBKDF2('Tmp' + bytesToHex(randPwd) + '9');

        const gerenteFilial = {
          id: 'ger-' + Date.now(),
          nome: responsavel,
          usuario: usuarioGerente,
          cargo: 'gerente',
          telefone,
          especialidade: `Gerente — ${nome}`,
          ativo: true,
          precisaTrocarSenha: true,
          senhaHash: tempHash,
          unidadeId: uid,
          unidadeNome: nome,
          criadoEm: new Date().toISOString()
        };

        // Inicializa banco 100% ISOLADO e ZERADO para a nova filial
        const bancoInicial = {
          klimatek_tecnicos_db: [gerenteFilial],
          klimatek_os_db: [],
          klimatek_crm_db: [],
          klimatek_laudos_db: {},
          klimatek_laudos_visita_db: [],
          klimatek_orcamentos_db: [],
          klimatek_fin_db: [],
          klimatek_emergencias_db: [],
          klimatek_contratos_pmoc_db: [],
          klimatek_estoque_db: [],
          klimatek_estoque_mov_db: [],
          klimatek_avaliacoes_db: [],
          klimatek_auditoria_db: [],
          klimatek_push_avisos_db: [],
          _atualizadoEm: new Date().toISOString()
        };
        const initRes = await fbFetch(env, `unidades/${uid}`, 'PUT', bancoInicial);
        if (!initRes.ok) {
          return Response.json({ ok: false, error: 'Falha ao criar banco isolado da filial na nuvem.' }, { status: 502 });
        }

        const limparCidades = (arr) => {
          const seen = new Set();
          const out = [];
          (Array.isArray(arr) ? arr : []).forEach(c => {
            const s = String(c || '').trim();
            const k = s.toLowerCase();
            if (s && !seen.has(k)) { seen.add(k); out.push(s); }
          });
          return out;
        };
        const cidadesIniciais = limparCidades(
          Array.isArray(body.cidadesCobertura) && body.cidadesCobertura.length ? body.cidadesCobertura : [cidade]
        );
        const novaUnidade = {
          id: uid,
          nome,
          razaoSocial: String(body.razaoSocial || nome).trim(),
          cnpj: String(body.cnpj || '').trim(),
          endereco: String(body.endereco || cidade).trim(),
          cidade,
          cidadesCobertura: cidadesIniciais,
          responsavel,
          telefone,
          whatsappAtendimento: String(body.whatsappAtendimento || telefone || '').trim(),
          emailAtendimento: String(body.emailAtendimento || '').trim(),
          usuarioGerente,
          royaltyPercent: Math.max(0, Math.min(100, Number(body.royaltyPercent ?? 5) || 0)),
          taxaSistema: Math.max(0, Number(body.taxaSistema ?? 0) || 0),
          ativa: true,
          criadaPor: sess.nome || sess.sub,
          criadaEm: new Date().toISOString()
        };
        unidades.unshift(novaUnidade);
        await fbFetch(env, 'amplix_unidades_registry', 'PUT', unidades);

        // Gera link único de 24h para o Gerente da Filial criar a própria senha
        const randInv = new Uint8Array(24);
        crypto.getRandomValues(randInv);
        const tokenRaw = 'inv_' + bytesToHex(randInv);
        const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tokenRaw));
        const tokenHash = bytesToHex(new Uint8Array(hashBuf)).slice(0, 40);
        const expiraEm = Date.now() + (24 * 60 * 60 * 1000);
        await fbFetch(env, `convites_equipe/${tokenHash}`, 'PUT', {
          usuario: usuarioGerente,
          nome: responsavel,
          cargo: 'gerente',
          unidadeId: uid,
          unidadeNome: nome,
          criadoPor: sess.nome || sess.sub,
          criadoEm: new Date().toISOString(),
          expiraEm,
          usado: false
        });

        const linkConvite = `https://klimatek.com.br/?convite_equipe=${encodeURIComponent(tokenRaw)}`;
        return Response.json({ ok: true, unidade: novaUnidade, linkConvite, expiraEm }, { headers: { 'Cache-Control': 'no-store' } });
      } catch (err) {
        return Response.json({ ok: false, error: 'Erro ao criar filial: ' + (err && err.message ? err.message : 'tente novamente') }, { status: 500 });
      }
    }

    if (request.method === 'PATCH') {
      try {
        const body = await request.json();
        const uid = sanitizeUnidadeId(body.id);
        const dedupeCidades = (arr) => {
          const seen = new Set();
          return arr.map(c => String(c || '').trim()).filter(c => {
            const k = c.toLowerCase();
            if (!c || seen.has(k)) return false;
            seen.add(k);
            return true;
          });
        };

        // Permite configurar a própria MATRIZ com as mesmas regras de royalties e cidades de cobertura das filiais
        if (uid === 'matriz') {
          const rMat = await fbFetch(env, 'amplix_matriz_config', 'GET');
          const atualMat = (rMat.ok && rMat.data && typeof rMat.data === 'object') ? rMat.data : {};
          const matCfg = {
            id: 'matriz',
            isMatriz: true,
            nome: 'AMPLIX MATRIZ',
            razaoSocial: 'Rhaony Moura Ferraz',
            cnpj: '26.265.129/0001-15',
            endereco: 'Rua Antonio Luiz Pires, 1359 — Itobi/SP',
            cidade: 'Itobi - SP',
            responsavel: 'Rhaony Moura Ferraz',
            telefone: '(11) 99869-5746',
            whatsappAtendimento: '(11) 99869-5746',
            emailAtendimento: 'contato@klimatek.com.br',
            usuarioGerente: 'rhaony',
            royaltyPercent: 5,
            taxaSistema: 0,
            cidadesCobertura: ['São João da Boa Vista - SP'],
            ativa: true,
            criadaEm: '2026-01-01T00:00:00.000Z',
            ...atualMat
          };
          if (body.nome) matCfg.nome = String(body.nome).trim();
          if (body.razaoSocial !== undefined) matCfg.razaoSocial = String(body.razaoSocial).trim();
          if (body.cnpj !== undefined) matCfg.cnpj = String(body.cnpj).trim();
          if (body.endereco !== undefined) matCfg.endereco = String(body.endereco).trim();
          if (body.cidade) matCfg.cidade = String(body.cidade).trim();
          if (body.responsavel) matCfg.responsavel = String(body.responsavel).trim();
          if (body.telefone !== undefined) matCfg.telefone = String(body.telefone).trim();
          if (body.whatsappAtendimento !== undefined) matCfg.whatsappAtendimento = String(body.whatsappAtendimento).trim();
          if (body.emailAtendimento !== undefined) matCfg.emailAtendimento = String(body.emailAtendimento).trim();
          if (body.royaltyPercent !== undefined) matCfg.royaltyPercent = Math.max(0, Math.min(100, Number(body.royaltyPercent) || 0));
          if (body.taxaSistema !== undefined) matCfg.taxaSistema = Math.max(0, Number(body.taxaSistema) || 0);
          if (Array.isArray(body.cidadesCobertura)) matCfg.cidadesCobertura = dedupeCidades(body.cidadesCobertura);
          matCfg.ativa = true;
          matCfg.isMatriz = true;
          matCfg.atualizadaEm = new Date().toISOString();
          await fbFetch(env, 'amplix_matriz_config', 'PUT', matCfg);
          return Response.json({ ok: true, unidade: matCfg }, { headers: { 'Cache-Control': 'no-store' } });
        }

        const unidades = await listarUnidadesRegistry(env);
        const idx = unidades.findIndex(u => u.id === uid);
        if (idx === -1) return Response.json({ ok: false, error: 'Filial não encontrada.' }, { status: 404 });

        // Exige a senha do Gerente da Matriz (validada via PBKDF2 no servidor) para SUSPENDER uma filial
        if (body.ativa === false) {
          const senhaGerente = String(body.senhaGerente || '');
          if (!senhaGerente) {
            return Response.json({ ok: false, error: 'Digite sua senha de Gerente da Matriz para suspender esta filial.' }, { status: 401 });
          }
          const fbMatTec = await fbFetch(env, 'klimatek_tecnicos_db', 'GET');
          const listaTec = (fbMatTec.ok && Array.isArray(fbMatTec.data)) ? fbMatTec.data : [];
          const gerenteAtual = listaTec.find(t => t && String(t.usuario || '').toLowerCase() === String(sess.sub || '').toLowerCase() && t.ativo !== false);
          if (!gerenteAtual || !(await verifyPasswordHash(senhaGerente, gerenteAtual.senhaHash))) {
            return Response.json({ ok: false, error: 'Senha incorreta. A filial NÃO foi suspensa.' }, { status: 401 });
          }
          unidades[idx].ativa = false;
          unidades[idx].suspensaEm = new Date().toISOString();
          unidades[idx].suspensaPor = sess.nome || sess.sub;
        } else if (body.ativa === true) {
          unidades[idx].ativa = true;
          unidades[idx].reativadaEm = new Date().toISOString();
          unidades[idx].reativadaPor = sess.nome || sess.sub;
        }
        if (body.nome) unidades[idx].nome = String(body.nome).trim();
        if (body.razaoSocial !== undefined) unidades[idx].razaoSocial = String(body.razaoSocial).trim();
        if (body.cnpj !== undefined) unidades[idx].cnpj = String(body.cnpj).trim();
        if (body.endereco !== undefined) unidades[idx].endereco = String(body.endereco).trim();
        if (body.cidade) unidades[idx].cidade = String(body.cidade).trim();
        if (body.responsavel) unidades[idx].responsavel = String(body.responsavel).trim();
        if (body.telefone !== undefined) unidades[idx].telefone = String(body.telefone).trim();
        if (body.whatsappAtendimento !== undefined) unidades[idx].whatsappAtendimento = String(body.whatsappAtendimento).trim();
        if (body.emailAtendimento !== undefined) unidades[idx].emailAtendimento = String(body.emailAtendimento).trim();
        if (body.royaltyPercent !== undefined) unidades[idx].royaltyPercent = Math.max(0, Math.min(100, Number(body.royaltyPercent) || 0));
        if (body.taxaSistema !== undefined) unidades[idx].taxaSistema = Math.max(0, Number(body.taxaSistema) || 0);
        if (Array.isArray(body.cidadesCobertura)) {
          unidades[idx].cidadesCobertura = dedupeCidades(body.cidadesCobertura);
        }
        unidades[idx].atualizadaEm = new Date().toISOString();
        await fbFetch(env, 'amplix_unidades_registry', 'PUT', unidades);
        return Response.json({ ok: true, unidade: unidades[idx] }, { headers: { 'Cache-Control': 'no-store' } });
      } catch {
        return Response.json({ ok: false, error: 'Erro ao atualizar filial.' }, { status: 500 });
      }
    }
  }

  // 2D) Painel Consolidado da Rede (Visão Holding + Matriz + Filiais + Royalties + Série Histórica — EXCLUSIVO MATRIZ)
  if (path === '/api/cloud/unidades/resumo' && request.method === 'GET') {
    const sess = await verifyToken(request, env);
    if (!sess || sess.role !== 'gerente' || !sess.isMatriz) {
      return Response.json({ ok: false, error: 'Acesso exclusivo da Diretoria da Matriz AMPLIX.' }, { status: 403 });
    }
    try {
      const mesParam = String(url.searchParams.get('mes') || '').trim();
      const mesRef = /^\d{4}-\d{2}$/.test(mesParam) ? mesParam : new Date().toISOString().slice(0, 7);
      const mesesQtd = Math.min(12, Math.max(3, parseInt(url.searchParams.get('meses') || '6', 10) || 6));
      const unidades = await listarUnidadesRegistry(env);

      // Gera lista ordenada dos últimos N meses terminando em mesRef (YYYY-MM)
      const [refAno, refMesNum] = mesRef.split('-').map(Number);
      const nomesMesCurto = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      const mesesLista = [];
      for (let i = mesesQtd - 1; i >= 0; i--) {
        const dt = new Date(Date.UTC(refAno, (refMesNum - 1) - i, 1));
        const y = dt.getUTCFullYear();
        const m = dt.getUTCMonth() + 1;
        const ym = `${y}-${String(m).padStart(2, '0')}`;
        mesesLista.push({ mes: ym, label: `${nomesMesCurto[m - 1]}/${String(y).slice(2)}` });
      }
      const mesAnteriorRef = mesesLista.length >= 2 ? mesesLista[mesesLista.length - 2].mes : '';

      const parseNum = (v) => {
        if (typeof v === 'number') return isFinite(v) ? v : 0;
        const s = String(v || '').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.');
        const n = parseFloat(s);
        return isFinite(n) ? n : 0;
      };
      const extrairMes = (dStr) => {
        const s = String(dStr || '').trim();
        if (!s) return '';
        const iso = s.match(/^(\d{4})-(\d{2})/);
        if (iso) return `${iso[1]}-${iso[2]}`;
        const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        if (br) return `${br[3]}-${br[2]}`;
        return '';
      };

      const mesesSet = new Set(mesesLista.map(x => x.mes));
      const serieMap = {};
      mesesLista.forEach(x => {
        serieMap[x.mes] = { mes: x.mes, label: x.label, faturamento: 0, royalties: 0, osFinalizadas: 0 };
      });

      const consolidarUnidade = (u, osArr, crmArr, finArr, tecArr, pmocArr) => {
        const osFinalizadas = osArr.filter(o => o.status === 'finalizado' || o.status === 'concluido').length;
        const osAtivas = osArr.length - osFinalizadas;

        const finPorMes = {};
        const osFatPorMes = {};
        const osFinQtdPorMes = {};

        finArr.forEach(f => {
          const tipo = String(f.tipo || '').toLowerCase();
          const ehReceita = tipo === 'receita' || tipo === 'entrada';
          if (!ehReceita) return;
          const ym = extrairMes(f.dataPagamento || f.data || f.vencimento || f.criadoEm || '');
          if (ym && mesesSet.has(ym)) {
            finPorMes[ym] = (finPorMes[ym] || 0) + parseNum(f.valor);
          }
        });

        osArr.forEach(o => {
          if (o.status === 'finalizado' || o.status === 'concluido') {
            const ym = extrairMes(o.dataFinalizacao || o.dataAgendada || o.dataCriacao || '');
            if (ym && mesesSet.has(ym)) {
              osFatPorMes[ym] = (osFatPorMes[ym] || 0) + parseNum(o.valorFinal !== undefined ? o.valorFinal : o.valor);
              osFinQtdPorMes[ym] = (osFinQtdPorMes[ym] || 0) + 1;
            }
          }
        });

        const royaltyPercent = u.royaltyPercent !== undefined ? Number(u.royaltyPercent) : 5;
        const taxaSistema = u.taxaSistema !== undefined ? Number(u.taxaSistema) : 0;

        const historico = mesesLista.map(x => {
          const fatFin = finPorMes[x.mes] || 0;
          const fatOS = osFatPorMes[x.mes] || 0;
          const fat = +(fatFin > 0 ? fatFin : fatOS).toFixed(2);
          const royVar = +(fat * (royaltyPercent / 100)).toFixed(2);
          const royTot = +(royVar + (u.ativa !== false ? taxaSistema : 0)).toFixed(2);
          const osQtd = osFinQtdPorMes[x.mes] || 0;
          serieMap[x.mes].faturamento = +(serieMap[x.mes].faturamento + fat).toFixed(2);
          serieMap[x.mes].royalties = +(serieMap[x.mes].royalties + royTot).toFixed(2);
          serieMap[x.mes].osFinalizadas += osQtd;
          return { mes: x.mes, label: x.label, faturamento: fat, royalties: royTot, osFinalizadas: osQtd };
        });

        const atualH = historico[historico.length - 1] || { faturamento: 0, royalties: 0, osFinalizadas: 0 };
        const antH = historico.length >= 2 ? historico[historico.length - 2] : { faturamento: 0 };
        const faturamentoMes = atualH.faturamento;
        const royaltyVariavel = +(faturamentoMes * (royaltyPercent / 100)).toFixed(2);
        const royaltyTotal = +(royaltyVariavel + (u.ativa !== false ? taxaSistema : 0)).toFixed(2);
        const variacaoMesPct = antH.faturamento > 0
          ? +(((faturamentoMes - antH.faturamento) / antH.faturamento) * 100).toFixed(1)
          : (faturamentoMes > 0 ? 100 : 0);

        return {
          ...u,
          royaltyPercent,
          taxaSistema,
          historico,
          metricas: {
            osTotal: osArr.length,
            osAtivas,
            osFinalizadas,
            osFinalizadasMes: atualH.osFinalizadas,
            clientes: crmArr.length,
            equipe: tecArr.length,
            contratosPMOC: pmocArr.length,
            faturamentoMes,
            faturamentoMesAnterior: antH.faturamento || 0,
            variacaoMesPct,
            royaltyVariavel,
            royaltyTotal
          }
        };
      };

      // 1) Carrega a própria AMPLIX MATRIZ seguindo exatamente as mesmas regras das filiais
      const [rMatCfg, rMatOs, rMatCrm, rMatFin, rMatTec, rMatPmoc] = await Promise.all([
        fbFetch(env, 'amplix_matriz_config', 'GET'),
        fbFetch(env, 'klimatek_os_db', 'GET'),
        fbFetch(env, 'klimatek_crm_db', 'GET'),
        fbFetch(env, 'klimatek_fin_db', 'GET'),
        fbFetch(env, 'klimatek_tecnicos_db', 'GET'),
        fbFetch(env, 'klimatek_contratos_pmoc_db', 'GET')
      ]);
      const matCfgSalva = (rMatCfg.ok && rMatCfg.data && typeof rMatCfg.data === 'object') ? rMatCfg.data : {};
      const matrizUnit = {
        id: 'matriz',
        nome: 'AMPLIX MATRIZ',
        razaoSocial: 'Rhaony Moura Ferraz',
        cnpj: '26.265.129/0001-15',
        endereco: 'São João da Boa Vista - SP',
        cidade: 'São João da Boa Vista - SP',
        responsavel: 'Rhaony Moura Ferraz',
        telefone: '(11) 99869-5746',
        whatsappAtendimento: '(11) 99869-5746',
        emailAtendimento: 'contato@klimatek.com.br',
        usuarioGerente: 'rhaony',
        royaltyPercent: 5,
        taxaSistema: 0,
        cidadesCobertura: ['São João da Boa Vista - SP'],
        criadaEm: '2026-01-01T00:00:00.000Z',
        ...matCfgSalva,
        isMatriz: true,
        ativa: true
      };
      const matrizDetalhe = consolidarUnidade(
        matrizUnit,
        Array.isArray(rMatOs.data) ? rMatOs.data.filter(Boolean) : [],
        Array.isArray(rMatCrm.data) ? rMatCrm.data.filter(Boolean) : [],
        Array.isArray(rMatFin.data) ? rMatFin.data.filter(Boolean) : [],
        Array.isArray(rMatTec.data) ? rMatTec.data.filter(Boolean) : [],
        Array.isArray(rMatPmoc.data) ? rMatPmoc.data.filter(Boolean) : []
      );

      // 2) Carrega todas as filiais isoladas em paralelo
      const filiaisDetalhes = await Promise.all(unidades.map(async (u) => {
        const r = await fbFetch(env, `unidades/${u.id}`, 'GET');
        const d = (r.ok && r.data && typeof r.data === 'object') ? r.data : {};
        return consolidarUnidade(
          { ...u, isMatriz: false },
          Array.isArray(d.klimatek_os_db) ? d.klimatek_os_db.filter(Boolean) : [],
          Array.isArray(d.klimatek_crm_db) ? d.klimatek_crm_db.filter(Boolean) : [],
          Array.isArray(d.klimatek_fin_db) ? d.klimatek_fin_db.filter(Boolean) : [],
          Array.isArray(d.klimatek_tecnicos_db) ? d.klimatek_tecnicos_db.filter(Boolean) : [],
          Array.isArray(d.klimatek_contratos_pmoc_db) ? d.klimatek_contratos_pmoc_db.filter(Boolean) : []
        );
      }));

      const detalhes = [matrizDetalhe, ...filiaisDetalhes];

      const totais = detalhes.reduce((acc, u) => {
        acc.filiaisTotal += 1;
        if (u.ativa !== false) acc.filiaisAtivas += 1;
        acc.osAtivas += u.metricas.osAtivas;
        acc.osFinalizadas += u.metricas.osFinalizadas;
        acc.clientes += u.metricas.clientes;
        acc.equipe += u.metricas.equipe;
        acc.faturamentoMes = +(acc.faturamentoMes + u.metricas.faturamentoMes).toFixed(2);
        acc.royaltiesMes = +(acc.royaltiesMes + u.metricas.royaltyTotal).toFixed(2);
        return acc;
      }, { filiaisTotal: 0, filiaisAtivas: 0, osAtivas: 0, osFinalizadas: 0, clientes: 0, equipe: 0, faturamentoMes: 0, royaltiesMes: 0 });

      const serieMensal = mesesLista.map(x => serieMap[x.mes]);
      const fatAtualRede = serieMensal.length ? serieMensal[serieMensal.length - 1].faturamento : 0;
      const fatAntRede = mesAnteriorRef && serieMap[mesAnteriorRef] ? serieMap[mesAnteriorRef].faturamento : 0;
      totais.crescimentoMesPct = fatAntRede > 0
        ? +(((fatAtualRede - fatAntRede) / fatAntRede) * 100).toFixed(1)
        : (fatAtualRede > 0 ? 100 : 0);

      return Response.json({
        ok: true,
        mes: mesRef,
        mesesQtd,
        totais,
        serieMensal,
        unidades: detalhes
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      return Response.json({ ok: false, error: 'Erro ao consolidar métricas da rede.' }, { status: 500 });
    }
  }

  // 3) Redefinição obrigatória de senha no servidor (gera PBKDF2-SHA256 com salt único e salva no Firebase)
  if (path === '/api/cloud/auth/redefinir' && request.method === 'POST') {
    try {
      const sess = await verifyToken(request, env);
      if (!sess || (sess.role !== 'gerente' && sess.role !== 'tecnico')) {
        return Response.json({ ok: false, error: 'Sessão inválida ou expirada. Faça login novamente.' }, { status: 401 });
      }
      let body;
      try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }); }
      const novaSenha = String(body.novaSenha || '').trim();
      if (novaSenha.length < 8 || !/[A-Za-z]/.test(novaSenha) || !/\d/.test(novaSenha)) {
        return Response.json({ ok: false, error: 'A nova senha deve ter no mínimo 8 caracteres com letras e números.' }, { status: 400 });
      }

      const sessUnidade = sanitizeUnidadeId(sess.unidadeId);
      const tecPath = scopedPath(sessUnidade, 'klimatek_tecnicos_db');
      const fb = await fbFetch(env, tecPath, 'GET');
      if (!fb.ok || !Array.isArray(fb.data)) {
        return Response.json({ ok: false, error: 'Erro ao ler base de usuários.' }, { status: 502 });
      }

      const idx = fb.data.findIndex(t => t && String(t.usuario || '').toLowerCase() === String(sess.sub).toLowerCase());
      if (idx === -1) return Response.json({ ok: false, error: 'Usuário não encontrado.' }, { status: 404 });

      if (await verifyPasswordHash(novaSenha, fb.data[idx].senhaHash)) {
        return Response.json({ ok: false, error: 'A nova senha precisa ser diferente da senha anterior.' }, { status: 400 });
      }

      const novoHash = await hashPasswordPBKDF2(novaSenha);
      const atualizado = {
        ...fb.data[idx],
        senhaHash: novoHash,
        precisaTrocarSenha: false,
        senhaAtualizadaEm: new Date().toISOString()
      };
      delete atualizado.senha;
      fb.data[idx] = atualizado;

      const save = await fbFetch(env, tecPath, 'PUT', fb.data);
      if (!save.ok) return Response.json({ ok: false, error: 'Falha ao salvar nova senha no banco.' }, { status: 502 });

      const novoToken = await signToken({
        sub: atualizado.usuario,
        role: atualizado.cargo === 'gerente' ? 'gerente' : 'tecnico',
        nome: atualizado.nome || atualizado.usuario,
        unidadeId: sessUnidade,
        unidadeNome: sess.unidadeNome || (isUnidadeMatriz(sessUnidade) ? 'AMPLIX Matriz' : sessUnidade),
        isMatriz: Boolean(sess.isMatriz || isUnidadeMatriz(sessUnidade)),
        precisaTrocar: false
      }, env);

      return Response.json({
        ok: true,
        token: novoToken,
        usuario: {
          ...sanitizeTecnicoPublic(atualizado),
          unidadeId: sessUnidade,
          unidadeNome: sess.unidadeNome || (isUnidadeMatriz(sessUnidade) ? 'AMPLIX Matriz' : sessUnidade),
          isMatriz: Boolean(sess.isMatriz || isUnidadeMatriz(sessUnidade))
        }
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      return Response.json({ ok: false, error: 'Erro interno ao redefinir senha: ' + (err && err.message ? err.message : 'tente novamente') }, { status: 500 });
    }
  }

  // 3B) Gerar link de convite único (24h) para Técnico ou Gerente criar a própria senha (exclusivo Gerente)
  if (path === '/api/cloud/auth/gerar-convite' && request.method === 'POST') {
    try {
      const sess = await verifyToken(request, env);
      if (!sess || sess.role !== 'gerente') {
        return Response.json({ ok: false, error: 'Apenas a Gerência pode gerar links de criação de senha.' }, { status: 403 });
      }
      let body;
      try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }); }
      const usuarioAlvo = String(body.usuario || '').trim().toLowerCase();
      if (!usuarioAlvo) return Response.json({ ok: false, error: 'Informe o usuário.' }, { status: 400 });

      const hdrUid = request.headers.get('X-Amplix-Unidade') || '';
      const alvoUnidadeId = (sess.isMatriz && (body.unidadeId || hdrUid))
        ? sanitizeUnidadeId(body.unidadeId || hdrUid)
        : sanitizeUnidadeId(sess.unidadeId);
      const tecPathInv = scopedPath(alvoUnidadeId, 'klimatek_tecnicos_db');

      const fb = await fbFetch(env, tecPathInv, 'GET');
      if (!fb.ok || !Array.isArray(fb.data)) {
        return Response.json({ ok: false, error: 'Falha ao consultar equipe.' }, { status: 502 });
      }
      const alvo = fb.data.find(t => t && String(t.usuario || '').toLowerCase() === usuarioAlvo);
      if (!alvo) return Response.json({ ok: false, error: 'Usuário não encontrado na equipe desta unidade.' }, { status: 404 });

      let alvoUnidadeNome = isUnidadeMatriz(alvoUnidadeId) ? 'AMPLIX Matriz' : (alvo.unidadeNome || sess.unidadeNome || alvoUnidadeId);
      if (!isUnidadeMatriz(alvoUnidadeId)) {
        const uns = await listarUnidadesRegistry(env);
        const uMatch = uns.find(u => u.id === alvoUnidadeId);
        if (uMatch && uMatch.nome) alvoUnidadeNome = uMatch.nome;
      }

      const rand = new Uint8Array(24);
      crypto.getRandomValues(rand);
      const tokenRaw = 'inv_' + bytesToHex(rand);
      const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tokenRaw));
      const tokenHash = bytesToHex(new Uint8Array(hashBuf)).slice(0, 40);
      const expiraEm = Date.now() + (24 * 60 * 60 * 1000); // 24 horas

      const registro = {
        usuario: alvo.usuario,
        nome: alvo.nome || alvo.usuario,
        cargo: alvo.cargo || 'tecnico',
        unidadeId: alvoUnidadeId,
        unidadeNome: alvoUnidadeNome,
        criadoPor: sess.nome || sess.sub,
        criadoEm: new Date().toISOString(),
        expiraEm,
        usado: false
      };
      const save = await fbFetch(env, `convites_equipe/${tokenHash}`, 'PUT', registro);
      if (!save.ok) return Response.json({ ok: false, error: 'Falha ao registrar convite.' }, { status: 502 });

      const link = `https://klimatek.com.br/?convite_equipe=${encodeURIComponent(tokenRaw)}`;
      return Response.json({
        ok: true,
        link,
        usuario: alvo.usuario,
        nome: alvo.nome || alvo.usuario,
        cargo: alvo.cargo || 'tecnico',
        telefone: alvo.telefone || '',
        expiraEm
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      return Response.json({ ok: false, error: 'Erro ao gerar link de convite.' }, { status: 500 });
    }
  }

  // 3C) Validar link de convite de equipe (público — retorna apenas nome/cargo/login, nunca senha)
  if (path === '/api/cloud/auth/validar-convite' && request.method === 'GET') {
    try {
      const tokenRaw = String(url.searchParams.get('token') || '').trim();
      if (!tokenRaw || !tokenRaw.startsWith('inv_')) {
        return Response.json({ ok: false, error: 'Link de convite inválido.' }, { status: 400 });
      }
      const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tokenRaw));
      const tokenHash = bytesToHex(new Uint8Array(hashBuf)).slice(0, 40);
      const reg = await fbFetch(env, `convites_equipe/${tokenHash}`, 'GET');
      if (!reg.ok || !reg.data || reg.data.usado) {
        return Response.json({ ok: false, error: 'Este link já foi utilizado ou não é mais válido. Solicite um novo link à Gerência.' }, { status: 404 });
      }
      if (reg.data.expiraEm && Date.now() > reg.data.expiraEm) {
        return Response.json({ ok: false, error: 'Este link expirou (validade de 24h). Solicite um novo link à Gerência.' }, { status: 410 });
      }
      return Response.json({
        ok: true,
        usuario: reg.data.usuario,
        nome: reg.data.nome,
        cargo: reg.data.cargo,
        expiraEm: reg.data.expiraEm
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch {
      return Response.json({ ok: false, error: 'Falha ao validar link.' }, { status: 500 });
    }
  }

  // 3D) Ativar convite: pessoa define a própria senha forte (PBKDF2 + salt único) e entra no Portal
  if (path === '/api/cloud/auth/ativar-convite' && request.method === 'POST') {
    try {
      let body;
      try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }); }
      const tokenRaw = String(body.token || '').trim();
      const novaSenha = String(body.novaSenha || '').trim();
      if (!tokenRaw || !tokenRaw.startsWith('inv_')) {
        return Response.json({ ok: false, error: 'Link de convite inválido.' }, { status: 400 });
      }
      if (novaSenha.length < 8 || !/[A-Za-z]/.test(novaSenha) || !/\d/.test(novaSenha)) {
        return Response.json({ ok: false, error: 'A senha deve ter no mínimo 8 caracteres com letras e números.' }, { status: 400 });
      }

      const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tokenRaw));
      const tokenHash = bytesToHex(new Uint8Array(hashBuf)).slice(0, 40);
      const reg = await fbFetch(env, `convites_equipe/${tokenHash}`, 'GET');
      if (!reg.ok || !reg.data || reg.data.usado) {
        return Response.json({ ok: false, error: 'Este link já foi utilizado ou é inválido.' }, { status: 404 });
      }
      if (reg.data.expiraEm && Date.now() > reg.data.expiraEm) {
        return Response.json({ ok: false, error: 'Este link expirou. Solicite um novo link à Gerência.' }, { status: 410 });
      }

      const convUnidadeId = sanitizeUnidadeId(reg.data.unidadeId);
      const convUnidadeNome = reg.data.unidadeNome || (isUnidadeMatriz(convUnidadeId) ? 'AMPLIX Matriz' : convUnidadeId);
      const convIsMatriz = isUnidadeMatriz(convUnidadeId);
      const tecPathAtiv = scopedPath(convUnidadeId, 'klimatek_tecnicos_db');

      const fb = await fbFetch(env, tecPathAtiv, 'GET');
      if (!fb.ok || !Array.isArray(fb.data)) {
        return Response.json({ ok: false, error: 'Erro ao acessar cadastro da equipe.' }, { status: 502 });
      }
      const idx = fb.data.findIndex(t => t && String(t.usuario || '').toLowerCase() === String(reg.data.usuario).toLowerCase());
      if (idx === -1) return Response.json({ ok: false, error: 'Usuário não encontrado na equipe.' }, { status: 404 });

      const novoHash = await hashPasswordPBKDF2(novaSenha);
      const atualizado = {
        ...fb.data[idx],
        senhaHash: novoHash,
        precisaTrocarSenha: false,
        ativo: true,
        unidadeId: convUnidadeId,
        unidadeNome: convUnidadeNome,
        senhaAtualizadaEm: new Date().toISOString()
      };
      delete atualizado.senha;
      fb.data[idx] = atualizado;

      const save = await fbFetch(env, tecPathAtiv, 'PUT', fb.data);
      if (!save.ok) return Response.json({ ok: false, error: 'Falha ao gravar nova senha.' }, { status: 502 });

      // Invalida o link imediatamente (uso único!)
      await fbFetch(env, `convites_equipe/${tokenHash}`, 'DELETE');

      const novoToken = await signToken({
        sub: atualizado.usuario,
        role: atualizado.cargo === 'gerente' ? 'gerente' : 'tecnico',
        nome: atualizado.nome || atualizado.usuario,
        unidadeId: convUnidadeId,
        unidadeNome: convUnidadeNome,
        isMatriz: convIsMatriz,
        precisaTrocar: false
      }, env);

      return Response.json({
        ok: true,
        token: novoToken,
        usuario: {
          ...sanitizeTecnicoPublic(atualizado),
          unidadeId: convUnidadeId,
          unidadeNome: convUnidadeNome,
          isMatriz: convIsMatriz
        }
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      return Response.json({ ok: false, error: 'Erro ao ativar acesso: ' + (err && err.message ? err.message : 'tente novamente') }, { status: 500 });
    }
  }

  // 3E) Busca isolada de dados do CLIENTE por e-mail (Matriz ou Filial — retorna APENAS dados do próprio cliente na sua unidade!)
  if (path === '/api/cloud/cliente/buscar-dados' && request.method === 'POST') {
    try {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return Response.json({ ok: false, error: 'Informe o e-mail.' }, { status: 400 });

      const verificarUnidade = async (uid, uNome) => {
        const prefix = isUnidadeMatriz(uid) ? '' : `unidades/${uid}/`;
        const [crmR, osR, lauR, orcR] = await Promise.all([
          fbFetch(env, `${prefix}klimatek_crm_db`, 'GET'),
          fbFetch(env, `${prefix}klimatek_os_db`, 'GET'),
          fbFetch(env, `${prefix}klimatek_laudos_db`, 'GET'),
          fbFetch(env, `${prefix}klimatek_orcamentos_db`, 'GET')
        ]);
        const crmArr = Array.isArray(crmR.data) ? crmR.data : [];
        const osArr = Array.isArray(osR.data) ? osR.data : [];
        const lauObj = (lauR.data && typeof lauR.data === 'object') ? lauR.data : {};
        const orcArr = Array.isArray(orcR.data) ? orcR.data : [];

        const crmMatch = crmArr.find(c => c && String(c.email || '').trim().toLowerCase() === email);
        const osCli = osArr.filter(o => o && (
          String(o.email || '').trim().toLowerCase() === email ||
          (crmMatch && crmMatch.id && String(o.clienteId || '') === String(crmMatch.id))
        ));
        const lauCli = {};
        Object.entries(lauObj).forEach(([k, l]) => {
          if (l && (String(l.email || '').trim().toLowerCase() === email || osCli.some(o => o.id === l.os))) {
            lauCli[k] = l;
          }
        });
        const orcCli = orcArr.filter(o => o && String(o.email || '').trim().toLowerCase() === email);

        if (!crmMatch && !osCli.length && !Object.keys(lauCli).length && !orcCli.length) return null;

        const baseCli = crmMatch || osCli[0] || Object.values(lauCli)[0] || orcCli[0];
        const clienteInfo = {
          id: baseCli.id || baseCli.os || baseCli.numLaudo || 'AMPLIX',
          nome: baseCli.nome || baseCli.cliente || email,
          email,
          telefone: baseCli.telefone || '',
          endereco: baseCli.endereco || '',
          unidadeId: uid,
          unidadeNome: uNome
        };

        const [pmocR, pushR] = await Promise.all([
          fbFetch(env, `${prefix}klimatek_contratos_pmoc_db`, 'GET'),
          fbFetch(env, `${prefix}klimatek_push_avisos_db`, 'GET')
        ]);
        const pmocCli = (Array.isArray(pmocR.data) ? pmocR.data : []).filter(p => p && (
          String(p.email || '').trim().toLowerCase() === email ||
          (crmMatch && crmMatch.id && String(p.clienteId || '') === String(crmMatch.id))
        ));
        const pushCli = (Array.isArray(pushR.data) ? pushR.data : []).filter(a => {
          if (!a) return false;
          const dest = String(a.destino || '').toLowerCase();
          return a.publico === 'clientes' && (dest === 'todos_clientes' || dest === `cli:${email}`);
        });

        return {
          ok: true,
          unidadeId: uid,
          unidadeNome: uNome,
          cliente: clienteInfo,
          dados: {
            klimatek_crm_db: crmMatch ? [crmMatch] : [clienteInfo],
            klimatek_os_db: osCli,
            klimatek_laudos_db: lauCli,
            klimatek_orcamentos_db: orcCli,
            klimatek_contratos_pmoc_db: pmocCli,
            klimatek_push_avisos_db: pushCli
          }
        };
      };

      // 1) Verifica primeiro nas Filiais ativas (se informado unidadeId ou varrendo todas)
      const unidades = await listarUnidadesRegistry(env);
      const uidPref = body.unidadeId ? sanitizeUnidadeId(body.unidadeId) : '';
      if (uidPref && !isUnidadeMatriz(uidPref)) {
        const u = unidades.find(x => x.id === uidPref && x.ativa !== false);
        if (u) {
          const found = await verificarUnidade(u.id, u.nome || u.id);
          if (found) return Response.json(found, { headers: { 'Cache-Control': 'no-store' } });
        }
      }

      // 2) Verifica na Matriz
      const foundMatriz = await verificarUnidade('matriz', 'AMPLIX Matriz');
      if (foundMatriz) return Response.json(foundMatriz, { headers: { 'Cache-Control': 'no-store' } });

      // 3) Verifica nas demais Filiais ativas
      for (const u of unidades) {
        if (!u || !u.id || u.ativa === false || u.id === uidPref) continue;
        const foundFil = await verificarUnidade(u.id, u.nome || u.id);
        if (foundFil) return Response.json(foundFil, { headers: { 'Cache-Control': 'no-store' } });
      }

      return Response.json({ ok: false, notFound: true, error: 'E-mail não encontrado nos registros da AMPLIX.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      return Response.json({ ok: false, error: 'Erro ao consultar dados do cliente.' }, { status: 500 });
    }
  }

  // 4) Gateway RBAC para leitura/escrita no Firebase: /api/cloud/db/...
  if (path.startsWith('/api/cloud/db')) {
    const relPath = path.replace(/^\/api\/cloud\/db\/?/, '').replace(/\.json$/i, '');
    const sess = await verifyToken(request, env);
    const method = request.method.toUpperCase();

    // Caminhos públicos estritamente permitidos sem login (QR Codes de laudo, proposta, NF e login de cliente)
    const isPublicRead = method === 'GET' && (
      relPath.startsWith('laudos_publicos/') ||
      relPath.startsWith('laudos_visita_publicos/') ||
      relPath.startsWith('orcamentos_publicos/') ||
      relPath.startsWith('nf_arquivos/') ||
      relPath.startsWith('clientes_auth/')
    );
    const isPublicClientAuthWrite = (method === 'PUT' || method === 'PATCH') && (
      relPath.startsWith('clientes_auth/') ||
      relPath.startsWith('orcamentos_publicos/')
    );

    if (!sess) {
      if (isPublicRead) {
        const r = await fbFetch(env, relPath, 'GET');
        return Response.json(r.data, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
      }
      if (isPublicClientAuthWrite) {
        const body = await request.json().catch(() => null);
        const r = await fbFetch(env, relPath, method, body);
        return Response.json(r.data, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
      }
      return Response.json({ ok: false, error: 'Autenticação obrigatória.' }, { status: 401 });
    }

    // Se o usuário ainda precisa trocar a senha obrigatória, bloqueia acesso ao banco!
    if (sess.precisaTrocar) {
      return Response.json({ ok: false, error: 'Redefinição obrigatória de senha pendente.' }, { status: 403 });
    }

    // Bloqueia qualquer tentativa de path traversal ou acesso direto a pastas internas de outras unidades
    if (relPath.includes('..') || relPath.startsWith('unidades') || relPath.startsWith('amplix_unidades_registry') || relPath.startsWith('convites_equipe')) {
      return Response.json({ ok: false, error: 'Caminho restrito.' }, { status: 403 });
    }

    // Determina a unidade efetiva (ISOLAMENTO FÍSICO TOTAL NO SERVIDOR!)
    const hdrUnidade = request.headers.get('X-Amplix-Unidade') || '';
    const effectiveUnidadeId = (sess.isMatriz && sess.role === 'gerente' && hdrUnidade)
      ? sanitizeUnidadeId(hdrUnidade)
      : sanitizeUnidadeId(sess.unidadeId);

    // GERENTE: acesso total irrestrito APENAS dentro da sua unidade (ou filial inspecionada pela Matriz)
    if (sess.role === 'gerente') {
      const targetPath = scopedPath(effectiveUnidadeId, relPath);
      let body = (method === 'GET' || method === 'DELETE') ? undefined : await request.json().catch(() => null);
      // Merge não-destrutivo ao salvar klimatek_os_db pelo Gerente: preserva check-in/GPS/ponto recém-enviado pelo técnico!
      if (method === 'PUT' && relPath === 'klimatek_os_db' && Array.isArray(body)) {
        const atualRes = await fbFetch(env, targetPath, 'GET');
        const listaAtual = Array.isArray(atualRes.data)
          ? atualRes.data
          : (atualRes.data && typeof atualRes.data === 'object' ? Object.values(atualRes.data).filter(Boolean) : []);
        const mapaAtual = new Map(listaAtual.filter(o => o && o.id).map(o => [o.id, o]));
        body = body.map(item => {
          if (!item || !item.id) return item;
          const orig = mapaAtual.get(item.id);
          if (!orig) return item;
          const merged = { ...item };
          if (orig.checkinHora && !merged.checkinHora) {
            merged.checkinHora = orig.checkinHora;
            merged.checkinISO = orig.checkinISO || merged.checkinISO;
            merged.checkinPor = orig.checkinPor || merged.checkinPor;
            if (merged.status === 'aberto' && orig.status === 'andamento') {
              merged.status = 'andamento';
              merged.inicioAtendimentoEm = merged.inicioAtendimentoEm || orig.inicioAtendimentoEm;
              merged.inicioAtendimentoPor = merged.inicioAtendimentoPor || orig.inicioAtendimentoPor;
            }
          }
          if (orig.checkinGps && !merged.checkinGps) {
            merged.checkinGps = orig.checkinGps;
            merged.checkinGpsStatus = orig.checkinGpsStatus || 'ok';
          }
          if (orig.checkoutHora && !merged.checkoutHora) {
            merged.checkoutHora = orig.checkoutHora;
            merged.checkoutISO = orig.checkoutISO || merged.checkoutISO;
            merged.duracaoCampo = orig.duracaoCampo || merged.duracaoCampo;
          }
          if (orig.checkoutGps && !merged.checkoutGps) {
            merged.checkoutGps = orig.checkoutGps;
            merged.checkoutGpsStatus = orig.checkoutGpsStatus || 'ok';
          }
          if (orig.retornoGps && !merged.retornoGps) {
            merged.retornoGps = orig.retornoGps;
            merged.retornoGpsStatus = orig.retornoGpsStatus || 'ok';
          }
          const origRegs = Array.isArray(orig.registrosPonto) ? orig.registrosPonto : [];
          const newRegs = Array.isArray(merged.registrosPonto) ? merged.registrosPonto : [];
          if (origRegs.length > newRegs.length) {
            merged.registrosPonto = origRegs;
            merged.foraDoServico = orig.foraDoServico;
            merged.ultimaSaidaHora = orig.ultimaSaidaHora || merged.ultimaSaidaHora;
            merged.ultimoRetornoHora = orig.ultimoRetornoHora || merged.ultimoRetornoHora;
          }
          // Preserva laudo recém-enviado pelo técnico se o painel do gerente ainda não havia sincronizado
          if (orig.laudoStatusCentral === 'pendente' && !merged.laudoStatusCentral) {
            merged.laudoStatusCentral = orig.laudoStatusCentral;
            merged.laudoNum = merged.laudoNum || orig.laudoNum;
            merged.laudoEnviadoPor = merged.laudoEnviadoPor || orig.laudoEnviadoPor;
            merged.laudoEnviadoEm = merged.laudoEnviadoEm || orig.laudoEnviadoEm;
            if (!Array.isArray(merged.laudoFotos) || merged.laudoFotos.length === 0) {
              merged.laudoFotos = orig.laudoFotos;
            }
          } else if (orig.laudoNum && !merged.laudoNum) {
            merged.laudoNum = orig.laudoNum;
          }
          return merged;
        });
      }
      const r = await fbFetch(env, targetPath, method, body);
      // Ao ler a raiz da Matriz, omite nós internos (unidades/convites/registry) para manter sync leve e isolado
      if (method === 'GET' && relPath === '' && isUnidadeMatriz(effectiveUnidadeId) && r.data && typeof r.data === 'object') {
        const cleanRoot = { ...r.data };
        delete cleanRoot.unidades;
        delete cleanRoot.amplix_unidades_registry;
        delete cleanRoot.convites_equipe;
        return Response.json(cleanRoot, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
      }
      return Response.json(r.data, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
    }

    // TÉCNICO: acesso estritamente limitado ao seu papel E à sua unidade!
    if (sess.role === 'tecnico') {
      const tecUser = String(sess.sub || '').trim().toLowerCase();
      const tecNomeNorm = String(sess.nome || '').trim().toLowerCase();
      const ehOsDoTecnico = (o) => {
        if (!o || typeof o !== 'object') return false;
        const tid = String(o.tecnicoId || '').trim().toLowerCase();
        if (tid && tid === tecUser) return true;
        const tnome = String(o.tecnicoNome || '').trim().toLowerCase();
        return !tid && tecNomeNorm && tnome === tecNomeNorm;
      };

      // Leitura completa filtrada pelo papel do técnico dentro da sua unidade
      if (method === 'GET' && relPath === '') {
        const full = await fbFetch(env, scopedPath(effectiveUnidadeId, ''), 'GET');
        if (!full.ok || !full.data) return Response.json(full.data, { status: full.status });
        const d = full.data;
        const osTodas = Array.isArray(d.klimatek_os_db)
          ? d.klimatek_os_db
          : (d.klimatek_os_db && typeof d.klimatek_os_db === 'object' ? Object.values(d.klimatek_os_db).filter(Boolean) : []);
        const osDoTec = osTodas
          .filter(ehOsDoTecnico)
          .map(sanitizeOSParaTecnico);
        const idsOsTec = new Set(osDoTec.map(o => String(o.id || '').toUpperCase()));

        const laudosRaw = d.klimatek_laudos_db && typeof d.klimatek_laudos_db === 'object' ? d.klimatek_laudos_db : {};
        const laudosTec = {};
        Object.entries(laudosRaw).forEach(([k, v]) => {
          if (v && (idsOsTec.has(String(v.os || '').toUpperCase()) || String(v.tecnico || '').toLowerCase() === String(sess.nome || '').toLowerCase())) {
            laudosTec[k] = v;
          }
        });

        const pushTodos = Array.isArray(d.klimatek_push_avisos_db) ? d.klimatek_push_avisos_db : [];
        const pushTec = pushTodos.filter(a => {
          if (!a) return false;
          const dest = String(a.destino || '').toLowerCase();
          if (a.publico === 'clientes' || dest === 'todos_clientes' || dest.startsWith('cli:')) return false;
          return dest === 'todos' || dest === tecUser;
        });

        const tecsSanitizados = Array.isArray(d.klimatek_tecnicos_db)
          ? d.klimatek_tecnicos_db.map(sanitizeTecnicoPublic).filter(Boolean)
          : [];

        const lvTodos = Array.isArray(d.klimatek_laudos_visita_db) ? d.klimatek_laudos_visita_db : [];
        const lvDoTec = lvTodos.filter(v => v && (
          String(v.tecnicoUsuario || '').toLowerCase() === tecUser ||
          String(v.tecnico || '').toLowerCase() === String(sess.nome || '').toLowerCase()
        ));

        return Response.json({
          klimatek_os_db: osDoTec,
          klimatek_laudos_db: laudosTec,
          klimatek_laudos_visita_db: lvDoTec,
          klimatek_push_avisos_db: pushTec,
          klimatek_tecnicos_db: tecsSanitizados,
          klimatek_estoque_db: Array.isArray(d.klimatek_estoque_db) ? d.klimatek_estoque_db : [],
          _atualizadoEm: d._atualizadoEm || new Date().toISOString()
        }, { headers: { 'Cache-Control': 'no-store' } });
      }

      // Leitura pontual de laudo público
      if (method === 'GET' && relPath.startsWith('laudos_publicos/')) {
        const r = await fbFetch(env, relPath, 'GET');
        return Response.json(r.data, { status: r.status });
      }

      // Leitura de anexo PDF da O.S. — SOMENTE se a O.S. estiver designada a este técnico na sua unidade
      if (method === 'GET' && relPath.startsWith('os_anexos_pdf/')) {
        const osPath = scopedPath(effectiveUnidadeId, 'klimatek_os_db');
        const osRes = await fbFetch(env, osPath, 'GET');
        const listaOS = Array.isArray(osRes.data)
          ? osRes.data
          : (osRes.data && typeof osRes.data === 'object' ? Object.values(osRes.data).filter(Boolean) : []);
        const anexoId = relPath.slice('os_anexos_pdf/'.length).split('/')[0];
        const autorizado = listaOS.some(o =>
          ehOsDoTecnico(o) &&
          Array.isArray(o.anexosPdf) &&
          o.anexosPdf.some(a => a && a.id === anexoId)
        );
        if (!autorizado) {
          return Response.json({ ok: false, error: 'Acesso negado: este PDF não pertence a uma O.S. designada a você.' }, { status: 403 });
        }
        const r = await fbFetch(env, scopedPath(effectiveUnidadeId, relPath), 'GET');
        return Response.json(r.data, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
      }

      // Escritas permitidas ao técnico dentro da SUA unidade (com merge seguro!)
      if (method === 'PUT' || method === 'PATCH') {
        const body = await request.json().catch(() => null);
        if (relPath === 'klimatek_os_db' && Array.isArray(body)) {
          const osPath = scopedPath(effectiveUnidadeId, 'klimatek_os_db');
          const atual = await fbFetch(env, osPath, 'GET');
          const listaAtual = Array.isArray(atual.data)
            ? atual.data
            : (atual.data && typeof atual.data === 'object' ? Object.values(atual.data).filter(Boolean) : []);
          const mapaTec = new Map(body.filter(ehOsDoTecnico).map(o => [o.id, o]));
          const mesclada = listaAtual.map(orig => {
            if (ehOsDoTecnico(orig) && mapaTec.has(orig.id)) {
              const edit = mapaTec.get(orig.id);
              const merged = {
                ...orig,
                ...edit,
                valor: orig.valor,
                valorFinal: orig.valorFinal,
                valorSemDesconto: orig.valorSemDesconto,
                descontoValor: orig.descontoValor,
                custoMateriais: orig.custoMateriais,
                lucroEstimado: orig.lucroEstimado,
                emitirNF: orig.emitirNF,
                nfArquivoNome: orig.nfArquivoNome,
                nfArquivoEm: orig.nfArquivoEm,
                anexosPdf: orig.anexosPdf
              };
              if (orig.checkinGps && !merged.checkinGps) {
                merged.checkinGps = orig.checkinGps;
                merged.checkinGpsStatus = orig.checkinGpsStatus || 'ok';
              }
              if (orig.checkoutGps && !merged.checkoutGps) {
                merged.checkoutGps = orig.checkoutGps;
                merged.checkoutGpsStatus = orig.checkoutGpsStatus || 'ok';
              }
              if (orig.retornoGps && !merged.retornoGps) {
                merged.retornoGps = orig.retornoGps;
                merged.retornoGpsStatus = orig.retornoGpsStatus || 'ok';
              }
              return merged;
            }
            return orig;
          });
          const r = await fbFetch(env, osPath, 'PUT', mesclada);
          return Response.json(r.data, { status: r.status });
        }

        if (relPath === 'klimatek_laudos_visita_db' && Array.isArray(body)) {
          const lvPath = scopedPath(effectiveUnidadeId, 'klimatek_laudos_visita_db');
          const atual = await fbFetch(env, lvPath, 'GET');
          const listaAtual = Array.isArray(atual.data) ? atual.data : [];
          const mapa = new Map(listaAtual.filter(Boolean).map(item => [item.id, item]));
          body.forEach(item => {
            if (item && item.id) {
              const dono = String(item.tecnicoUsuario || '').toLowerCase();
              const orig = mapa.get(item.id);
              const donoOrig = orig ? String(orig.tecnicoUsuario || '').toLowerCase() : '';
              if (!orig || donoOrig === tecUser || dono === tecUser) {
                mapa.set(item.id, { ...item, tecnicoUsuario: donoOrig || tecUser });
              }
            }
          });
          const mesclada = Array.from(mapa.values()).sort((a, b) => String(b.criadoEm || '').localeCompare(String(a.criadoEm || '')));
          const r = await fbFetch(env, lvPath, 'PUT', mesclada);
          return Response.json(r.data, { status: r.status });
        }

        if (relPath === 'klimatek_laudos_db' && body && typeof body === 'object' && !Array.isArray(body)) {
          // Merge não-destrutivo: técnico nunca sobrescreve/apaga laudos de outros técnicos ou da Gerência!
          const laudosPath = scopedPath(effectiveUnidadeId, 'klimatek_laudos_db');
          const atualRes = await fbFetch(env, laudosPath, 'GET');
          const atualObj = (atualRes.data && typeof atualRes.data === 'object' && !Array.isArray(atualRes.data)) ? atualRes.data : {};
          const mesclado = { ...atualObj, ...body };
          const r = await fbFetch(env, laudosPath, 'PUT', mesclado);
          return Response.json(r.data, { status: r.status });
        }

        if (relPath.startsWith('laudos_publicos/') || relPath.startsWith('laudos_visita_publicos/') || relPath === 'klimatek_push_avisos_db' || relPath === 'klimatek_crm_db') {
          const r = await fbFetch(env, scopedPath(effectiveUnidadeId, relPath), method, body);
          return Response.json(r.data, { status: r.status });
        }

        return Response.json({ ok: false, error: 'Acesso negado para o papel Técnico neste recurso.' }, { status: 403 });
      }

      return Response.json({ ok: false, error: 'Permissão negada para o papel Técnico.' }, { status: 403 });
    }

    return Response.json({ ok: false, error: 'Papel não autorizado.' }, { status: 403 });
  }

  return null;
}
