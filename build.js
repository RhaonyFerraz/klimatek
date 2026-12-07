/**
 * KLIMATEK — Build & Verificação de Integridade (Zero Dependências)
 * Monta index.html a partir de src/index.template.html + src/partials/*.html
 * e valida a sintaxe de js/app.js, worker.js e IDs críticos antes do deploy.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const TEMPLATE_PATH = path.join(ROOT, 'src', 'index.template.html');
const OUTPUT_PATH = path.join(ROOT, 'index.html');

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

  // Verificação de IDs críticos do ERP e Portais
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

  fs.writeFileSync(OUTPUT_PATH, html, 'utf8');
  console.log(`✅ index.html montado com sucesso (${includedCount} módulos em src/partials/, ${html.length} bytes).`);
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
  checkJsSyntax('js/app.js');
  checkJsSyntax('worker.js');
  console.log(`🚀 Build KLIMATEK validado em ${Date.now() - t0} ms.`);
} catch (err) {
  console.error('❌ ERRO NO BUILD KLIMATEK:', err.message);
  process.exit(1);
}
