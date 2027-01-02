    /* ============================================================
       MÓDULO ORÇAMENTOS EM PDF & FINANCEIRO BÁSICO AMPLIX
    ============================================================ */
    let filtroOrcAtual = 'todos';
    let filtroFinAtual = 'todos';

    function formatarMoedaBR(val) {
      const n = Number(val || 0);
      return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function inicializarBancoOrcamentos() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_orcamentos_db')) {
        const hoje = obterHojeISO();
        const seedOrc = [
          {
            id: 'ORC-2026-101',
            cliente: 'Beatriz Vasconcelos',
            telefone: '(11) 98711-2233',
            email: 'beatriz.vasc@gmail.com',
            endereco: 'Rua Oscar Freire, 920, Apto 110 - Jardins, São Paulo - SP',
            dataEmissao: hoje,
            validade: somarDiasISO(hoje, 15),
            status: 'aberto',
            itens: [
              { desc: 'Instalação Split Inverter 9.000 BTU (3 unidades)', qtd: 3, unit: 680 },
              { desc: 'Tubulação de Cobre + Isolamento Térmico (metro)', qtd: 9, unit: 95 },
              { desc: 'Suporte Reforçado p/ Condensadora + Coxins', qtd: 3, unit: 110 }
            ],
            desconto: 125,
            total: 3100,
            pagamento: 'Pix (5% desc.), Cartão em até 6x ou 50% entrada + 50% na conclusão',
            garantia: '90 dias de garantia técnica formal com QR Code AMPLIX',
            obs: 'Execução prevista em 1 dia útil. Inclui teste de vácuo e estanqueidade.'
          },
          {
            id: 'ORC-2026-102',
            cliente: 'Condomínio Edifício Mirante',
            telefone: '(11) 97123-8899',
            email: 'sindico@edificiomirante.com.br',
            endereco: 'Av. Angélica, 1200 - Higienópolis, São Paulo - SP',
            dataEmissao: hoje,
            validade: somarDiasISO(hoje, 20),
            status: 'aberto',
            itens: [
              { desc: 'Plano PMOC Mensal — Preventiva e Higienização (14 aparelhos)', qtd: 1, unit: 2200 }
            ],
            desconto: 0,
            total: 2200,
            pagamento: 'Boleto / Pix mensal com emissão de Laudo PMOC',
            garantia: 'Garantia contínua de manutenção e atendimento prioritário 24h',
            obs: 'Inclui relatório técnico mensal e selo QR Code em todas as máquinas.'
          }
        ];
        localStorage.setItem('klimatek_orcamentos_db', JSON.stringify(seedOrc));
      }
    }

    function inicializarBancoFinanceiro() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_fin_db')) {
        const hoje = obterHojeISO();
        const seedFin = [
          {
            id: 'FIN-101',
            tipo: 'receita',
            status: 'pago',
            desc: 'Higienização Completa VRF — O.S. #OS-2024-103',
            cliente: 'Nexus Tech Brasil',
            valor: 1450,
            forma: 'Pix',
            data: hoje
          },
          {
            id: 'FIN-102',
            tipo: 'receita',
            status: 'pendente',
            desc: 'Manutenção Corretiva Cassete LG — O.S. #OS-2024-102',
            cliente: 'Dra. Camila Prado',
            valor: 680,
            forma: 'Cartão de Crédito',
            data: hoje
          },
          {
            id: 'FIN-103',
            tipo: 'despesa',
            status: 'pago',
            desc: 'Compra de Tubulação de Cobre + Gás R410A (Estoque)',
            cliente: 'Refrigeração Paulista',
            valor: 420,
            forma: 'Pix',
            data: hoje
          }
        ];
        localStorage.setItem('klimatek_fin_db', JSON.stringify(seedFin));
      }
    }

    function obterListaOrcamentos() {
      inicializarBancoOrcamentos();
      try { return JSON.parse(localStorage.getItem('klimatek_orcamentos_db') || '[]'); } catch (e) { return []; }
    }
    function salvarListaOrcamentos(lista) {
      localStorage.setItem('klimatek_orcamentos_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_orcamentos_db', lista);
    }
    function obterListaFinanceiro() {
      inicializarBancoFinanceiro();
      try { return JSON.parse(localStorage.getItem('klimatek_fin_db') || '[]'); } catch (e) { return []; }
    }
    function salvarListaFinanceiro(lista) {
      localStorage.setItem('klimatek_fin_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_fin_db', lista);
    }

    function atualizarBadgeFinanceiro() {
      const el = document.getElementById('badge-orc-abertos');
      if (!el) return;
      const abertos = obterListaOrcamentos().filter(o => o.status === 'aberto').length;
      el.textContent = abertos;
    }

    function trocarSubAbaFinanceiro(sub, btnEl) {
      document.querySelectorAll('#tab-content-financeiro .fin-subtab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('#tab-content-financeiro .fin-panel').forEach(p => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      const panel = document.getElementById('fin-panel-' + sub);
      if (panel) panel.classList.add('active');
      if (sub === 'graficos' && typeof renderizarGraficosFinanceiros === 'function') {
        renderizarGraficosFinanceiros();
      }
    }

    function filtrarOrcamentos(status, btnEl) {
      filtroOrcAtual = status;
      document.querySelectorAll('#fin-panel-orcamentos .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      renderizarListaOrcamentos();
    }

    function filtrarFinanceiro(status, btnEl) {
      filtroFinAtual = status;
      document.querySelectorAll('#fin-panel-caixa .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      renderizarListaFinanceiro();
    }

    function renderizarModuloFinanceiro() {
      const mesFech = document.getElementById('fechamento-mes-ref');
      if (mesFech && !mesFech.value) mesFech.value = obterHojeISO().slice(0, 7);
      const orcs = obterListaOrcamentos();
      const fins = obterListaFinanceiro();

      const totalRecebido = fins.filter(f => f.tipo === 'receita' && f.status === 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const pendentesArr  = fins.filter(f => f.tipo === 'receita' && f.status === 'pendente');
      const totalPendente = pendentesArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalDespesas = fins.filter(f => f.tipo === 'despesa').reduce((s, f) => s + Number(f.valor || 0), 0);
      const saldoLiquido  = totalRecebido - totalDespesas;

      const orcsAbertosArr = orcs.filter(o => o.status === 'aberto');
      const totalOrcAbertos = orcsAbertosArr.reduce((s, o) => s + Number(o.total || 0), 0);

      const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      setTxt('fin-kpi-recebido', formatarMoedaBR(totalRecebido));
      setTxt('fin-kpi-saldo-sub', `Saldo líquido: ${formatarMoedaBR(saldoLiquido)}`);
      setTxt('fin-kpi-pendente', formatarMoedaBR(totalPendente));
      setTxt('fin-kpi-pendente-qtd', `${pendentesArr.length} ${pendentesArr.length === 1 ? 'lançamento pendente' : 'lançamentos pendentes'}`);
      setTxt('fin-kpi-orc-abertos', formatarMoedaBR(totalOrcAbertos));
      setTxt('fin-kpi-orc-qtd', `${orcsAbertosArr.length} ${orcsAbertosArr.length === 1 ? 'proposta aguardando' : 'propostas aguardando'}`);
      setTxt('fin-kpi-despesas', formatarMoedaBR(totalDespesas));
      setTxt('count-sub-orc', orcs.length);
      setTxt('count-sub-fin', fins.length);

      atualizarBadgeFinanceiro();
      renderizarListaOrcamentos();
      renderizarListaFinanceiro();
    }

    function renderizarListaOrcamentos() {
      const container = document.getElementById('orc-list-container');
      if (!container) return;
      let lista = obterListaOrcamentos();
      if (filtroOrcAtual !== 'todos') {
        lista = lista.filter(o => o.status === filtroOrcAtual);
      }

      if (lista.length === 0) {
        container.innerHTML = `<div class="crm-empty-state"><span>📝</span><div>Nenhum orçamento encontrado neste filtro.</div></div>`;
        return;
      }

      container.innerHTML = lista.map(o => {
        const badgeCls = o.status === 'aprovado' ? 'badge-ativo' : o.status === 'recusado' ? 'pub-urgente' : 'badge-orcamento';
        const badgeLbl = o.status === 'aprovado' ? '🟢 Aprovado' : o.status === 'recusado' ? '🔴 Recusado' : '🟡 Em Aberto';
        const itensResumo = (o.itens || []).map(it => `• ${it.qtd}x ${it.desc} (${formatarMoedaBR(it.qtd * it.unit)})`).join('<br>');

        return `
          <div class="orc-card status-${o.status}">
            <div class="orc-card-top">
              <div class="orc-title-wrap">
                <span class="os-code-badge">${o.id}</span>
                <strong style="font-size:1rem;color:#0b1324;">${o.cliente}</strong>
                <span class="crm-funil-badge ${badgeCls}">${badgeLbl}</span>
                ${o.aprovadoDigitalEm ? `<span style="font-size:0.7rem;font-weight:800;background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:999px;">✍️ Assinado Digital (${escHtml(o.aprovadoDigitalEm)})</span>` : ''}
              </div>
              <div class="orc-total-pill">${formatarMoedaBR(o.total)}</div>
            </div>

            <div class="orc-items-preview">
              ${itensResumo || 'Sem itens discriminados'}
              ${Number(o.desconto || 0) > 0 ? `<div style="margin-top:4px;color:#15803d;font-weight:700;">Desconto aplicado: - ${formatarMoedaBR(o.desconto)}</div>` : ''}
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;font-size:0.78rem;color:#64748b;">
              <div>📅 Emissão: <strong>${formatarDataBR(o.dataEmissao)}</strong> • Válido até: <strong>${formatarDataBR(o.validade)}</strong> • 📞 ${o.telefone || '—'}</div>
              <div class="crm-action-group" style="flex-wrap:wrap;">
                <button class="crm-action-btn primary" onclick="imprimirOrcamentoPDF('${o.id}')">📄 Gerar PDF</button>
                <button class="crm-action-btn" style="background:#e0f2fe;border-color:#7dd3fc;color:#0369a1;font-weight:700;" onclick="compartilharLinkAprovacaoOrcamento('${o.id}')" title="Gerar link exclusivo para o cliente assinar e aprovar pelo celular">🔗 Link Aprovação</button>
                <button class="crm-action-btn" style="background:#f0fdf4;border-color:#86efac;color:#15803d;font-weight:700;" onclick="abrirModalCobrancaPix('${o.id}', ${Number(o.total || 0)}, '${escHtml(o.cliente).replace(/'/g, '')}', '${escHtml(o.telefone || '').replace(/'/g, '')}')" title="Gerar QR Code Pix (Banco Central) ou link parcelado Mercado Pago">💳 Pix / Cartão</button>
                <button class="crm-action-btn" style="background:#dcfce7;border-color:#86efac;color:#15803d;" onclick="enviarOrcamentoWhatsApp('${o.id}')">💬 WhatsApp</button>
                ${o.status !== 'aprovado' ? `<button class="crm-action-btn" style="background:#059669;color:#fff;border-color:transparent;" onclick="aprovarOrcamentoEVirarOS('${o.id}')">✅ Aprovar & Virar O.S.</button>` : ''}
                <button class="crm-action-btn" onclick="abrirModalFormOrcamento('${o.id}')">✏️ Editar</button>
                <button class="crm-action-btn danger" onclick="excluirOrcamento('${o.id}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function renderizarListaFinanceiro() {
      const container = document.getElementById('fin-list-container');
      if (!container) return;
      let lista = obterListaFinanceiro();
      if (filtroFinAtual === 'pendente') lista = lista.filter(f => f.tipo === 'receita' && f.status === 'pendente');
      else if (filtroFinAtual === 'pago') lista = lista.filter(f => f.tipo === 'receita' && f.status === 'pago');
      else if (filtroFinAtual === 'despesa') lista = lista.filter(f => f.tipo === 'despesa');

      if (lista.length === 0) {
        container.innerHTML = `<div class="crm-empty-state"><span>💵</span><div>Nenhum lançamento financeiro neste filtro.</div></div>`;
        return;
      }

      container.innerHTML = lista.map(f => {
        const isReceita = f.tipo === 'receita';
        const valCls = isReceita ? 'pos' : 'neg';
        const sinal = isReceita ? '+' : '-';
        const statusBadge = f.status === 'pago'
          ? '<span class="crm-funil-badge badge-ativo">✅ Pago / Recebido</span>'
          : '<span class="crm-funil-badge badge-orcamento">⏳ Pendente</span>';

        return `
          <div class="orc-card ${isReceita ? 'fin-receita' : 'fin-despesa'}">
            <div class="orc-card-top" style="margin-bottom:6px;">
              <div class="orc-title-wrap">
                <strong style="font-size:0.95rem;color:#0b1324;">${f.desc}</strong>
                ${statusBadge}
              </div>
              <div class="orc-total-pill ${valCls}">${sinal} ${formatarMoedaBR(f.valor)}</div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:0.8rem;color:#64748b;">
              <div>👤 <strong>${f.cliente || '—'}</strong> • 💳 ${f.forma} • 📅 ${formatarDataBR(f.data)}</div>
              <div class="crm-action-group" style="flex-wrap:wrap;">
                ${isReceita ? `<button class="crm-action-btn primary" title="Gerar Recibo Oficial em PDF" onclick="imprimirReciboPagamentoPDF('${f.id}')">🧾 Recibo PDF</button>` : ''}
                ${isReceita ? `<button class="crm-action-btn" style="background:#dcfce7;border-color:#86efac;color:#15803d;" title="Enviar confirmação de recibo no WhatsApp" onclick="enviarReciboWhatsApp('${f.id}')">💬 Recibo</button>` : ''}
                ${f.status === 'pendente'
                  ? `<button class="crm-action-btn" style="background:#dcfce7;border-color:#86efac;color:#15803d;" onclick="alternarStatusPagamentoFin('${f.id}')">✅ Marcar como Pago</button>`
                  : `<button class="crm-action-btn" onclick="alternarStatusPagamentoFin('${f.id}')">↩ Marcar Pendente</button>`}
                <button class="crm-action-btn danger" onclick="excluirLancamentoFin('${f.id}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function popularSelectCRMOrcamento() {
      const sel = document.getElementById('orc-crm-select');
      if (!sel) return;
      const crm = obterListaCRM();
      sel.innerHTML = '<option value="">— Selecione um cliente do CRM ou digite abaixo —</option>' +
        crm.map(c => `<option value="${c.id}">${c.nome} — ${c.telefone || 'sem tel'}</option>`).join('');
    }

    function preencherOrcamentoDoCRM(crmId) {
      if (!crmId) return;
      const c = obterListaCRM().find(item => item.id === crmId);
      if (!c) return;
      document.getElementById('orc-cliente').value = c.nome || '';
      document.getElementById('orc-telefone').value = c.telefone || '';
      document.getElementById('orc-email').value = c.email || '';
      document.getElementById('orc-endereco').value = c.endereco || '';
    }

    function criarOrcamentoParaClienteCRM(crmId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('ℹ️ Apenas o Gerente Geral (Rhaony) pode gerar Orçamentos em PDF.');
        return;
      }
      abrirModalFormOrcamento();
      document.getElementById('orc-crm-select').value = crmId;
      preencherOrcamentoDoCRM(crmId);
    }

    function adicionarItemOrcamento(desc = '', qtd = 1, unit = 0) {
      const editor = document.getElementById('orc-items-editor');
      if (!editor) return;
      const row = document.createElement('div');
      row.className = 'orc-item-row';
      row.innerHTML = `
        <input type="text" class="orc-it-desc" placeholder="Ex: Instalação Split 12.000 BTU" value="${String(desc).replace(/"/g, '&quot;')}" required />
        <input type="number" class="orc-it-qtd" min="1" step="1" value="${qtd}" oninput="recalcularTotalOrcamento()" required />
        <input type="number" class="orc-it-unit" min="0" step="0.01" value="${unit}" oninput="recalcularTotalOrcamento()" required />
        <div class="orc-item-sub">${formatarMoedaBR(qtd * unit)}</div>
        <button type="button" class="orc-item-del" title="Remover item" onclick="this.parentElement.remove(); recalcularTotalOrcamento();">✕</button>
      `;
      editor.appendChild(row);
      recalcularTotalOrcamento();
    }

    function recalcularTotalOrcamento() {
      const rows = document.querySelectorAll('#orc-items-editor .orc-item-row');
      let soma = 0;
      rows.forEach(r => {
        const q = Number(r.querySelector('.orc-it-qtd')?.value || 0);
        const u = Number(r.querySelector('.orc-it-unit')?.value || 0);
        const sub = q * u;
        soma += sub;
        const subEl = r.querySelector('.orc-item-sub');
        if (subEl) subEl.textContent = formatarMoedaBR(sub);
      });
      const desc = Number(document.getElementById('orc-desconto')?.value || 0);
      const total = Math.max(0, soma - desc);
      const prev = document.getElementById('orc-total-preview');
      if (prev) prev.textContent = formatarMoedaBR(total);
      return total;
    }

    function abrirModalFormOrcamento(orcId) {
      const form = document.getElementById('form-orcamento');
      if (!form) return;
      form.reset();
      popularSelectCRMOrcamento();
      document.getElementById('orc-items-editor').innerHTML = '';

      if (orcId) {
        const o = obterListaOrcamentos().find(item => item.id === orcId);
        if (o) {
          document.getElementById('orc-id').value = o.id;
          document.getElementById('modal-orc-titulo').textContent = `Editar Orçamento ${o.id}`;
          document.getElementById('orc-cliente').value = o.cliente || '';
          document.getElementById('orc-telefone').value = o.telefone || '';
          document.getElementById('orc-email').value = o.email || '';
          document.getElementById('orc-endereco').value = o.endereco || '';
          document.getElementById('orc-validade').value = o.validade || somarDiasISO(obterHojeISO(), 15);
          document.getElementById('orc-desconto').value = o.desconto || 0;
          document.getElementById('orc-pagamento').value = o.pagamento || '';
          document.getElementById('orc-garantia').value = o.garantia || '';
          document.getElementById('orc-obs').value = o.obs || '';
          (o.itens || []).forEach(it => adicionarItemOrcamento(it.desc, it.qtd, it.unit));
        }
      } else {
        document.getElementById('orc-id').value = '';
        document.getElementById('modal-orc-titulo').textContent = 'Criar Novo Orçamento em PDF';
        document.getElementById('orc-validade').value = somarDiasISO(obterHojeISO(), 15);
        adicionarItemOrcamento('Instalação / Serviço Técnico AMPLIX', 1, 0);
      }

      recalcularTotalOrcamento();
      abrirModal('modal-form-orcamento');
    }

    function salvarOrcamento(e, gerarPdfAgora = false) {
      if (e) e.preventDefault();
      const cliente = document.getElementById('orc-cliente').value.trim();
      const telefone = document.getElementById('orc-telefone').value.trim();
      if (!cliente || !telefone) {
        alert('Por favor, preencha o Nome e o WhatsApp do cliente.');
        return;
      }

      const itens = [];
      document.querySelectorAll('#orc-items-editor .orc-item-row').forEach(r => {
        const desc = r.querySelector('.orc-it-desc')?.value.trim();
        const qtd  = Number(r.querySelector('.orc-it-qtd')?.value || 1);
        const unit = Number(r.querySelector('.orc-it-unit')?.value || 0);
        if (desc) itens.push({ desc, qtd, unit });
      });

      if (itens.length === 0) {
        alert('Adicione pelo menos 1 item ao orçamento.');
        return;
      }

      const desconto = Number(document.getElementById('orc-desconto').value || 0);
      const total = Math.max(0, itens.reduce((s, it) => s + (it.qtd * it.unit), 0) - desconto);
      const idExistente = document.getElementById('orc-id').value.trim();
      const lista = obterListaOrcamentos();
      const hoje = obterHojeISO();
      let orcFinal = null;

      if (idExistente) {
        const idx = lista.findIndex(o => o.id === idExistente);
        if (idx !== -1) {
          lista[idx] = {
            ...lista[idx],
            cliente,
            telefone,
            email: document.getElementById('orc-email').value.trim(),
            endereco: document.getElementById('orc-endereco').value.trim(),
            validade: document.getElementById('orc-validade').value || somarDiasISO(hoje, 15),
            itens, desconto, total,
            pagamento: document.getElementById('orc-pagamento').value.trim(),
            garantia: document.getElementById('orc-garantia').value.trim(),
            obs: document.getElementById('orc-obs').value.trim()
          };
          orcFinal = lista[idx];
        }
      } else {
        const ano = new Date().getFullYear();
        const num = Math.floor(Math.random() * 899) + 100;
        orcFinal = {
          id: `ORC-${ano}-${num}`,
          cliente,
          telefone,
          email: document.getElementById('orc-email').value.trim(),
          endereco: document.getElementById('orc-endereco').value.trim(),
          dataEmissao: hoje,
          validade: document.getElementById('orc-validade').value || somarDiasISO(hoje, 15),
          status: 'aberto',
          itens, desconto, total,
          pagamento: document.getElementById('orc-pagamento').value.trim(),
          garantia: document.getElementById('orc-garantia').value.trim(),
          obs: document.getElementById('orc-obs').value.trim()
        };
        lista.unshift(orcFinal);
      }

      salvarListaOrcamentos(lista);

      // Atualiza ou cadastra cliente no CRM como "Em Orçamento"
      try {
        const crm = obterListaCRM();
        const telDig = telefone.replace(/\D/g, '');
        const idxCrm = crm.findIndex(c => (telDig && (c.telefone || '').replace(/\D/g, '') === telDig) || c.nome.toLowerCase() === cliente.toLowerCase());
        if (idxCrm !== -1) {
          if (crm[idxCrm].statusFunil === 'lead') crm[idxCrm].statusFunil = 'orcamento';
          crm[idxCrm].valorPotencial = formatarMoedaBR(total);
        } else {
          crm.unshift({
            id: 'CRM-ORC-' + Date.now(),
            nome: cliente,
            tipoPessoa: 'PF',
            telefone,
            email: orcFinal.email,
            endereco: orcFinal.endereco,
            statusFunil: 'orcamento',
            aparelhos: itens[0]?.desc || 'Orçamento AMPLIX',
            valorPotencial: formatarMoedaBR(total),
            origem: 'Orçamento ' + orcFinal.id,
            dataCadastro: hoje,
            obs: `Orçamento #${orcFinal.id} gerado no valor de ${formatarMoedaBR(total)}.`,
            osHistorico: [],
            pubCiclo: 30,
            pubProximaData: somarDiasISO(hoje, 30),
            pubUltimaData: '',
            pubHistorico: []
          });
        }
        salvarListaCRM(crm);
        atualizarBadgeCRM();
      } catch (err) {}

      fecharModal('modal-form-orcamento');
      renderizarModuloFinanceiro();
      if (orcFinal && typeof publicarOrcamentoNuvem === 'function') {
        publicarOrcamentoNuvem(orcFinal);
      }

      if (gerarPdfAgora && orcFinal) {
        imprimirOrcamentoPDF(orcFinal.id);
      }
      return orcFinal;
    }

    function salvarEEnviarPropostaOrcamento(e) {
      if (e) e.preventDefault();
      const enviarWa    = !!document.getElementById('orc-canal-wa')?.checked;
      const enviarEmail = !!document.getElementById('orc-canal-email')?.checked;

      if (!enviarWa && !enviarEmail) {
        alert('Selecione pelo menos uma opção de envio: WhatsApp, E-mail ou ambos.');
        return;
      }

      let emailDestino = (document.getElementById('orc-email')?.value || '').trim();
      if (enviarEmail && !emailDestino) {
        const digitado = prompt('Informe o E-mail do cliente para enviar a proposta:');
        if (!digitado || !digitado.includes('@')) {
          alert('Informe um e-mail válido ou desmarque a opção "Enviar por E-mail".');
          return;
        }
        emailDestino = digitado.trim();
        const emEl = document.getElementById('orc-email');
        if (emEl) emEl.value = emailDestino;
      }

      const orc = salvarOrcamento(null, false);
      if (!orc) return;

      const linkAprov = typeof gerarLinkAprovacaoOrcamento === 'function'
        ? gerarLinkAprovacaoOrcamento(orc)
        : 'https://www.grupoamplix.com.br/';
      const linkPdf = `${linkAprov}&pdf=1`;
      const itensTexto = (orc.itens || []).map((it, i) =>
        `${i + 1}. ${it.qtd}x ${it.desc} — ${formatarMoedaBR(Number(it.qtd) * Number(it.unit))}`
      ).join('\n');

      const corpoProposta =
        `Olá ${orc.cliente}!\n\n` +
        `Segue a Proposta Comercial da AMPLIX Climatização & Sistemas HVAC (${orc.id}):\n\n` +
        `${itensTexto}\n\n` +
        (Number(orc.desconto || 0) > 0 ? `Desconto: -${formatarMoedaBR(orc.desconto)}\n` : '') +
        `VALOR TOTAL: ${formatarMoedaBR(orc.total)}\n` +
        `Pagamento: ${orc.pagamento || 'Pix / Cartão'}\n` +
        `Garantia: ${orc.garantia || '90 dias com QR Code'}\n` +
        (orc.obs ? `Observações: ${orc.obs}\n` : '') +
        `\n📄 Ver / Baixar PDF do Orçamento:\n${linkPdf}\n\n` +
        `✍️ Aprovar e assinar em 1 clique pelo celular (Pix ou Cartão):\n${linkAprov}\n\n` +
        `Atenciosamente,\nAMPLIX Climatização & Sistemas HVAC\n📲 Canal Oficial: ${AMPLIX_WA_FORMATADO} • https://www.grupoamplix.com.br`;

      const waUrl = montarUrlWhatsAppPadrao(orc.telefone, corpoProposta);

      const assunto = `Proposta Comercial AMPLIX (${orc.id}) — ${formatarMoedaBR(orc.total)}`;
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailDestino)}&su=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpoProposta)}`;
      const mailtoUrl = `mailto:${encodeURIComponent(emailDestino)}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpoProposta)}`;

      const canaisUsados = [];
      let botoesHtml = '';

      if (enviarWa) {
        canaisUsados.push('WhatsApp');
        botoesHtml += `
          <div style="font-size:0.74rem;font-weight:700;color:#15803d;background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:7px 10px;text-align:center;">
            📲 Envio padronizado exclusivamente pelo WhatsApp Oficial AMPLIX: <strong>${AMPLIX_WA_FORMATADO}</strong>
          </div>
          <a href="${waUrl}" target="_blank" rel="noopener" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#25d366,#16a34a);text-decoration:none;font-size:0.92rem;padding:13px;">
            💬 Enviar no WhatsApp de ${escHtml(orc.cliente)} (${escHtml(orc.telefone)})
          </a>
        `;
      }

      if (enviarEmail) {
        canaisUsados.push('E-mail');
        botoesHtml += `
          <a href="${gmailUrl}" target="_blank" rel="noopener" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#0284c7,#2563eb);text-decoration:none;font-size:0.9rem;padding:12px;">
            ✉️ Enviar via Gmail para ${escHtml(emailDestino)}
          </a>
          <a href="${mailtoUrl}" class="crm-action-btn" style="display:flex;justify-content:center;width:100%;padding:10px;text-decoration:none;font-weight:700;">
            📧 Abrir App de E-mail do Dispositivo (Outlook / Mail)
          </a>
        `;
      }

      botoesHtml += `
        <button type="button" class="crm-action-btn" style="width:100%;justify-content:center;padding:10px;font-weight:700;background:#f0f9ff;border-color:#7dd3fc;color:#0369a1;" onclick="imprimirOrcamentoPDF('${escHtml(orc.id)}')">
          📄 Baixar / Salvar PDF do Orçamento (para anexar se desejar)
        </button>
        <button type="button" class="crm-action-btn" style="width:100%;justify-content:center;padding:10px;font-weight:700;" onclick="copiarTextoPropostaDisparo(this)">
          📋 Copiar Texto Completo + Links (PDF e Aprovação)
        </button>
      `;

      const tit = document.getElementById('disp-prop-titulo');
      const acoes = document.getElementById('disp-prop-acoes');
      const prev = document.getElementById('disp-prop-preview');
      if (tit) tit.textContent = `Proposta ${orc.id} — ${orc.cliente} (${formatarMoedaBR(orc.total)})`;
      if (acoes) acoes.innerHTML = botoesHtml;
      if (prev) prev.value = corpoProposta;

      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('PROPOSTA_ENVIADA', `${orc.id} (${orc.cliente}) via ${canaisUsados.join(' + ')}`);
      }

      setTimeout(() => abrirModal('modal-disparo-proposta'), 80);
    }

    function copiarTextoPropostaDisparo(btnEl) {
      const prev = document.getElementById('disp-prop-preview');
      if (!prev) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(prev.value).catch(() => {});
      } else {
        prev.select();
        document.execCommand('copy');
      }
      if (btnEl) {
        btnEl.textContent = '✅ Proposta Copiada!';
        setTimeout(() => { btnEl.textContent = '📋 Copiar Texto Completo + Link de Aprovação'; }, 2200);
      }
    }

    function imprimirOrcamentoPDF(orcIdOuObj, abrirNaMesmaAba = false) {
      const o = (orcIdOuObj && typeof orcIdOuObj === 'object')
        ? orcIdOuObj
        : obterListaOrcamentos().find(item => item.id === orcIdOuObj);
      if (!o) return;
      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;
      const faviconAbsUrl = new URL('imgamplix/favicon-amplix-192.png', window.location.href).href;
      const subtotalBruto = (o.itens || []).reduce((s, it) => s + (Number(it.qtd) * Number(it.unit)), 0);
      const dataEmissaoVal = o.dataEmissao || o.data || obterHojeISO();
      const linkAprovDireto = `https://www.grupoamplix.com.br/?orc=${encodeURIComponent(o.id)}`;

      const linhasTabela = (o.itens || []).map((it, i) => `
        <tr>
          <td style="text-align:center;color:#64748b;font-weight:700;">${String(i + 1).padStart(2, '0')}</td>
          <td><strong>${it.desc}</strong></td>
          <td style="text-align:center;">${it.qtd}</td>
          <td style="text-align:right;">${formatarMoedaBR(it.unit)}</td>
          <td style="text-align:right;font-weight:700;color:#0b1324;">${formatarMoedaBR(Number(it.qtd) * Number(it.unit))}</td>
        </tr>
      `).join('');

      const barraAcaoTop = abrirNaMesmaAba ? `
<div class="no-print" style="position:sticky;top:0;z-index:100;background:#0b1324;color:#fff;padding:10px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(0,0,0,0.2);">
  <button onclick="window.print()" style="background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff;border:none;border-radius:8px;padding:10px 18px;font-weight:800;font-size:13px;cursor:pointer;">📄 Salvar em PDF / Imprimir</button>
  <a href="${linkAprovDireto}" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;text-decoration:none;border-radius:8px;padding:10px 18px;font-weight:800;font-size:13px;">✍️ Aprovar e Assinar Online</a>
</div>` : '';

      const htmlPDF = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Orçamento AMPLIX — ${o.id}</title>
