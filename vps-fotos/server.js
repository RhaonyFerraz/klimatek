/**
 * KLIMATEK Pro — Servidor Dedicado de Fotos de Laudos PMOC (VPS Ubuntu 24.04)
 * Zero dependências externas (usa apenas módulos nativos do Node.js).
 *
 * Variáveis de ambiente:
 *   PORT=3456                          (porta local atrás do Nginx/Cloudflare)
 *   UPLOAD_DIR=/var/www/klimatek-fotos (pasta onde ficam as imagens .jpg/.webp)
 *   PUBLIC_BASE_URL=https://fotos.seudominio.com.br
 *   KLIMATEK_UPLOAD_KEY=sua-chave-secreta-forte
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3456);
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, 'uploads'));
const PUBLIC_BASE_URL = String(process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
const UPLOAD_KEY = String(process.env.KLIMATEK_UPLOAD_KEY || 'TROQUE-ESTA-CHAVE-SECRETA');
const MAX_BODY_BYTES = 4 * 1024 * 1024; // 4 MB máx por foto

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-KlimaTek-Key');
}

function sendJson(res, status, obj) {
  setCors(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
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

  // 1. Health Check (usado pelo botão "Testar Servidor" no KLIMATEK)
  if (req.method === 'GET' && pathname === '/health') {
    return sendJson(res, 200, {
      ok: true,
      service: 'KLIMATEK VPS Photo Storage',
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
    const keyHeader = String(req.headers['x-klimatek-key'] || '');
    if (!UPLOAD_KEY || keyHeader !== UPLOAD_KEY) {
      return sendJson(res, 401, { ok: false, error: 'Chave de upload inválida' });
    }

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
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const dataUrl = String(body.dataUrl || '');
        const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
        if (!match) {
          return sendJson(res, 400, { ok: false, error: 'Formato de imagem inválido' });
        }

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
        const publicUrl = `${base}/uploads/${ano}/${mes}/${filename}`;
        return sendJson(res, 200, { ok: true, url: publicUrl, bytes: buf.length });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: 'Erro ao processar imagem: ' + err.message });
      }
    });
    return;
  }

  return sendJson(res, 404, { ok: false, error: 'Rota não encontrada' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[KLIMATEK Fotos] Rodando em http://127.0.0.1:${PORT} | Pasta: ${UPLOAD_DIR}`);
});
