// ==================== AMPLIX — ROTA PÚBLICA DE LAUDO TÉCNICO DE VISITA (3 PÁGINAS A4 + OG WHATSAPP) ====================
const FIREBASE_DEFAULT_URL = 'https://klimatek-pro-default-rtdb.firebaseio.com';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fbPublicUrl(env, id) {
  const base = String((env && env.FIREBASE_DB_URL) || FIREBASE_DEFAULT_URL).trim().replace(/\/+$/, '');
  const secret = String((env && env.FIREBASE_DB_SECRET) || '').trim();
  const authQ = secret ? `?auth=${encodeURIComponent(secret)}` : '';
  return `${base}/klimatek_cloud/laudos_visita_publicos/${encodeURIComponent(id)}.json${authQ}`;
}

export function renderHtmlLaudoVisitaExecutivo(lv, originUrl) {
  const origin = String(originUrl || 'https://www.grupoamplix.com.br').replace(/\/+$/, '');
  const publicLink = `${origin}/laudo-visita/${encodeURIComponent(lv.id)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=8&color=0b1324&bgcolor=ffffff&data=${encodeURIComponent(publicLink)}`;
  const logoSrc = `${origin}/imgamplix/logo-amplix.png`;
  const ogImg = `${origin}/imgamplix/og-laudo-amplix.jpg`;

  const dataBR = lv.dataVisita ? String(lv.dataVisita).split('-').reverse().join('/') : '—';
  const horarioTxt = (lv.horaInicio || lv.horaFim)
    ? ` — ${lv.horaInicio ? 'Início às <strong>' + esc(lv.horaInicio) + '</strong>' : ''}${lv.horaInicio && lv.horaFim ? ' e ' : ''}${lv.horaFim ? 'término às <strong>' + esc(lv.horaFim) + '</strong>' : ''}`
    : '';
  const emissaoBR = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const admTxt = String(lv.administradora || '').trim();
  const subHeader = admTxt ? `${lv.id} • ${admTxt} (${lv.cliente})` : `${lv.id} • ${lv.cliente}`;
  const ogDesc = `Nº ${lv.id}${admTxt ? ' • ' + admTxt : ''} • Cliente: ${lv.cliente} • Vistoria em ${dataBR} • Responsável Técnico: ${lv.tecnico || 'AMPLIX'}. Clique para visualizar ou baixar o PDF oficial.`;

  const chk = lv.checklist || {};
  const med = lv.medicoes || {};

  // 4 Cards de Criticidade dinâmicos
  const cardsCrit = [
    {
      cls: chk.eletrica ? 'ok' : 'red',
      pill: chk.eletrica ? 'Conforme' : 'Crítico',
      title: 'Circuito Elétrico',
      desc: chk.eletrica
        ? 'Ponto elétrico e proteção por disjuntor verificados em condições adequadas.'
        : 'Circuito elétrico sem adequação ou proteção exclusiva recomendada (ABNT NBR 5410).'
    },
    {
      cls: chk.vazamento ? 'red' : 'ok',
      pill: chk.vazamento ? 'Crítico' : 'Normal',
      title: 'Estanqueidade / Gás',
      desc: chk.vazamento
        ? 'Indício ou ponto de vazamento de fluido refrigerante identificado na vistoria.'
        : 'Sem indícios aparentes de vazamento nas conexões inspecionadas.'
    },
    {
      cls: chk.limpeza ? 'amber' : 'ok',
      pill: chk.limpeza ? 'Avançado' : 'Normal',
      title: 'Sujidade & Filtros',
      desc: chk.limpeza
        ? 'Filtros e componentes com excesso de impurezas, exigindo higienização técnica.'
        : 'Nível de limpeza e conservação dos filtros dentro do aceitável.'
    },
    {
      cls: (!chk.tubulacao || !chk.dreno) ? 'amber' : 'ok',
      pill: (!chk.tubulacao || !chk.dreno) ? 'Atenção' : 'Conforme',
      title: 'Infraestrutura',
      desc: (!chk.tubulacao || !chk.dreno)
        ? 'Tubulação, isolamento térmico ou drenagem necessitam revisão técnica.'
        : 'Tubulação, isolamento térmico e drenagem verificados na inspeção.'
    }
  ];

  // Fotos (suporta string ou objeto { src, titulo, legenda, selo })
  const fotosNorm = (Array.isArray(lv.fotos) ? lv.fotos : []).slice(0, 4).map((f, idx) => {
    if (typeof f === 'string') {
      return { src: f, titulo: `Registro Técnico ${String(idx + 1).padStart(2, '0')}`, legenda: 'Evidência fotográfica registrada durante a vistoria técnica em campo.', selo: 'REGISTRO' };
    }
    return {
      src: f.src || '',
      titulo: f.titulo || `Registro Técnico ${String(idx + 1).padStart(2, '0')}`,
      legenda: f.legenda || 'Evidência fotográfica registrada durante a vistoria técnica em campo.',
      selo: f.selo || 'REGISTRO'
    };
  }).filter(f => f.src);

  const seloCls = (s) => {
    const u = String(s || '').toUpperCase();
    if (u.includes('CRÍT') || u.includes('CRIT')) return 'crit';
    if (u.includes('OK') || u.includes('CONF') || u.includes('NORM')) return 'ok';
    return 'warn';
  };

  // Diagnóstico em blocos (quebra por parágrafo ou linha)
  const diagBlocos = String(lv.diagnostico || '').split(/\r?\n+/).map(s => s.trim()).filter(Boolean);
  const recBlocos = String(lv.recomendacao || '').split(/\r?\n+/).map(s => s.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean);

  const conclusaoTxt = String(lv.conclusao || '').trim() ||
    `Com base na inspeção presencial realizada em ${dataBR} e nas evidências técnicas registradas, recomenda-se a execução das adequações descritas na Seção 7 para restabelecer a segurança elétrica, a eficiência térmica e a confiabilidade do equipamento. A AMPLIX Climatização permanece à disposição ${admTxt ? 'da ' + admTxt + ' e ' : ''}de ${lv.cliente} para o envio do orçamento detalhado e pronta execução dos serviços.`;

  const medItems = [
    med.tensao ? `Tensão: <strong>${esc(med.tensao)}</strong>` : '',
    med.corrente ? `Corrente: <strong>${esc(med.corrente)}</strong>` : '',
    med.pressao ? `Pressão: <strong>${esc(med.pressao)}</strong>` : '',
    med.retorno ? `Retorno: <strong>${esc(med.retorno)}°C</strong>` : '',
    med.insuflamento ? `Insufl.: <strong>${esc(med.insuflamento)}°C</strong>` : '',
    med.deltaT ? `Delta T: <strong>${esc(med.deltaT)}°C</strong>` : ''
  ].filter(Boolean);

  const totalPags = fotosNorm.length > 0 ? 3 : 2;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Laudo Técnico de Visita ${esc(lv.id)} — AMPLIX Climatização</title>
  <meta name="description" content="${esc(ogDesc)}" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:site_name" content="AMPLIX Climatização" />
  <meta property="og:url" content="${esc(publicLink)}" />
  <meta property="og:title" content="Laudo Técnico de Visita — AMPLIX Climatização" />
  <meta property="og:description" content="${esc(ogDesc)}" />
  <meta property="og:image" content="${esc(ogImg)}" />
  <meta property="og:image:secure_url" content="${esc(ogImg)}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Laudo Técnico de Visita — AMPLIX Climatização" />
  <meta name="twitter:description" content="${esc(ogDesc)}" />
  <meta name="twitter:image" content="${esc(ogImg)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Orbitron:wght@600;700;800;900&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; background: #e2e8f0; color: #0f172a; line-height: 1.5; }
    .toolbar-print { position: sticky; top: 0; z-index: 100; background: #060d1f; color: #f8fafc; padding: 12px 24px; display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid rgba(56,189,248,0.25); box-shadow: 0 8px 24px rgba(0,0,0,0.28); }
    .toolbar-print .left { display: flex; align-items: center; gap: 12px; font-size: 0.85rem; font-weight: 600; }
    .toolbar-print .left img { height: 28px; }
    .toolbar-print button { background: linear-gradient(135deg, #0284c7, #2563eb); color: #fff; border: none; padding: 9px 18px; border-radius: 9px; font-weight: 700; font-size: 0.84rem; cursor: pointer; }
    .page { width: 210mm; min-height: 297mm; height: 297mm; margin: 18px auto; background: #ffffff; position: relative; overflow: hidden; box-shadow: 0 18px 50px rgba(15,23,42,0.18); page-break-after: always; break-after: page; display: flex; flex-direction: column; }
    .page:last-of-type { page-break-after: auto; break-after: auto; }
    @media print { body { background: #fff; } .toolbar-print { display: none !important; } .page { margin: 0; box-shadow: none; width: 210mm; height: 297mm; } }
    .inner-header { background: #060d1f; color: #fff; padding: 6mm 15mm; display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #0284c7; flex-shrink: 0; }
    .inner-header img { height: 30px; width: auto; }
    .inner-header-right { text-align: right; }
    .inner-header-right .h-tag { font-family: 'Orbitron', sans-serif; font-size: 7.2pt; letter-spacing: 0.14em; color: #38bdf8; text-transform: uppercase; display: block; }
    .inner-header-right .h-sub { font-size: 8.2pt; color: #cbd5e1; font-weight: 600; }
    .inner-body { padding: 7.5mm 15mm 5.5mm; flex: 1; display: flex; flex-direction: column; gap: 5mm; }
    .inner-footer { padding: 4mm 15mm 5.5mm; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; font-size: 7.6pt; color: #64748b; flex-shrink: 0; }
    .inner-footer strong { color: #0b1324; }
    .sec-head { display: flex; align-items: center; gap: 8px; margin-bottom: 2.8mm; }
    .sec-num { width: 22px; height: 22px; border-radius: 6px; background: #0284c7; color: #fff; font-family: 'Orbitron', sans-serif; font-size: 8pt; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .sec-head h2 { font-family: 'Orbitron', sans-serif; font-size: 10.2pt; font-weight: 800; color: #0b1324; text-transform: uppercase; letter-spacing: 0.04em; }
    .info-table { width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; font-size: 8.8pt; }
    .info-table tr { border-bottom: 1px solid #e2e8f0; }
    .info-table tr:last-child { border-bottom: none; }
    .info-table th { width: 30%; text-align: left; padding: 6.5px 11px; background: #f1f5f9; color: #334155; font-weight: 700; font-size: 8.2pt; }
    .info-table td { padding: 6.5px 11px; color: #0f172a; font-weight: 500; }
    .prose { font-size: 9pt; color: #334155; text-align: justify; line-height: 1.58; }
    .crit-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3.2mm; }
    .crit-card { border-radius: 10px; padding: 3.2mm; border: 1px solid #e2e8f0; background: #f8fafc; border-top: 3.5px solid #0284c7; }
    .crit-card.red { border-top-color: #dc2626; background: #fef2f2; border-color: #fecaca; }
    .crit-card.amber { border-top-color: #d97706; background: #fffbeb; border-color: #fde68a; }
    .crit-card.ok { border-top-color: #16a34a; background: #f0fdf4; border-color: #bbf7d0; }
    .crit-pill { display: inline-block; font-size: 6.6pt; font-weight: 800; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 4px; color: #fff; background: #0284c7; }
    .crit-card.red .crit-pill { background: #dc2626; }
    .crit-card.amber .crit-pill { background: #d97706; }
    .crit-card.ok .crit-pill { background: #16a34a; }
    .crit-card h4 { font-size: 8.4pt; font-weight: 800; color: #0b1324; margin-bottom: 3px; }
    .crit-card p { font-size: 7.5pt; color: #475569; line-height: 1.38; }
    .scope-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.2mm 6mm; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 3.5mm 4.5mm; }
    .scope-item { display: flex; align-items: flex-start; gap: 7px; font-size: 8.4pt; color: #1e293b; font-weight: 500; }
    .scope-chk { color: #0284c7; font-weight: 900; flex-shrink: 0; }
    .med-strip { display: flex; flex-wrap: wrap; gap: 8px; padding: 3mm 4mm; border-radius: 9px; background: #f0f9ff; border: 1px solid #bae6fd; font-size: 8.2pt; color: #0c4a6e; }
    .photo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; flex: 1; }
    .photo-card { border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background: #fff; display: flex; flex-direction: column; box-shadow: 0 4px 14px rgba(15,23,42,0.06); }
    .photo-img-box { position: relative; height: 67mm; background: #0b1324; overflow: hidden; }
    .photo-img-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .photo-badge { position: absolute; top: 8px; left: 8px; background: rgba(6,13,31,0.85); color: #fff; font-family: 'Orbitron', sans-serif; font-size: 7pt; font-weight: 700; padding: 3px 9px; border-radius: 999px; border: 1px solid rgba(56,189,248,0.45); }
    .photo-sev { position: absolute; top: 8px; right: 8px; font-size: 6.8pt; font-weight: 800; padding: 3px 8px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.05em; color: #fff; }
    .photo-sev.crit { background: #dc2626; }
    .photo-sev.warn { background: #d97706; }
    .photo-sev.ok { background: #16a34a; }
    .photo-cap { padding: 3.5mm 4mm 4mm; flex: 1; display: flex; flex-direction: column; gap: 3px; }
    .photo-cap h4 { font-size: 8.8pt; font-weight: 800; color: #0b1324; }
    .photo-cap p { font-size: 7.9pt; color: #475569; line-height: 1.48; text-align: justify; }
    .finding-list { display: flex; flex-direction: column; gap: 2.5mm; }
    .finding-item { padding: 2.8mm 3.8mm; border-radius: 9px; background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3.5px solid #dc2626; font-size: 8.4pt; color: #1e293b; line-height: 1.48; }
    .finding-item.amber { border-left-color: #d97706; }
    .rec-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
    .rec-card { padding: 3mm 3.8mm; border-radius: 10px; background: #f0f9ff; border: 1px solid #bae6fd; font-size: 8.2pt; color: #0f172a; line-height: 1.45; }
    .rec-card .rec-n { display: inline-block; font-family: 'Orbitron', sans-serif; font-size: 6.8pt; font-weight: 800; color: #0369a1; background: #e0f2fe; padding: 2px 7px; border-radius: 999px; margin-bottom: 4px; }
    .conclusion-box { background: linear-gradient(135deg, #060d1f 0%, #0d1f42 100%); color: #f8fafc; border-radius: 12px; padding: 4.5mm 5.5mm; border-left: 4px solid #38bdf8; }
    .conclusion-box h3 { font-family: 'Orbitron', sans-serif; font-size: 8.8pt; color: #38bdf8; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 4px; }
    .conclusion-box p { font-size: 8.4pt; color: #e2e8f0; line-height: 1.54; text-align: justify; }
    .sig-section { margin-top: auto; padding-top: 5mm; display: grid; grid-template-columns: 1fr 1fr auto; gap: 8mm; align-items: start; }
    .sig-box { text-align: center; }
    .sig-line { border-top: 1.5px solid #334155; padding-top: 6px; }
    .sig-box strong { display: block; font-size: 9pt; color: #0b1324; }
    .sig-box span { display: block; font-size: 7.6pt; color: #64748b; }
    .qr-verify-box { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 10px; border: 1px solid #cbd5e1; background: #f8fafc; }
    .qr-verify-box img { width: 58px; height: 58px; display: block; border-radius: 4px; }
    .qr-verify-txt { font-size: 6.7pt; color: #475569; line-height: 1.35; max-width: 96px; }
    .qr-verify-txt strong { display: block; font-size: 7.2pt; color: #0b1324; margin-bottom: 2px; }
    @media screen and (max-width: 820px) {
      .page { width: 100%; height: auto; min-height: 0; margin: 0; box-shadow: none; }
      .crit-grid, .scope-grid, .photo-grid, .rec-grid, .sig-section { grid-template-columns: 1fr; }
      .toolbar-print { flex-direction: column; align-items: stretch; }
    }
  </style>
</head>
<body>
  <div class="toolbar-print">
    <div class="left">
      <img src="${esc(logoSrc)}" alt="AMPLIX" />
      <span>Laudo Técnico de Visita • ${esc(subHeader)}</span>
    </div>
    <button type="button" onclick="window.print()">🖨️ Salvar em PDF / Imprimir A4</button>
  </div>

  <section class="page">
    <header class="inner-header">
      <img src="${esc(logoSrc)}" alt="AMPLIX" />
      <div class="inner-header-right">
        <span class="h-tag">Laudo Técnico de Visita</span>
        <span class="h-sub">Nº ${esc(subHeader)}</span>
      </div>
    </header>
    <main class="inner-body">
      <div>
        <div class="sec-head"><span class="sec-num">1</span><h2>Identificação da Vistoria e Partes Envolvidas</h2></div>
        <table class="info-table">
          <tr><th>Laudo Técnico Nº</th><td><strong>${esc(lv.id)}</strong></td></tr>
          ${admTxt ? `<tr><th>Administradora / Empresa</th><td><strong>${esc(admTxt)}</strong></td></tr>` : ''}
          <tr><th>${admTxt ? 'Inquilino / Ocupante' : 'Cliente'}</th><td><strong>${esc(lv.cliente)}</strong>${lv.telefone ? ' — ' + esc(lv.telefone) : ''}</td></tr>
          ${lv.endereco ? `<tr><th>Endereço do Local</th><td>${esc(lv.endereco)}</td></tr>` : ''}
          <tr><th>Data e Horário da Visita</th><td>${esc(dataBR)}${horarioTxt}</td></tr>
          <tr><th>Equipamento / Ambiente</th><td>${esc(lv.tipoEq || 'Equipamento')}${lv.marcaModelo ? ' • ' + esc(lv.marcaModelo) : ''}${lv.btu ? ' (' + esc(lv.btu) + ')' : ''}${lv.ambiente ? ' — ' + esc(lv.ambiente) : ''}</td></tr>
          <tr><th>Empresa Executora</th><td><strong>AMPLIX Climatização</strong></td></tr>
          <tr><th>Responsável Técnico</th><td><strong>${esc(lv.tecnico || 'Equipe AMPLIX')}</strong></td></tr>
        </table>
      </div>

      <div>
        <div class="sec-head"><span class="sec-num">2</span><h2>Objetivo do Laudo</h2></div>
        <p class="prose">
          O presente Laudo Técnico de Visita tem por objetivo registrar de forma clara, imparcial e documentada as condições reais de instalação, operação, alimentação elétrica, estanqueidade frigorígena e higienização constatadas durante a vistoria técnica realizada para <strong>${esc(admTxt || lv.cliente)}</strong>${admTxt ? ' (ocupante: <strong>' + esc(lv.cliente) + '</strong>)' : ''}. Este documento subsidia a tomada de decisão quanto às adequações corretivas e preventivas indispensáveis à segurança e ao correto funcionamento do equipamento de climatização.
        </p>
      </div>

      <div>
        <div class="sec-head"><span class="sec-num">3</span><h2>Resumo Executivo de Criticidade</h2></div>
        <div class="crit-grid">
          ${cardsCrit.map(c => `<div class="crit-card ${c.cls}"><span class="crit-pill">${c.pill}</span><h4>${c.title}</h4><p>${c.desc}</p></div>`).join('')}
        </div>
      </div>

      ${medItems.length ? `<div class="med-strip"><strong>Medições em Campo:</strong> ${medItems.join(' • ')}</div>` : ''}

      <div>
        <div class="sec-head"><span class="sec-num">4</span><h2>Escopo da Inspeção Técnica Realizada</h2></div>
        <div class="scope-grid">
          <div class="scope-item"><span class="scope-chk">✓</span><span>Verificação do ponto de alimentação elétrica e proteção por disjuntor</span></div>
          <div class="scope-item"><span class="scope-chk">✓</span><span>Inspeção das conexões elétricas, borneira e condutores</span></div>
          <div class="scope-item"><span class="scope-chk">✓</span><span>Avaliação visual das válvulas de serviço e conexões flangeadas</span></div>
          <div class="scope-item"><span class="scope-chk">✓</span><span>Inspeção do isolamento térmico e sistema de drenagem</span></div>
          <div class="scope-item"><span class="scope-chk">✓</span><span>Análise do estado de conservação e sujidade de filtros e componentes</span></div>
          <div class="scope-item"><span class="scope-chk">✓</span><span>Levantamento fotográfico e parecer técnico das não conformidades</span></div>
        </div>
      </div>
    </main>
    <footer class="inner-footer">
      <span><strong>AMPLIX Climatização</strong></span>
      <span>Laudo Técnico de Visita nº ${esc(lv.id)} • <strong>Página 1 de ${totalPags}</strong></span>
    </footer>
  </section>

  ${fotosNorm.length ? `
  <section class="page">
    <header class="inner-header">
      <img src="${esc(logoSrc)}" alt="AMPLIX" />
      <div class="inner-header-right">
        <span class="h-tag">Registro Fotográfico Técnico • Evidências de Campo</span>
        <span class="h-sub">Nº ${esc(lv.id)} • Visita realizada em ${esc(dataBR)}</span>
      </div>
    </header>
    <main class="inner-body">
      <div>
        <div class="sec-head"><span class="sec-num">5</span><h2>Registro Fotográfico Comentado</h2></div>
        <p class="prose">As imagens a seguir foram registradas in loco durante a vistoria técnica de ${esc(dataBR)}, comprovando as condições e não conformidades identificadas no equipamento.</p>
      </div>
      <div class="photo-grid">
        ${fotosNorm.map((f, i) => `
          <article class="photo-card">
            <div class="photo-img-box">
              <img src="${esc(f.src)}" alt="Figura ${i + 1}" />
              <span class="photo-badge">FIGURA 0${i + 1}</span>
              <span class="photo-sev ${seloCls(f.selo)}">${esc(f.selo)}</span>
            </div>
            <div class="photo-cap">
              <h4>${esc(f.titulo)}</h4>
              <p>${esc(f.legenda)}</p>
            </div>
          </article>
        `).join('')}
      </div>
    </main>
    <footer class="inner-footer">
      <span><strong>AMPLIX Climatização</strong></span>
      <span>Laudo Técnico de Visita nº ${esc(lv.id)} • <strong>Página 2 de ${totalPags}</strong></span>
    </footer>
  </section>` : ''}

  <section class="page">
    <header class="inner-header">
      <img src="${esc(logoSrc)}" alt="AMPLIX" />
      <div class="inner-header-right">
        <span class="h-tag">Parecer Técnico, Recomendações &amp; Conclusão</span>
        <span class="h-sub">Nº ${esc(subHeader)}</span>
      </div>
    </header>
    <main class="inner-body">
      <div>
        <div class="sec-head"><span class="sec-num">${fotosNorm.length ? '6' : '5'}</span><h2>Constatações Técnicas Detalhadas</h2></div>
        <div class="finding-list">
          ${(diagBlocos.length ? diagBlocos : [lv.diagnostico || 'Vistoria técnica realizada conforme escopo.']).map((b, i) => `
            <div class="finding-item ${i >= 2 ? 'amber' : ''}">${esc(b)}</div>
          `).join('')}
        </div>
      </div>

      <div>
        <div class="sec-head"><span class="sec-num">${fotosNorm.length ? '7' : '6'}</span><h2>Recomendações Técnicas (Base para Orçamento)</h2></div>
        <div class="rec-grid">
          ${(recBlocos.length ? recBlocos.slice(0, 6) : ['Elaborar proposta comercial detalhada para correção das não conformidades constatadas.']).map((r, i) => `
            <div class="rec-card">
              <span class="rec-n">AÇÃO 0${i + 1}</span>
              <div>${esc(r)}</div>
            </div>
          `).join('')}
        </div>
        ${lv.obs ? `<p class="prose" style="margin-top:3mm;"><strong>Observações Adicionais:</strong> ${esc(lv.obs)}</p>` : ''}
      </div>

      <div class="conclusion-box">
        <h3>${fotosNorm.length ? '8' : '7'}. Conclusão Técnica</h3>
        <p>${esc(conclusaoTxt)}</p>
      </div>

      <div class="sig-section">
        <div class="sig-box">
          <div class="sig-line">
            <strong>${esc(lv.tecnico || 'Equipe AMPLIX')}</strong>
            <span>Responsável Técnico — ${esc(lv.unidadePerfil?.nome || 'AMPLIX Climatização')}</span>
          </div>
        </div>
        <div class="sig-box">
          <div class="sig-line">
            <strong>${esc(admTxt ? admTxt + ' / ' + lv.cliente : lv.cliente)}</strong>
            <span>Ciência do Cliente / Responsável no Local</span>
            <span>Documento emitido em ${esc(emissaoBR)}</span>
          </div>
        </div>
        <div class="qr-verify-box">
          <img src="${esc(qrSrc)}" alt="QR Code Laudo Digital AMPLIX" />
          <div class="qr-verify-txt">
            <strong>Laudo Digital</strong>
            Escaneie para abrir a versão online oficial e salvar o PDF.
          </div>
        </div>
      </div>
    </main>
    <footer class="inner-footer">
      <span><strong>${esc(lv.unidadePerfil?.nome || 'AMPLIX Climatização')}</strong></span>
      <span>Laudo Técnico de Visita nº ${esc(lv.id)} • <strong>Página ${totalPags} de ${totalPags}</strong></span>
    </footer>
  </section>
</body>
</html>`;
}

export async function handleLaudoVisitaPublico(request, env, url) {
  const m = url.pathname.match(/^\/laudo-visita\/([^/]+)\/?$/i);
  if (!m) return null;
  const id = decodeURIComponent(m[1]).trim();
  if (!id) return new Response('Laudo não especificado.', { status: 400 });

  const res = await fetch(fbPublicUrl(env, id));
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || typeof data !== 'object' || !data.id) {
    return new Response(
      `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Laudo não encontrado — AMPLIX</title></head><body style="font-family:Arial,sans-serif;text-align:center;padding:60px;background:#060d1f;color:#fff;"><h2>Laudo Técnico não encontrado</h2><p style="color:#94a3b8;">O código <strong>${esc(id)}</strong> não foi localizado ou ainda não foi publicado.</p></body></html>`,
      { status: 404, headers: { 'Content-Type': 'text/html; charset=UTF-8', 'Cache-Control': 'no-store' } }
    );
  }

  const html = renderHtmlLaudoVisitaExecutivo(data, url.origin);
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=UTF-8',
      'Cache-Control': 'public, max-age=60'
    }
  });
}
