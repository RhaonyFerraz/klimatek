    /* ============================================================
       MÓDULO DE CONTRATOS PMOC RECORRENTES (LEI 13.589/2018)
    ============================================================ */
    let filtroContratosPMOCAtual = 'todos';

    function obterMesAtualYYYYMM() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }

    function inicializarBancoContratosPMOC() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_contratos_pmoc_db')) {
        const hoje = obterHojeISO();
        const anoProx = somarDiasISO(hoje, 365);
        const seedContratos = [
          {
            id: 'PMOC-2026-01',
            cliente: 'Condomínio Edifício Mirante',
            cnpj: '18.442.901/0001-72',
            telefone: '(11) 97123-8899',
            responsavel: 'Síndico Roberto Almeida',
            endereco: 'Av. Angélica, 1200 - Higienópolis, São Paulo - SP',
            valorMensal: 2200,
            periodicidade: 'Mensal',
            qtdMaquinas: 14,
            diaVisita: 10,
            horaVisita: '09:00',
            tecnicoId: 'tecnico2',
            tecnicoNome: 'Ana Ferreira',
            art: 'ART-SP-2026-44108',
            vigencia: anoProx,
            equipamentos: '10x Split Inverter (12k a 24k BTU) + 4x Cassete 36.000 BTU. Limpeza de filtros, serpentinas, bandeja de dreno e laudo PMOC ANVISA.',
            status: 'ativo',
            ultimaOsMes: '',
            ultimoFinMes: '',
            criadoEm: hoje
          },
          {
            id: 'PMOC-2026-02',
            cliente: 'Clínica Vida & Saúde',
            cnpj: '45.678.912/0001-34',
            telefone: '(11) 97455-2211',
            responsavel: 'Dra. Mariana Souza',
            endereco: 'Av. Paulista, 1842, Conj. 95 - Bela Vista, São Paulo - SP',
            valorMensal: 1650,
            periodicidade: 'Mensal',
            qtdMaquinas: 8,
            diaVisita: 15,
            horaVisita: '08:30',
            tecnicoId: 'tecnico1',
            tecnicoNome: 'Carlos Oliveira',
            art: 'ART-SP-2026-51290',
            vigencia: anoProx,
            equipamentos: '6x Split Inverter consultórios + 2x Cassete 36.000 BTU + Sistema HVAC de renovação de ar e exaustão.',
            status: 'ativo',
            ultimaOsMes: '',
            ultimoFinMes: '',
            criadoEm: hoje
          }
        ];
        localStorage.setItem('klimatek_contratos_pmoc_db', JSON.stringify(seedContratos));
      }
    }

    function obterListaContratosPMOC() {
      inicializarBancoContratosPMOC();
      try {
        return JSON.parse(localStorage.getItem('klimatek_contratos_pmoc_db') || '[]');
      } catch (e) {
        return [];
      }
    }

    function salvarListaContratosPMOC(lista) {
      localStorage.setItem('klimatek_contratos_pmoc_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_contratos_pmoc_db', lista);
      atualizarBadgeContratosPMOC();
    }

    function atualizarBadgeContratosPMOC() {
      const el = document.getElementById('badge-contratos-ativos');
      if (!el) return;
      const ativos = obterListaContratosPMOC().filter(c => c.status === 'ativo').length;
      el.textContent = ativos;
    }

    function filtrarContratosPMOC(filtro, btn) {
      filtroContratosPMOCAtual = filtro;
      document.querySelectorAll('#tab-content-contratos .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarContratosPMOC();
    }

    function renderizarContratosPMOC() {
      const lista = obterListaContratosPMOC();
      const mesAtual = obterMesAtualYYYYMM();
      const ativos = lista.filter(c => c.status === 'ativo');
      const mrr = ativos.reduce((s, c) => s + Number(c.valorMensal || 0), 0);
      const totalMaq = ativos.reduce((s, c) => s + Number(c.qtdMaquinas || 0), 0);
      const pendMes = ativos.filter(c => c.ultimaOsMes !== mesAtual).length;

      const setTxt = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
      setTxt('pmoc-kpi-ativos', ativos.length);
      setTxt('pmoc-kpi-mrr', formatarMoedaBR(mrr));
      setTxt('pmoc-kpi-maquinas', totalMaq);
      setTxt('pmoc-kpi-pendentes', pendMes);
      atualizarBadgeContratosPMOC();

      let exib = lista.slice();
      if (filtroContratosPMOCAtual === 'ativo') {
        exib = exib.filter(c => c.status === 'ativo');
      } else if (filtroContratosPMOCAtual === 'pendente_mes') {
        exib = exib.filter(c => c.status === 'ativo' && c.ultimaOsMes !== mesAtual);
      } else if (filtroContratosPMOCAtual === 'pausado') {
        exib = exib.filter(c => c.status !== 'ativo');
      }

      const box = document.getElementById('lista-contratos-pmoc');
      if (!box) return;
      if (exib.length === 0) {
        box.innerHTML = `<div class="os-empty-state"><span>🏢</span>Nenhum contrato PMOC encontrado neste filtro.</div>`;
        return;
      }

      box.innerHTML = exib.map(c => {
        const osFeitaMes = c.ultimaOsMes === mesAtual;
        const finFeitoMes = c.ultimoFinMes === mesAtual;
        const isAtivo = c.status === 'ativo';
        return `
          <div class="pmoc-contract-card ${isAtivo ? 'ativo' : 'pausado'}">
            <div class="pmoc-c-top">
              <div>
                <div class="pmoc-c-title">
                  <span class="os-code-badge">${escHtml(c.id)}</span>
                  <strong>${escHtml(c.cliente)}</strong>
                  <span class="pmoc-st-badge ${isAtivo ? 'on' : 'off'}">${isAtivo ? '🟢 Ativo' : '⏸️ Pausado'}</span>
                </div>
                <div class="pmoc-c-sub">
                  ${c.cnpj ? `CNPJ/CPF: ${escHtml(c.cnpj)} • ` : ''}📞 ${escHtml(c.telefone || '—')}${c.responsavel ? ` • Contato: ${escHtml(c.responsavel)}` : ''}
                </div>
              </div>
              <div class="pmoc-c-price">
                <span>${escHtml(c.periodicidade || 'Mensal')}</span>
                <strong>${formatarMoedaBR(c.valorMensal || 0)}<small>/mês</small></strong>
              </div>
            </div>

            <div class="pmoc-c-details">
              <div>📍 <strong>Endereço:</strong> ${escHtml(c.endereco || '—')}</div>
              <div>❄️ <strong>Parque Instalado (${c.qtdMaquinas || 0} máquinas):</strong> ${escHtml(c.equipamentos || '—')}</div>
              <div class="pmoc-c-meta-row">
                <span>📅 Visita fixa: <strong>Dia ${c.diaVisita || 10} às ${escHtml(c.horaVisita || '09:00')}</strong></span>
                <span>👷 Técnico fixo: <strong>${escHtml(c.tecnicoNome || '—')}</strong></span>
                ${c.art ? `<span>📜 ART/TRT: <strong>${escHtml(c.art)}</strong></span>` : ''}
                ${c.vigencia ? `<span>📆 Vigência até: <strong>${formatarDataBR(c.vigencia)}</strong></span>` : ''}
              </div>
            </div>

            <div class="pmoc-c-footer">
              <div class="pmoc-c-month-flags">
                <span class="pmoc-flag ${osFeitaMes ? 'ok' : 'wait'}">${osFeitaMes ? '✅ O.S. deste mês gerada' : '🟡 O.S. do mês pendente'}</span>
                <span class="pmoc-flag ${finFeitoMes ? 'ok' : 'wait'}">${finFeitoMes ? '✅ Mensalidade lançada' : '💰 Mensalidade pendente'}</span>
              </div>
              <div class="pmoc-c-actions">
                ${isAtivo ? `
                  <button type="button" class="btn-os-mini btn-os-concluir" onclick="gerarOSDoContratoPMOC('${c.id}')">📋 Gerar O.S. do Mês</button>
                  <button type="button" class="btn-os-mini" style="background:#dcfce7;border:1px solid #86efac;color:#15803d;" onclick="lancarMensalidadeContratoPMOC('${c.id}')">💰 Lançar Mensalidade</button>
                ` : ''}
                <button type="button" class="btn-os-mini" style="background:#e0f2fe;border:1px solid #7dd3fc;color:#0369a1;" onclick="imprimirContratoPMOCPDF('${c.id}')">🖨️ Contrato PDF</button>
                <button type="button" class="btn-os-mini" onclick="abrirModalContratoPMOC('${c.id}')">✏️ Editar</button>
                <button type="button" class="btn-os-mini" onclick="alternarStatusContratoPMOC('${c.id}')">${isAtivo ? '⏸️ Pausar' : '▶️ Reativar'}</button>
                <button type="button" class="btn-os-mini" style="color:#dc2626;" onclick="excluirContratoPMOC('${c.id}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function abrirModalContratoPMOC(contratoId = null) {
      const selTec = document.getElementById('pmoc-c-tecnico');
      const ativos = obterListaTecnicos().filter(t => t.ativo !== false);
      if (selTec) {
        selTec.innerHTML = ativos.map(t => `<option value="${escHtml(t.usuario)}">${escHtml(t.nome)}${t.cargo === 'gerente' ? ' (Gerente)' : ' (Técnico)'}</option>`).join('');
      }
      const form = document.getElementById('form-contrato-pmoc');
      if (form) form.reset();
      document.getElementById('pmoc-c-id').value = '';
      document.getElementById('modal-contrato-pmoc-titulo').textContent = 'Cadastrar Novo Contrato PMOC';

      if (contratoId) {
        const c = obterListaContratosPMOC().find(x => x.id === contratoId);
        if (c) {
          document.getElementById('modal-contrato-pmoc-titulo').textContent = `Editar Contrato ${c.id}`;
          document.getElementById('pmoc-c-id').value = c.id;
          document.getElementById('pmoc-c-cliente').value = c.cliente || '';
          document.getElementById('pmoc-c-cnpj').value = c.cnpj || '';
          document.getElementById('pmoc-c-telefone').value = c.telefone || '';
          document.getElementById('pmoc-c-responsavel').value = c.responsavel || '';
          document.getElementById('pmoc-c-endereco').value = c.endereco || '';
          document.getElementById('pmoc-c-valor').value = c.valorMensal || 0;
          document.getElementById('pmoc-c-periodicidade').value = c.periodicidade || 'Mensal';
          document.getElementById('pmoc-c-maquinas').value = c.qtdMaquinas || 1;
          document.getElementById('pmoc-c-dia').value = c.diaVisita || 10;
          document.getElementById('pmoc-c-hora').value = c.horaVisita || '09:00';
          if (selTec && c.tecnicoId) selTec.value = c.tecnicoId;
          document.getElementById('pmoc-c-art').value = c.art || '';
          document.getElementById('pmoc-c-vigencia').value = c.vigencia || '';
          document.getElementById('pmoc-c-equipamentos').value = c.equipamentos || '';
        }
      }
      abrirModal('modal-contrato-pmoc');
    }

    function salvarContratoPMOC(e) {
      e.preventDefault();
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaContratosPMOC();
      const idExist = document.getElementById('pmoc-c-id').value;
      const tecId = document.getElementById('pmoc-c-tecnico').value;
      const tecObj = obterListaTecnicos().find(t => t.usuario === tecId);
      const tecNome = tecObj ? tecObj.nome : 'Rhaony';

      const dados = {
        cliente: document.getElementById('pmoc-c-cliente').value.trim(),
        cnpj: document.getElementById('pmoc-c-cnpj').value.trim(),
        telefone: document.getElementById('pmoc-c-telefone').value.trim(),
        responsavel: document.getElementById('pmoc-c-responsavel').value.trim(),
        endereco: document.getElementById('pmoc-c-endereco').value.trim(),
        valorMensal: parseFloat(document.getElementById('pmoc-c-valor').value) || 0,
        periodicidade: document.getElementById('pmoc-c-periodicidade').value || 'Mensal',
        qtdMaquinas: parseInt(document.getElementById('pmoc-c-maquinas').value, 10) || 1,
        diaVisita: Math.min(28, Math.max(1, parseInt(document.getElementById('pmoc-c-dia').value, 10) || 10)),
        horaVisita: document.getElementById('pmoc-c-hora').value || '09:00',
        tecnicoId: tecId,
        tecnicoNome: tecNome,
        art: document.getElementById('pmoc-c-art').value.trim(),
        vigencia: document.getElementById('pmoc-c-vigencia').value || '',
        equipamentos: document.getElementById('pmoc-c-equipamentos').value.trim()
      };

      if (idExist) {
        const idx = lista.findIndex(x => x.id === idExist);
        if (idx !== -1) lista[idx] = { ...lista[idx], ...dados };
      } else {
        const ano = new Date().getFullYear();
        const seq = String(lista.length + 1).padStart(2, '0');
        lista.unshift({
          id: `PMOC-${ano}-${seq}-${String(Date.now()).slice(-2)}`,
          ...dados,
          status: 'ativo',
          ultimaOsMes: '',
          ultimoFinMes: '',
          criadoEm: obterHojeISO()
        });
      }

      salvarListaContratosPMOC(lista);
      fecharModal('modal-contrato-pmoc');
      renderizarContratosPMOC();
    }

    function gerarOSDoContratoPMOC(contratoId, silencioso = false) {
      const listaC = obterListaContratosPMOC();
      const c = listaC.find(x => x.id === contratoId);
      if (!c) return false;
      const mesAtual = obterMesAtualYYYYMM();
      if (!silencioso && c.ultimaOsMes === mesAtual) {
        if (!confirm(`Já foi gerada uma O.S. neste mês para "${c.cliente}". Deseja gerar outra O.S. mesmo assim?`)) return false;
      }

      const [ano, mes] = mesAtual.split('-');
      const diaStr = String(Math.min(28, Math.max(1, Number(c.diaVisita || 10)))).padStart(2, '0');
      const dataVisita = `${ano}-${mes}-${diaStr}`;
      const numRnd = Math.floor(Math.random() * 899) + 100;
      const osId = `OS-${ano}-${numRnd}`;
      const numLaudo = `KTK-${ano}-${numRnd}`;

      const novaOS = {
        id: osId,
        numLaudo: numLaudo,
        contratoPmocId: c.id,
        cliente: c.cliente,
        cpf: c.cnpj || '—',
        telefone: c.telefone || '',
        email: '—',
        endereco: c.endereco || '',
        marca: 'Parque PMOC (' + (c.qtdMaquinas || 1) + ' máq.)',
        modelo: c.periodicidade || 'Mensal',
        btu: '',
        tipoEq: 'Sistemas HVAC / PMOC',
        tipoServ: `Manutenção Preventiva PMOC (${c.periodicidade || 'Mensal'})`,
        desc: `[CONTRATO ${c.id}] Visita periódica PMOC (${c.qtdMaquinas} equipamentos): ${c.equipamentos}`,
        tecnicoId: c.tecnicoId,
        tecnicoNome: c.tecnicoNome,
        prioridade: 'normal',
        dataAgendada: dataVisita,
        horaAgendada: c.horaVisita || '09:00',
        status: 'aberto',
        dataCriacao: new Date().toLocaleString('pt-BR')
      };

      const listaOS = obterListaOS();
      listaOS.unshift(novaOS);
      salvarListaOS(listaOS);

      c.ultimaOsMes = mesAtual;
      salvarListaContratosPMOC(listaC);

      if (!silencioso) {
        renderizarContratosPMOC();
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
        alert(`✅ O.S. ${osId} gerada com sucesso para ${c.cliente}!\n\n📅 Data: ${formatarDataBR(dataVisita)} às ${c.horaVisita || '09:00'}\n👷 Técnico escalado: ${c.tecnicoNome}\n\nEla já aparece em Ordens de Serviço, Escalação e no app do técnico.`);
      }
      return true;
    }

    function gerarOSTodosContratosMes() {
      const mesAtual = obterMesAtualYYYYMM();
      const pendentes = obterListaContratosPMOC().filter(c => c.status === 'ativo' && c.ultimaOsMes !== mesAtual);
      if (pendentes.length === 0) {
        alert('✅ Todos os contratos PMOC ativos já possuem O.S. gerada para este mês!');
        return;
      }
      if (!confirm(`⚡ Gerar automaticamente ${pendentes.length} ${pendentes.length === 1 ? 'Ordem de Serviço' : 'Ordens de Serviço'} PMOC para este mês?\n\nCada O.S. será atribuída ao técnico fixo na data combinada.`)) return;
      pendentes.forEach(c => gerarOSDoContratoPMOC(c.id, true));
      renderizarContratosPMOC();
      renderizarQuadroOS();
      if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
      alert(`✅ ${pendentes.length} O.S. PMOC geradas e enviadas para a Escalação dos técnicos!`);
    }

    function lancarMensalidadeContratoPMOC(contratoId) {
      const listaC = obterListaContratosPMOC();
      const c = listaC.find(x => x.id === contratoId);
      if (!c) return;
      const mesAtual = obterMesAtualYYYYMM();
      if (c.ultimoFinMes === mesAtual) {
        if (!confirm(`A mensalidade deste mês para "${c.cliente}" já foi lançada no Financeiro. Deseja lançar novamente?`)) return;
      }

      const listaFin = obterListaFinanceiro();
      const novoFin = {
        id: 'FIN-' + String(Date.now()).slice(-5),
        tipo: 'receita',
        status: 'pendente',
        desc: `Mensalidade Contrato PMOC ${c.id} (${mesAtual}) — ${c.qtdMaquinas} máquinas`,
        cliente: c.cliente,
        valor: Number(c.valorMensal || 0),
        forma: 'Pix / Boleto',
        data: obterHojeISO()
      };
      listaFin.unshift(novoFin);
      salvarListaFinanceiro(listaFin);

      c.ultimoFinMes = mesAtual;
      salvarListaContratosPMOC(listaC);
      renderizarContratosPMOC();
      if (typeof renderizarModuloFinanceiro === 'function') renderizarModuloFinanceiro();
      alert(`💰 Mensalidade de ${formatarMoedaBR(c.valorMensal || 0)} lançada no Financeiro (status: A Receber) para ${c.cliente}!`);
    }

    function alternarStatusContratoPMOC(contratoId) {
      const lista = obterListaContratosPMOC();
      const c = lista.find(x => x.id === contratoId);
      if (!c) return;
      c.status = c.status === 'ativo' ? 'pausado' : 'ativo';
      salvarListaContratosPMOC(lista);
      renderizarContratosPMOC();
    }

    function excluirContratoPMOC(contratoId) {
      const lista = obterListaContratosPMOC();
      const c = lista.find(x => x.id === contratoId);
      if (!c) return;
      if (!confirm(`Deseja excluir o contrato PMOC "${c.cliente}" (${c.id})?`)) return;
      salvarListaContratosPMOC(lista.filter(x => x.id !== contratoId));
      renderizarContratosPMOC();
    }

    function imprimirContratoPMOCPDF(contratoId) {
      const c = obterListaContratosPMOC().find(x => x.id === contratoId);
      if (!c) return;
      const logoUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'img/Logo%20KlimaTek%20em%20azul%20met%C3%A1lico%20e%20swooshes%20brilhantes.png';
      const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Contrato PMOC ${escHtml(c.id)} — ${escHtml(c.cliente)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 11.5px; line-height: 1.55; }
    .hdr { display: flex; align-items: center; justify-content: space-between; border-bottom: 2.5px solid #0b1324; padding-bottom: 12px; margin-bottom: 16px; }
    .logo { height: 44px; background: #0b1324; padding: 6px 12px; border-radius: 8px; }
    .ttl { font-size: 15px; font-weight: 900; color: #0b1324; }
    .sub { font-size: 10px; color: #475569; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; background: #f8fafc; }
    .box h4 { font-size: 11px; text-transform: uppercase; color: #0369a1; margin-bottom: 6px; letter-spacing: 0.04em; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; }
    .clause { margin-bottom: 10px; font-size: 11px; text-align: justify; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-top: 42px; text-align: center; }
    .sig-line { border-top: 1px solid #0f172a; margin-bottom: 5px; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:12px;">
      <img src="${logoUrl}" alt="KLIMATEK" class="logo" />
      <div>
        <div class="ttl">CONTRATO DE MANUTENÇÃO PREVENTIVA — PMOC</div>
        <div class="sub">Lei Federal nº 13.589/2018 • Portaria MS nº 3.523/1998 • ABNT NBR 13971</div>
      </div>
    </div>
    <div style="text-align:right;font-size:10.5px;">
      <strong>Nº ${escHtml(c.id)}</strong><br/>Emitido em ${new Date().toLocaleDateString('pt-BR')}
    </div>
  </div>

  <div class="box">
    <h4>1. Identificação do Contratante</h4>
    <div class="grid2">
      <div><strong>Razão Social / Cliente:</strong> ${escHtml(c.cliente)}</div>
      <div><strong>CNPJ / CPF:</strong> ${escHtml(c.cnpj || '—')}</div>
      <div><strong>Telefone / WhatsApp:</strong> ${escHtml(c.telefone || '—')}</div>
      <div><strong>Responsável:</strong> ${escHtml(c.responsavel || '—')}</div>
    </div>
    <div style="margin-top:6px;"><strong>Endereço de Atendimento:</strong> ${escHtml(c.endereco || '—')}</div>
  </div>

  <div class="box">
    <h4>2. Escopo Técnico &amp; Parque de Equipamentos</h4>
    <div class="grid2" style="margin-bottom:6px;">
      <div><strong>Quantidade de Máquinas:</strong> ${c.qtdMaquinas || 1} equipamento(s)</div>
      <div><strong>Periodicidade:</strong> ${escHtml(c.periodicidade || 'Mensal')} (Dia ${c.diaVisita || 10} às ${escHtml(c.horaVisita || '09:00')})</div>
      <div><strong>Técnico Responsável:</strong> ${escHtml(c.tecnicoNome || 'Equipe KLIMATEK')}</div>
      <div><strong>ART / TRT Vinculada:</strong> ${escHtml(c.art || 'Conforme emissão técnica')}</div>
    </div>
    <div><strong>Descrição dos Equipamentos:</strong> ${escHtml(c.equipamentos || '—')}</div>
  </div>

  <div class="box">
    <h4>3. Condições Comerciais &amp; Vigência</h4>
    <div class="grid2">
      <div><strong>Valor Mensal Recorrente:</strong> ${formatarMoedaBR(c.valorMensal || 0)}</div>
      <div><strong>Vigência / Renovação:</strong> ${c.vigencia ? formatarDataBR(c.vigencia) : '12 meses (renovação automática)'}</div>
    </div>
  </div>

  <div class="clause"><strong>CLÁUSULA DE CONFORMIDADE PMOC:</strong> A CONTRATADA (KLIMATEK Climatização &amp; Sistemas HVAC) compromete-se a executar o Plano de Manutenção, Operação e Controle (PMOC) conforme a Lei 13.589/2018 e normas ANVISA, fornecendo laudo técnico digital com registro fotográfico, medições de campo e etiqueta QR Code para rastreabilidade de cada equipamento atendido.</div>
  <div class="clause"><strong>CLÁUSULA DE ATENDIMENTO:</strong> As visitas preventivas ocorrerão conforme periodicidade acordada, podendo ser reagendadas mediante aviso prévio. Peças de reposição não inclusas no escopo preventivo serão orçadas separadamente para aprovação do contratante.</div>

  <div class="sigs">
    <div><div class="sig-line"></div><strong>${escHtml(c.cliente)}</strong><br/><span style="font-size:9.5px;color:#64748b;">Contratante</span></div>
    <div><div class="sig-line"></div><strong>KLIMATEK Climatização &amp; HVAC</strong><br/><span style="font-size:9.5px;color:#64748b;">Contratada — Responsável: ${escHtml(tecnicoLogado?.nome || 'Rhaony')}</span></div>
  </div>
  <script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;
      const win = window.open('', '_blank');
      if (!win) { alert('Permita pop-ups para imprimir o contrato PMOC.'); return; }
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
    }

    /* ============================================================
       MÓDULO DE CONTROLE DE ESTOQUE (GÁS, PEÇAS, O.S., TÉCNICO & LUCRO REAL)
    ============================================================ */
    let filtroEstoqueAtual = 'todos';

    function inicializarBancoEstoque() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_estoque_db')) {
        const seedItens = [
          { id: 'EST-01', nome: 'Gás Refrigerante R-410A', categoria: 'Gás Refrigerante', unidade: 'kg', qtd: 14, min: 4, custoUnit: 68, vendaUnit: 160 },
          { id: 'EST-02', nome: 'Gás Refrigerante R-32 Inverter', categoria: 'Gás Refrigerante', unidade: 'kg', qtd: 9, min: 3, custoUnit: 75, vendaUnit: 175 },
          { id: 'EST-03', nome: 'Tubo de Cobre 1/4" + Isolamento', categoria: 'Tubulação & Isolamento', unidade: 'm', qtd: 32, min: 10, custoUnit: 24, vendaUnit: 58 },
          { id: 'EST-04', nome: 'Capacitor Duplo 35+5 uF 440V', categoria: 'Elétrica & Placas', unidade: 'un', qtd: 2, min: 4, custoUnit: 32, vendaUnit: 110 },
          { id: 'EST-05', nome: 'Suporte Condensadora 45cm Reforçado', categoria: 'Peças & Suportes', unidade: 'par', qtd: 8, min: 3, custoUnit: 38, vendaUnit: 95 },
          { id: 'EST-06', nome: 'Bactericida Higienizador ANVISA 1L', categoria: 'Químicos & Limpeza', unidade: 'L', qtd: 6, min: 3, custoUnit: 29, vendaUnit: 70 }
        ];
        localStorage.setItem('klimatek_estoque_db', JSON.stringify(seedItens));
      }
      if (!localStorage.getItem('klimatek_estoque_mov_db')) {
        localStorage.setItem('klimatek_estoque_mov_db', '[]');
      }
    }

    function obterListaEstoque() {
      inicializarBancoEstoque();
      try { return JSON.parse(localStorage.getItem('klimatek_estoque_db') || '[]'); } catch (e) { return []; }
    }

    function salvarListaEstoque(lista) {
      localStorage.setItem('klimatek_estoque_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_estoque_db', lista);
      atualizarBadgeEstoque();
    }

    function obterMovimentosEstoque() {
      inicializarBancoEstoque();
      try { return JSON.parse(localStorage.getItem('klimatek_estoque_mov_db') || '[]'); } catch (e) { return []; }
    }

    function salvarMovimentosEstoque(lista) {
      localStorage.setItem('klimatek_estoque_mov_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_estoque_mov_db', lista);
    }

    function atualizarBadgeEstoque() {
      const el = document.getElementById('badge-estoque-alerta');
      if (!el) return;
      const baixos = obterListaEstoque().filter(i => Number(i.qtd) <= Number(i.min)).length;
      el.textContent = baixos;
      if (baixos > 0) {
        el.style.background = 'rgba(239, 68, 68, 0.25)';
        el.style.color = '#fecaca';
        el.style.borderColor = 'rgba(239, 68, 68, 0.5)';
      } else {
        el.style.background = '';
        el.style.color = '';
        el.style.borderColor = '';
      }
    }

    function renderizarResumoMateriaisOS(osId) {
      const movs = obterMovimentosEstoque().filter(m => m.osId === osId);
      if (movs.length === 0) return '';
      const isGerMat = Boolean(typeof tecnicoLogado !== 'undefined' && tecnicoLogado && tecnicoLogado.cargo === 'gerente');
      const resumoItens = movs.map(m => `${m.qtd} ${m.unidade} ${m.itemNome}`).join(' • ');
      if (!isGerMat) {
        return `<div class="ponto-campo-bar" style="background:#f8fafc;border:1px solid #cbd5e1;color:#334155;">📦 <strong>Materiais (${movs.length}):</strong> ${escHtml(resumoItens)}</div>`;
      }
      const custo = movs.reduce((s, m) => s + Number(m.custoTotal || 0), 0);
      const lucro = movs.reduce((s, m) => s + Number(m.lucroReal || 0), 0);
      return `<div class="ponto-campo-bar" style="background:#f8fafc;border:1px solid #cbd5e1;color:#334155;">📦 <strong>Materiais (${movs.length}):</strong> ${escHtml(resumoItens)} &nbsp;|&nbsp; <strong>Custo:</strong> ${formatarMoedaBR(custo)} &nbsp;•&nbsp; <strong style="color:#15803d;">Lucro: ${formatarMoedaBR(lucro)}</strong></div>`;
    }

    function filtrarEstoque(filtro, btn) {
      filtroEstoqueAtual = filtro;
      document.querySelectorAll('#tab-content-estoque .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarModuloEstoque();
    }

    function renderizarModuloEstoque() {
      const itens = obterListaEstoque();
      const movs  = obterMovimentosEstoque();

      const valorEstoque = itens.reduce((s, i) => s + (Number(i.qtd || 0) * Number(i.custoUnit || 0)), 0);
      const qtdBaixo     = itens.filter(i => Number(i.qtd) <= Number(i.min)).length;
      const custoOS      = movs.reduce((s, m) => s + Number(m.custoTotal || 0), 0);
      const lucroOS      = movs.reduce((s, m) => s + Number(m.lucroReal || 0), 0);

      const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      setTxt('est-kpi-valor', formatarMoedaBR(valorEstoque));
      setTxt('est-kpi-baixo', qtdBaixo);
      setTxt('est-kpi-custo-os', formatarMoedaBR(custoOS));
      setTxt('est-kpi-lucro', formatarMoedaBR(lucroOS));
      atualizarBadgeEstoque();

      const boxItens = document.getElementById('estoque-lista-container');
      const boxMovs  = document.getElementById('estoque-movimentos-container');
      if (!boxItens || !boxMovs) return;

      if (filtroEstoqueAtual === 'movimentos') {
        boxItens.style.display = 'none';
        boxMovs.style.display = 'block';
        if (movs.length === 0) {
          boxMovs.innerHTML = `<div class="os-empty-state"><span>📤</span>Nenhuma saída de material para O.S. registrada ainda. Clique em "Enviar Material p/ O.S." acima!</div>`;
        } else {
          boxMovs.innerHTML = `
            <div class="est-mov-list">
              ${movs.map(m => `
                <div class="est-mov-card">
                  <div class="est-mov-top">
                    <div>
                      <span class="os-code-badge">${escHtml(m.osId)}</span>
                      <strong>${escHtml(m.itemNome)}</strong> (${m.qtd} ${escHtml(m.unidade)})
                    </div>
                    <span style="font-size:0.74rem;color:#64748b;">📅 ${escHtml(m.dataHora)}</span>
                  </div>
                  <div class="est-mov-meta">
                    <span>👷 Técnico da O.S.: <strong>${escHtml(m.tecnicoNome || '—')}</strong></span>
                    <span>👤 Cliente: <strong>${escHtml(m.cliente || '—')}</strong></span>
                    ${m.obs ? `<span>📝 ${escHtml(m.obs)}</span>` : ''}
                  </div>
                  <div class="est-mov-fin">
                    <span>Custo: <strong>${formatarMoedaBR(m.custoTotal)}</strong></span>
                    <span>Cobrado: <strong>${formatarMoedaBR(m.vendaTotal)}</strong></span>
                    <span class="est-lucro-pill">Lucro Real: ${formatarMoedaBR(m.lucroReal)}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }
        return;
      }

      boxMovs.style.display = 'none';
      boxItens.style.display = 'grid';

      let lista = itens.slice();
      if (filtroEstoqueAtual === 'baixo') {
        lista = lista.filter(i => Number(i.qtd) <= Number(i.min));
      } else if (filtroEstoqueAtual !== 'todos') {
        lista = lista.filter(i => i.categoria === filtroEstoqueAtual);
      }

      if (lista.length === 0) {
        boxItens.innerHTML = `<div class="os-empty-state" style="grid-column:1/-1;"><span>📦</span>Nenhum item encontrado neste filtro.</div>`;
        return;
      }

      boxItens.innerHTML = lista.map(i => {
        const baixo = Number(i.qtd) <= Number(i.min);
        const margem = Number(i.vendaUnit || 0) - Number(i.custoUnit || 0);
        return `
          <div class="est-item-card ${baixo ? 'baixo' : ''}">
            <div class="est-item-head">
              <div>
                <span class="est-cat-pill">${escHtml(i.categoria)}</span>
                <h4>${escHtml(i.nome)}</h4>
              </div>
              <span class="est-qtd-badge ${baixo ? 'low' : 'ok'}">${i.qtd} ${escHtml(i.unidade)}</span>
            </div>
            <div class="est-item-prices">
              <div><span>Custo Unit.</span><strong>${formatarMoedaBR(i.custoUnit)}</strong></div>
              <div><span>Cobrado</span><strong>${formatarMoedaBR(i.vendaUnit)}</strong></div>
              <div><span>Lucro/Unid.</span><strong style="color:#15803d;">+${formatarMoedaBR(margem)}</strong></div>
            </div>
            <div class="est-item-foot">
              <span style="font-size:0.73rem;color:${baixo ? '#dc2626' : '#64748b'};font-weight:${baixo ? '800' : '600'};">
                ${baixo ? `⚠️ Estoque baixo (mín: ${i.min} ${i.unidade})` : `Mínimo: ${i.min} ${i.unidade}`}
              </span>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="btn-os-mini" style="background:#dcfce7;border:1px solid #86efac;color:#15803d;" onclick="reporItemEstoque('${i.id}')" title="Adicionar entrada de estoque">➕ Repor</button>
                <button type="button" class="btn-os-mini" style="background:#e0f2fe;border:1px solid #7dd3fc;color:#0369a1;" onclick="abrirModalSaidaEstoque(null, '${i.id}')" title="Enviar este item para uma O.S.">📤 p/ O.S.</button>
                <button type="button" class="btn-os-mini" onclick="abrirModalItemEstoque('${i.id}')">✏️</button>
                <button type="button" class="btn-os-mini" style="color:#dc2626;" onclick="excluirItemEstoque('${i.id}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function abrirModalItemEstoque(itemId = null) {
      const form = document.getElementById('form-item-estoque');
      if (form) form.reset();
      document.getElementById('est-i-id').value = '';
      document.getElementById('modal-item-estoque-titulo').textContent = 'Cadastrar Item no Estoque';

      if (itemId) {
        const it = obterListaEstoque().find(x => x.id === itemId);
        if (it) {
          document.getElementById('modal-item-estoque-titulo').textContent = `Editar Item — ${it.nome}`;
          document.getElementById('est-i-id').value = it.id;
          document.getElementById('est-i-nome').value = it.nome;
          document.getElementById('est-i-cat').value = it.categoria;
          document.getElementById('est-i-un').value = it.unidade;
          document.getElementById('est-i-qtd').value = it.qtd;
          document.getElementById('est-i-min').value = it.min;
          document.getElementById('est-i-custo').value = it.custoUnit;
          document.getElementById('est-i-venda').value = it.vendaUnit;
        }
      }
      abrirModal('modal-item-estoque');
    }

    function salvarItemEstoque(e) {
      e.preventDefault();
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaEstoque();
      const idExist = document.getElementById('est-i-id').value;
      const dados = {
        nome: document.getElementById('est-i-nome').value.trim(),
        categoria: document.getElementById('est-i-cat').value,
        unidade: document.getElementById('est-i-un').value,
        qtd: parseFloat(document.getElementById('est-i-qtd').value) || 0,
        min: parseFloat(document.getElementById('est-i-min').value) || 0,
        custoUnit: parseFloat(document.getElementById('est-i-custo').value) || 0,
        vendaUnit: parseFloat(document.getElementById('est-i-venda').value) || 0
      };

      if (idExist) {
        const idx = lista.findIndex(x => x.id === idExist);
        if (idx !== -1) lista[idx] = { ...lista[idx], ...dados };
      } else {
        lista.unshift({ id: 'EST-' + String(Date.now()).slice(-4), ...dados });
      }
      salvarListaEstoque(lista);
      fecharModal('modal-item-estoque');
      renderizarModuloEstoque();
    }

    function reporItemEstoque(itemId) {
      const lista = obterListaEstoque();
      const it = lista.find(x => x.id === itemId);
      if (!it) return;
      const entrada = prompt(`📥 Reposição de Estoque — ${it.nome}\nEstoque atual: ${it.qtd} ${it.unidade}\n\nQuantos ${it.unidade} chegaram?`, '5');
      if (entrada === null) return;
      const num = parseFloat(String(entrada).replace(',', '.'));
      if (isNaN(num) || num <= 0) return;
      it.qtd = Number((Number(it.qtd) + num).toFixed(2));
      salvarListaEstoque(lista);
      renderizarModuloEstoque();
    }

    function excluirItemEstoque(itemId) {
      const lista = obterListaEstoque();
      const it = lista.find(x => x.id === itemId);
      if (!it) return;
      if (!confirm(`Excluir "${it.nome}" do estoque?`)) return;
      salvarListaEstoque(lista.filter(x => x.id !== itemId));
      renderizarModuloEstoque();
    }

    function abrirModalSaidaEstoque(osIdPre = null, itemIdPre = null) {
      const selOS = document.getElementById('saida-os-select');
      const selIt = document.getElementById('saida-item-select');
      const osLista = obterListaOS();
      const itLista = obterListaEstoque();

      if (osLista.length === 0) {
        alert('Cadastre pelo menos uma Ordem de Serviço antes de enviar materiais.');
        return;
      }
      if (itLista.length === 0) {
        alert('Cadastre pelo menos um item no Estoque primeiro.');
        return;
      }

      if (selOS) {
        selOS.innerHTML = osLista.map(o =>
          `<option value="${escHtml(o.id)}">${escHtml(o.id)} — ${escHtml(o.cliente)} (👷 ${escHtml(o.tecnicoNome || 'Sem técnico')})</option>`
        ).join('');
        if (osIdPre && osLista.some(o => o.id === osIdPre)) selOS.value = osIdPre;
      }

      if (selIt) {
        selIt.innerHTML = itLista.map(i =>
          `<option value="${escHtml(i.id)}">${escHtml(i.nome)} — Disp: ${i.qtd} ${escHtml(i.unidade)}</option>`
        ).join('');
        if (itemIdPre && itLista.some(i => i.id === itemIdPre)) selIt.value = itemIdPre;
      }

      document.getElementById('saida-qtd').value = '1';
      document.getElementById('saida-obs').value = '';
      atualizarInfoOSSaidaEstoque();
      atualizarCalculoSaidaEstoque();
      abrirModal('modal-saida-estoque');
    }

    function atualizarInfoOSSaidaEstoque() {
      const box = document.getElementById('saida-os-info-box');
      const osId = document.getElementById('saida-os-select')?.value;
      const os = obterListaOS().find(o => o.id === osId);
      if (!box || !os) return;
      box.innerHTML = `
        <div><strong>📋 ${escHtml(os.id)}</strong> • ${escHtml(os.tipoServ || 'Atendimento')}</div>
        <div>👤 <strong>Cliente:</strong> ${escHtml(os.cliente)}</div>
        <div style="color:#0369a1;font-weight:800;margin-top:2px;">👷 Técnico Responsável pela O.S.: ${escHtml(os.tecnicoNome || 'Não definido')}</div>
      `;
    }

    function atualizarCalculoSaidaEstoque() {
      const itId = document.getElementById('saida-item-select')?.value;
      const qtd  = parseFloat(document.getElementById('saida-qtd')?.value) || 0;
      const it   = obterListaEstoque().find(i => i.id === itId);
      if (!it) return;
      const vendaSug = Number((qtd * Number(it.vendaUnit || 0)).toFixed(2));
      const vendaEl = document.getElementById('saida-venda-total');
      if (vendaEl) vendaEl.value = vendaSug;
      atualizarLucroManualSaida();
    }

    function atualizarLucroManualSaida() {
      const itId = document.getElementById('saida-item-select')?.value;
      const qtd  = parseFloat(document.getElementById('saida-qtd')?.value) || 0;
      const vendaTotal = parseFloat(document.getElementById('saida-venda-total')?.value) || 0;
      const it   = obterListaEstoque().find(i => i.id === itId);
      const box  = document.getElementById('saida-lucro-preview');
      if (!it || !box) return;
      const custoTotal = qtd * Number(it.custoUnit || 0);
      const lucro = vendaTotal - custoTotal;
      box.innerHTML = `Custo do Estoque: <strong>${formatarMoedaBR(custoTotal)}</strong> &nbsp;•&nbsp; Lucro Real: <strong style="color:${lucro >= 0 ? '#15803d' : '#dc2626'};">${formatarMoedaBR(lucro)}</strong>`;
    }

    function confirmarSaidaMaterialOS(e) {
      e.preventDefault();
      const osId = document.getElementById('saida-os-select').value;
      const itId = document.getElementById('saida-item-select').value;
      const qtd  = parseFloat(document.getElementById('saida-qtd').value) || 0;
      const vendaTotal = parseFloat(document.getElementById('saida-venda-total').value) || 0;
      const obs  = document.getElementById('saida-obs').value.trim();

      const listaEst = obterListaEstoque();
      const it = listaEst.find(i => i.id === itId);
      const os = obterListaOS().find(o => o.id === osId);
      if (!it || !os || qtd <= 0) return;

      if (qtd > Number(it.qtd)) {
        if (!confirm(`⚠️ Atenção: você está enviando ${qtd} ${it.unidade}, mas o estoque atual é ${it.qtd} ${it.unidade}. Deseja continuar e zerar o saldo?`)) return;
      }

      it.qtd = Math.max(0, Number((Number(it.qtd) - qtd).toFixed(2)));
      salvarListaEstoque(listaEst);

      const custoTotal = Number((qtd * Number(it.custoUnit || 0)).toFixed(2));
      const lucroReal  = Number((vendaTotal - custoTotal).toFixed(2));

      const movs = obterMovimentosEstoque();
      movs.unshift({
        id: 'MOV-' + String(Date.now()).slice(-5),
        dataHora: new Date().toLocaleString('pt-BR'),
        osId: os.id,
        cliente: os.cliente,
        tecnicoId: os.tecnicoId || '',
        tecnicoNome: os.tecnicoNome || 'Não definido',
        itemId: it.id,
        itemNome: it.nome,
        unidade: it.unidade,
        qtd,
        custoUnit: Number(it.custoUnit || 0),
        custoTotal,
        vendaTotal,
        lucroReal,
        obs
      });
      salvarMovimentosEstoque(movs);
      if (typeof registrarAuditoria === 'function') registrarAuditoria('SAIDA_ESTOQUE', `${qtd} ${it.unidade} de ${it.nome} p/ ${os.id} (Técnico: ${os.tecnicoNome})`);

      fecharModal('modal-saida-estoque');
      renderizarModuloEstoque();
      renderizarQuadroOS();
      alert(`✅ Enviado ${qtd} ${it.unidade} de "${it.nome}" para a O.S. ${os.id} (Técnico: ${os.tecnicoNome})!\n\n💰 Lucro Real registrado: ${formatarMoedaBR(lucroReal)}`);
    }

    function imprimirRelatorioEstoquePDF() {
      const itens = obterListaEstoque();
      const movs  = obterMovimentosEstoque();
      const valorEstoque = itens.reduce((s, i) => s + (Number(i.qtd || 0) * Number(i.custoUnit || 0)), 0);
      const qtdBaixo = itens.filter(i => Number(i.qtd) <= Number(i.min)).length;
      const custoOS  = movs.reduce((s, m) => s + Number(m.custoTotal || 0), 0);
      const vendaOS  = movs.reduce((s, m) => s + Number(m.vendaTotal || 0), 0);
      const lucroOS  = movs.reduce((s, m) => s + Number(m.lucroReal || 0), 0);
      const logoUrl  = window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'img/Logo%20KlimaTek%20em%20azul%20met%C3%A1lico%20e%20swooshes%20brilhantes.png';

      const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório de Estoque &amp; Materiais por O.S. — KLIMATEK</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 10.5px; line-height: 1.45; }
    .hdr { display: flex; align-items: center; justify-content: space-between; border-bottom: 2.5px solid #0b1324; padding-bottom: 10px; margin-bottom: 14px; }
    .logo { height: 40px; background: #0b1324; padding: 5px 10px; border-radius: 8px; }
    .ttl { font-size: 14px; font-weight: 900; color: #0b1324; }
    .sub { font-size: 9.5px; color: #475569; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; }
    .kpi span { display: block; font-size: 8.5px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi strong { font-size: 12.5px; color: #0b1324; }
    h3 { font-size: 11.5px; color: #0b1324; margin: 12px 0 6px; border-left: 3.5px solid #0284c7; padding-left: 8px; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
    th { background: #0b1324; color: #ffffff; font-size: 9.5px; }
    tr:nth-child(even) td { background: #f8fafc; }
    .low { color: #dc2626; font-weight: 800; }
    .ok { color: #15803d; font-weight: 700; }
    .foot { margin-top: 22px; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 8px; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:10px;">
      <img src="${logoUrl}" alt="KLIMATEK" class="logo" />
      <div>
        <div class="ttl">RELATÓRIO DE ESTOQUE &amp; MATERIAIS POR O.S.</div>
        <div class="sub">KLIMATEK Climatização &amp; Sistemas HVAC • Controle de Almoxarifado e Lucro Real</div>
      </div>
    </div>
    <div style="text-align:right;font-size:9.5px;">
      <strong>Emitido em:</strong><br/>${new Date().toLocaleString('pt-BR')}
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><span>Valor em Estoque</span><strong>${formatarMoedaBR(valorEstoque)}</strong></div>
    <div class="kpi"><span>Itens Estoque Baixo</span><strong style="color:${qtdBaixo > 0 ? '#dc2626' : '#15803d'};">${qtdBaixo} de ${itens.length}</strong></div>
    <div class="kpi"><span>Custo Enviado p/ O.S.</span><strong>${formatarMoedaBR(custoOS)}</strong></div>
    <div class="kpi"><span>Lucro Real Materiais</span><strong style="color:#15803d;">${formatarMoedaBR(lucroOS)}</strong></div>
  </div>

  <h3>1. Posição Atual do Estoque (${itens.length} itens)</h3>
  <table>
    <thead>
      <tr><th>Item</th><th>Categoria</th><th>Qtd Atual</th><th>Mín.</th><th>Status</th><th>Custo Unit.</th><th>Total Estoque</th></tr>
    </thead>
    <tbody>
      ${itens.map(i => {
        const baixo = Number(i.qtd) <= Number(i.min);
        return `<tr>
          <td><strong>${escHtml(i.nome)}</strong></td>
          <td>${escHtml(i.categoria)}</td>
          <td>${i.qtd} ${escHtml(i.unidade)}</td>
          <td>${i.min} ${escHtml(i.unidade)}</td>
          <td class="${baixo ? 'low' : 'ok'}">${baixo ? 'BAIXO / REPOR' : 'OK'}</td>
          <td>${formatarMoedaBR(i.custoUnit)}</td>
          <td><strong>${formatarMoedaBR(Number(i.qtd) * Number(i.custoUnit))}</strong></td>
        </tr>`;
      }).join('')}
    </tbody>
  </table>

  <h3>2. Materiais Enviados por Ordem de Serviço &amp; Técnico (${movs.length} registros)</h3>
  ${movs.length === 0 ? '<p style="color:#64748b;padding:8px 0;">Nenhuma saída de material registrada para O.S. até o momento.</p>' : `
  <table>
    <thead>
      <tr><th>Data</th><th>O.S.</th><th>Técnico</th><th>Cliente</th><th>Material</th><th>Qtd</th><th>Custo</th><th>Cobrado</th><th>Lucro Real</th></tr>
    </thead>
    <tbody>
      ${movs.map(m => `<tr>
        <td>${escHtml(m.dataHora)}</td>
        <td><strong>${escHtml(m.osId)}</strong></td>
        <td><strong>${escHtml(m.tecnicoNome)}</strong></td>
        <td>${escHtml(m.cliente)}</td>
        <td>${escHtml(m.itemNome)}</td>
        <td>${m.qtd} ${escHtml(m.unidade)}</td>
        <td>${formatarMoedaBR(m.custoTotal)}</td>
        <td>${formatarMoedaBR(m.vendaTotal)}</td>
        <td class="ok"><strong>${formatarMoedaBR(m.lucroReal)}</strong></td>
      </tr>`).join('')}
      <tr>
        <td colspan="6" style="text-align:right;"><strong>TOTAIS:</strong></td>
        <td><strong>${formatarMoedaBR(custoOS)}</strong></td>
        <td><strong>${formatarMoedaBR(vendaOS)}</strong></td>
        <td class="ok"><strong>${formatarMoedaBR(lucroOS)}</strong></td>
      </tr>
    </tbody>
  </table>`}

  <div class="foot">
    <span>Responsável: ${escHtml(tecnicoLogado?.nome || 'Rhaony')} — Gerência KLIMATEK</span>
    <span>Documento interno de controle de almoxarifado</span>
  </div>
  <script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;

      const win = window.open('', '_blank');
      if (!win) { alert('Permita pop-ups para imprimir o relatório de estoque.'); return; }
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
    }
