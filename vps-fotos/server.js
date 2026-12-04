/**
 * KLIMATEK Pro — Servidor Unificado VPS Hostinger (100 GB)
 * Armazena 100% dos dados da empresa (CRM, Clientes, Laudos PMOC, O.S.,
 * Estoque, Contratos, Financeiro, Escalação, Auditoria) + Fotos em Alta Qualidade!
 *
 * Zero dependências externas (Node.js nativo, < 35 MB RAM).
 * Compatível 100% com o protocolo de sincronização em tempo real do KLIMATEK Pro.
 *
 * Variáveis de ambiente:
 *   PORT=3456
 *   DATA_DIR=/var/www/klimatek-dados
 *   UPLOAD_DIR=/var/www/klimatek-fotos
 *   PUBLIC_BASE_URL=https://fotos.klimatek.com.br
 *   KLIMATEK_API_KEY=sua-chave-secreta-forte
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3456);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'dados'));
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const DB_FILE = path.join(DATA_DIR, 'klimatek_cloud.json');
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, 'uploads'));
const PUBLIC_BASE_URL = String(process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
const API_KEY = String(process.env.KLIMATEK_API_KEY || process.env.KLIMATEK_UPLOAD_KEY || '');
const MAX_BODY_BYTES = 16 * 1024 * 1024; // 16 MB

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUP_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

let dbMemoria = {};
try {
  if (fs.existsSync(DB_FILE)) {
    dbMemoria = JSON.parse(fs.readFileSync(DB_FILE, 'utf8') || '{}');
  }
} catch (err) {
  console.error('[KLIMATEK VPS] Erro ao carregar DB inicial:', err.message);
  dbMemoria = {};
}

let ultimoBackupDia = '';
function persistirBancoAtomico() {
  const tmpFile = DB_FILE + '.tmp';
  const conteudo = JSON.stringify(dbMemoria, null, 2);
  fs.writeFileSync(tmpFile, conteudo, 'utf8');
  fs.renameSync(tmpFile, DB_FILE);

  // Backup diário automático no disco (mantém os últimos 15 dias)
  const hoje = new Date().toISOString().slice(0, 10);
  if (ultimoBackupDia !== hoje) {
    ultimoBackupDia = hoje;
    try {
      fs.writeFileSync(path.join(BACKUP_DIR, `backup_${hoje}.json`), conteudo, 'utf8');
      const arqs = fs.readdirSync(BACKUP_DIR).filter(f => f.startsWith('backup_')).sort();
      while (arqs.length > 15) {
        const antigo = arqs.shift();
        fs.unlinkSync(path.join(BACKUP_DIR, antigo));
      }
    } catch (e) {}
  }
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-KlimaTek-Key');
}

function sendJson(res, status, obj) {
  setCors(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function autenticado(req, urlObj) {
  if (!API_KEY) return true;
  const headerKey = String(req.headers['x-klimatek-key'] || '');
  const queryKey = String(urlObj.searchParams.get('auth') || '');
  return headerKey === API_KEY || queryKey === API_KEY;
}

function lerCorpoJson(req, callback) {
  let size = 0;
  const chunks = [];
  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on('end', () => {
    try {
      const texto = Buffer.concat(chunks).toString('utf8');
      callback(null, texto ? JSON.parse(texto) : null);
    } catch (err) {
      callback(err);
    }
  });
}

function contarArquivos(dir) {
  let total = 0;
  try {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) total += contarArquivos(full);
      else total += 1;
    }
  } catch (e) {}
  return total;
}

const server = http.createServer((req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  // 1. Health Check
  if (req.method === 'GET' && pathname === '/health') {
    return sendJson(res, 200, {
      ok: true,
      service: 'KLIMATEK VPS Unified Server (Dados + CRM + PMOC + Estoque + Fotos)',
      colecoesNoBanco: Object.keys(dbMemoria).length,
      fotosArmazenadas: contarArquivos(UPLOAD_DIR),
      timestamp: new Date().toISOString()
    });
  }

  // 2. Servir fotos salvas (/uploads/YYYY/MM/arquivo.jpg)
  if (req.method === 'GET' && pathname.startsWith('/uploads/')) {
    const rel = pathname.replace(/^\/uploads\//, '');
    const full = path.resolve(UPLOAD_DIR, rel);
    if (!full.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(full)) {
      return sendJson(res, 404, { ok: false, error: 'Foto não encontrada' });
    }
    const ext = path.extname(full).toLowerCase();
    const mime = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : 'image/jpeg';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': 'public, max-age=31536000, immutable'
    });
    fs.createReadStream(full).pipe(res);
    return;
  }

  // 3. Upload autenticado de foto (POST /api/upload-foto)
  if (req.method === 'POST' && pathname === '/api/upload-foto') {
    if (!autenticado(req, urlObj)) {
      return sendJson(res, 401, { ok: false, error: 'Chave de acesso inválida' });
    }
    return lerCorpoJson(req, (err, body) => {
      if (err || !body) return sendJson(res, 400, { ok: false, error: 'JSON inválido' });
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) return sendJson(res, 400, { ok: false, error: 'Formato de imagem inválido' });

      const ext = match[1] === 'png' ? 'png' : match[1] === 'webp' ? 'webp' : 'jpg';
      const buf = Buffer.from(match[2], 'base64');
      const agora = new Date();
      const ano = String(agora.getFullYear());
      const mes = String(agora.getMonth() + 1).padStart(2, '0');
      const subDir = path.join(UPLOAD_DIR, ano, mes);
      fs.mkdirSync(subDir, { recursive: true });

      const prefixo = String(body.laudo || 'laudo').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'laudo';
      const rand = crypto.randomBytes(6).toString('hex');
      const filename = `${prefixo}_${Date.now()}_${rand}.${ext}`;
      fs.writeFileSync(path.join(subDir, filename), buf);

      const base = PUBLIC_BASE_URL || `https://${req.headers.host}`;
      return sendJson(res, 200, {
        ok: true,
        url: `${base}/uploads/${ano}/${mes}/${filename}`,
        bytes: buf.length
      });
    });
  }

  // 4. Banco de Dados Unificado (100% compatível com o protocolo REST do KLIMATEK Pro)
  // GET /klimatek_cloud.json  |  PUT /klimatek_cloud.json
  if (pathname === '/klimatek_cloud.json') {
    if (!autenticado(req, urlObj)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    if (req.method === 'GET') {
      return sendJson(res, 200, Object.keys(dbMemoria).length ? dbMemoria : null);
    }
    if (req.method === 'PUT') {
      return lerCorpoJson(req, (err, body) => {
        if (err || !body || typeof body !== 'object') return sendJson(res, 400, { error: 'JSON inválido' });
        dbMemoria = body;
        persistirBancoAtomico();
        return sendJson(res, 200, { ok: true, updatedAt: new Date().toISOString() });
      });
    }
  }

  // GET /klimatek_cloud/<chave>.json  |  PUT /klimatek_cloud/<chave>.json
  const keyMatch = pathname.match(/^\/klimatek_cloud\/([a-zA-Z0-9_-]+)\.json$/);
  if (keyMatch) {
    if (!autenticado(req, urlObj)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }
    const chave = keyMatch[1];
    if (req.method === 'GET') {
      return sendJson(res, 200, typeof dbMemoria[chave] === 'undefined' ? null : dbMemoria[chave]);
    }
    if (req.method === 'PUT') {
      return lerCorpoJson(req, (err, body) => {
        if (err) return sendJson(res, 400, { error: 'JSON inválido' });
        dbMemoria[chave] = body;
        persistirBancoAtomico();
        return sendJson(res, 200, { ok: true, chave, updatedAt: new Date().toISOString() });
      });
    }
  }

  return sendJson(res, 404, { ok: false, error: 'Rota não encontrada' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[KLIMATEK VPS] Online em http://127.0.0.1:${PORT} | Dados: ${DATA_DIR} | Fotos: ${UPLOAD_DIR}`);
});
