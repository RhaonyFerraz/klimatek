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

async function verifyToken(request, env) {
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

async function fbFetch(env, path, method = 'GET', bodyObj = undefined) {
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

  // 2) Login autenticado da Equipe (Gerente / Técnico) no servidor — ZERO credenciais fixas no front-end
  if (path === '/api/cloud/auth/login' && request.method === 'POST') {
    let body;
    try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }); }
    const usuario = String(body.usuario || '').trim().toLowerCase();
    const senha = String(body.senha || '').trim();
    if (!usuario || !senha) return Response.json({ ok: false, error: 'Informe usuário e senha.' }, { status: 400 });

    const fb = await fbFetch(env, 'klimatek_tecnicos_db', 'GET');
    if (!fb.ok || !Array.isArray(fb.data)) {
      return Response.json({ ok: false, error: 'Falha ao consultar banco de usuários.' }, { status: 502 });
    }

    const candidatos = fb.data.filter(t => t && String(t.usuario || '').toLowerCase() === usuario && t.ativo !== false);
    let encontrado = null;
    for (const c of candidatos) {
      if (await verifyPasswordHash(senha, c.senhaHash)) {
        encontrado = c;
        break;
      }
    }
    if (!encontrado) {
      return Response.json({ ok: false, error: 'Usuário ou senha incorretos.' }, { status: 401 });
    }

    const precisaTrocar = Boolean(encontrado.precisaTrocarSenha) || !isStrongHash(encontrado.senhaHash);
    const token = await signToken({
      sub: encontrado.usuario,
      role: encontrado.cargo === 'gerente' ? 'gerente' : 'tecnico',
      nome: encontrado.nome || encontrado.usuario,
      precisaTrocar
    }, env);

    return Response.json({
      ok: true,
      token,
      precisaTrocarSenha: precisaTrocar,
      usuario: sanitizeTecnicoPublic(encontrado)
    }, { headers: { 'Cache-Control': 'no-store' } });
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

      const fb = await fbFetch(env, 'klimatek_tecnicos_db', 'GET');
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

      const save = await fbFetch(env, 'klimatek_tecnicos_db', 'PUT', fb.data);
      if (!save.ok) return Response.json({ ok: false, error: 'Falha ao salvar nova senha no banco.' }, { status: 502 });

      const novoToken = await signToken({
        sub: atualizado.usuario,
        role: atualizado.cargo === 'gerente' ? 'gerente' : 'tecnico',
        nome: atualizado.nome || atualizado.usuario,
        precisaTrocar: false
      }, env);

      return Response.json({
        ok: true,
        token: novoToken,
        usuario: sanitizeTecnicoPublic(atualizado)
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

      const fb = await fbFetch(env, 'klimatek_tecnicos_db', 'GET');
      if (!fb.ok || !Array.isArray(fb.data)) {
        return Response.json({ ok: false, error: 'Falha ao consultar equipe.' }, { status: 502 });
      }
      const alvo = fb.data.find(t => t && String(t.usuario || '').toLowerCase() === usuarioAlvo);
      if (!alvo) return Response.json({ ok: false, error: 'Usuário não encontrado na equipe.' }, { status: 404 });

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

      const fb = await fbFetch(env, 'klimatek_tecnicos_db', 'GET');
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
        senhaAtualizadaEm: new Date().toISOString()
      };
      delete atualizado.senha;
      fb.data[idx] = atualizado;

      const save = await fbFetch(env, 'klimatek_tecnicos_db', 'PUT', fb.data);
      if (!save.ok) return Response.json({ ok: false, error: 'Falha ao gravar nova senha.' }, { status: 502 });

      // Invalida o link imediatamente (uso único!)
      await fbFetch(env, `convites_equipe/${tokenHash}`, 'DELETE');

      const novoToken = await signToken({
        sub: atualizado.usuario,
        role: atualizado.cargo === 'gerente' ? 'gerente' : 'tecnico',
        nome: atualizado.nome || atualizado.usuario,
        precisaTrocar: false
      }, env);

      return Response.json({
        ok: true,
        token: novoToken,
        usuario: sanitizeTecnicoPublic(atualizado)
      }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (err) {
      return Response.json({ ok: false, error: 'Erro ao ativar acesso: ' + (err && err.message ? err.message : 'tente novamente') }, { status: 500 });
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

    // GERENTE: acesso total irrestrito
    if (sess.role === 'gerente') {
      const body = (method === 'GET' || method === 'DELETE') ? undefined : await request.json().catch(() => null);
      const r = await fbFetch(env, relPath, method, body);
      return Response.json(r.data, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
    }

    // TÉCNICO: acesso estritamente limitado ao seu papel!
    if (sess.role === 'tecnico') {
      const tecUser = String(sess.sub || '').toLowerCase();

      // Leitura completa filtrada pelo papel do técnico
      if (method === 'GET' && relPath === '') {
        const full = await fbFetch(env, '', 'GET');
        if (!full.ok || !full.data) return Response.json(full.data, { status: full.status });
        const d = full.data;
        const osTodas = Array.isArray(d.klimatek_os_db) ? d.klimatek_os_db : [];
        const osDoTec = osTodas
          .filter(o => o && String(o.tecnicoId || '').toLowerCase() === tecUser)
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

      // Escritas permitidas ao técnico (com merge seguro para não sobrescrever O.S. de outros técnicos!)
      if (method === 'PUT' || method === 'PATCH') {
        const body = await request.json().catch(() => null);
        if (relPath === 'klimatek_os_db' && Array.isArray(body)) {
          const atual = await fbFetch(env, 'klimatek_os_db', 'GET');
          const listaAtual = Array.isArray(atual.data) ? atual.data : [];
          const mapaTec = new Map(body.filter(o => o && String(o.tecnicoId || '').toLowerCase() === tecUser).map(o => [o.id, o]));
          const mesclada = listaAtual.map(orig => {
            if (orig && String(orig.tecnicoId || '').toLowerCase() === tecUser && mapaTec.has(orig.id)) {
              const edit = mapaTec.get(orig.id);
              // Preserva campos financeiros/gerenciais originais intactos
              return {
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
                nfArquivoEm: orig.nfArquivoEm
              };
            }
            return orig;
          });
          const r = await fbFetch(env, 'klimatek_os_db', 'PUT', mesclada);
          return Response.json(r.data, { status: r.status });
        }

        if (relPath === 'klimatek_laudos_visita_db' && Array.isArray(body)) {
          const atual = await fbFetch(env, 'klimatek_laudos_visita_db', 'GET');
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
          const r = await fbFetch(env, 'klimatek_laudos_visita_db', 'PUT', mesclada);
          return Response.json(r.data, { status: r.status });
        }

        if (relPath === 'klimatek_laudos_db' || relPath.startsWith('laudos_publicos/') || relPath.startsWith('laudos_visita_publicos/') || relPath === 'klimatek_push_avisos_db' || relPath === 'klimatek_crm_db') {
          const r = await fbFetch(env, relPath, method, body);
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
