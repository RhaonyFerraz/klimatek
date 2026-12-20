    /* ============================================================
       ORÇAMENTO COM APROVAÇÃO DIGITAL EM 1 CLIQUE + ASSINATURA NO CELULAR
    ============================================================ */
    let orcAprovacaoAtual = null;
    let orcSigPronto = false;
    let orcSigDesenhando = false;
    let orcSigTemTraco = false;

    async function publicarOrcamentoNuvem(o) {
      if (!o || !o.id) return false;
      const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
      if (!cfg) return false;
      const chaveId = String(o.id).replace(/[^a-zA-Z0-9_-]/g, '_');
      const payload = {
        id: o.id,
        cliente: o.cliente || '',
        telefone: o.telefone || '',
        email: o.email || '',
        endereco: o.endereco || '',
        data: o.data || o.dataEmissao || obterHojeISO(),
        dataEmissao: o.dataEmissao || o.data || obterHojeISO(),
        validade: o.validade || '15 dias',
        pagamento: o.pagamento || o.condicao || 'Pix / Cartão',
        condicao: o.pagamento || o.condicao || 'Pix / Cartão',
        garantia: o.garantia || '90 dias com QR Code',
        desconto: Number(o.desconto || 0),
        total: Number(o.total || 0),
        obs: o.obs || '',
        itens: o.itens || [],
        status: o.status || 'pendente',
        assinaturaCliente: o.assinaturaCliente || '',
        aprovadoDigitalEm: o.aprovadoDigitalEm || '',
        preferenciaData: o.preferenciaData || '',
        preferenciaObs: o.preferenciaObs || ''
      };
      try {
        const res = await fetch(montarUrlEndpointNuvem(cfg, `orcamentos_publicos/${chaveId}`), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        return res.ok;
      } catch (e) {
        return false;
      }
    }

    async function buscarOrcamentoNuvem(orcId) {
      if (!orcId) return null;
      const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
      if (!cfg) return null;
      const chaveId = String(orcId).replace(/[^a-zA-Z0-9_-]/g, '_');
      try {
        const res = await fetch(montarUrlEndpointNuvem(cfg, `orcamentos_publicos/${chaveId}`));
        if (res.ok) {
          const data = await res.json();
          if (data && data.id) return data;
        }
      } catch (e) {}
      try {
        const resAll = await fetch(montarUrlEndpointNuvem(cfg, 'orcamentos'));
        if (resAll.ok) {
          const lista = await resAll.json();
          if (Array.isArray(lista)) {
            const achado = lista.find(item => item && item.id === orcId);
            if (achado) return achado;
          }
        }
      } catch (e) {}
      return null;
    }

    function gerarLinkAprovacaoOrcamento(o) {
      publicarOrcamentoNuvem(o);
      const isLocal = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const base = isLocal ? 'https://klimatek.com.br/' : (window.location.origin + window.location.pathname);
      return `${base}?orc=${encodeURIComponent(o.id)}`;
    }

    function compartilharLinkAprovacaoOrcamento(orcId) {
      const o = obterListaOrcamentos().find(item => item.id === orcId);
      if (!o) return;
      const link = gerarLinkAprovacaoOrcamento(o);
      const linkPdf = `${link}&pdf=1`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).catch(() => {});
      }
      const tel = (o.telefone || '').replace(/\D/g, '');
      const msg = `Olá *${o.cliente}*! ❄️\n\nSegue o seu *Orçamento AMPLIX (${o.id})* no valor de *${formatarMoedaBR(o.total)}*.\n\n📄 *Ver / Baixar PDF do Orçamento:*\n${linkPdf}\n\n✍️ *Aprovar e assinar em 1 clique pelo celular (Pix ou Cartão):*\n${link}\n\nQualquer dúvida estou à disposição!`;
      if (confirm(`🔗 Link de Aprovação Digital copiado!\n\nDeseja enviar agora mesmo no WhatsApp de ${o.cliente} pelo canal oficial ${AMPLIX_WA_FORMATADO}?`)) {
        abrirWhatsAppOficialCliente(o.telefone, msg, `Aprovação Digital ${o.id}`);
      }
    }

    function inicializarCanvasSigOrcCliente() {
      const cv = document.getElementById('canvas-sig-orc-cli');
      if (!cv) return;
      const rect = cv.getBoundingClientRect();
      if (rect.width > 0) {
        cv.width = Math.round(rect.width);
        cv.height = Math.round(rect.height || 140);
      }
      if (orcSigPronto) return;
      orcSigPronto = true;

      const getPos = (ev) => {
        const r = cv.getBoundingClientRect();
        const pt = ev.touches ? ev.touches[0] : ev;
        return { x: pt.clientX - r.left, y: pt.clientY - r.top };
      };
      const start = (ev) => {
        ev.preventDefault();
        orcSigDesenhando = true;
        orcSigTemTraco = true;
        const p = getPos(ev);
        const ctx = cv.getContext('2d');
        ctx.strokeStyle = '#0b1324';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        const st = document.getElementById('orc-cli-sig-status');
        if (st) st.textContent = '✅ Assinatura capturada';
      };
      const move = (ev) => {
        if (!orcSigDesenhando) return;
        ev.preventDefault();
        const p = getPos(ev);
        const ctx = cv.getContext('2d');
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };
      const stop = () => { orcSigDesenhando = false; };

      cv.addEventListener('mousedown', start);
      cv.addEventListener('mousemove', move);
      window.addEventListener('mouseup', stop);
      cv.addEventListener('touchstart', start, { passive: false });
      cv.addEventListener('touchmove', move, { passive: false });
      cv.addEventListener('touchend', stop);
    }

    function limparSigOrcCliente() {
      const cv = document.getElementById('canvas-sig-orc-cli');
      if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
      orcSigTemTraco = false;
      const st = document.getElementById('orc-cli-sig-status');
      if (st) st.textContent = 'Assine no quadro acima para validar a aprovação';
    }

    function abrirTelaAprovacaoOrcamentoCliente(orc) {
      orcAprovacaoAtual = orc;
      const localMatch = obterListaOrcamentos().find(o => o.id === orc.id);
      const jaAprovado = (localMatch && localMatch.status === 'aprovado') || orc.status === 'aprovado';

      const tit = document.getElementById('orc-cli-titulo');
      const det = document.getElementById('orc-cli-detalhes');
      const frm = document.getElementById('orc-cli-form-aprovacao');
      const cnf = document.getElementById('orc-cli-confirmado');

      if (tit) tit.textContent = `Orçamento ${orc.id} — ${orc.cliente}`;
      if (det) {
        const linhas = (orc.itens || []).map(it => `
          <tr>
            <td><strong>${escHtml(it.desc)}</strong></td>
            <td style="text-align:center;">${it.qtd}</td>
            <td style="text-align:right;">${formatarMoedaBR(it.unit)}</td>
            <td style="text-align:right;font-weight:700;">${formatarMoedaBR(Number(it.qtd) * Number(it.unit))}</td>
          </tr>
        `).join('');

        det.innerHTML = `
          <div class="orc-cli-meta">
            <div><span>Cliente</span><strong>${escHtml(orc.cliente)}</strong></div>
            <div><span>Validade</span><strong>${escHtml(orc.validade || '15 dias')}</strong></div>
            <div><span>Pagamento</span><strong>${escHtml(orc.condicao || 'A combinar')}</strong></div>
            <div><span>Empresa</span><strong>${escHtml((() => { const u = typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX', cnpj: '26.265.129/0001-15' }; return [u.nome, u.cnpj ? 'CNPJ ' + u.cnpj : ''].filter(Boolean).join(' • '); })())}</strong></div>
          </div>
          <div style="overflow-x:auto;">
            <table class="orc-cli-table">
              <thead><tr><th>Serviço / Item</th><th style="text-align:center;">Qtd</th><th style="text-align:right;">Unit.</th><th style="text-align:right;">Subtotal</th></tr></thead>
              <tbody>${linhas}</tbody>
            </table>
          </div>
          ${Number(orc.desconto || 0) > 0 ? `<div style="text-align:right;font-size:0.8rem;color:#15803d;margin-top:6px;">Desconto aplicado: -${formatarMoedaBR(orc.desconto)}</div>` : ''}
          <div class="orc-cli-total-bar">
            <span>TOTAL DO ORÇAMENTO</span>
            <strong>${formatarMoedaBR(orc.total)}</strong>
          </div>
          <div style="margin-top:8px;">
            <button type="button" class="crm-action-btn" style="width:100%;justify-content:center;padding:9px;font-weight:700;background:#f0f9ff;border-color:#7dd3fc;color:#0369a1;" onclick="imprimirOrcamentoPDF(orcAprovacaoAtual, false)">
              📄 Baixar / Imprimir PDF Oficial do Orçamento
            </button>
          </div>
          ${orc.obs ? `<div style="font-size:0.78rem;color:#475569;margin-top:8px;background:#f8fafc;padding:8px 10px;border-radius:8px;border:1px solid #e2e8f0;">📝 <strong>Observações:</strong> ${escHtml(orc.obs)}</div>` : ''}
        `;
      }

      if (jaAprovado) {
        if (frm) frm.style.display = 'none';
        if (cnf) {
          cnf.style.display = 'block';
          const sigSrc = (localMatch && localMatch.assinaturaCliente) || orc.assinaturaCliente || '';
          cnf.innerHTML = `
            <div class="orc-cli-approved-box">
              <div style="font-family:var(--font-heading);font-size:0.95rem;font-weight:900;color:#15803d;">✅ ORÇAMENTO APROVADO DIGITALMENTE!</div>
              <p style="font-size:0.82rem;color:#334155;margin:6px 0;">Sua autorização já foi registrada no sistema da AMPLIX e nossa equipe técnica está programando o seu atendimento.</p>
              ${sigSrc ? `<img src="${sigSrc}" alt="Assinatura" style="max-height:70px;margin:8px auto;display:block;border-bottom:1px solid #cbd5e1;" />` : ''}
            </div>
          `;
        }
      } else {
        if (frm) frm.style.display = 'block';
        if (cnf) cnf.style.display = 'none';
        limparSigOrcCliente();
      }

      abrirModal('modal-aprovar-orcamento-cliente');
      if (!jaAprovado) setTimeout(inicializarCanvasSigOrcCliente, 120);
    }

    async function marcarPagamentoClienteOS(osId, refId, formaLabel) {
      if (!osId && !refId) return false;
      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      try {
        if (typeof sincronizarDaNuvem === 'function') await sincronizarDaNuvem(false);
      } catch (e) {}
      const listaOS = obterListaOS();
      const os = listaOS.find(o => (osId && o.id === osId) || (refId && o.modelo === refId));
      if (os) {
        os.pagamentoRecebidoCliente = true;
        os.pagamentoFormaCliente = formaLabel || 'Pix / Cartão';
        os.avisouKlimatek = true;
        os.avisouKlimatekEm = agoraStr;
        salvarListaOS(listaOS);
        return true;
      }
      return false;
    }

    async function registrarAvisoClienteOS(osId) {
      if (!osId) return;
      await marcarPagamentoClienteOS(osId, '', 'Pix / Cliente Avisou no WhatsApp');
      const btn = document.getElementById('btn-avisar-klimatek-wa');
      if (btn) btn.textContent = '✅ AMPLIX Avisada! Abrindo WhatsApp...';
    }

    async function confirmarAprovacaoDigitalCliente() {
      if (!orcAprovacaoAtual) return;
      if (!orcSigTemTraco) {
        alert('Por favor, faça sua assinatura no quadro acima antes de aprovar o orçamento.');
        return;
      }

      const cv = document.getElementById('canvas-sig-orc-cli');
      const sigData = cv ? cv.toDataURL('image/png') : '';
      const prefData = document.getElementById('orc-cli-pref-data')?.value || obterHojeISO();
      const prefObs  = (document.getElementById('orc-cli-pref-obs')?.value || '').trim();
      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

      // Sincroniza primeiro da nuvem para não sobrescrever O.S. existentes no servidor
      try {
        if (typeof sincronizarDaNuvem === 'function') await sincronizarDaNuvem(false);
      } catch (e) {}

      // 1. Atualiza ou salva o orçamento como APROVADO no banco + Nuvem
      const listaOrc = obterListaOrcamentos();
      const idx = listaOrc.findIndex(o => o.id === orcAprovacaoAtual.id);
      const orcAprovado = {
        ...orcAprovacaoAtual,
        status: 'aprovado',
        assinaturaCliente: sigData,
        aprovadoDigitalEm: agoraStr,
        preferenciaData: prefData,
        preferenciaObs: prefObs
      };
      if (idx !== -1) listaOrc[idx] = { ...listaOrc[idx], ...orcAprovado };
      else listaOrc.unshift(orcAprovado);
      salvarListaOrcamentos(listaOrc);
      publicarOrcamentoNuvem(orcAprovado);

      // 2. Cria automaticamente a O.S. no sistema + Nuvem!
      const ano = new Date().getFullYear();
      const osId = `OS-${ano}-${Math.floor(Math.random() * 899) + 100}`;
      const itensTxt = (orcAprovacaoAtual.itens || []).map(i => `${i.qtd}x ${i.desc}`).join(', ');
      const listaOS = obterListaOS();
      listaOS.unshift({
        id: osId,
        cliente: orcAprovacaoAtual.cliente,
        cpf: '—',
        telefone: orcAprovacaoAtual.telefone || '',
        email: orcAprovacaoAtual.email || '—',
        endereco: orcAprovacaoAtual.endereco || 'A confirmar',
        marca: '',
        modelo: orcAprovacaoAtual.id,
        btu: '',
        tipoEq: '',
        tipoServ: 'Serviço Aprovado (' + orcAprovacaoAtual.id + ')',
        desc: `[APROVADO DIGITALMENTE EM ${agoraStr}] ${itensTxt}${prefObs ? ' • Obs Cliente: ' + prefObs : ''}`,
        obsOrcamento: String(orcAprovacaoAtual.obs || '').trim(),
        tecnicoId: '',
        tecnicoNome: 'Aguardando seleção do Gerente',
        tecnicoSelecionadoGerente: false,
        pagamentoOk: false,
        avisouKlimatek: false,
        avisouKlimatekEm: '',
        origemAprovacaoDigital: true,
        valorTotalOrcamento: Number(orcAprovacaoAtual.total || 0),
        prioridade: 'alta',
        dataAgendada: prefData,
        horaAgendada: '09:00',
        status: 'aberto',
        dataCriacao: agoraStr
      });
      salvarListaOS(listaOS);

      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('ORCAMENTO_APROVADO_DIGITAL', `${orcAprovacaoAtual.id} (${orcAprovacaoAtual.cliente}) — ${formatarMoedaBR(orcAprovacaoAtual.total)} → ${osId}`, orcAprovacaoAtual.cliente);
      }

      const frm = document.getElementById('orc-cli-form-aprovacao');
      const cnf = document.getElementById('orc-cli-confirmado');
      if (frm) frm.style.display = 'none';
      if (cnf) {
        const msgWa = encodeURIComponent(`Olá AMPLIX! Acabei de aprovar e assinar digitalmente o Orçamento *${orcAprovacaoAtual.id}* (${formatarMoedaBR(orcAprovacaoAtual.total)})! O.S.: ${osId} • Melhor data: ${formatarDataBR(prefData)}. ${prefObs}`);
        const blocoPag = typeof renderizarBlocoPagamentoPixMP === 'function'
          ? renderizarBlocoPagamentoPixMP(orcAprovacaoAtual.id, Number(orcAprovacaoAtual.total || 0), orcAprovacaoAtual.cliente, osId)
          : '';
        cnf.style.display = 'block';
        cnf.innerHTML = `
          <div class="orc-cli-approved-box">
            <div style="font-family:var(--font-heading);font-size:1rem;font-weight:900;color:#15803d;">🎉 APROVAÇÃO CONFIRMADA COM SUCESSO!</div>
            <p style="font-size:0.84rem;color:#334155;margin:8px 0;">Ordem de Serviço <strong>${osId}</strong> gerada automaticamente para a equipe AMPLIX!</p>
            ${sigData ? `<img src="${sigData}" alt="Assinatura" style="max-height:70px;margin:8px auto;display:block;border-bottom:1px solid #cbd5e1;" />` : ''}
            ${blocoPag}
            <a id="btn-avisar-klimatek-wa" href="https://wa.me/5511998695746?text=${msgWa}" target="_blank" rel="noopener" onclick="registrarAvisoClienteOS('${osId}')" class="btn-emitir" style="display:inline-flex;justify-content:center;width:100%;margin-top:12px;background:linear-gradient(135deg,#25d366,#16a34a);text-decoration:none;">
              💬 Avisar AMPLIX no WhatsApp Agora
            </a>
          </div>
        `;
      }
    }

    /* ============================================================
       PIX AUTOMÁTICO (PADRÃO BANCO CENTRAL EMV/BR CODE) + MERCADO PAGO
    ============================================================ */
    const PAGAMENTOS_PADRAO = {
      pixChave: '26265129000115',
      pixNome: 'AMPLIX CLIMATIZACAO',
      pixCidade: 'ITOBI',
      mpLink: '',
      mpParcelas: 12
    };

    function obterConfigPagamentos() {
      try {
        const cfg = JSON.parse(localStorage.getItem('klimatek_pagamentos_cfg') || 'null');
        return cfg && cfg.pixChave ? { ...PAGAMENTOS_PADRAO, ...cfg } : PAGAMENTOS_PADRAO;
      } catch (e) { return PAGAMENTOS_PADRAO; }
    }

    function abrirModalConfigPagamentos() {
      const cfg = obterConfigPagamentos();
      document.getElementById('cfg-pix-chave').value = cfg.pixChave || '';
      document.getElementById('cfg-pix-nome').value = cfg.pixNome || 'AMPLIX CLIMATIZACAO';
      document.getElementById('cfg-pix-cidade').value = cfg.pixCidade || 'ITOBI';
      document.getElementById('cfg-mp-link').value = cfg.mpLink || '';
      document.getElementById('cfg-mp-parcelas').value = String(cfg.mpParcelas || 12);
      abrirModal('modal-config-pagamentos');
    }

    function salvarConfigPagamentos(e) {
      e.preventDefault();
      const cfg = {
        pixChave: (document.getElementById('cfg-pix-chave').value || '').trim(),
        pixNome: (document.getElementById('cfg-pix-nome').value || 'AMPLIX CLIMATIZACAO').trim().toUpperCase().slice(0, 25),
        pixCidade: (document.getElementById('cfg-pix-cidade').value || 'ITOBI').trim().toUpperCase().slice(0, 15),
        mpLink: (document.getElementById('cfg-mp-link').value || '').trim(),
        mpParcelas: Number(document.getElementById('cfg-mp-parcelas').value || 12)
      };
      localStorage.setItem('klimatek_pagamentos_cfg', JSON.stringify(cfg));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_pagamentos_cfg', cfg);
      if (typeof registrarAuditoria === 'function') registrarAuditoria('CONFIG_PAGAMENTOS', `Pix: ${cfg.pixChave} | MP: ${cfg.mpLink ? 'Ativo' : 'Sob consulta'}`);
      fecharModal('modal-config-pagamentos');
      alert('✅ Configurações de Pix e Mercado Pago salvas e sincronizadas!');
    }

    function normalizarTextoPix(str, maxLen) {
      return String(str || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Za-z0-9 ]/g, '')
        .trim().toUpperCase().slice(0, maxLen) || 'AMPLIX';
    }

    function campoEMV(id, valor) {
      const s = String(valor || '');
      return id + String(s.length).padStart(2, '0') + s;
    }

    function crc16CCITT(str) {
      let crc = 0xFFFF;
      for (let i = 0; i < str.length; i++) {
        crc ^= str.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
          crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
          crc &= 0xFFFF;
        }
      }
      return crc.toString(16).toUpperCase().padStart(4, '0');
    }

    function gerarPayloadPixBRCode(valorNum, txidRef) {
      const cfg = obterConfigPagamentos();
      const chave = String(cfg.pixChave || '').trim();
      const nome = normalizarTextoPix(cfg.pixNome || 'AMPLIX CLIMATIZACAO', 25);
      const cidade = normalizarTextoPix(cfg.pixCidade || 'ITOBI', 15);
      const txid = String(txidRef || 'AMPLIX').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || 'AMPLIX';

      const mai = campoEMV('00', 'br.gov.bcb.pix') + campoEMV('01', chave);
      let payload =
        campoEMV('00', '01') +
        campoEMV('26', mai) +
        campoEMV('52', '0000') +
        campoEMV('53', '986');
      if (Number(valorNum) > 0) {
        payload += campoEMV('54', Number(valorNum).toFixed(2));
      }
      payload +=
        campoEMV('58', 'BR') +
        campoEMV('59', nome) +
        campoEMV('60', cidade) +
        campoEMV('62', campoEMV('05', txid)) +
        '6304';
      return payload + crc16CCITT(payload);
    }

    function copiarCodigoPix(codigo, btnEl, osId = '') {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(codigo).catch(() => {});
      }
      if (osId && typeof marcarPagamentoClienteOS === 'function') {
        marcarPagamentoClienteOS(osId, '', '🟢 Pix (Copia e Cola)');
      }
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Código Pix Copiado!';
        setTimeout(() => { btnEl.textContent = orig; }, 2200);
      } else {
        alert('✅ Código Pix (Copia e Cola) copiado!');
      }
    }

    async function iniciarCheckoutMercadoPago(refId, valorNum, clienteNome, btnEl, osId = '') {
      const cfg = obterConfigPagamentos();
      const maxP = Number(cfg.mpParcelas || 12);
      const origTxt = btnEl ? btnEl.textContent : '💳 Parcelar no Cartão';
      if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = '⏳ Abrindo Mercado Pago...';
      }

      try {
        const res = await fetch('/api/mp/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            refId: String(refId || 'AMPLIX'),
            osId: String(osId || ''),
            valor: Number(valorNum || 0),
            cliente: String(clienteNome || 'Cliente'),
            parcelas: maxP
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data && data.ok && data.init_point) {
          window.location.href = data.init_point;
          return;
        }
        if (cfg.mpLink) {
          window.open(cfg.mpLink, '_blank', 'noopener');
          return;
        }
      } catch (e) {
        if (cfg.mpLink) {
          window.open(cfg.mpLink, '_blank', 'noopener');
          return;
        }
      } finally {
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.textContent = origTxt;
        }
      }

      const waCardMsg = encodeURIComponent(`Olá AMPLIX! Quero parcelar no cartão (Mercado Pago) o orçamento/serviço *${refId}* no valor de *${formatarMoedaBR(valorNum)}*.`);
      window.open(`https://wa.me/${AMPLIX_WA_NUM_OFICIAL}?text=${waCardMsg}`, '_blank', 'noopener');
    }

    function renderizarBlocoPagamentoPixMP(refId, valorNum, clienteNome, osId = '') {
      const cfg = obterConfigPagamentos();
      const brcode = gerarPayloadPixBRCode(valorNum, refId);
      const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=6&data=${encodeURIComponent(brcode)}`;
      const maxP = Number(cfg.mpParcelas || 12);
      const parcelaEst = valorNum > 0 ? formatarMoedaBR(valorNum / maxP) : '';
      const safeRef = String(refId || 'AMPLIX').replace(/'/g, '');
      const safeCli = String(clienteNome || 'Cliente').replace(/'/g, '');
      const safeOs  = String(osId || '').replace(/'/g, '');

      return `
        <div class="pix-mp-card">
          <div class="pix-mp-head">💳 Pague Agora — Pix (Taxa Zero) ou Cartão Parcelado</div>
          <div class="pix-mp-grid">
            <div class="pix-qr-col">
              <img src="${qrImg}" alt="QR Code Pix AMPLIX" class="pix-qr-img" />
              <span style="font-size:0.7rem;color:#475569;font-weight:700;">Aponte a câmera do app do seu banco</span>
            </div>
            <div class="pix-actions-col">
              <div style="font-size:0.74rem;color:#334155;text-align:left;margin-bottom:6px;">
                <strong>Chave Pix:</strong> ${escHtml(cfg.pixChave)}<br/>
                <strong>Valor exato:</strong> <span style="color:#15803d;font-weight:800;">${formatarMoedaBR(valorNum)}</span>
              </div>
              <button type="button" class="pix-copy-btn" onclick="copiarCodigoPix('${brcode.replace(/'/g, '')}', this, '${safeOs}')">
                📋 Copiar Pix (Copia e Cola)
              </button>
              <button type="button" class="mp-card-btn" style="border:none;cursor:pointer;" onclick="iniciarCheckoutMercadoPago('${safeRef}', ${Number(valorNum || 0)}, '${safeCli}', this, '${safeOs}')">
                💳 Parcelar no Cartão
              </button>
              ${parcelaEst ? `<div style="font-size:0.7rem;color:#64748b;margin-top:4px;">Estimativa: até ${maxP}x de ${parcelaEst} no cartão</div>` : ''}
            </div>
          </div>
        </div>
      `;
    }

    function abrirModalCobrancaPix(refId, valorNum, clienteNome, telCliente) {
      const tit = document.getElementById('pix-cob-titulo');
      const val = document.getElementById('pix-cob-valor');
      const body = document.getElementById('pix-cob-body');
      if (tit) tit.textContent = `${refId} — ${clienteNome || 'Cliente'}`;
      if (val) val.textContent = formatarMoedaBR(valorNum || 0);
      if (body) {
        const brcode = gerarPayloadPixBRCode(valorNum, refId);
        const cfg = obterConfigPagamentos();
        const tel = String(telCliente || '').replace(/\D/g, '');
        const msgCob = `Olá *${clienteNome || 'Cliente'}*! ❄️\n\nSegue os dados para pagamento da *AMPLIX Climatização* (${refId}) no valor de *${formatarMoedaBR(valorNum)}*:\n\n🟢 *PIX COPIA E COLA (Taxa Zero):*\n${brcode}\n\n${cfg.mpLink ? `💳 *PARCELAR NO CARTÃO (Mercado Pago até ${cfg.mpParcelas}x):*\n${cfg.mpLink}\n\n` : `💳 *Quer parcelar em até ${cfg.mpParcelas}x no cartão?* Responda aqui que enviamos seu link do Mercado Pago!\n\n`}Obrigado pela preferência!`;
        const waUrl = montarUrlWhatsAppPadrao(telCliente, msgCob);

        body.innerHTML = renderizarBlocoPagamentoPixMP(refId, valorNum, clienteNome) + `
          <div style="font-size:0.72rem;font-weight:700;color:#15803d;text-align:center;margin-top:10px;">
            📲 Canal Oficial de Envio: <strong>${AMPLIX_WA_FORMATADO}</strong>
          </div>
          <a href="${waUrl}" target="_blank" rel="noopener" class="btn-emitir" style="display:inline-flex;justify-content:center;width:100%;margin-top:6px;background:linear-gradient(135deg,#25d366,#16a34a);text-decoration:none;">
            💬 Enviar Cobrança Pix + Cartão no WhatsApp
          </a>
        `;
      }
      abrirModal('modal-cobranca-pix');
    }

    /* ================= ASSISTENTE IA EXCLUSIVO DOS TÉCNICOS (API /api/ai/tecnico) ================= */
    let botTecnicoHistorico = [];
    let botTecnicoUsuarioAtual = '';

    function resetarEstadoBotTecnico() {
      botTecnicoHistorico = [];
      botTecnicoUsuarioAtual = '';
      const box = document.getElementById('bot-tec-mensagens');
      if (box) box.innerHTML = '';
    }

    function obterMinhasOSIsoladasTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return [];
      const userId = String(tecnicoLogado.usuario || '').toLowerCase();
      const nomeTec = String(tecnicoLogado.nome || '').toLowerCase();
      return obterListaOS().filter(o => {
        if (!o) return false;
        const tid = String(o.tecnicoId || '').toLowerCase();
        const tnome = String(o.tecnicoNome || o.tecnico || '').toLowerCase();
        return (userId && tid === userId) || (nomeTec && tnome === nomeTec);
      });
    }

    function montarContextoBotTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return null;
      const hojeISO = obterHojeISO();
      const agora = new Date();
      const diasSemana = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
      const minhasOS = obterMinhasOSIsoladasTecnico();

      // Sanitiza estritamente: ZERO telefone de cliente, ZERO valor financeiro, ZERO status de pagamento
      const osSanitizadas = minhasOS.map(o => ({
        id: o.id || '',
        cliente: o.cliente || '',
        endereco: o.endereco || 'Não informado',
        servico: o.tipoServ || o.servico || '',
        descricao: o.desc || o.observacoes || '',
        equipamento: [o.marca, o.modelo, o.tipoEq].filter(Boolean).join(' ') || o.equipamento || '',
        btus: o.btu || o.btus || '',
        prioridade: o.prioridade || 'normal',
        status: o.status || 'aberto',
        dataAgendada: o.dataAgendada || '',
        horaAgendada: o.horaAgendada || '',
        emTrajeto: Boolean(o.status === 'andamento' && !o.checkinHora),
        inicioAtendimentoEm: o.inicioAtendimentoEm || '',
        noLocalChegadaHora: o.checkinHora || '',
        foraDoServico: Boolean(o.foraDoServico),
        gpsEntradaRegistrado: Boolean(o.checkinGps && o.checkinGps.lat),
        gpsSaidaRegistrado: Boolean(o.checkoutGps && o.checkoutGps.lat),
        obsOrcamento: o.obsOrcamento || '',
        infoAdicionaisGerente: o.infoAdicionaisGerente || '',
        mensagensNaoLidasGerencia: Boolean(o.histNaoLidaTecnico || o.infoAdicionaisNaoLida),
        laudoEnviadoCentral: o.laudoStatusCentral || ''
      }));

      const pendentes = osSanitizadas
        .filter(o => o.status !== 'finalizado')
        .sort((a, b) => ((a.dataAgendada || '9999-99-99') + ' ' + (a.horaAgendada || '23:59')).localeCompare((b.dataAgendada || '9999-99-99') + ' ' + (b.horaAgendada || '23:59')));

      const agendaHoje = osSanitizadas.filter(o => (o.dataAgendada || '') === hojeISO);
      const emAndamento = pendentes.find(o => o.status === 'andamento');
      const proximaOS = emAndamento || pendentes[0] || null;

      const lembretes = [];
      pendentes.forEach(o => {
        if (o.prioridade === 'urgente') {
          lembretes.push(`URGENTE: ${o.id} (${o.cliente}) em ${o.dataAgendada || 'sem data'} ${o.horaAgendada || ''}`);
        }
        if (o.status === 'andamento' && !o.noLocalChegadaHora) {
          lembretes.push(`Check-in GPS pendente na ${o.id} (${o.cliente}) — clicar em "Cheguei no Serviço".`);
        }
        if (o.mensagensNaoLidasGerencia) {
          lembretes.push(`Nova mensagem da Gerência no Histórico da ${o.id} (${o.cliente}).`);
        }
        if (o.obsOrcamento) {
          lembretes.push(`Obs. do Orçamento na ${o.id} (${o.cliente}): ${o.obsOrcamento}`);
        }
        if (o.infoAdicionaisGerente) {
          lembretes.push(`Orientação da Gerência na ${o.id} (${o.cliente}): ${o.infoAdicionaisGerente}`);
        }
      });

      return {
        tecnico: {
          nome: tecnicoLogado.nome || '',
          titulo: tecnicoLogado.titulo || 'Técnico de Campo'
        },
        dataAtual: {
          iso: hojeISO,
          formatada: agora.toLocaleDateString('pt-BR'),
          diaSemana: diasSemana[agora.getDay()],
          horaAtual: agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        },
        resumo: {
          totalMinhasOS: osSanitizadas.length,
          pendentes: pendentes.length,
          agendadasHoje: agendaHoje.length,
          finalizadas: osSanitizadas.filter(o => o.status === 'finalizado').length
        },
        proximaOS,
        agendaHoje,
        osPendentesECalendario: pendentes.slice(0, 25),
        osFinalizadasRecentes: osSanitizadas.filter(o => o.status === 'finalizado').slice(0, 5),
        lembretesAutomaticos: lembretes.slice(0, 15)
      };
    }

    function adicionarMensagemBotTecnico(role, texto, isTemp) {
      const box = document.getElementById('bot-tec-mensagens');
      if (!box) return null;
      const div = document.createElement('div');
      div.className = 'bot-tec-msg ' + (role === 'user' ? 'user' : 'bot');
      if (isTemp) div.dataset.temp = '1';
      div.textContent = texto;
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
      return div;
    }

    function inicializarBotTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const ctx = montarContextoBotTecnico();
      if (!ctx) return;

      const tit = document.getElementById('bot-tec-nome-titulo');
      if (tit) tit.textContent = ctx.tecnico.nome || 'Técnico';

      const strip = document.getElementById('bot-tec-resumo-strip');
      if (strip) {
        const proxTxt = ctx.proximaOS
          ? `${ctx.proximaOS.id} • ${ctx.proximaOS.cliente}${ctx.proximaOS.horaAgendada ? ' (' + ctx.proximaOS.horaAgendada + ')' : ''}`
          : 'Nenhuma O.S. pendente';
        const hojeTxt = `${ctx.resumo.agendadasHoje} atendimento(s) hoje`;
        const lembTxt = `${ctx.lembretesAutomaticos.length} alerta(s) nas suas O.S.`;
        strip.innerHTML = `
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">📋 Próxima O.S.</div>
            <div class="bot-tec-kpi-val" title="${escHtml(proxTxt)}">${escHtml(proxTxt)}</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">📅 Agenda de Hoje</div>
            <div class="bot-tec-kpi-val">${escHtml(hojeTxt)}</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">🔔 Lembretes Ativos</div>
            <div class="bot-tec-kpi-val">${escHtml(lembTxt)}</div>
          </div>
        `;
      }

      const badge = document.getElementById('badge-bot-tec-lembretes');
      if (badge) {
        badge.textContent = ctx.lembretesAutomaticos.length > 0 ? String(ctx.lembretesAutomaticos.length) : 'IA';
      }

      const chaveUser = String(tecnicoLogado.usuario || tecnicoLogado.nome || '');
      const box = document.getElementById('bot-tec-mensagens');
      if (botTecnicoUsuarioAtual !== chaveUser || (box && box.children.length === 0)) {
        botTecnicoUsuarioAtual = chaveUser;
        botTecnicoHistorico = [];
        if (box) box.innerHTML = '';

        let saudacao = `Olá, ${ctx.tecnico.nome}! Sou seu Copiloto IA exclusivo de campo.\n`;
        if (ctx.proximaOS) {
          const dataFmt = ctx.proximaOS.dataAgendada ? ctx.proximaOS.dataAgendada.split('-').reverse().join('/') : 'sem data';
          saudacao += `\n📌 Sua próxima O.S.: ${ctx.proximaOS.id} — ${ctx.proximaOS.cliente} (${dataFmt}${ctx.proximaOS.horaAgendada ? ' às ' + ctx.proximaOS.horaAgendada : ''}).`;
          if (ctx.proximaOS.obsOrcamento) {
            saudacao += `\n⚠️ Lembrete da O.S.: ${ctx.proximaOS.obsOrcamento}`;
          }
        } else {
          saudacao += `\n✅ Você não tem nenhuma O.S. pendente no momento.`;
        }
        saudacao += `\n\nPode perguntar sobre sua agenda, próxima O.S. ou observações técnicas!`;
        adicionarMensagemBotTecnico('bot', saudacao, false);
      }
    }

    function reiniciarChatBotTecnico() {
      resetarEstadoBotTecnico();
      inicializarBotTecnico();
    }

    async function enviarPerguntaBotTecnico(textoForcado) {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const inp = document.getElementById('bot-tec-input');
      const btn = document.getElementById('bot-tec-btn-enviar');
      const pergunta = String(textoForcado || (inp ? inp.value : '') || '').trim();
      if (!pergunta) return;
      if (inp && !textoForcado) inp.value = '';

      adicionarMensagemBotTecnico('user', pergunta, false);
      const typingEl = adicionarMensagemBotTecnico('bot', '⏳ Consultando suas O.S. e calendário...', true);
      if (btn) btn.disabled = true;

      try {
        const contextoTecnico = montarContextoBotTecnico();
        const res = await fetch('/api/ai/tecnico', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pergunta,
            contextoTecnico,
            historico: botTecnicoHistorico.slice(-8)
          })
        });
        const data = await res.json().catch(() => ({}));
        if (typingEl) typingEl.remove();

        if (!res.ok || !data.ok) {
          const msgErr = data.notConfigured
            ? '⚙️ A API exclusiva dos técnicos (AI_TECNICO_API_KEY) ainda não foi configurada pela Gerência.'
            : ('⚠️ Não consegui responder agora: ' + (data.error || 'erro de conexão.'));
          adicionarMensagemBotTecnico('bot', msgErr, false);
          return;
        }

        const resp = String(data.resposta || '').trim();
        adicionarMensagemBotTecnico('bot', resp, false);
        botTecnicoHistorico.push({ role: 'user', texto: pergunta });
        botTecnicoHistorico.push({ role: 'bot', texto: resp });
        if (botTecnicoHistorico.length > 16) botTecnicoHistorico = botTecnicoHistorico.slice(-16);
      } catch (err) {
        if (typingEl) typingEl.remove();
        adicionarMensagemBotTecnico('bot', '⚠️ Sem conexão com o servidor da IA. Verifique sua internet e tente novamente.', false);
      } finally {
        if (btn) btn.disabled = false;
        if (inp) inp.focus();
      }
    }

    /* ================= IA EXECUTIVA EXCLUSIVA DA GERÊNCIA (API /api/ai/gerencia) ================= */
    let botGerenciaHistorico = [];

    function resetarEstadoBotGerencia() {
      botGerenciaHistorico = [];
      const box = document.getElementById('bot-ger-mensagens');
      if (box) box.innerHTML = '';
    }

    function buscarRegistrosRelevantesGerencia(pergunta, dados) {
      const qRaw = String(pergunta || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const stop = new Set(['qual','quais','como','esta','estao','para','sobre','tudo','todos','todas','esse','essa','isso','aqui','hoje','ontem','agora','quero','saber','fazer','onde','quando','quem','porque','mais','menos','muito','pouco','pelo','pela','pelos','pelas','com','sem','dos','das','nos','nas','uma','uns','umas','que','por','meu','minha','meus','minhas','nosso','nossa','gerente','sistema','klimatek','resumo','geral','executivo','quanto','quantos','quantas','total','valor','valores','lista','liste','mostre','mostrar']);
      const mesesMap = {
        janeiro: '-01-', fevereiro: '-02-', marco: '-03-', abril: '-04-', maio: '-05-', junho: '-06-',
        julho: '-07-', agosto: '-08-', setembro: '-09-', outubro: '-10-', novembro: '-11-', dezembro: '-12-'
      };
      const rawTokens = qRaw.split(/[^a-z0-9-]+/).filter(t => t.length >= 2 && !stop.has(t));
      const tokens = [];
      rawTokens.forEach(t => {
        if (mesesMap[t]) tokens.push(mesesMap[t]);
        else if (t.length >= 3 || /^\d+$/.test(t)) tokens.push(t);
      });
      const uniqTokens = [...new Set(tokens)].slice(0, 10);
      if (uniqTokens.length === 0) return null;

      // Pontuação por relevância: registros que batem em MAIS palavras-chave vêm sempre primeiro!
      const filtrarRanqueado = (arr, max) => {
        const scored = [];
        for (const obj of (arr || [])) {
          const txt = JSON.stringify(obj || {}).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          let score = 0;
          for (const tok of uniqTokens) {
            if (txt.includes(tok)) score++;
          }
          if (score > 0) scored.push({ obj, score });
        }
        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, max).map(s => s.obj);
      };

      const osMatch = filtrarRanqueado(dados.listaOS, 20).map(o => ({
        id: o.id, cliente: o.cliente, telefone: o.telefone || '', endereco: o.endereco || '',
        tecnico: o.tecnicoNome || o.tecnico || o.tecnicoId || '', data: o.dataAgendada || '', hora: o.horaAgendada || '',
        status: o.status, arquivada: Boolean(o.arquivada), prioridade: o.prioridade || 'normal', servico: o.tipoServ || o.servico || '',
        equipamento: [o.marca, o.modelo, o.btu].filter(Boolean).join(' ') || o.equipamento || '',
        valorFinal: Number(o.valorFinal || o.valor || 0),
        desconto: Number(o.descontoValor || 0),
        pagamentoConfirmado: Boolean(o.pagamentoOk || o.pagamentoAprovadoMP || o.pagamentoRecebidoCliente || o.pagamentoConfirmado),
        origemOrcamento: o.origemOrcamentoId || (String(o.modelo || '').startsWith('ORC-') ? o.modelo : ''),
        emitirNF: Boolean(o.emitirNF === true || o.emitirNF === 'sim'),
        nfAnexada: Boolean(o.nfArquivoNome || o.nfAnexoData || o.nfAnexoUrl),
        laudoStatusCentral: o.laudoStatusCentral || '',
        obsOrcamento: o.obsOrcamento || '',
        obsFinaisGerente: o.obsFinaisGerente || o.infoAdicionaisGerente || '',
        veiculo: [o.veiculoCarro, o.veiculoCor, o.veiculoPlaca].filter(Boolean).join(' / ')
      }));

      const crmMatch = filtrarRanqueado(dados.listaCRM, 15).map(c => ({
        nome: c.nome || '', telefone: c.telefone || '', email: c.email || '',
        documento: c.cpfCnpj || c.cpf || c.documento || '', tipo: c.tipoPessoa || c.tipo || '',
        estagio: c.statusFunil || c.estagio || c.status || '',
        origem: c.origem || '', endereco: c.endereco || '', obs: c.obs || ''
      }));

      const finMatch = filtrarRanqueado(dados.listaFin, 20).map(f => ({
        desc: f.desc || f.descricao || '', cliente: f.cliente || '', tipo: f.tipo,
        status: f.status, valor: Number(f.valor || 0), forma: f.forma || '', data: f.data || ''
      }));

      const orcMatch = filtrarRanqueado(dados.listaOrc, 15).map(o => ({
        id: o.id || '', cliente: o.cliente || '', valor: Number(o.total || o.valor || 0),
        desconto: Number(o.descontoValor || 0),
        status: o.status || '', data: o.dataEmissao || o.data || '', obs: o.obs || ''
      }));

      const laudosMatch = filtrarRanqueado(dados.listaLaudos, 12).map(l => ({
        id: l.numLaudo || l.id || '', cliente: l.cliente || '',
        equipamento: [l.marca, l.modelo, l.btu].filter(Boolean).join(' ') || l.equipamento || '',
        tecnico: l.tecnico || '', data: l.dataServStr || l.data || '',
        proxManut: l.pmocProxData || l.proxManut || '', garantia: l.dataFimFmt || l.garantia || ''
      }));

      const contratosMatch = filtrarRanqueado(dados.listaContratos, 10);
      const estoqueMatch = filtrarRanqueado(dados.listaEstoque, 10);

      const totalEncontrados = osMatch.length + crmMatch.length + finMatch.length + orcMatch.length + laudosMatch.length + contratosMatch.length + estoqueMatch.length;
      if (totalEncontrados === 0) return null;

      return {
        termosBuscados: uniqTokens,
        osEncontradas: osMatch,
        crmEncontrados: crmMatch,
        financeiroEncontrados: finMatch,
        orcamentosEncontrados: orcMatch,
        laudosEncontrados: laudosMatch,
        contratosEncontrados: contratosMatch,
        estoqueEncontrados: estoqueMatch
      };
    }

    function montarContextoBotGerencia(perguntaAtual) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return null;
      const hojeISO = obterHojeISO();
      const agora = new Date();
      const mesAtualPrefix = hojeISO.slice(0, 7);
      const dtMesAnt = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
      const mesAnteriorPrefix = `${dtMesAnt.getFullYear()}-${String(dtMesAnt.getMonth() + 1).padStart(2, '0')}`;
      const diasSemana = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

      const listaOS = typeof obterListaOS === 'function' ? obterListaOS() : [];
      const listaCRM = typeof obterListaCRM === 'function' ? obterListaCRM() : [];
      const listaFin = typeof obterListaFinanceiro === 'function' ? obterListaFinanceiro() : [];
      const listaOrc = typeof obterListaOrcamentos === 'function' ? obterListaOrcamentos() : [];
      const listaContratos = typeof obterListaContratosPMOC === 'function' ? obterListaContratosPMOC() : [];
      const listaEstoque = typeof obterListaEstoque === 'function' ? obterListaEstoque() : [];
      const listaEquipe = typeof obterListaTecnicos === 'function' ? obterListaTecnicos() : [];
      let listaLaudos = [];
      try {
        const dbL = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        listaLaudos = Object.keys(dbL).map(k => ({ id: k, ...(dbL[k] || {}) }));
      } catch (e) {}
      let listaAvaliacoes = [];
      try {
        listaAvaliacoes = typeof obterAvaliacoes === 'function' ? obterAvaliacoes() : JSON.parse(localStorage.getItem('klimatek_avaliacoes_db') || '[]');
      } catch (e) {}
      let listaAuditoria = [];
      try {
        listaAuditoria = JSON.parse(localStorage.getItem('klimatek_auditoria_db') || '[]');
      } catch (e) {}

      // 1. O.S. & Produtividade por Técnico (campos reais do ERP AMPLIX, separando ativas vs arquivadas)
      const osArquivadas = listaOS.filter(o => o.arquivada === true);
      const osVisiveis = listaOS.filter(o => o.arquivada !== true);
      const osAbertas = osVisiveis.filter(o => o.status === 'aberto');
      const osAndamento = osVisiveis.filter(o => o.status === 'andamento');
      const osFinalizadas = listaOS.filter(o => o.status === 'finalizado');
      const osHoje = osVisiveis.filter(o => (o.dataAgendada || '') === hojeISO);
      const osUrgentes = osVisiveis.filter(o => o.status !== 'finalizado' && o.prioridade === 'urgente');
      const osEmTrajeto = osVisiveis.filter(o => o.status === 'andamento' && !o.checkinHora);
      const osForaDoServico = osVisiveis.filter(o => o.foraDoServico === true && o.status !== 'finalizado');
      const osComMsgNaoLida = osVisiveis.filter(o => Boolean(o.msgNaoLidaGerente));
      const osAguardandoPgto = osVisiveis.filter(o => {
        const veioOrc = Boolean(o.origemOrcamentoId || String(o.modelo || '').startsWith('ORC-') || String(o.desc || '').includes('APROVADO DIGITALMENTE'));
        const estaPago = Boolean(o.pagamentoOk || o.pagamentoAprovadoMP || o.pagamentoRecebidoCliente || o.pagamentoConfirmado);
        return veioOrc && !estaPago;
      });
      const osNFPendente = listaOS.filter(o => (o.emitirNF === true || o.emitirNF === 'sim') && !o.nfArquivoNome && !o.nfAnexoData && !o.nfAnexoUrl);
      const osLaudosRevisao = listaOS.filter(o => o.laudoStatusCentral === 'pendente');

      const produtividadeTecnicos = {};
      listaOS.forEach(o => {
        const t = o.tecnicoNome || o.tecnico || o.tecnicoId || 'Sem técnico';
        if (!produtividadeTecnicos[t]) produtividadeTecnicos[t] = { abertas: 0, emAndamento: 0, finalizadas: 0, urgentes: 0, foraDoServico: 0 };
        if (o.status === 'finalizado') produtividadeTecnicos[t].finalizadas++;
        else if (o.status === 'andamento') produtividadeTecnicos[t].emAndamento++;
        else produtividadeTecnicos[t].abertas++;
        if (o.status !== 'finalizado' && o.prioridade === 'urgente') produtividadeTecnicos[t].urgentes++;
        if (o.status !== 'finalizado' && o.foraDoServico) produtividadeTecnicos[t].foraDoServico++;
      });

      // 2. Financeiro, Série Mensal (6 meses), Formas de Pagamento, Conversão de Orçamentos & Top Clientes
      const receitasPagasArr = listaFin.filter(f => f.tipo === 'receita' && f.status === 'pago');
      const recPagas = receitasPagasArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const recPendentes = listaFin.filter(f => f.tipo === 'receita' && f.status !== 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const despesasTot = listaFin.filter(f => f.tipo === 'despesa').reduce((s, f) => s + Number(f.valor || 0), 0);

      const recMesAtual = receitasPagasArr.filter(f => String(f.data || '').startsWith(mesAtualPrefix)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const recMesAnt = receitasPagasArr.filter(f => String(f.data || '').startsWith(mesAnteriorPrefix)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const despMesAtual = listaFin.filter(f => f.tipo === 'despesa' && String(f.data || '').startsWith(mesAtualPrefix)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const despMesAnt = listaFin.filter(f => f.tipo === 'despesa' && String(f.data || '').startsWith(mesAnteriorPrefix)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const ticketMedio = receitasPagasArr.length > 0 ? (recPagas / receitasPagasArr.length) : 0;
      const variacaoRecMesPct = recMesAnt > 0 ? Number((((recMesAtual - recMesAnt) / recMesAnt) * 100).toFixed(1)) : null;

      // Série pré-calculada dos últimos 6 meses (zero erro de conta para a IA!)
      const historicoMensal6Meses = [];
      for (let i = 5; i >= 0; i--) {
        const dm = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
        const pref = `${dm.getFullYear()}-${String(dm.getMonth() + 1).padStart(2, '0')}`;
        const rM = receitasPagasArr.filter(f => String(f.data || '').startsWith(pref)).reduce((s, f) => s + Number(f.valor || 0), 0);
        const dM = listaFin.filter(f => f.tipo === 'despesa' && String(f.data || '').startsWith(pref)).reduce((s, f) => s + Number(f.valor || 0), 0);
        const osM = listaOS.filter(o => String(o.dataAgendada || '').startsWith(pref)).length;
        historicoMensal6Meses.push({
          mes: pref,
          receitaPaga: Number(rM.toFixed(2)),
          despesa: Number(dM.toFixed(2)),
          lucroLiquido: Number((rM - dM).toFixed(2)),
          qtdOS: osM
        });
      }

      // Formas de pagamento recebidas
      const receitasPorForma = {};
      receitasPagasArr.forEach(f => {
        const fm = String(f.forma || 'Não informada').trim();
        receitasPorForma[fm] = Number(((receitasPorForma[fm] || 0) + Number(f.valor || 0)).toFixed(2));
      });

      const fatPorCliente = {};
      receitasPagasArr.forEach(f => {
        const cli = f.cliente || f.desc || 'Cliente';
        fatPorCliente[cli] = (fatPorCliente[cli] || 0) + Number(f.valor || 0);
      });
      const topClientesFaturamento = Object.entries(fatPorCliente)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([cliente, totalPago]) => ({ cliente, totalPago: Number(totalPago.toFixed(2)) }));

      const orcAbertos = listaOrc.filter(o => o.status !== 'aprovado' && o.status !== 'recusado');
      const orcAprovados = listaOrc.filter(o => o.status === 'aprovado');
      const valorOrcAbertos = orcAbertos.reduce((s, o) => s + Number(o.total || o.valor || 0), 0);
      const taxaConversaoOrcPct = listaOrc.length > 0 ? Number(((orcAprovados.length / listaOrc.length) * 100).toFixed(1)) : 0;
      const totalDescontosOrc = listaOrc.reduce((s, o) => s + Number(o.descontoValor || 0), 0);
      const avisosPushRecentes = typeof obterAvisosPush === 'function' ? obterAvisosPush().slice(0, 8) : [];

      // 3. CRM & Radar de Retorno
      const crmPorEstagio = {};
      listaCRM.forEach(c => {
        const st = c.statusFunil || c.estagio || c.status || 'lead';
        crmPorEstagio[st] = (crmPorEstagio[st] || 0) + 1;
      });
      const retornoElegiveis = [];
      osFinalizadas.forEach(o => {
        const refDt = o.checkoutISO || o.dataFinalizacao || o.dataAgendada || '';
        if (!refDt) return;
        const d = new Date(refDt.length === 10 ? refDt + 'T12:00:00' : refDt);
        if (isNaN(d.getTime())) return;
        const dias = Math.floor((Date.now() - d.getTime()) / 86400000);
        if (dias >= 150) {
          retornoElegiveis.push({ cliente: o.cliente, telefone: o.telefone || '', servico: o.tipoServ || o.servico || '', diasSemManutencao: dias, osId: o.id });
        }
      });

      // 4. Laudos PMOC & Avaliações (NPS)
      const laudosVencendo = listaLaudos.filter(l => {
        const dtProx = l.pmocProxData || l.proxManut || '';
        if (!dtProx) return false;
        const d = new Date(dtProx.length === 10 ? dtProx + 'T12:00:00' : dtProx);
        if (isNaN(d.getTime())) return false;
        const diffDias = Math.floor((d.getTime() - Date.now()) / 86400000);
        return diffDias <= 30;
      }).slice(0, 15).map(l => ({ id: l.numLaudo || l.id, cliente: l.cliente || '', equipamento: [l.marca, l.btu].filter(Boolean).join(' ') || l.equipamento || '', proxManut: l.pmocProxData || l.proxManut || '' }));

      const notaMedia = listaAvaliacoes.length > 0
        ? Number((listaAvaliacoes.reduce((s, a) => s + Number(a.nota || 5), 0) / listaAvaliacoes.length).toFixed(2))
        : null;

      // 5. Contratos PMOC & Estoque
      const contratosAtivos = listaContratos.filter(c => c.status !== 'cancelado' && c.status !== 'inativo');
      const mrrContratos = contratosAtivos.reduce((s, c) => s + Number(c.valorMensal || c.valor || 0), 0);
      const estoqueBaixo = listaEstoque.filter(i => Number(i.qtd || i.quantidade || 0) <= Number(i.min || i.minimo || 2));

      // 6. Busca Direta em 100% do banco pela pergunta atual (zero ponto cego!)
      const buscaDireta = perguntaAtual
        ? buscarRegistrosRelevantesGerencia(perguntaAtual, { listaOS, listaCRM, listaFin, listaOrc, listaLaudos, listaContratos, listaEstoque })
        : null;

      return {
        gerente: tecnicoLogado.nome || 'Gerência',
        dataAtual: {
          iso: hojeISO,
          mesAtual: mesAtualPrefix,
          mesAnterior: mesAnteriorPrefix,
          formatada: agora.toLocaleDateString('pt-BR'),
          diaSemana: diasSemana[agora.getDay()],
          hora: agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        },
        resumoExecutivo: {
          osTotal: listaOS.length,
          osArquivadas: osArquivadas.length,
          osAbertas: osAbertas.length,
          osEmAndamento: osAndamento.length,
          osFinalizadas: osFinalizadas.length,
          osHoje: osHoje.length,
          osUrgentes: osUrgentes.length,
          osEmTrajeto: osEmTrajeto.length,
          osForaDoServico: osForaDoServico.length,
          osComMensagemNaoLida: osComMsgNaoLida.length,
          osAguardandoPagamento: osAguardandoPgto.length,
          osNFPendente: osNFPendente.length,
          osLaudosAguardandoRevisao: osLaudosRevisao.length,
          receitasPagasTotal: Number(recPagas.toFixed(2)),
          receitasPendentesTotal: Number(recPendentes.toFixed(2)),
          despesasTotal: Number(despesasTot.toFixed(2)),
          saldoLiquidoTotal: Number((recPagas - despesasTot).toFixed(2)),
          receitaMesAtual: Number(recMesAtual.toFixed(2)),
          receitaMesAnterior: Number(recMesAnt.toFixed(2)),
          variacaoReceitaMesPct: variacaoRecMesPct,
          despesaMesAtual: Number(despMesAtual.toFixed(2)),
          despesaMesAnterior: Number(despMesAnt.toFixed(2)),
          lucroMesAtual: Number((recMesAtual - despMesAtual).toFixed(2)),
          ticketMedio: Number(ticketMedio.toFixed(2)),
          orcamentosAbertos: orcAbertos.length,
          valorOrcamentosAbertos: Number(valorOrcAbertos.toFixed(2)),
          orcamentosAprovados: orcAprovados.length,
          taxaConversaoOrcamentosPct: taxaConversaoOrcPct,
          totalDescontosConcedidos: Number(totalDescontosOrc.toFixed(2)),
          crmTotal: listaCRM.length,
          crmPorEstagio,
          clientesRadarRetorno: retornoElegiveis.length,
          laudosPMOCTotal: listaLaudos.length,
          laudosVencendo30d: laudosVencendo.length,
          avaliacoesTotal: listaAvaliacoes.length,
          avaliacaoNotaMedia: notaMedia,
          contratosPMOCAtivos: contratosAtivos.length,
          receitaMensalContratosPMOC: Number(mrrContratos.toFixed(2)),
          estoqueTotalItens: listaEstoque.length,
          estoqueItensCriticos: estoqueBaixo.length,
          equipeTotal: listaEquipe.length
        },
        historicoMensal6Meses,
        receitasPorForma,
        buscaDireta,
        produtividadeTecnicos,
        topClientesFaturamento,
        osAtivasEProximas: listaOS.filter(o => o.status !== 'finalizado').slice(0, 30).map(o => ({
          id: o.id,
          cliente: o.cliente,
          telefone: o.telefone || '',
          tecnico: o.tecnicoNome || o.tecnico || o.tecnicoId || 'Não atribuído',
          data: o.dataAgendada || '',
          hora: o.horaAgendada || '',
          status: o.status,
          prioridade: o.prioridade || 'normal',
          servico: o.tipoServ || o.servico || '',
          emTrajeto: Boolean(o.status === 'andamento' && !o.checkinHora),
          foraDoServico: Boolean(o.foraDoServico),
          pagamentoConfirmado: Boolean(o.pagamentoOk || o.pagamentoAprovadoMP || o.pagamentoRecebidoCliente || o.pagamentoConfirmado),
          origemOrcamento: o.origemOrcamentoId || (String(o.modelo || '').startsWith('ORC-') ? o.modelo : ''),
          emitirNF: Boolean(o.emitirNF === true || o.emitirNF === 'sim'),
          nfAnexada: Boolean(o.nfArquivoNome || o.nfAnexoData || o.nfAnexoUrl),
          laudoStatusCentral: o.laudoStatusCentral || '',
          obsOrcamento: o.obsOrcamento || ''
        })),
        osLaudosRevisaoDetalhes: osLaudosRevisao.slice(0, 15).map(o => ({
          id: o.id, cliente: o.cliente, tecnico: o.laudoEnviadoPor || o.tecnicoNome || '', enviadoEm: o.laudoEnviadoEm || ''
        })),
        osAguardandoPagamentoDetalhes: osAguardandoPgto.slice(0, 15).map(o => ({
          id: o.id, cliente: o.cliente, telefone: o.telefone || '', orcamento: o.origemOrcamentoId || '', data: o.dataAgendada || ''
        })),
        osNFPendenteDetalhes: osNFPendente.slice(0, 15).map(o => ({
          id: o.id, cliente: o.cliente, data: o.dataAgendada || '', status: o.status
        })),
        financeiroPendentes: listaFin.filter(f => f.status !== 'pago').slice(0, 20).map(f => ({
          desc: f.desc || f.descricao || '', cliente: f.cliente || '', tipo: f.tipo, valor: Number(f.valor || 0), data: f.data || ''
        })),
        orcamentosRecentes: listaOrc.slice(0, 15).map(o => ({
          id: o.id || '', cliente: o.cliente || '', valor: Number(o.total || o.valor || 0), status: o.status || 'aberto', data: o.dataEmissao || o.data || ''
        })),
        crmRecentes: listaCRM.slice(0, 20).map(c => ({
          nome: c.nome || '', telefone: c.telefone || '', estagio: c.statusFunil || c.estagio || c.status || '', origem: c.origem || '', tipo: c.tipoPessoa || c.tipo || ''
        })),
        radarRetornoLista: retornoElegiveis.slice(0, 15),
        laudosVencendoLista: laudosVencendo,
        avaliacoesRecentes: listaAvaliacoes.slice(0, 10).map(a => ({
          cliente: a.cliente || '', tecnico: a.tecnico || '', nota: a.nota, comentario: a.comentario || '', data: a.data || ''
        })),
        contratosPMOCLista: contratosAtivos.slice(0, 15).map(c => ({
          cliente: c.cliente || '', plano: c.plano || c.periodicidade || '', valorMensal: Number(c.valorMensal || c.valor || 0), vencimento: c.vencimento || ''
        })),
        estoqueCriticoLista: estoqueBaixo.slice(0, 20).map(i => ({
          item: i.nome || i.item || '', qtd: Number(i.qtd || i.quantidade || 0), min: Number(i.min || i.minimo || 0), unidade: i.unidade || 'un'
        })),
        equipeLista: listaEquipe.map(t => ({
          nome: t.nome || '', cargo: t.cargo || '', titulo: t.titulo || ''
        })),
        avisosPushRecentes: avisosPushRecentes.map(p => ({
          publico: p.publico || 'tecnicos', destino: p.destinoNome || p.destino, titulo: p.titulo, enviadoEm: p.enviadoEm || '', lidos: p.lidoPor ? Object.keys(p.lidoPor).length : 0
        })),
        auditoriaRecente: listaAuditoria.slice(0, 10).map(a => ({
          acao: a.acao || '', detalhe: a.detalhe || '', usuario: a.usuario || '', data: a.dataHora || a.data || ''
        }))
      };
    }

    function formatarMarkdownSeguroIA(texto) {
      const compacto = String(texto || '').replace(/\n{3,}/g, '\n\n').trim();
      const seguro = escHtml(compacto);
      return seguro
        .replace(/^###\s+(.+)$/gm, '<div style="font-weight:800;color:#0b1324;font-size:0.9rem;margin:6px 0 2px;">$1</div>')
        .replace(/^##\s+(.+)$/gm, '<div style="font-weight:900;color:#0369a1;font-size:0.94rem;margin:7px 0 3px;">$1</div>')
        .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`\n]+)`/g, '<code style="background:#e2e8f0;padding:1px 5px;border-radius:4px;font-size:0.82em;">$1</code>')
        .replace(/\n/g, '<br>');
    }

    let botGerenciaMotorAtual = 'gemini';

    function selecionarMotorBotGerencia(motor) {
      botGerenciaMotorAtual = (motor === 'meta') ? 'meta' : 'gemini';
      const bGem = document.getElementById('bot-ger-eng-gemini');
      const bMet = document.getElementById('bot-ger-eng-meta');
      if (bGem) {
        bGem.style.background = botGerenciaMotorAtual === 'gemini' ? 'linear-gradient(135deg,#0ea5e9,#2563eb)' : 'transparent';
        bGem.style.color = botGerenciaMotorAtual === 'gemini' ? '#ffffff' : '#cbd5e1';
      }
      if (bMet) {
        bMet.style.background = botGerenciaMotorAtual === 'meta' ? 'linear-gradient(135deg,#7c3aed,#2563eb)' : 'transparent';
        bMet.style.color = botGerenciaMotorAtual === 'meta' ? '#ffffff' : '#cbd5e1';
      }
    }

    function adicionarMensagemBotGerencia(role, texto, isTemp, motorBadge) {
      const box = document.getElementById('bot-ger-mensagens');
      if (!box) return null;
      const div = document.createElement('div');
      div.className = 'bot-tec-msg ' + (role === 'user' ? 'user' : 'bot');
      if (isTemp) div.dataset.temp = '1';
      const txtEl = document.createElement('div');
      if (role === 'user' || isTemp) {
        txtEl.textContent = texto;
      } else {
        txtEl.innerHTML = formatarMarkdownSeguroIA(texto);
      }
      div.appendChild(txtEl);
      if (role !== 'user' && !isTemp) {
        const actions = document.createElement('div');
        actions.className = 'bot-ger-msg-actions';
        if (motorBadge) {
          const tag = document.createElement('span');
          tag.style.cssText = 'font-size:0.68rem;font-weight:800;color:#475569;background:#e2e8f0;padding:3px 8px;border-radius:999px;margin-right:auto;';
          tag.textContent = motorBadge;
          actions.appendChild(tag);
        }
        const btnCopy = document.createElement('button');
        btnCopy.type = 'button';
        btnCopy.className = 'bot-ger-copy-btn';
        btnCopy.textContent = '📋 Copiar';
        btnCopy.onclick = () => {
          const textoLimpo = String(texto || '').replace(/\*\*/g, '');
          navigator.clipboard?.writeText(textoLimpo).then(() => {
            btnCopy.textContent = '✅ Copiado!';
            setTimeout(() => { btnCopy.textContent = '📋 Copiar'; }, 1800);
          }).catch(() => {});
        };
        actions.appendChild(btnCopy);
        div.appendChild(actions);
      }
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
      return div;
    }

    function inicializarBotGerencia() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const ctx = montarContextoBotGerencia('');
      if (!ctx) return;

      const tit = document.getElementById('bot-ger-nome-titulo');
      if (tit) tit.textContent = ctx.gerente || 'Diretoria';

      const r = ctx.resumoExecutivo;
      const strip = document.getElementById('bot-ger-resumo-strip');
      if (strip) {
        strip.innerHTML = `
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">📋 O.S. Ativas</div>
            <div class="bot-tec-kpi-val">${r.osAbertas + r.osEmAndamento} ativa(s) • ${r.osHoje} hoje</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">💰 Financeiro</div>
            <div class="bot-tec-kpi-val">A receber: ${formatarMoedaBR(r.receitasPendentesTotal)}</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">🧾 Alertas NF &amp; Estoque</div>
            <div class="bot-tec-kpi-val">${r.osNFPendente} NF(s) • ${r.estoqueItensCriticos} estoque</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">⭐ PMOC &amp; NPS</div>
            <div class="bot-tec-kpi-val">${r.laudosPMOCTotal} laudo(s)${r.avaliacaoNotaMedia ? ' • ★ ' + r.avaliacaoNotaMedia : ''}</div>
          </div>
        `;
      }

      const box = document.getElementById('bot-ger-mensagens');
      if (box && box.children.length === 0) {
        const saudacao =
          `Painel Executivo 360° pronto, ${ctx.gerente}!\n\n` +
          `• O.S.: ${r.osAbertas} abertas, ${r.osEmAndamento} em andamento (${r.osUrgentes} urgentes, ${r.osAguardandoPagamento} aguardando pagamento).\n` +
          `• Financeiro: ${formatarMoedaBR(r.receitasPagasTotal)} recebido | ${formatarMoedaBR(r.receitasPendentesTotal)} a receber | Mês atual: ${formatarMoedaBR(r.receitaMesAtual)}.\n` +
          `• Alertas: ${r.osNFPendente} NF(s) pendente(s), ${r.estoqueItensCriticos} item(ns) no estoque baixo, ${r.laudosVencendo30d} laudo(s) vencendo e ${r.clientesRadarRetorno} cliente(s) no Radar de Retorno.\n\n` +
          `Agora pesquiso em 100% do banco — pode perguntar sobre qualquer cliente, O.S., mês, técnico, laudo, avaliação ou pedir mensagens prontas de WhatsApp!`;
        adicionarMensagemBotGerencia('bot', saudacao, false);
      }
    }

    function reiniciarChatBotGerencia() {
      resetarEstadoBotGerencia();
      inicializarBotGerencia();
    }

    async function enviarPerguntaBotGerencia(textoForcado) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const inp = document.getElementById('bot-ger-input');
      const btn = document.getElementById('bot-ger-btn-enviar');
      const pergunta = String(textoForcado || (inp ? inp.value : '') || '').trim();
      if (!pergunta) return;
      if (inp && !textoForcado) inp.value = '';

      adicionarMensagemBotGerencia('user', pergunta, false);
      const nomeMotor = botGerenciaMotorAtual === 'meta' ? '🤖 NICK' : '✨ Bella';
      const typingEl = adicionarMensagemBotGerencia('bot', `⏳ ${nomeMotor} varrendo 100% do ERP e analisando dados 360°...`, true);
      if (btn) btn.disabled = true;

      try {
        const contextoGerencia = montarContextoBotGerencia(pergunta);
        const res = await fetch('/api/ai/gerencia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pergunta,
            provedor: botGerenciaMotorAtual,
            contextoGerencia,
            historico: botGerenciaHistorico.slice(-8)
          })
        });
        const data = await res.json().catch(() => ({}));
        if (typingEl) typingEl.remove();

        if (!res.ok || !data.ok) {
          const msgErr = data.notConfigured
            ? ('⚙️ ' + (data.error || 'A chave desta IA ainda não foi configurada na Cloudflare.'))
            : ('⚠️ Não consegui concluir a análise agora: ' + (data.error || 'erro de conexão.'));
          adicionarMensagemBotGerencia('bot', msgErr, false);
          return;
        }

        const resp = String(data.resposta || '').trim();
        const badgeResp = data.provider === 'meta' ? '🤖 NICK' : '✨ Bella';
        adicionarMensagemBotGerencia('bot', resp, false, badgeResp);
        botGerenciaHistorico.push({ role: 'user', texto: pergunta });
        botGerenciaHistorico.push({ role: 'bot', texto: resp });
        if (botGerenciaHistorico.length > 16) botGerenciaHistorico = botGerenciaHistorico.slice(-16);
      } catch (err) {
        if (typingEl) typingEl.remove();
        adicionarMensagemBotGerencia('bot', '⚠️ Sem conexão com o servidor da IA Gerencial. Tente novamente.', false);
      } finally {
        if (btn) btn.disabled = false;
        if (inp) inp.focus();
      }
    }

    /* ================= ALERTAS SONOROS + NOTIFICAÇÃO PUSH EM TEMPO REAL (EXCLUSIVO GERENTE) ================= */
    let gerenteEventosSnapshot = null;
    let gerenteSomSilenciado = false;

    function tocarSomAlertaGerente(tipo) {
      if (gerenteSomSilenciado) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const notas = tipo === 'pagamento'
          ? [523.25, 659.25, 783.99]   // Dó-Mi-Sol (som de caixa/pagamento!)
          : (tipo === 'laudo' ? [587.33, 880] : [660, 784]); // Som suave para laudo / mensagem
        notas.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const t0 = ctx.currentTime + i * 0.11;
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.24);
        });
      } catch (e) {}
    }

    function dispararNotificacaoNativaGerente(titulo, corpo) {
      try {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(reg => {
            if (reg && typeof reg.showNotification === 'function') {
              reg.showNotification(titulo, {
                body: corpo,
                icon: 'imgamplix/logo-amplix.png',
                badge: 'imgamplix/logo-amplix.png',
                vibrate: [150, 80, 150]
              });
            } else {
              new Notification(titulo, { body: corpo });
            }
          }).catch(() => { try { new Notification(titulo, { body: corpo }); } catch (e) {} });
        } else {
          new Notification(titulo, { body: corpo });
        }
      } catch (e) {}
    }

    function exibirToastTempoRealGerente({ tipo, icone, titulo, corpo, osId, acaoLabel, acaoFn }) {
      let wrap = document.getElementById('gerente-realtime-toasts');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'gerente-realtime-toasts';
        wrap.className = 'ger-toast-stack';
        document.body.appendChild(wrap);
      }
      const card = document.createElement('div');
      card.className = `ger-toast-card ${tipo}`;
      card.innerHTML = `
        <div class="ger-toast-top">
          <div class="ger-toast-title">${icone} ${escHtml(titulo)}</div>
          <div style="display:flex;align-items:center;gap:4px;">
            <button type="button" class="ger-toast-mute" title="Silenciar/Ativar som nesta sessão" onclick="gerenteSomSilenciado=!gerenteSomSilenciado; this.textContent=gerenteSomSilenciado?'🔇':'🔊';">${gerenteSomSilenciado ? '🔇' : '🔊'}</button>
            <button type="button" class="ger-toast-close" onclick="this.closest('.ger-toast-card').remove()">✕</button>
          </div>
        </div>
        <div class="ger-toast-body">${escHtml(corpo)}</div>
        ${acaoLabel ? `<button type="button" class="ger-toast-btn">${escHtml(acaoLabel)}</button>` : ''}
      `;
      if (acaoLabel && typeof acaoFn === 'function') {
        const b = card.querySelector('.ger-toast-btn');
        if (b) b.onclick = () => { acaoFn(); card.remove(); };
      }
      wrap.prepend(card);
      setTimeout(() => { if (card.parentNode) card.remove(); }, 18000);
    }

    function verificarEventosTempoRealGerente(inicializarSomente) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        gerenteEventosSnapshot = null;
        return;
      }
      const lista = obterListaOS();
      const atual = {
        pagos: new Set(),
        laudosPendentes: new Set(),
        msgsTecnico: new Map()
      };

      lista.forEach(o => {
        if (!o || !o.id) return;
        if (o.pagamentoAprovadoMP || o.pagamentoRecebidoCliente) atual.pagos.add(o.id);
        if (o.laudoStatusCentral === 'pendente') atual.laudosPendentes.add(o.id);
        const totalMsgsTec = Array.isArray(o.mensagensHistorico)
          ? o.mensagensHistorico.filter(m => m && m.cargo !== 'gerente').length
          : 0;
        atual.msgsTecnico.set(o.id, totalMsgsTec);
      });

      if (inicializarSomente || !gerenteEventosSnapshot) {
        gerenteEventosSnapshot = atual;
        return;
      }

      const prev = gerenteEventosSnapshot;
      lista.forEach(o => {
        if (!o || !o.id) return;

        // 1. Pagamento Aprovado (Mercado Pago / Pix)
        if (atual.pagos.has(o.id) && !prev.pagos.has(o.id)) {
          const tit = `💰 Pagamento Aprovado — ${o.id}`;
          const msg = `${o.cliente || 'Cliente'} teve o pagamento confirmado (${o.pagamentoFormaCliente || 'Mercado Pago / Pix'}).`;
          tocarSomAlertaGerente('pagamento');
          dispararNotificacaoNativaGerente(tit, msg);
          exibirToastTempoRealGerente({
            tipo: 'pagamento',
            icone: '💰',
            titulo: `Pagamento Confirmado (${o.id})`,
            corpo: msg,
            acaoLabel: 'Ver O.S.',
            acaoFn: () => { abrirModal('modal-portal'); trocarAbaPortal('os'); }
          });
        }

        // 2. Técnico Enviou Laudo para Revisão
        if (atual.laudosPendentes.has(o.id) && !prev.laudosPendentes.has(o.id)) {
          const tit = `📋 Laudo Enviado pelo Técnico — ${o.id}`;
          const msg = `${o.laudoEnviadoPor || o.tecnicoNome || 'Técnico'} enviou o laudo de ${o.cliente || 'Cliente'} para revisão.`;
          tocarSomAlertaGerente('laudo');
          dispararNotificacaoNativaGerente(tit, msg);
          exibirToastTempoRealGerente({
            tipo: 'laudo',
            icone: '📋',
            titulo: `Laudo p/ Revisão (${o.id})`,
            corpo: msg,
            acaoLabel: '🔍 Revisar Laudo',
            acaoFn: () => { abrirModal('modal-portal'); revisarLaudoCentralGerente(o.id); }
          });
        }

        // 3. Nova Mensagem do Técnico no Histórico da O.S.
        const nAtual = atual.msgsTecnico.get(o.id) || 0;
        const nPrev  = prev.msgsTecnico.get(o.id) || 0;
        if (nAtual > nPrev && o.histNaoLidaGerente) {
          const ultMsg = (o.mensagensHistorico || []).filter(m => m && m.cargo !== 'gerente').slice(-1)[0];
          const tit = `💬 Mensagem do Técnico — ${o.id}`;
          const msg = `${ultMsg?.autor || o.tecnicoNome || 'Técnico'} (${o.cliente || ''}): "${String(ultMsg?.texto || '').slice(0, 90)}"`;
          tocarSomAlertaGerente('mensagem');
          dispararNotificacaoNativaGerente(tit, msg);
          exibirToastTempoRealGerente({
            tipo: 'mensagem',
            icone: '💬',
            titulo: `Nova Msg na ${o.id}`,
            corpo: msg,
            acaoLabel: '📜 Abrir Histórico',
            acaoFn: () => { abrirModal('modal-portal'); abrirModalHistoricoOS(o.id); }
          });
        }
      });

      gerenteEventosSnapshot = atual;
    }

    /* ================= BOTÃO ATIVAR NOTIFICAÇÕES PUSH (GERENTE E TÉCNICOS) ================= */
    function atualizarEstadoBotaoPush() {
      const btnD = document.getElementById('btn-ativar-push-desktop');
      const btnM = document.getElementById('btn-ativar-push-mobile');
      const suporta = ('Notification' in window);
      const perm = suporta ? Notification.permission : 'unsupported';

      const aplicar = (el, isMob) => {
        if (!el) return;
        if (!suporta) {
          el.textContent = isMob ? '🔕 Push indisponível neste navegador' : '🔕 Sem Push';
          return;
        }
        if (perm === 'granted') {
          el.textContent = isMob ? '🔔 Notificações Ativas ✓ (Testar)' : '🔔 Push Ativo ✓';
          el.style.background = isMob ? 'rgba(22,163,74,0.22)' : '#dcfce7';
          el.style.borderColor = isMob ? 'rgba(34,197,94,0.5)' : '#22c55e';
          el.style.color = isMob ? '#86efac' : '#15803d';
        } else if (perm === 'denied') {
          el.textContent = isMob ? '🔕 Notificações Bloqueadas' : '🔕 Push Bloqueado';
          el.style.background = isMob ? 'rgba(239,68,68,0.18)' : '#fee2e2';
          el.style.borderColor = isMob ? 'rgba(239,68,68,0.45)' : '#ef4444';
          el.style.color = isMob ? '#fca5a5' : '#b91c1c';
        } else {
          el.textContent = isMob ? '🔔 Ativar Notificações Push' : '🔔 Ativar Notificações';
          el.style.background = isMob ? 'rgba(245,158,11,0.18)' : '#fffbeb';
          el.style.borderColor = isMob ? 'rgba(245,158,11,0.45)' : '#f59e0b';
          el.style.color = isMob ? '#fde68a' : '#92400e';
        }
      };
      aplicar(btnD, false);
      aplicar(btnM, true);
    }

    async function ativarNotificacoesPushUsuario() {
      if (!('Notification' in window)) {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        alert(isIOS
          ? '📱 No iPhone (iOS), primeiro instale o App na Tela de Início (Compartilhar → Adicionar à Tela de Início) e depois abra o App instalado para ativar as Notificações Push!'
          : 'ℹ️ Este navegador não suporta Notificações Push nativas. Recomendamos abrir pelo Google Chrome.');
        return;
      }

      if (Notification.permission === 'denied') {
        alert('🔕 As notificações foram bloqueadas anteriormente neste navegador.\n\nPara liberar: toque no ícone de cadeado/configurações ao lado de "klimatek.com.br" na barra de endereço → Permissões → Notificações → Permitir, e recarregue a página.');
        atualizarEstadoBotaoPush();
        return;
      }

      if (Notification.permission === 'granted') {
        tocarSomAlertaGerente('mensagem');
        const cargoTxt = (tecnicoLogado && tecnicoLogado.cargo === 'gerente') ? 'Gerência' : 'Técnico';
        dispararNotificacaoNativaGerente(`✅ AMPLIX (${cargoTxt})`, 'Notificações Push ativas e funcionando perfeitamente neste aparelho!');
        alert('✅ Notificações Push já estão ativas! Enviamos uma notificação de teste agora.');
        atualizarEstadoBotaoPush();
        return;
      }

      try {
        const perm = await Notification.requestPermission();
        atualizarEstadoBotaoPush();
        if (perm === 'granted') {
          tocarSomAlertaGerente('pagamento');
          const cargoTxt = (tecnicoLogado && tecnicoLogado.cargo === 'gerente') ? 'Gerência' : 'Técnico';
          dispararNotificacaoNativaGerente(`🔔 AMPLIX (${cargoTxt})`, 'Notificações Push ativadas com sucesso neste aparelho!');
          alert('✅ Notificações Push ativadas com sucesso!');
        } else {
          alert('ℹ️ Permissão não concedida. Você pode ativar a qualquer momento clicando novamente em "🔔 Ativar Notificações".');
        }
      } catch (e) {
        alert('⚠️ Não foi possível solicitar a permissão de notificação neste navegador.');
      }
    }

    let tecnicoMsgsSnapshot = null;

    function verificarMensagensTecnicoPush(inicializarSomente) {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') {
        tecnicoMsgsSnapshot = null;
        return;
      }
      const minhas = obterMinhasOSIsoladasTecnico();
      const mapaAtual = new Map();
      minhas.forEach(o => {
        const nGer = Array.isArray(o.mensagensHistorico)
          ? o.mensagensHistorico.filter(m => m && m.cargo === 'gerente').length
          : 0;
        const temInfo = Boolean(o.infoAdicionaisNaoLida && o.infoAdicionaisGerente) ? 1 : 0;
        mapaAtual.set(o.id, nGer + temInfo);
      });

      if (inicializarSomente || !tecnicoMsgsSnapshot) {
        tecnicoMsgsSnapshot = mapaAtual;
        return;
      }

      minhas.forEach(o => {
        const nAtual = mapaAtual.get(o.id) || 0;
        const nPrev  = tecnicoMsgsSnapshot.get(o.id) || 0;
        if (nAtual > nPrev && (o.histNaoLidaTecnico || o.infoAdicionaisNaoLida)) {
          const ultGer = (o.mensagensHistorico || []).filter(m => m && m.cargo === 'gerente').slice(-1)[0];
          const txt = ultGer ? ultGer.texto : (o.infoAdicionaisGerente || 'Nova orientação da Gerência.');
          dispararNotificacaoNativaGerente(`💬 Mensagem da Gerência — ${o.id}`, `${o.cliente || ''}: "${String(txt).slice(0, 90)}"`);
        }
      });

      tecnicoMsgsSnapshot = mapaAtual;
    }

    /* ================= CENTRAL DE MENSAGENS PUSH PERSONALIZADAS (GERENTE -> TODOS OU 1 TÉCNICO) ================= */
    const avisosPushExibidosSessao = new Set();

    function obterAvisosPush() {
      try {
        const arr = JSON.parse(localStorage.getItem('klimatek_push_avisos_db') || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function salvarAvisosPush(lista) {
      const limitada = (Array.isArray(lista) ? lista : []).slice(0, 50);
      localStorage.setItem('klimatek_push_avisos_db', JSON.stringify(limitada));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_push_avisos_db', limitada);
    }

    function selecionarPublicoPushGerente(publico) {
      const modo = (publico === 'clientes') ? 'clientes' : 'tecnicos';
      const inpPub = document.getElementById('push-ger-publico');
      if (inpPub) inpPub.value = modo;

      const btnTec = document.getElementById('push-ger-pub-tecnicos');
      const btnCli = document.getElementById('push-ger-pub-clientes');
      if (btnTec) btnTec.classList.toggle('active', modo === 'tecnicos');
      if (btnCli) btnCli.classList.toggle('active', modo === 'clientes');

      const lbl = document.getElementById('push-ger-destino-lbl');
      const sel = document.getElementById('push-ger-destino');
      const inpTit = document.getElementById('push-ger-titulo');
      const inpMsg = document.getElementById('push-ger-msg');

      if (modo === 'clientes') {
        if (lbl) lbl.textContent = 'Destinatário (Apenas Clientes) *';
        if (inpTit) inpTit.placeholder = 'Ex: Lembrete de Manutenção Preventiva / Laudo Disponível';
        if (inpMsg) inpMsg.placeholder = 'Escreva aqui a mensagem Push exclusiva para o Portal/App do Cliente...';
        if (sel) {
          const clientes = typeof obterListaCRM === 'function' ? obterListaCRM() : [];
          sel.innerHTML = `<option value="todos_clientes">👥 Todos os Clientes (${clientes.length})</option>` +
            clientes.map(c => {
              const info = c.email || c.telefone || c.id;
              return `<option value="cli:${escHtml(c.id)}" data-email="${escHtml(String(c.email || '').trim().toLowerCase())}">👤 ${escHtml(c.nome || info)} (${escHtml(info)})</option>`;
            }).join('');
        }
      } else {
        if (lbl) lbl.textContent = 'Destinatário (Equipe / Técnicos) *';
        if (inpTit) inpTit.placeholder = 'Ex: Aviso Importante • Alteração de Rota / Peça no Carro';
        if (inpMsg) inpMsg.placeholder = 'Escreva aqui a mensagem que será enviada por Push para o celular/PC do técnico...';
        if (sel) {
          const tecs = obterListaTecnicos().filter(t => t && t.ativo !== false && t.cargo !== 'gerente');
          sel.innerHTML = `<option value="todos">📢 Todos os Técnicos (${tecs.length})</option>` +
            tecs.map(t => `<option value="${escHtml(t.usuario)}">🔧 ${escHtml(t.nome)} (Exclusivo)</option>`).join('');
        }
      }
    }

    function abrirModalEnviarPushGerente() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode enviar mensagens Push personalizadas.');
        return;
      }
      const form = document.getElementById('form-enviar-push-gerente');
      if (form) form.reset();
      selecionarPublicoPushGerente('tecnicos');
      renderizarHistoricoPushGerente();
      abrirModal('modal-enviar-push-gerente');
      setTimeout(() => document.getElementById('push-ger-titulo')?.focus(), 160);
    }

    function dispararAvisoPushGerente(e) {
      if (e) e.preventDefault();
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;

      const publico = document.getElementById('push-ger-publico')?.value === 'clientes' ? 'clientes' : 'tecnicos';
      const sel = document.getElementById('push-ger-destino');
      const destino = sel ? sel.value : (publico === 'clientes' ? 'todos_clientes' : 'todos');
      const optSel = sel ? sel.options[sel.selectedIndex] : null;
      const destinoEmail = (optSel && optSel.dataset && optSel.dataset.email) ? optSel.dataset.email : '';
      let destinoNome = destino;
      if (destino === 'todos') destinoNome = 'Todos os Técnicos';
      else if (destino === 'todos_clientes') destinoNome = 'Todos os Clientes';
      else if (optSel) {
        destinoNome = optSel.textContent.replace(/^[👷🔧👤]\s*/, '').replace(/\s*\(Exclusivo\)$/, '').trim();
      }
      const prioridade = document.getElementById('push-ger-prioridade')?.value || 'normal';
      const titulo = (document.getElementById('push-ger-titulo')?.value || '').trim();
      const mensagem = (document.getElementById('push-ger-msg')?.value || '').trim();
      if (!titulo || !mensagem) return;

      const lista = obterAvisosPush();
      const agoraBR = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      const novoAviso = {
        id: 'PUSH-' + Date.now(),
        publico,
        destino,
        destinoNome,
        destinoEmail,
        prioridade,
        titulo,
        mensagem,
        enviadoPor: tecnicoLogado.nome || 'Gerência',
        enviadoEm: agoraBR,
        lidoPor: {}
      };
      lista.unshift(novoAviso);
      salvarAvisosPush(lista);

      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('PUSH_ENVIADO', `[${publico === 'clientes' ? 'CLIENTES' : 'TÉCNICOS'}] Para: ${destinoNome} — ${titulo}`);
      }

      document.getElementById('push-ger-titulo').value = '';
      document.getElementById('push-ger-msg').value = '';
      renderizarHistoricoPushGerente();
      alert(`🚀 Mensagem Push (${publico === 'clientes' ? 'Apenas Clientes' : 'Equipe Técnica'}) enviada para ${destinoNome}!\n\nAssim que o aparelho sincronizar, a notificação será entregue imediatamente.`);
    }

    function renderizarHistoricoPushGerente() {
      const box = document.getElementById('push-ger-historico');
      if (!box) return;
      const lista = obterAvisosPush().slice(0, 15);
      if (lista.length === 0) {
        box.innerHTML = `<div style="font-size:0.78rem;color:#64748b;text-align:center;padding:12px;">Nenhuma mensagem Push enviada ainda.</div>`;
        return;
      }
      box.innerHTML = lista.map(a => {
        const ehCli = a.publico === 'clientes' || String(a.destino || '') === 'todos_clientes' || String(a.destino || '').startsWith('cli:');
        const tagPub = ehCli
          ? `<span style="padding:2px 6px;border-radius:6px;background:#ede9fe;color:#6d28d9;font-size:0.65rem;font-weight:800;">👤 CLIENTES</span>`
          : `<span style="padding:2px 6px;border-radius:6px;background:#e0f2fe;color:#0369a1;font-size:0.65rem;font-weight:800;">🔧 TÉCNICOS</span>`;
        const lidos = a.lidoPor && typeof a.lidoPor === 'object' ? Object.values(a.lidoPor) : [];
        const lidosTxt = lidos.length > 0
          ? `✅ Lido por: ${lidos.map(l => `${escHtml(l.nome || '')} (${escHtml(l.dataHora || '')})`).join(', ')}`
          : '⏳ Aguardando leitura';
        return `
          <div style="padding:8px 10px;border-radius:9px;border:1px solid ${a.prioridade === 'urgente' ? '#fca5a5' : '#e2e8f0'};background:${a.prioridade === 'urgente' ? '#fef2f2' : '#f8fafc'};font-size:0.78rem;">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;font-weight:800;color:#0f172a;">
              <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">${tagPub} ${a.prioridade === 'urgente' ? '🚨' : '📢'} ${escHtml(a.titulo)}</span>
              <span style="font-size:0.7rem;color:#0369a1;">→ ${escHtml(a.destinoNome || a.destino)} • ${escHtml(a.enviadoEm || '')}</span>
            </div>
            <div style="color:#334155;margin-top:3px;white-space:pre-wrap;">${escHtml(a.mensagem)}</div>
            <div style="font-size:0.7rem;font-weight:700;color:${lidos.length > 0 ? '#15803d' : '#b45309'};margin-top:4px;">${lidosTxt}</div>
          </div>
        `;
      }).join('');
    }

    function confirmarLeituraAvisoPushTecnico(avisoId) {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const lista = obterAvisosPush();
      const alvo = lista.find(a => a && a.id === avisoId);
      if (!alvo) return;
      if (!alvo.lidoPor || typeof alvo.lidoPor !== 'object') alvo.lidoPor = {};
      const userKey = String(tecnicoLogado.usuario || '').toLowerCase();
      alvo.lidoPor[userKey] = {
        nome: tecnicoLogado.nome || userKey,
        dataHora: new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      };
      salvarAvisosPush(lista);
    }

    function verificarAvisosPushTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const userKey = String(tecnicoLogado.usuario || '').toLowerCase();
      const avisos = obterAvisosPush();

      avisos.forEach(a => {
        if (!a || !a.id) return;
        const dest = String(a.destino || '').toLowerCase();
        // Isolamento estrito: avisos de CLIENTES nunca vão para técnicos!
        if (a.publico === 'clientes' || dest === 'todos_clientes' || dest.startsWith('cli:')) return;
        if (dest !== 'todos' && dest !== userKey) return;
        if (a.lidoPor && a.lidoPor[userKey]) return;
        if (avisosPushExibidosSessao.has(a.id)) return;
        avisosPushExibidosSessao.add(a.id);

        const icone = a.prioridade === 'urgente' ? '🚨' : '📢';
        const titNotif = `${icone} ${a.titulo} — Gerência AMPLIX`;
        const corpoNotif = `${a.mensagem}${dest === 'todos' ? '' : ' (Mensagem exclusiva para você)'}`;

        tocarSomAlertaGerente(a.prioridade === 'urgente' ? 'pagamento' : 'laudo');
        dispararNotificacaoNativaGerente(titNotif, corpoNotif);
        exibirToastTempoRealGerente({
          tipo: a.prioridade === 'urgente' ? 'laudo' : 'mensagem',
          icone,
          titulo: `${a.titulo}${dest === 'todos' ? ' (Equipe)' : ' (Só p/ você)'}`,
          corpo: `${a.mensagem} — ${a.enviadoPor || 'Gerência'} (${a.enviadoEm || ''})`,
          acaoLabel: '✓ Li e Entendi',
          acaoFn: () => confirmarLeituraAvisoPushTecnico(a.id)
        });
      });
    }

    /* ==================== PUSH EXCLUSIVO PARA CLIENTES (PORTAL / APP DO CLIENTE) ==================== */
    function atualizarBotaoPushCliente() {
      const btn = document.getElementById('btn-pcli-ativar-push');
      if (!btn) return;
      if (!('Notification' in window)) {
        btn.textContent = '🔔 Avisos na Tela';
        return;
      }
      if (Notification.permission === 'granted') {
        btn.textContent = '🔔 Push Ativo';
        btn.style.background = 'rgba(22,163,74,0.22)';
        btn.style.borderColor = 'rgba(74,222,128,0.55)';
        btn.style.color = '#bbf7d0';
      } else if (Notification.permission === 'denied') {
        btn.textContent = '🔕 Push Bloqueado';
        btn.style.background = 'rgba(220,38,38,0.2)';
        btn.style.borderColor = 'rgba(248,113,113,0.5)';
        btn.style.color = '#fecaca';
      } else {
        btn.textContent = '🔔 Ativar Push';
        btn.style.background = 'rgba(245,158,11,0.18)';
        btn.style.borderColor = 'rgba(251,191,36,0.5)';
        btn.style.color = '#fde68a';
      }
    }

    async function ativarNotificacoesPushCliente() {
      tocarSomAlertaGerente('laudo');
      if (!('Notification' in window)) {
        alert('ℹ️ Seu navegador não suporta Push nativo, mas você receberá avisos sonoros e visuais dentro do Portal do Cliente AMPLIX.');
        return;
      }
      if (Notification.permission === 'granted') {
        atualizarBotaoPushCliente();
        dispararNotificacaoNativaGerente('✅ Push AMPLIX Ativo!', 'Você receberá avisos exclusivos da AMPLIX sobre seus laudos, garantias e atendimentos.');
        return;
      }
      if (Notification.permission === 'denied') {
        atualizarBotaoPushCliente();
        alert('🔕 As notificações foram bloqueadas no navegador.\n\nToque no ícone de cadeado/configurações ao lado de klimatek.com.br → Permissões → Notificações → Permitir.');
        return;
      }
      try {
        const perm = await Notification.requestPermission();
        atualizarBotaoPushCliente();
        if (perm === 'granted') {
          dispararNotificacaoNativaGerente('✅ Notificações AMPLIX Ativadas!', 'Tudo pronto! Você será avisado sempre que a AMPLIX enviar um comunicado importante.');
        }
      } catch (e) {}
    }

    function confirmarLeituraAvisoPushCliente(avisoId) {
      const cli = (typeof portalClienteAtual !== 'undefined' && portalClienteAtual)
        ? portalClienteAtual
        : JSON.parse(localStorage.getItem('klimatek_cliente_sessao') || 'null');
      if (!cli) return;
      const lista = obterAvisosPush();
      const alvo = lista.find(a => a && a.id === avisoId);
      if (!alvo) return;
      if (!alvo.lidoPor || typeof alvo.lidoPor !== 'object') alvo.lidoPor = {};
      const cliKey = 'cli_' + String(cli.id || cli.email || cli.nome || 'cliente').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
      alvo.lidoPor[cliKey] = {
        nome: cli.nome || cli.email || 'Cliente',
        dataHora: new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      };
      salvarAvisosPush(lista);
    }

    function verificarAvisosPushCliente() {
      // Só entrega para clientes (nunca quando um técnico/gerente está no ERP sem ser cliente)
      if (typeof tecnicoLogado !== 'undefined' && tecnicoLogado) return;
      const cli = (typeof portalClienteAtual !== 'undefined' && portalClienteAtual)
        ? portalClienteAtual
        : JSON.parse(localStorage.getItem('klimatek_cliente_sessao') || 'null');
      if (!cli) return;

      const cliIdKey = 'cli:' + String(cli.id || '').trim().toLowerCase();
      const cliEmail = String(cli.email || '').trim().toLowerCase();
      const cliReadKey = 'cli_' + String(cli.id || cli.email || cli.nome || 'cliente').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
      const avisos = obterAvisosPush();

      avisos.forEach(a => {
        if (!a || !a.id) return;
        const dest = String(a.destino || '').trim().toLowerCase();
        // Isolamento estrito: SOMENTE avisos marcados como público 'clientes'!
        const ehParaClientes = a.publico === 'clientes' || dest === 'todos_clientes' || dest.startsWith('cli:');
        if (!ehParaClientes) return;

        const destEmail = String(a.destinoEmail || '').trim().toLowerCase();
        const corresponde = (dest === 'todos_clientes') || (cli.id && dest === cliIdKey) || (cliEmail && destEmail && destEmail === cliEmail);
        if (!corresponde) return;
        if (a.lidoPor && a.lidoPor[cliReadKey]) return;
        if (avisosPushExibidosSessao.has(a.id)) return;
        avisosPushExibidosSessao.add(a.id);

        const icone = a.prioridade === 'urgente' ? '🚨' : '📢';
        const titNotif = `${icone} ${a.titulo} — AMPLIX`;
        const corpoNotif = `${a.mensagem}${dest === 'todos_clientes' ? '' : ' (Mensagem exclusiva para você)'}`;

        tocarSomAlertaGerente(a.prioridade === 'urgente' ? 'pagamento' : 'laudo');
        dispararNotificacaoNativaGerente(titNotif, corpoNotif);
        exibirToastTempoRealGerente({
          tipo: a.prioridade === 'urgente' ? 'laudo' : 'mensagem',
          icone,
          titulo: `${a.titulo} • AMPLIX`,
          corpo: `${a.mensagem} (${a.enviadoEm || ''})`,
          acaoLabel: '✓ Li e Entendi',
          acaoFn: () => confirmarLeituraAvisoPushCliente(a.id)
        });
      });
    }
  