/* ============================================================
   MÓDULO INTEGRAÇÃO PIPELINE DE LEADS → CRM AMPLIX (WEBHOOK HMAC)
   Conecta pipeline-lusofono / Pipedrive / Make / Zapier / n8n ao CRM
============================================================ */

let pipelineCfgAtual = null;

async function abrirModalIntegracaoPipeline() {
  abrirModal('modal-pipeline-webhook');
  await carregarConfigIntegracaoPipeline();
}

async function carregarConfigIntegracaoPipeline() {
  const urlInp = document.getElementById('pipe-webhook-url');
  const secInp = document.getElementById('pipe-webhook-secret');
  const chkAtivo = document.getElementById('pipe-webhook-ativo');
  const chkSoFechado = document.getElementById('pipe-webhook-so-fechado');
  const chkHmac = document.getElementById('pipe-webhook-hmac');
  const logsEl = document.getElementById('pipe-webhook-logs');
  const statusEl = document.getElementById('pipe-webhook-status');

  if (statusEl) statusEl.textContent = 'Carregando configuração da unidade...';
  try {
    const res = await fetch('/api/pipeline/config', {
      headers: typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(false) : {}
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao carregar.');
    pipelineCfgAtual = data;
    if (urlInp) urlInp.value = data.webhookUrl || '';
    if (secInp) secInp.value = data.secret || '';
    if (chkAtivo) chkAtivo.checked = data.ativo !== false;
    if (chkSoFechado) chkSoFechado.checked = data.somenteFechado !== false;
    if (chkHmac) chkHmac.checked = Boolean(data.exigirAssinatura);
    if (statusEl) {
      statusEl.innerHTML = data.ativo !== false
        ? `<span style="color:#15803d;font-weight:700;">● Ativo</span> • Unidade: <strong>${escHtml(data.unidadeId)}</strong>`
        : `<span style="color:#b91c1c;font-weight:700;">● Pausado</span> • Unidade: <strong>${escHtml(data.unidadeId)}</strong>`;
    }
    renderizarLogsPipelineWebhook(data.logs || []);
  } catch (err) {
    if (statusEl) statusEl.innerHTML = `<span style="color:#b91c1c;">Erro: ${escHtml(err.message)}</span>`;
    if (logsEl) logsEl.innerHTML = '<div style="font-size:0.78rem;color:#64748b;">Não foi possível carregar o histórico.</div>';
  }
}

function renderizarLogsPipelineWebhook(logs) {
  const logsEl = document.getElementById('pipe-webhook-logs');
  if (!logsEl) return;
  if (!Array.isArray(logs) || !logs.length) {
    logsEl.innerHTML = '<div style="font-size:0.78rem;color:#64748b;padding:10px;background:#f8fafc;border-radius:8px;text-align:center;">Nenhum envio recebido ainda. Cole a URL acima no seu Pipeline e clique em <strong>Testar Conexão</strong>.</div>';
    return;
  }
  logsEl.innerHTML = logs.slice(0, 20).map(l => {
    const dt = l.dataHora ? new Date(l.dataHora).toLocaleString('pt-BR') : '—';
    const badge = l.acao === 'created'
      ? '<span style="background:#dcfce7;color:#166534;padding:2px 7px;border-radius:999px;font-size:0.68rem;font-weight:800;">Acordo → CRM</span>'
      : l.acao === 'updated'
        ? '<span style="background:#dbeafe;color:#1e40af;padding:2px 7px;border-radius:999px;font-size:0.68rem;font-weight:800;">Atualizado</span>'
        : l.acao === 'aguardando_fechamento'
          ? '<span style="background:#fef3c7;color:#92400e;padding:2px 7px;border-radius:999px;font-size:0.68rem;font-weight:800;">Em Prospecção</span>'
          : l.acao === 'ping_ok'
            ? '<span style="background:#f3e8ff;color:#6b21a8;padding:2px 7px;border-radius:999px;font-size:0.68rem;font-weight:800;">Teste OK</span>'
            : '<span style="background:#f1f5f9;color:#475569;padding:2px 7px;border-radius:999px;font-size:0.68rem;font-weight:800;">Recebido</span>';
    const hmac = l.hmacOk ? ' • 🔐 HMAC OK' : '';
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:0.76rem;">
        <div style="min-width:0;">
          <div style="font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(l.contato || '—')}</div>
          <div style="font-size:0.69rem;color:#64748b;">${escHtml(dt)} • ${escHtml(l.event || 'sync')}${hmac}</div>
        </div>
        ${badge}
      </div>`;
  }).join('');
}

async function salvarConfigIntegracaoPipeline(regenerarSecret = false) {
  if (regenerarSecret && !confirm('Gerar uma nova chave secreta HMAC? Você precisará atualizar a chave no Pipeline.')) return;
  const ativo = document.getElementById('pipe-webhook-ativo')?.checked !== false;
  const somenteFechado = document.getElementById('pipe-webhook-so-fechado')?.checked !== false;
  const exigirAssinatura = Boolean(document.getElementById('pipe-webhook-hmac')?.checked);
  try {
    const res = await fetch('/api/pipeline/config', {
      method: 'POST',
      headers: typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(true) : { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ativo, somenteFechado, exigirAssinatura, regenerarSecret })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao salvar.');
    await carregarConfigIntegracaoPipeline();
    alert(regenerarSecret ? 'Nova chave HMAC gerada! Atualize-a no seu Pipeline.' : 'Configuração da integração salva com sucesso!');
  } catch (err) {
    alert('Erro ao salvar: ' + err.message);
  }
}

function copiarCampoPipelineWebhook(inputId, label) {
  const inp = document.getElementById(inputId);
  if (!inp || !inp.value) return;
  navigator.clipboard?.writeText(inp.value).then(() => {
    alert(`✅ ${label} copiada! Agora cole lá no painel CRM do seu Pipeline.`);
  }).catch(() => {
    inp.select();
    document.execCommand('copy');
    alert(`✅ ${label} copiada!`);
  });
}