<link rel="icon" type="image/svg+xml" href="${faviconAbsUrl}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Orbitron:wght@700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',sans-serif;background:#fff;color:#0f172a;font-size:13px;line-height:1.5}
  .page{max-width:820px;margin:0 auto;padding:30px 36px}
  .hdr{display:flex;align-items:center;justify-content:space-between;padding-bottom:18px;border-bottom:3px solid #0284c7;margin-bottom:22px}
  .hdr-meta{text-align:right}
  .hdr-code{font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#0284c7}
  .hdr-sub{font-size:11px;color:#64748b;margin-top:2px}
  .banner{background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;padding:14px 20px;border-radius:10px;display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
  .banner h1{font-family:'Orbitron',sans-serif;font-size:16px;letter-spacing:0.06em;text-transform:uppercase}
  .banner span{font-size:11px;opacity:0.9}
  .cli-box{display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin-bottom:20px}
  .cli-item label{display:block;font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;letter-spacing:0.06em}
  .cli-item div{font-size:12.5px;font-weight:600;color:#0b1324}
  table{width:100%;border-collapse:collapse;margin-bottom:16px}
  th{background:#0b1324;color:#fff;font-size:10.5px;text-transform:uppercase;letter-spacing:0.06em;padding:10px 10px;text-align:left}
  td{padding:10px 10px;border-bottom:1px solid #e2e8f0;font-size:12.5px}
  .totais{margin-left:auto;width:300px;background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:8px;padding:12px 16px;margin-bottom:20px}
  .tot-row{display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px;color:#334155}
  .tot-final{display:flex;justify-content:space-between;font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#0284c7;border-top:1.5px solid #bae6fd;padding-top:8px;margin-top:6px}
  .cond-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}
  .cond-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px}
  .cond-box h4{font-size:10.5px;text-transform:uppercase;color:#0284c7;letter-spacing:0.08em;margin-bottom:4px}
  .cond-box p{font-size:12px;color:#334155}
  .sigs{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:36px;text-align:center}
  .sig-line{border-top:1.5px solid #0b1324;padding-top:6px;font-size:11px;font-weight:700;color:#0b1324}
  .sig-sub{font-size:10px;color:#64748b}
  .ftr{margin-top:24px;padding-top:12px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#64748b}
  @media print{.no-print{display:none!important}body{background:#fff}.page{padding:14px 20px}-webkit-print-color-adjust:exact;print-color-adjust:exact}
</style>
</head>
<body>
${barraAcaoTop}
<div class="page">
  <div class="hdr">
    <div>
      <img src="${logoAbsUrl}" alt="AMPLIX" style="height:48px;width:auto;display:block;margin-bottom:4px;" />
      ${(() => {
        const uPdf = (o && o.unidadePerfil) || (typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX Climatização', razaoSocial: 'Rhaony Moura Ferraz', cnpj: '26.265.129/0001-15', endereco: 'São João da Boa Vista - SP', whatsappAtendimento: '(11) 99869-5746', emailAtendimento: 'contato@grupoamplix.com.br' });
        const subLinha = [uPdf.nome, uPdf.cnpj ? 'CNPJ ' + uPdf.cnpj : '', uPdf.endereco].filter(Boolean).join(' • ');
        return `<div style="font-size:10.5px;color:#64748b;letter-spacing:0.06em;text-transform:uppercase;font-weight:700;">${escHtml(subLinha || 'Especialistas em Climatização & HVAC')}</div>`;
      })()}
    </div>
    <div class="hdr-meta">
      <div class="hdr-code">${o.id}</div>
      <div class="hdr-sub">Emissão: <strong>${formatarDataBR(dataEmissaoVal)}</strong></div>
      <div class="hdr-sub">Validade: <strong>${formatarDataBR(o.validade)}</strong></div>
    </div>
  </div>

  <div class="banner">
    <div>
      <h1>Proposta Comercial / Orçamento</h1>
      <span>Atendimento Residencial, Comercial e Corporativo</span>
    </div>
    <div style="text-align:right;font-family:'Orbitron',sans-serif;font-size:18px;font-weight:900;">${formatarMoedaBR(o.total)}</div>
  </div>

  <div class="cli-box">
    <div class="cli-item"><label>Cliente</label><div>${o.cliente}</div></div>
    <div class="cli-item"><label>WhatsApp / Telefone</label><div>${o.telefone || '—'}</div></div>
    <div class="cli-item"><label>E-mail</label><div>${o.email || '—'}</div></div>
    <div class="cli-item"><label>Endereço</label><div>${o.endereco || '—'}</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:45px;text-align:center;">Item</th>
        <th>Descrição do Serviço / Material</th>
        <th style="width:65px;text-align:center;">Qtd</th>
        <th style="width:115px;text-align:right;">Valor Unit.</th>
        <th style="width:120px;text-align:right;">Subtotal</th>
      </tr>
    </thead>
    <tbody>${linhasTabela}</tbody>
  </table>

  <div class="totais">
    <div class="tot-row"><span>Subtotal:</span><strong>${formatarMoedaBR(subtotalBruto)}</strong></div>
    ${Number(o.desconto || 0) > 0 ? `<div class="tot-row" style="color:#15803d;"><span>Desconto Especial:</span><strong>- ${formatarMoedaBR(o.desconto)}</strong></div>` : ''}
    <div class="tot-final"><span>TOTAL:</span><span>${formatarMoedaBR(o.total)}</span></div>
  </div>

  <div class="cond-grid">
    <div class="cond-box">
      <h4>💳 Condições de Pagamento</h4>
      <p>${o.pagamento || 'A combinar'}</p>
    </div>
    <div class="cond-box">
      <h4>🛡️ Garantia Técnica AMPLIX</h4>
      <p>${o.garantia || '90 dias de garantia técnica formal com QR Code'}</p>
    </div>
  </div>
  ${o.obs ? `<div class="cond-box" style="margin-bottom:14px;"><h4>📝 Observações</h4><p>${o.obs}</p></div>` : ''}

  <div class="sigs">
    <div>
      <div class="sig-line">AMPLIX CLIMATIZAÇÃO</div>
      <div class="sig-sub">Rhaony • Gerência Técnica & Comercial</div>
    </div>
    <div>
      <div class="sig-line">${o.cliente}</div>
      <div class="sig-sub">Aprovação do Cliente • Data: ____/____/______</div>
    </div>
  </div>

  <div class="ftr">
    <img src="${logoAbsUrl}" alt="AMPLIX" style="height:22px;width:auto;" />
    ${(() => {
      const uPdf = (o && o.unidadePerfil) || (typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { emailAtendimento: 'contato@grupoamplix.com.br', whatsappAtendimento: '(11) 99869-5746', cidade: 'São João da Boa Vista - SP', cnpj: '26.265.129/0001-15' });
      const rodape = [uPdf.emailAtendimento, uPdf.whatsappAtendimento, uPdf.cidade || uPdf.endereco, uPdf.cnpj ? 'CNPJ ' + uPdf.cnpj : ''].filter(Boolean).join(' • ');
      return `<div>${escHtml(rodape)}</div>`;
    })()}
  </div>
</div>
${abrirNaMesmaAba ? '' : '<script>window.onload = function(){ setTimeout(() => window.print(), 450); };<\\/script>'}
</body>
</html>`;

      if (abrirNaMesmaAba) {
        document.open();
        document.write(htmlPDF);
        document.close();
        return;
      }

      const win = window.open('', '_blank', 'width=920,height=780');
      if (!win) {
        alert('Permita pop-ups no navegador para gerar o PDF do orçamento.');
        return;
      }
      win.document.open();
      win.document.write(htmlPDF);
      win.document.close();
    }

    function enviarOrcamentoWhatsApp(orcId) {
      const o = obterListaOrcamentos().find(item => item.id === orcId);
      if (!o) return;
      const linkAprov = typeof gerarLinkAprovacaoOrcamento === 'function'
        ? gerarLinkAprovacaoOrcamento(o)
        : `https://www.grupoamplix.com.br/?orc=${encodeURIComponent(o.id)}`;
      const linkPdf = `${linkAprov}&pdf=1`;
      const itensTxt = (o.itens || []).map(it => `• ${it.qtd}x ${it.desc} — ${formatarMoedaBR(it.qtd * it.unit)}`).join('\n');
      const msg = `Olá *${o.cliente}*! ❄️\nSegue o seu orçamento *AMPLIX Climatização* (${o.id}):\n\n${itensTxt}\n${Number(o.desconto || 0) > 0 ? `\n🎁 Desconto especial: - ${formatarMoedaBR(o.desconto)}` : ''}\n\n💰 *Valor Total: ${formatarMoedaBR(o.total)}*\n💳 Pagamento: ${o.pagamento || 'A combinar'}\n🛡️ Garantia: ${o.garantia || '90 dias com QR Code'}\n📅 Validade: até ${formatarDataBR(o.validade)}\n\n📄 *Ver / Baixar PDF do Orçamento:*\n${linkPdf}\n\n✍️ *Aprovar e Assinar em 1 Clique (Pix ou Cartão):*\n${linkAprov}\n\nSe aprovar, já agendamos nossa equipe técnica!`;
      abrirWhatsAppOficialCliente(o.telefone, msg, `Orçamento ${o.id}`);
    }

    function aprovarOrcamentoEVirarOS(orcId) {
      const lista = obterListaOrcamentos();
      const idx = lista.findIndex(o => o.id === orcId);
      if (idx === -1) return;
      const o = lista[idx];

      lista[idx].status = 'aprovado';
      salvarListaOrcamentos(lista);

      // Lança automaticamente como "A Receber" no Financeiro
      const fins = obterListaFinanceiro();
      const jaLancado = fins.some(f => f.refOrcId === o.id);
      if (!jaLancado) {
        fins.unshift({
          id: 'FIN-' + Date.now(),
          refOrcId: o.id,
          tipo: 'receita',
          status: 'pendente',
          desc: `Orçamento Aprovado ${o.id} — ${o.itens?.[0]?.desc || 'Serviço AMPLIX'}`,
          cliente: o.cliente,
          valor: o.total,
          forma: 'Pix',
          data: obterHojeISO()
        });
        salvarListaFinanceiro(fins);
      }

      // Pré-preenche formulário de Nova O.S. e abre a aba
      document.getElementById('cad-cliente').value = o.cliente || '';
      document.getElementById('cad-telefone').value = o.telefone || '';
      document.getElementById('cad-email').value = o.email || '';
      document.getElementById('cad-endereco').value = o.endereco || '';
      const resumoItens = (o.itens || []).map(it => `${it.qtd}x ${it.desc}`).join('; ');
      document.getElementById('cad-desc').value = `Orçamento ${o.id} APROVADO (${formatarMoedaBR(o.total)}). Serviços: ${resumoItens}.${o.obs ? ` | Obs. do Orçamento: ${o.obs}` : ''}`;

      renderizarModuloFinanceiro();
      trocarAbaPortal('nova-os');
      setTimeout(() => {
        const serv = document.getElementById('cad-tipo-serv');
        if (serv) serv.focus();
      }, 150);
    }

    function excluirOrcamento(orcId) {
      if (!confirm(`Deseja excluir o orçamento ${orcId}?`)) return;
      const nova = obterListaOrcamentos().filter(o => o.id !== orcId);
      salvarListaOrcamentos(nova);
      renderizarModuloFinanceiro();
    }

    function abrirModalFormFinanceiro() {
      const form = document.getElementById('form-financeiro');
      if (form) form.reset();
      document.getElementById('fin-data').value = obterHojeISO();
      abrirModal('modal-form-financeiro');
    }

    function salvarLancamentoFinanceiro(e) {
      e.preventDefault();
      const desc = document.getElementById('fin-desc').value.trim();
      const valor = Number(document.getElementById('fin-valor').value || 0);
      if (!desc || valor <= 0) {
        alert('Informe uma descrição e um valor maior que zero.');
        return;
      }
      const lista = obterListaFinanceiro();
      lista.unshift({
        id: 'FIN-' + Date.now(),
        tipo: document.getElementById('fin-tipo').value,
        status: document.getElementById('fin-status').value,
        desc,
        cliente: document.getElementById('fin-cliente').value.trim() || '—',
        valor,
        forma: document.getElementById('fin-forma').value,
        data: document.getElementById('fin-data').value || obterHojeISO()
      });
      salvarListaFinanceiro(lista);
      fecharModal('modal-form-financeiro');
      renderizarModuloFinanceiro();
    }

    function alternarStatusPagamentoFin(finId) {
      const lista = obterListaFinanceiro();
      const idx = lista.findIndex(f => f.id === finId);
      if (idx === -1) return;
      lista[idx].status = (lista[idx].status === 'pago') ? 'pendente' : 'pago';
      salvarListaFinanceiro(lista);
      renderizarModuloFinanceiro();
    }

    function excluirLancamentoFin(finId) {
      if (!confirm('Deseja remover este lançamento financeiro?')) return;
      const nova = obterListaFinanceiro().filter(f => f.id !== finId);
      salvarListaFinanceiro(nova);
      renderizarModuloFinanceiro();
    }

    /* ================= RECIBO OFICIAL DE PAGAMENTO EM PDF & WHATSAPP ================= */
    function valorPorExtensoBR(valor) {
      const n = Number(valor || 0);
      if (isNaN(n) || n <= 0) return 'zero reais';
      const un = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
      const dz = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
      const ct = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

      const grupo = (num) => {
        if (num === 0) return '';
        if (num === 100) return 'cem';
        const c = Math.floor(num / 100);
        const r = num % 100;
        const p = [];
        if (c > 0) p.push(ct[c]);
        if (r > 0) {
          if (r < 20) p.push(un[r]);
          else {
            const d = Math.floor(r / 10);
            const u = r % 10;
            p.push(u > 0 ? `${dz[d]} e ${un[u]}` : dz[d]);
          }
        }
        return p.join(' e ');
      };

      const inteiro = Math.floor(n);
      const centavos = Math.round((n - inteiro) * 100);
      const partes = [];

      if (inteiro > 0) {
        const milhar = Math.floor(inteiro / 1000);
        const resto  = inteiro % 1000;
        const txtInt = [];
        if (milhar > 0) txtInt.push(milhar === 1 ? 'um mil' : `${grupo(milhar)} mil`);
        if (resto > 0) txtInt.push(grupo(resto));
        const sep = (milhar > 0 && resto > 0 && (resto < 100 || resto % 100 === 0)) ? ' e ' : ', ';
        partes.push(`${txtInt.join(sep)} ${inteiro === 1 ? 'real' : 'reais'}`);
      }
      if (centavos > 0) {
        partes.push(`${grupo(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}`);
      }
      return partes.join(' e ');
    }

    function imprimirReciboPagamentoPDF(finId) {
      const f = obterListaFinanceiro().find(item => item.id === finId);
      if (!f) return;

      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;
      const faviconAbsUrl = new URL('imgamplix/favicon-amplix-192.png', window.location.href).href;
      const numRecibo = `REC-${new Date().getFullYear()}-${String(f.id).replace(/\D/g, '').slice(-4) || '001'}`;
      const extenso = valorPorExtensoBR(f.valor);
      const pago = f.status === 'pago';

      // Tenta localizar CPF/endereço do cliente no CRM para enriquecer o recibo
      const cliCRM = obterListaCRM().find(c => c.nome && f.cliente && c.nome.toLowerCase() === f.cliente.toLowerCase());
      const telCli = cliCRM?.telefone || '—';
      const endCli = cliCRM?.endereco || '—';

      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Recibo de Pagamento AMPLIX — ${numRecibo}</title>
<link rel="icon" type="image/svg+xml" href="${faviconAbsUrl}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Orbitron:wght@700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',sans-serif;background:#f1f5f9;color:#0f172a;font-size:13px;line-height:1.55;padding:24px}
  .recibo{max-width:780px;margin:0 auto;background:#fff;border:2px solid #0284c7;border-radius:14px;padding:30px 34px;box-shadow:0 16px 40px rgba(15,23,42,0.12)}
  .hdr{display:flex;align-items:center;justify-content:space-between;padding-bottom:16px;border-bottom:2.5px solid #0284c7;margin-bottom:20px}
  .rec-code{font-family:'Orbitron',sans-serif;font-size:15px;font-weight:900;color:#0284c7;text-align:right}
  .rec-sub{font-size:11px;color:#64748b;text-align:right;margin-top:2px}
  .banner{background:${pago ? 'linear-gradient(135deg,#059669,#10b981)' : 'linear-gradient(135deg,#d97706,#f59e0b)'};color:#fff;padding:14px 20px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;margin-bottom:22px}
  .banner h1{font-family:'Orbitron',sans-serif;font-size:16px;letter-spacing:0.06em;text-transform:uppercase}
  .banner .val{font-family:'Orbitron',sans-serif;font-size:21px;font-weight:900}
  .decl{background:#f8fafc;border:1.5px solid #e2e8f0;border-left:5px solid #0284c7;border-radius:10px;padding:18px 20px;font-size:14px;color:#1e293b;margin-bottom:20px;line-height:1.7}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:22px}
  .box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 14px}
  .box label{display:block;font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748b;letter-spacing:0.06em}
  .box div{font-size:12.5px;font-weight:700;color:#0b1324;margin-top:2px}
  .sig-wrap{display:flex;justify-content:space-between;align-items:flex-end;margin-top:34px;padding-top:16px;border-top:1px dashed #cbd5e1}
  .sig-col{width:280px;text-align:center}
  .sig-line{border-top:1.5px solid #0b1324;padding-top:6px;font-size:11.5px;font-weight:800;color:#0b1324}
  .sig-sub{font-size:10px;color:#64748b}
  .ftr{margin-top:22px;padding-top:12px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#64748b}
  @media print{body{background:#fff;padding:0}.recibo{box-shadow:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>
</head>
<body>
<div class="recibo">
  <div class="hdr">
    <div>
      <img src="${logoAbsUrl}" alt="AMPLIX" style="height:46px;width:auto;display:block;margin-bottom:4px;" />
      <div style="font-size:10px;color:#64748b;letter-spacing:0.1em;text-transform:uppercase;">Especialistas em Climatização & HVAC</div>
    </div>
    <div>
      <div class="rec-code">${numRecibo}</div>
      <div class="rec-sub">Data: <strong>${formatarDataBR(f.data)}</strong></div>
      <div class="rec-sub">Status: <strong style="color:${pago ? '#15803d' : '#b45309'};">${pago ? '✓ QUITADO' : '⏳ PENDENTE'}</strong></div>
    </div>
  </div>

  <div class="banner">
    <div>
      <h1>${pago ? '✓ Recibo de Pagamento' : '⏳ Comprovante de Lançamento'}</h1>
      <span style="font-size:11px;opacity:0.92;">Documento oficial emitido pelo sistema AMPLIX</span>
    </div>
    <div class="val">${formatarMoedaBR(f.valor)}</div>
  </div>

  <div class="decl">
    ${pago ? 'Recebemos de' : 'Lançamento referente a'} <strong>${f.cliente || 'Cliente AMPLIX'}</strong>, a importância de
    <strong>${formatarMoedaBR(f.valor)}</strong> (<em>${extenso}</em>), referente a:
    <strong>${f.desc}</strong>, com pagamento via <strong>${f.forma}</strong> na data de <strong>${formatarDataBR(f.data)}</strong>.
    ${pago ? '<br><br>Para maior clareza, firmamos o presente recibo dando plena e geral quitação pelo valor acima discriminado.' : ''}
  </div>

  <div class="grid">
    <div class="box"><label>Pagador / Cliente</label><div>${f.cliente || '—'}</div></div>
    <div class="box"><label>Forma de Pagamento</label><div>${f.forma}</div></div>
    <div class="box"><label>Telefone do Cliente</label><div>${telCli}</div></div>
    <div class="box"><label>Endereço</label><div>${endCli}</div></div>
  </div>

  <div class="sig-wrap">
    ${(() => {
      const uPdf = typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX CLIMATIZAÇÃO', cidade: 'São João da Boa Vista - SP', responsavel: 'Rhaony', cnpj: '26.265.129/0001-15', whatsappAtendimento: '(11) 99869-5746', emailAtendimento: 'contato@grupoamplix.com.br' };
      const rodapeRec = [uPdf.emailAtendimento, uPdf.whatsappAtendimento, uPdf.nome, uPdf.cnpj ? 'CNPJ ' + uPdf.cnpj : ''].filter(Boolean).join(' • ');
      return `
    <div style="font-size:11px;color:#64748b;">
      ${escHtml(uPdf.cidade || 'São João da Boa Vista - SP')}, ${formatarDataBR(f.data)}<br>
      Autenticação digital: <strong>${f.id}</strong>
    </div>
    <div class="sig-col">
      <div class="sig-line">${escHtml(uPdf.nome || 'AMPLIX CLIMATIZAÇÃO')}</div>
      <div class="sig-sub">${escHtml(uPdf.responsavel || 'Responsável Financeiro')} • Gerência / Financeiro</div>
    </div>
  </div>

  <div class="ftr">
    <img src="${logoAbsUrl}" alt="AMPLIX" style="height:20px;width:auto;" />
    <div>${escHtml(rodapeRec)}</div>
  </div>`;
    })()}
</div>
<script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;
      const win = window.open('', '_blank', 'width=880,height=720');
      if (!win) { alert('Permita pop-ups para gerar o PDF do recibo.'); return; }
      win.document.open(); win.document.write(html); win.document.close();
    }

    function enviarReciboWhatsApp(finId) {
      const f = obterListaFinanceiro().find(item => item.id === finId);
      if (!f) return;
      const numRecibo = `REC-${new Date().getFullYear()}-${String(f.id).replace(/\D/g, '').slice(-4) || '001'}`;
      const cliCRM = obterListaCRM().find(c => c.nome && f.cliente && c.nome.toLowerCase() === f.cliente.toLowerCase());
      const tel = (cliCRM?.telefone || '').replace(/\D/g, '');
      const msg = `🧾 *RECIBO DE PAGAMENTO — AMPLIX CLIMATIZAÇÃO*\n\n• Nº Recibo: *${numRecibo}*\n• Cliente: *${f.cliente || '—'}*\n• Referente a: *${f.desc}*\n• Valor: *${formatarMoedaBR(f.valor)}* (${valorPorExtensoBR(f.valor)})\n• Forma de Pagamento: *${f.forma}*\n• Data: *${formatarDataBR(f.data)}*\n• Status: *${f.status === 'pago' ? '✅ QUITADO' : '⏳ PENDENTE'}*\n\nObrigado pela confiança na *AMPLIX*! ❄️`;
      abrirWhatsAppOficialCliente(tel, msg, `Recibo ${numRecibo}`);
    }

    /* ================= FECHAMENTO MENSAL EXECUTIVO EM PDF (DIRETORIA & CONTADOR) ================= */
    function gerarFechamentoMensalPDF() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 O Fechamento Mensal em PDF é exclusivo da Gerência.');
        return;
      }

      const mesInp = document.getElementById('fechamento-mes-ref');
      const mesPadrao = obterHojeISO().slice(0, 7);
      if (mesInp && !mesInp.value) mesInp.value = mesPadrao;
      const mesRef = (mesInp && mesInp.value) ? mesInp.value : mesPadrao; // YYYY-MM
      const [anoNum, mesNum] = mesRef.split('-').map(Number);
      const nomesMeses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
      const tituloMes = `${nomesMeses[(mesNum || 1) - 1] || mesRef} / ${anoNum || ''}`;
      const emitidoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

      // 1. Financeiro do Mês
      const finMes = obterListaFinanceiro().filter(f => String(f.data || '').startsWith(mesRef));
      const recPagasArr = finMes.filter(f => f.tipo === 'receita' && f.status === 'pago');
      const recPendArr  = finMes.filter(f => f.tipo === 'receita' && f.status !== 'pago');
      const despArr     = finMes.filter(f => f.tipo === 'despesa');

      const totalRecebido = recPagasArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalPendente = recPendArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalDespesas = despArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const lucroLiquido  = totalRecebido - totalDespesas;
      const margemPct     = totalRecebido > 0 ? ((lucroLiquido / totalRecebido) * 100).toFixed(1) : '0.0';

      let totPix = 0, totMP = 0, totOutros = 0;
      recPagasArr.forEach(f => {
        const fm = String(f.forma || '').toLowerCase();
        const v = Number(f.valor || 0);
        if (fm.includes('pix')) totPix += v;
        else if (fm.includes('mercado') || fm.includes('cart')) totMP += v;
        else totOutros += v;
      });

      // 2. O.S., Produtividade por Técnico e Controle Fiscal (NF) do Mês
      const todasOS = obterListaOS();
      const osMes = todasOS.filter(o =>
        String(o.dataAgendada || '').startsWith(mesRef) ||
        String(o.checkoutISO || '').startsWith(mesRef) ||
        String(o.dataFinalizacao || '').startsWith(mesRef) ||
        String(o.dataCriacao || '').startsWith(mesRef)
      );
      const osNF = osMes.filter(o => o.emitirNF === true || o.emitirNF === 'sim');
      const nfEmitidas = osNF.filter(o => Boolean(o.nfArquivoNome || o.nfAnexoData || o.nfAnexoUrl)).length;
      const nfPendentes = osNF.length - nfEmitidas;

      const prodTec = {};
      osMes.forEach(o => {
        const t = o.tecnicoNome || o.tecnico || 'Não atribuído';
        if (!prodTec[t]) prodTec[t] = { finalizadas: 0, andamento: 0, abertas: 0, total: 0 };
        prodTec[t].total++;
        if (o.status === 'finalizado') prodTec[t].finalizadas++;
        else if (o.status === 'andamento') prodTec[t].andamento++;
        else prodTec[t].abertas++;
      });

      const linhasFinHtml = finMes.length > 0
        ? finMes.map(f => `
          <tr>
            <td>${escHtml(formatarDataBR(f.data || ''))}</td>
            <td><strong>${escHtml(f.cliente || '—')}</strong><br><span style="color:#64748b;font-size:10.5px;">${escHtml(f.desc || '')}</span></td>
            <td>${f.tipo === 'despesa' ? '<span style="color:#b91c1c;font-weight:700;">Despesa</span>' : '<span style="color:#15803d;font-weight:700;">Receita</span>'}</td>
            <td>${escHtml(f.forma || '—')}</td>
            <td>${f.status === 'pago' ? '✅ Pago' : '⏳ Pendente'}</td>
            <td style="text-align:right;font-weight:800;color:${f.tipo === 'despesa' ? '#b91c1c' : '#0f172a'};">${f.tipo === 'despesa' ? '- ' : ''}${formatarMoedaBR(f.valor)}</td>
          </tr>
        `).join('')
        : `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:16px;">Nenhum lançamento financeiro registrado em ${escHtml(tituloMes)}.</td></tr>`;

      const linhasNFHtml = osNF.length > 0
        ? osNF.map(o => {
            const cli = typeof buscarClienteCRMPorOS === 'function' ? buscarClienteCRMPorOS(o) : null;
            const doc = (cli && (cli.cpfCnpj || cli.cpf)) || (o.cpf && o.cpf !== '—' ? o.cpf : '—');
            const anexada = Boolean(o.nfArquivoNome || o.nfAnexoData || o.nfAnexoUrl);
            return `
              <tr>
                <td><strong>${escHtml(o.id)}</strong></td>
                <td>${escHtml(o.cliente || '—')}</td>
                <td>${escHtml(doc)}</td>
                <td>${escHtml(o.dataAgendada ? formatarDataBR(o.dataAgendada) : '—')}</td>
                <td>${anexada ? '<span style="color:#15803d;font-weight:700;">✅ NF Anexada</span>' : '<span style="color:#b45309;font-weight:700;">⏳ Pendente</span>'}</td>
              </tr>
            `;
          }).join('')
        : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:14px;">Nenhuma O.S. marcada para emissão de NF em ${escHtml(tituloMes)}.</td></tr>`;

      const linhasTecHtml = Object.keys(prodTec).length > 0
        ? Object.entries(prodTec).sort((a, b) => b[1].total - a[1].total).map(([nome, st]) => `
          <tr>
            <td><strong>${escHtml(nome)}</strong></td>
            <td style="text-align:center;color:#15803d;font-weight:700;">${st.finalizadas}</td>
            <td style="text-align:center;color:#0369a1;font-weight:700;">${st.andamento}</td>
            <td style="text-align:center;color:#b45309;font-weight:700;">${st.abertas}</td>
            <td style="text-align:center;font-weight:800;">${st.total}</td>
          </tr>
        `).join('')
        : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:14px;">Nenhuma O.S. registrada em ${escHtml(tituloMes)}.</td></tr>`;

      const uPdfFech = typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX', razaoSocial: 'Rhaony Moura Ferraz', cnpj: '26.265.129/0001-15', endereco: 'São João da Boa Vista - SP', whatsappAtendimento: '(11) 99869-5746', emailAtendimento: 'contato@grupoamplix.com.br' };
      const msgContador = encodeURIComponent(
        `📊 *FECHAMENTO MENSAL ${uPdfFech.nome} — ${tituloMes}*\n` +
        `• Razão Social: ${uPdfFech.razaoSocial}${uPdfFech.cnpj ? ' (CNPJ ' + uPdfFech.cnpj + ')' : ''}\n\n` +
        `💰 *Resumo Financeiro:*\n` +
        `- Receita Recebida: *${formatarMoedaBR(totalRecebido)}* (Pix: ${formatarMoedaBR(totPix)} | Cartão/MP: ${formatarMoedaBR(totMP)} | Outros: ${formatarMoedaBR(totOutros)})\n` +
        `- A Receber (Pendente): *${formatarMoedaBR(totalPendente)}*\n` +
        `- Despesas: *${formatarMoedaBR(totalDespesas)}*\n` +
        `- Lucro Líquido: *${formatarMoedaBR(lucroLiquido)}* (Margem ${margemPct}%)\n\n` +
        `🧾 *Notas Fiscais:* ${osNF.length} solicitada(s) (${nfEmitidas} anexada(s), ${nfPendentes} pendente(s))\n` +
        `📋 *Ordens de Serviço no Mês:* ${osMes.length} total\n\n` +
        `Segue o PDF completo em anexo!`
      );
      const waContadorUrl = `https://wa.me/5511994500277?text=${msgContador}`;
      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;

      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>Fechamento Mensal AMPLIX — ${escHtml(tituloMes)}</title>
<style>
  * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
  body { margin: 0; padding: 20px; background: #f1f5f9; color: #0f172a; }
  .toolbar { max-width: 860px; margin: 0 auto 14px; display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap; }
  .tb-btn { padding: 10px 16px; border-radius: 9px; border: none; font-weight: 800; font-size: 13px; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }
  .tb-print { background: #0284c7; color: #fff; }
  .tb-wa { background: #16a34a; color: #fff; }
  .page { max-width: 860px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 28px 32px; box-shadow: 0 10px 30px rgba(15,23,42,0.1); }
  .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0b1324; padding-bottom: 14px; margin-bottom: 18px; gap: 12px; }
  .hdr-title { font-size: 20px; font-weight: 900; color: #0b1324; margin: 0; }
  .hdr-sub { font-size: 11.5px; color: #475569; margin-top: 3px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 11px 12px; background: #f8fafc; }
  .kpi-lbl { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #475569; letter-spacing: 0.04em; }
  .kpi-val { font-size: 17px; font-weight: 900; margin-top: 4px; color: #0f172a; }
  .kpi-sub { font-size: 10px; color: #64748b; margin-top: 3px; }
  h2 { font-size: 13px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.05em; color: #0369a1; border-left: 4px solid #0284c7; padding-left: 8px; margin: 20px 0 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #0f172a; color: #fff; text-align: left; padding: 8px 9px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
  td { padding: 7px 9px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  tr:nth-child(even) td { background: #f8fafc; }
  .ftr { margin-top: 24px; padding-top: 12px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 10.5px; color: #64748b; }
  @media print {
    body { background: #fff; padding: 0; }
    .toolbar { display: none !important; }
    .page { box-shadow: none; padding: 10px 14px; max-width: 100%; border-radius: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <a href="${waContadorUrl}" target="_blank" rel="noopener" class="tb-btn tb-wa">📲 Enviar Resumo p/ Contador (+55 11 99450-0277)</a>
    <button type="button" class="tb-btn tb-print" onclick="window.print()">🖨️ Salvar em PDF / Imprimir</button>
  </div>
  <div class="page">
    <div class="hdr">
      <div>
        <img src="${logoAbsUrl}" alt="AMPLIX" style="height:36px;width:auto;margin-bottom:4px;" />
        <div class="hdr-sub"><strong>${escHtml(uPdfFech.razaoSocial)}</strong>${uPdfFech.cnpj ? ' • CNPJ: ' + escHtml(uPdfFech.cnpj) : ''}${uPdfFech.endereco ? ' • ' + escHtml(uPdfFech.endereco) : ''}</div>
      </div>
      <div style="text-align:right;">
        <div class="hdr-title">FECHAMENTO MENSAL</div>
        <div style="font-size:13px;font-weight:800;color:#0284c7;">${escHtml(tituloMes)}</div>
        <div class="hdr-sub">Emitido em ${escHtml(emitidoEm)}</div>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi" style="border-color:#86efac;background:#f0fdf4;">
        <div class="kpi-lbl" style="color:#15803d;">Receita Recebida</div>
        <div class="kpi-val" style="color:#15803d;">${formatarMoedaBR(totalRecebido)}</div>
        <div class="kpi-sub">Pix: ${formatarMoedaBR(totPix)} • MP/Cartão: ${formatarMoedaBR(totMP)}</div>
      </div>
      <div class="kpi" style="border-color:#fde68a;background:#fffbeb;">
        <div class="kpi-lbl" style="color:#b45309;">A Receber (Mês)</div>
        <div class="kpi-val" style="color:#b45309;">${formatarMoedaBR(totalPendente)}</div>
        <div class="kpi-sub">${recPendArr.length} lançamento(s) pendente(s)</div>
      </div>
      <div class="kpi" style="border-color:#fecaca;background:#fef2f2;">
        <div class="kpi-lbl" style="color:#b91c1c;">Despesas do Mês</div>
        <div class="kpi-val" style="color:#b91c1c;">${formatarMoedaBR(totalDespesas)}</div>
        <div class="kpi-sub">${despArr.length} lançamento(s)</div>
      </div>
      <div class="kpi" style="border-color:#7dd3fc;background:#f0f9ff;">
        <div class="kpi-lbl" style="color:#0369a1;">Lucro Líquido</div>
        <div class="kpi-val" style="color:${lucroLiquido >= 0 ? '#0369a1' : '#b91c1c'};">${formatarMoedaBR(lucroLiquido)}</div>
        <div class="kpi-sub">Margem líquida: ${margemPct}%</div>
      </div>
    </div>

    <h2>1. Extrato Financeiro Detalhado (${finMes.length} lançamento(s))</h2>
    <table>
      <thead>
        <tr><th>Data</th><th>Cliente / Descrição</th><th>Tipo</th><th>Forma</th><th>Status</th><th style="text-align:right;">Valor</th></tr>
      </thead>
      <tbody>${linhasFinHtml}</tbody>
    </table>

    <h2>2. Controle Fiscal — Notas Fiscais do Mês (${nfEmitidas} anexada(s) • ${nfPendentes} pendente(s))</h2>
    <table>
      <thead>
        <tr><th>O.S.</th><th>Cliente</th><th>CPF / CNPJ</th><th>Data</th><th>Situação NF</th></tr>
      </thead>
      <tbody>${linhasNFHtml}</tbody>
    </table>

    <h2>3. Produtividade da Equipe Técnica (${osMes.length} O.S. no mês)</h2>
    <table>
      <thead>
        <tr><th>Técnico</th><th style="text-align:center;">Finalizadas</th><th style="text-align:center;">Em Andamento</th><th style="text-align:center;">Abertas</th><th style="text-align:center;">Total</th></tr>
      </thead>
      <tbody>${linhasTecHtml}</tbody>
    </table>

    <div class="ftr">
      <div>${escHtml(uPdfFech.nome)} • Documento Gerencial / Contábil</div>
      <div>${escHtml([uPdfFech.emailAtendimento, uPdfFech.whatsappAtendimento ? 'WhatsApp ' + uPdfFech.whatsappAtendimento : ''].filter(Boolean).join(' • '))}</div>
    </div>
  </div>
</body>
</html>`;

      const win = window.open('', '_blank', 'width=940,height=780');
      if (!win) {
        alert('⚠️ Permita pop-ups no navegador para abrir o PDF do Fechamento Mensal.');
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('FECHAMENTO_MENSAL_PDF', `Relatório gerado: ${tituloMes}`);
      }
    }

    /* ================= GRÁFICOS & INTELIGÊNCIA FINANCEIRA (BI EXECUTIVO SVG) ================= */
    let finBiMesesPeriodo = 6;

    function mudarPeriodoGraficosFin(meses, btnEl) {
      finBiMesesPeriodo = meses;
      document.querySelectorAll('#fin-panel-graficos .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      renderizarGraficosFinanceiros();
    }

    function renderizarGraficosFinanceiros() {
      const boxIns   = document.getElementById('fin-bi-insights');
      const boxEvol  = document.getElementById('fin-chart-evolucao');
      const boxForm  = document.getElementById('fin-chart-formas');
      const boxFunil = document.getElementById('fin-chart-funil');
      const boxTop   = document.getElementById('fin-chart-top-clientes');
      if (!boxIns || !boxEvol || !boxForm || !boxFunil || !boxTop) return;

      const fin = obterListaFinanceiro();
      const orcs = obterListaOrcamentos();
      const mesesNomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

      // 1. Insights Inteligentes
      const recPagas = fin.filter(f => f.tipo === 'receita' && f.status === 'pago');
      const totalRec = recPagas.reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalPend = fin.filter(f => f.tipo === 'receita' && f.status !== 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalDesp = fin.filter(f => f.tipo === 'despesa').reduce((s, f) => s + Number(f.valor || 0), 0);
      const lucroTot = totalRec - totalDesp;
      const margemPct = totalRec > 0 ? ((lucroTot / totalRec) * 100).toFixed(1) : '0.0';
      const ticketMedio = recPagas.length > 0 ? (totalRec / recPagas.length) : 0;

      const orcAprov = orcs.filter(o => o.status === 'aprovado');
      const taxaConv = orcs.length > 0 ? ((orcAprov.length / orcs.length) * 100).toFixed(1) : '0.0';

      // Crescimento Mês Atual x Anterior
      const hoje = new Date();
      const prefAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
      const dtAnt = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
      const prefAnt = `${dtAnt.getFullYear()}-${String(dtAnt.getMonth() + 1).padStart(2, '0')}`;
      const recAtual = recPagas.filter(f => String(f.data || '').startsWith(prefAtual)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const recAnt   = recPagas.filter(f => String(f.data || '').startsWith(prefAnt)).reduce((s, f) => s + Number(f.valor || 0), 0);
      let crescTxt = 'Primeiro mês ativo';
      let crescCor = '#0369a1';
      if (recAnt > 0) {
        const diffPct = (((recAtual - recAnt) / recAnt) * 100).toFixed(1);
        crescTxt = `${Number(diffPct) >= 0 ? '▲ +' : '▼ '}${diffPct}% vs mês ant.`;
        crescCor = Number(diffPct) >= 0 ? '#15803d' : '#b91c1c';
      }

      boxIns.innerHTML = `
        <div class="fin-bi-kpi" style="border-top:3px solid #16a34a;">
          <div class="fin-bi-kpi-lbl">Margem Líquida Real</div>
          <div class="fin-bi-kpi-val" style="color:${Number(margemPct) >= 0 ? '#15803d' : '#b91c1c'};">${margemPct}%</div>
          <div class="fin-bi-kpi-sub">Lucro: ${formatarMoedaBR(lucroTot)}</div>
        </div>
        <div class="fin-bi-kpi" style="border-top:3px solid #0284c7;">
          <div class="fin-bi-kpi-lbl">Ticket Médio Recebido</div>
          <div class="fin-bi-kpi-val" style="color:#0369a1;">${formatarMoedaBR(ticketMedio)}</div>
          <div class="fin-bi-kpi-sub">${recPagas.length} recebimento(s) pago(s)</div>
        </div>
        <div class="fin-bi-kpi" style="border-top:3px solid #8b5cf6;">
          <div class="fin-bi-kpi-lbl">Conversão de Orçamentos</div>
          <div class="fin-bi-kpi-val" style="color:#6d28d9;">${taxaConv}%</div>
          <div class="fin-bi-kpi-sub">${orcAprov.length} de ${orcs.length} aprovado(s)</div>
        </div>
        <div class="fin-bi-kpi" style="border-top:3px solid #f59e0b;">
          <div class="fin-bi-kpi-lbl">Faturamento Mês Atual</div>
          <div class="fin-bi-kpi-val" style="color:#0f172a;">${formatarMoedaBR(recAtual)}</div>
          <div class="fin-bi-kpi-sub" style="color:${crescCor};font-weight:700;">${crescTxt} • Pend: ${formatarMoedaBR(totalPend)}</div>
        </div>
      `;

      // 2. Gráfico 1: Evolução Mensal (Barras Receita x Despesa + Linha Lucro Líquido)
      const serie = [];
      for (let i = finBiMesesPeriodo - 1; i >= 0; i--) {
        const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const lbl = `${mesesNomes[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`;
        const rec = fin.filter(f => f.tipo === 'receita' && f.status === 'pago' && String(f.data || '').startsWith(ym)).reduce((s, f) => s + Number(f.valor || 0), 0);
        const desp = fin.filter(f => f.tipo === 'despesa' && String(f.data || '').startsWith(ym)).reduce((s, f) => s + Number(f.valor || 0), 0);
        serie.push({ ym, lbl, rec, desp, lucro: rec - desp });
      }
      const maxVal = Math.max(100, ...serie.map(s => Math.max(s.rec, s.desp, Math.abs(s.lucro))));
      const W = 760, H = 240, padL = 56, padR = 20, padT = 20, padB = 34;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const stepX = plotW / serie.length;
      const barW = Math.min(26, Math.max(10, stepX * 0.28));

      let gridSvg = '';
      for (let g = 0; g <= 4; g++) {
        const y = padT + (plotH * g) / 4;
        const valG = maxVal * (1 - g / 4);
        const fmtK = valG >= 1000 ? `R$ ${(valG / 1000).toFixed(1)}k` : `R$ ${Math.round(valG)}`;
        gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3" />`;
        gridSvg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b" font-weight="600">${fmtK}</text>`;
      }

      let barsSvg = '';
      const ptsLucro = [];
      serie.forEach((s, idx) => {
        const cx = padL + stepX * idx + stepX / 2;
        const hRec = (s.rec / maxVal) * plotH;
        const hDesp = (s.desp / maxVal) * plotH;
        const yRec = padT + plotH - hRec;
        const yDesp = padT + plotH - hDesp;
        const yLuc = padT + plotH - (Math.max(0, s.lucro) / maxVal) * plotH;
        ptsLucro.push({ x: cx, y: yLuc, s });

        barsSvg += `<rect x="${cx - barW - 2}" y="${yRec}" width="${barW}" height="${Math.max(2, hRec)}" rx="4" fill="url(#gradFinRec)"><title>${s.lbl} • Receitas: ${formatarMoedaBR(s.rec)}</title></rect>`;
        barsSvg += `<rect x="${cx + 2}" y="${yDesp}" width="${barW}" height="${Math.max(2, hDesp)}" rx="4" fill="url(#gradFinDesp)"><title>${s.lbl} • Despesas: ${formatarMoedaBR(s.desp)}</title></rect>`;
        barsSvg += `<text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="10.5" fill="#334155" font-weight="700">${s.lbl}</text>`;
      });

      const polyPts = ptsLucro.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const dotsSvg = ptsLucro.map(p =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#0284c7" stroke="#ffffff" stroke-width="2"><title>${p.s.lbl} • Lucro Líquido: ${formatarMoedaBR(p.s.lucro)}</title></circle>`
      ).join('');

      boxEvol.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;overflow:visible;">
          <defs>
            <linearGradient id="gradFinRec" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#22c55e"/><stop offset="100%" stop-color="#15803d"/></linearGradient>
            <linearGradient id="gradFinDesp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f87171"/><stop offset="100%" stop-color="#dc2626"/></linearGradient>
          </defs>
          ${gridSvg}
          ${barsSvg}
          <polyline fill="none" stroke="#0284c7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${polyPts}" />
          ${dotsSvg}
        </svg>
      `;

      // 3. Gráfico 2: Donut SVG por Forma de Pagamento
      let vPix = 0, vMP = 0, vOutros = 0;
      recPagas.forEach(f => {
        const fm = String(f.forma || '').toLowerCase();
        const v = Number(f.valor || 0);
        if (fm.includes('pix')) vPix += v;
        else if (fm.includes('mercado') || fm.includes('cart')) vMP += v;
        else vOutros += v;
      });
      const fatias = [
        { nome: 'Pix', val: vPix, cor: '#16a34a' },
        { nome: 'Mercado Pago / Cartão', val: vMP, cor: '#0284c7' },
        { nome: 'Dinheiro / Outros', val: vOutros, cor: '#8b5cf6' }
      ];
      const totDonut = vPix + vMP + vOutros;
      const R = 56, C = 2 * Math.PI * R;
      let offset = 0;
      const segsSvg = totDonut > 0 ? fatias.filter(f => f.val > 0).map(f => {
        const len = (f.val / totDonut) * C;
        const el = `<circle cx="76" cy="76" r="${R}" fill="none" stroke="${f.cor}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 76 76)"><title>${f.nome}: ${formatarMoedaBR(f.val)}</title></circle>`;
        offset += len;
        return el;
      }).join('') : `<circle cx="76" cy="76" r="${R}" fill="none" stroke="#e2e8f0" stroke-width="20" />`;

      boxForm.innerHTML = `
        <div class="fin-bi-donut-wrap">
          <svg viewBox="0 0 152 152" style="width:148px;height:148px;flex-shrink:0;">
            ${segsSvg}
            <text x="76" y="72" text-anchor="middle" font-size="10" fill="#64748b" font-weight="700">RECEBIDO</text>
            <text x="76" y="88" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="900">${totDonut >= 1000 ? 'R$ ' + (totDonut / 1000).toFixed(1) + 'k' : formatarMoedaBR(totDonut)}</text>
          </svg>
          <div class="fin-bi-donut-leg">
            ${fatias.map(f => {
              const pct = totDonut > 0 ? ((f.val / totDonut) * 100).toFixed(1) : '0.0';
              return `
                <div class="fin-bi-leg-row">
                  <span style="display:flex;align-items:center;gap:6px;font-weight:700;color:#1e293b;">
                    <i style="width:10px;height:10px;border-radius:3px;background:${f.cor};display:inline-block;"></i>${f.nome}
                  </span>
                  <span style="font-weight:800;color:#0f172a;">${formatarMoedaBR(f.val)} <small style="color:#64748b;">(${pct}%)</small></span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      // 4. Gráfico 3: Funil de Conversão de Orçamentos
      const estagiosOrc = [
        { lbl: '🟢 Aprovados', itens: orcs.filter(o => o.status === 'aprovado'), cor: '#16a34a' },
        { lbl: '🟡 Em Aberto / Negociação', itens: orcs.filter(o => o.status !== 'aprovado' && o.status !== 'recusado'), cor: '#f59e0b' },
        { lbl: '🔴 Recusados', itens: orcs.filter(o => o.status === 'recusado'), cor: '#ef4444' }
      ];
      const valTotalOrcs = Math.max(1, orcs.reduce((s, o) => s + Number(o.total || o.valor || 0), 0));
      boxFunil.innerHTML = orcs.length > 0 ? estagiosOrc.map(st => {
        const soma = st.itens.reduce((s, o) => s + Number(o.total || o.valor || 0), 0);
        const pct = ((soma / valTotalOrcs) * 100).toFixed(1);
        return `
          <div class="fin-bi-bar-row">
            <div class="fin-bi-bar-meta">
              <span>${st.lbl} (${st.itens.length})</span>
              <span>${formatarMoedaBR(soma)} <small style="color:#64748b;">(${pct}%)</small></span>
            </div>
            <div class="fin-bi-bar-track">
              <div class="fin-bi-bar-fill" style="width:${Math.max(3, Number(pct))}%;background:${st.cor};"></div>
            </div>
          </div>
        `;
      }).join('') : `<div style="text-align:center;color:#64748b;padding:24px 0;font-size:0.82rem;">Nenhum orçamento cadastrado ainda.</div>`;

      // 5. Gráfico 4: Top 6 Clientes por Faturamento
      const mapaCli = {};
      recPagas.forEach(f => {
        const cli = String(f.cliente || f.desc || 'Cliente').trim();
        mapaCli[cli] = (mapaCli[cli] || 0) + Number(f.valor || 0);
      });
      const topCli = Object.entries(mapaCli).sort((a, b) => b[1] - a[1]).slice(0, 6);
      const maxCli = topCli.length > 0 ? Math.max(1, topCli[0][1]) : 1;
      const coresRank = ['#0284c7', '#16a34a', '#8b5cf6', '#f59e0b', '#0ea5e9', '#64748b'];
      boxTop.innerHTML = topCli.length > 0 ? topCli.map(([nome, val], idx) => {
        const pctMax = ((val / maxCli) * 100).toFixed(1);
        const pctTot = totalRec > 0 ? ((val / totalRec) * 100).toFixed(1) : '0.0';
        return `
          <div class="fin-bi-bar-row">
            <div class="fin-bi-bar-meta">
              <span><strong>#${idx + 1}</strong> ${escHtml(nome)}</span>
              <span>${formatarMoedaBR(val)} <small style="color:#64748b;">(${pctTot}% do caixa)</small></span>
            </div>
            <div class="fin-bi-bar-track">
              <div class="fin-bi-bar-fill" style="width:${Math.max(4, Number(pctMax))}%;background:${coresRank[idx % coresRank.length]};"></div>
            </div>
          </div>
        `;
      }).join('') : `<div style="text-align:center;color:#64748b;padding:20px 0;font-size:0.82rem;">Nenhum recebimento pago registrado ainda para gerar o ranking de clientes.</div>`;
    }
