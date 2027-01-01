/**
 * KLIMATEK — Build & Verificação de Integridade (Zero Dependências)
 * 1) Monta index.html a partir de src/index.template.html + src/partials/*.html
 * 2) Monta js/app.js a partir dos módulos ordenados em src/js/*.js
 * 3) Monta css/style.css a partir dos módulos ordenados em src/css/*.css
 * 4) Valida sintaxe de js/app.js, worker.js, api/*.js, chaves CSS e IDs críticos.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const TEMPLATE_PATH = path.join(ROOT, 'src', 'index.template.html');
const OUTPUT_HTML_PATH = path.join(ROOT, 'index.html');
const SRC_JS_DIR = path.join(ROOT, 'src', 'js');
const OUTPUT_JS_PATH = path.join(ROOT, 'js', 'app.js');
const SRC_CSS_DIR = path.join(ROOT, 'src', 'css');
const OUTPUT_CSS_PATH = path.join(ROOT, 'css', 'style.css');

function buildHtml() {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`Template não encontrado: ${TEMPLATE_PATH}`);
  }
  const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  let includedCount = 0;

  const html = tpl.replace(/<!--\s*@include\s+([^\s]+)\s*-->/g, (_, relPath) => {
    const fullPath = path.join(ROOT, relPath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Partial não encontrado: ${relPath}`);
    }
    includedCount++;
    return fs.readFileSync(fullPath, 'utf8');
  });

  const criticalIds = [
    'modal-login',
    'modal-portal',
    'modal-portal-cliente',
    'modal-cadeado-laudo',
    'modal-ver-laudo',
    'modal-form-crm',
    'modal-form-orcamento',
    'modal-historico-os',
    'tab-content-bot-tecnico',
    'tab-content-bot-gerencia',
    'laudo-print-area'
  ];
  const missing = criticalIds.filter(id => !html.includes(`id="${id}"`));
  if (missing.length > 0) {
    throw new Error(`IDs críticos ausentes no HTML montado: ${missing.join(', ')}`);
  }

  fs.writeFileSync(OUTPUT_HTML_PATH, html, 'utf8');
  console.log(`✅ index.html montado (${includedCount} módulos em src/partials/, ${html.length} bytes).`);
}

function minifyCssSafe(cssText) {
  return cssText
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function buildConcatDir(srcDir, ext, outPath, label) {
  if (!fs.existsSync(srcDir)) {
    throw new Error(`Diretório não encontrado: ${srcDir}`);
  }
  const files = fs.readdirSync(srcDir)
    .filter(f => f.endsWith(ext))
    .sort((a, b) => a.localeCompare(b));

  if (files.length === 0) {
    throw new Error(`Nenhum módulo ${ext} encontrado em ${srcDir}`);
  }

  const contents = files.map(f => fs.readFileSync(path.join(srcDir, f), 'utf8'));
  const eol = contents[0].includes('\r\n') ? '\r\n' : '\n';
  let merged = contents.join(eol);
  if (ext === '.css') {
    merged = minifyCssSafe(merged);
  }

  fs.writeFileSync(outPath, merged, 'utf8');
  if (ext === '.js') {
    const rawBytes = merged.length;
    try {
      const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
      execFileSync(cmd, [
        '--yes', 'esbuild', outPath,
        '--minify-whitespace',
        '--minify-syntax',
        '--legal-comments=none',
        '--charset=utf8',
        '--allow-overwrite',
        `--outfile=${outPath}`
      ], { stdio: 'pipe', shell: process.platform === 'win32' });
      merged = fs.readFileSync(outPath, 'utf8');
      const pct = (((rawBytes - merged.length) / rawBytes) * 100).toFixed(1);
      console.log(`✅ ${label} montado e minificado (${files.length} módulos, ${rawBytes} → ${merged.length} bytes, -${pct}%).`);
      return merged;
    } catch (minErr) {
      console.warn(`⚠️ Aviso: minificação JS via esbuild indisponível (${minErr.message}); mantendo versão padrão.`);
    }
  }
  console.log(`✅ ${label} montado (${files.length} módulos, ${merged.length} bytes).`);
  return merged;
}

function checkCssBraces(cssText) {
  let depth = 0;
  for (const ch of cssText) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth < 0) throw new Error('Chave "}" extra detectada em css/style.css');
  }
  if (depth !== 0) throw new Error(`Chaves desbalanceadas em css/style.css (saldo=${depth})`);
  console.log('✅ Chaves CSS OK: css/style.css');
}

function checkJsSyntax(relFile) {
  const full = path.join(ROOT, relFile);
  if (!fs.existsSync(full)) return;
  execFileSync(process.execPath, ['--check', full], { stdio: 'inherit' });
  console.log(`✅ Sintaxe OK: ${relFile}`);
}

try {
  const t0 = Date.now();
  buildHtml();
  buildConcatDir(SRC_JS_DIR, '.js', OUTPUT_JS_PATH, 'js/app.js');
  const cssOut = buildConcatDir(SRC_CSS_DIR, '.css', OUTPUT_CSS_PATH, 'css/style.css');
  checkCssBraces(cssOut);
  checkJsSyntax('js/app.js');
  checkJsSyntax('worker.js');
  const apiDir = path.join(ROOT, 'api');
  if (fs.existsSync(apiDir)) {
    fs.readdirSync(apiDir).filter(f => f.endsWith('.js')).forEach(f => checkJsSyntax(path.join('api', f)));
  }
  console.log(`🚀 Build KLIMATEK validado em ${Date.now() - t0} ms.`);
} catch (err) {
  console.error('❌ ERRO NO BUILD KLIMATEK:', err.message);
  process.exit(1);
}
