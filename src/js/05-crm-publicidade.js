    /* ============================================================
       MÓDULO CRM AMPLIX — GESTÃO COMERCIAL, CLIENTES & PUBLICIDADE
    ============================================================ */

    let filtroFunilCRMAtual = 'todos';
    let filtroPubCRMAtual = 'todos';
    let novoCicloPubSelecionado = 30;

    function obterHojeISO() {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function somarDiasISO(dataISO, dias) {
      const base = dataISO ? new Date(dataISO + 'T12:00:00') : new Date();
      base.setDate(base.getDate() + Number(dias || 0));
      const y = base.getFullYear();
      const m = String(base.getMonth() + 1).padStart(2, '0');
      const day = String(base.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function formatarDataBR(dataISO) {
      if (!dataISO) return '—';
      const partes = dataISO.split('-');
      if (partes.length !== 3) return dataISO;
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    function calcularDiffDiasHoje(dataISO) {
      if (!dataISO) return null;
      const hoje = new Date(obterHojeISO() + 'T12:00:00');
      const alvo = new Date(dataISO + 'T12:00:00');
      return Math.round((alvo - hoje) / (1000 * 60 * 60 * 24));
    }

    function inicializarBancoCRM() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      const hoje = obterHojeISO();
      if (!localStorage.getItem('klimatek_crm_db')) {
        const dadosIniciaisCRM = [
          {
            id: 'CRM-LEAD-201',
            nome: 'Beatriz Vasconcelos',
            tipoPessoa: 'PF',
            telefone: '(11) 98711-2233',
            email: 'beatriz.vasc@gmail.com',
            endereco: 'Rua Oscar Freire, 920, Apto 110 - Jardins, São Paulo - SP',
            statusFunil: 'lead',
            aparelhos: '3x Multi-Split Inverter 9.000 BTU',
            valorPotencial: 'R$ 5.400,00',
            origem: 'Formulário do Site',
            dataCadastro: hoje,
            obs: 'Lead interessado em climatizar 3 quartos. Solicitou visita técnica para avaliação da tubulação de cobre.',
            osHistorico: [],
            pubCiclo: 30,
            pubProximaData: hoje,
            pubUltimaData: '',
            pubHistorico: []
          },
          {
            id: 'CRM-ORC-202',
            nome: 'Condomínio Edifício Mirante',
            tipoPessoa: 'PJ',
            telefone: '(11) 97123-8899',
            email: 'sindico@edificiomirante.com.br',
            endereco: 'Av. Angélica, 1200 - Higienópolis, São Paulo - SP',
            statusFunil: 'orcamento',
            aparelhos: 'Plano PMOC para 14 aparelhos Splits e Cassetes',
            valorPotencial: 'R$ 2.200,00/mês',
            origem: 'Indicação Comercial',
            dataCadastro: hoje,
            obs: 'Proposta comercial de PMOC enviada ao síndico. Aguardando votação em assembleia.',
            osHistorico: [],
            pubCiclo: 60,
            pubProximaData: somarDiasISO(hoje, 3),
            pubUltimaData: '',
            pubHistorico: []
          },
          {
            id: 'CRM-CTR-203',
            nome: 'Panificadora Bella Paulista',
            tipoPessoa: 'PJ',
            telefone: '(11) 96544-3322',
            email: 'gerencia@bellapaulista.com.br',
            endereco: 'Rua Haddock Lobo, 354 - Cerqueira César, São Paulo - SP',
            statusFunil: 'contrato',
            aparelhos: '4x Cassete 36.000 BTU + Cortina de Ar',
            valorPotencial: 'R$ 1.650,00/mês',
            origem: 'Contrato Recorrente',
            dataCadastro: hoje,
            obs: 'Contrato PMOC ativo com manutenções preventivas quinzenais nas câmaras frias e salão.',
            osHistorico: [],
            pubCiclo: 90,
            pubProximaData: somarDiasISO(hoje, 14),
            pubUltimaData: '',
            pubHistorico: []
          }
        ];

        // Sincroniza também os clientes que já estão cadastrados nas Ordens de Serviço
        try {
          const todasOS = (typeof obterListaOS === 'function') ? obterListaOS() : [];
          todasOS.forEach((os, idx) => {
            if (!os.cliente) return;
            const jaExiste = dadosIniciaisCRM.find(c => c.nome.toLowerCase() === os.cliente.toLowerCase());
            if (!jaExiste) {
              const isPJ = (os.cpf && os.cpf.includes('/')) || os.cliente.toLowerCase().includes('ltda') || os.cliente.toLowerCase().includes('tech') || os.cliente.toLowerCase().includes('advocacia');
              const cicloPadrao = idx === 0 ? 30 : idx === 1 ? 60 : 90;
              const diasAte = idx === 0 ? 0 : idx === 1 ? 5 : 22;
              dadosIniciaisCRM.push({
                id: 'CRM-OS-' + os.id.replace(/\D/g, ''),
                nome: os.cliente,
                tipoPessoa: isPJ ? 'PJ' : 'PF',
                telefone: os.telefone || '',
                email: (os.email && os.email !== '—') ? os.email : '',
                endereco: os.endereco || '',
                statusFunil: 'ativo',
                aparelhos: `${os.marca || ''} ${os.modelo || ''} ${os.btu || ''} (${os.tipoEq || 'Split'})`.trim(),
                valorPotencial: os.status === 'finalizado' ? 'Concluído' : 'Em Execução',
                origem: 'O.S. #' + os.id,
                dataCadastro: os.dataAgendada || hoje,
                obs: `Cliente com O.S. cadastrada (${os.tipoServ || 'Serviço Klimatek'}). ${os.desc || ''}`,
                osHistorico: [os.id],
                pubCiclo: cicloPadrao,
                pubProximaData: somarDiasISO(hoje, diasAte),
                pubUltimaData: '',
                pubHistorico: []
              });
            }
          });
        } catch (e) {
          console.warn('Erro ao sincronizar OSs para seed CRM:', e);
        }

        localStorage.setItem('klimatek_crm_db', JSON.stringify(dadosIniciaisCRM));
      } else {
        // Migração automática para contatos antigos sem etiqueta de publicidade
        try {
          const atual = JSON.parse(localStorage.getItem('klimatek_crm_db') || '[]');
          let alterado = false;
          atual.forEach((c, i) => {
            if (typeof c.pubCiclo === 'undefined') {
              alterado = true;
              if (i === 0) { c.pubCiclo = 30; c.pubProximaData = hoje; }
              else if (i === 1) { c.pubCiclo = 60; c.pubProximaData = somarDiasISO(hoje, 3); }
              else if (i === 2) { c.pubCiclo = 90; c.pubProximaData = somarDiasISO(hoje, 14); }
              else { c.pubCiclo = 90; c.pubProximaData = somarDiasISO(hoje, 20 + (i * 5)); }
              c.pubUltimaData = c.pubUltimaData || '';
              c.pubHistorico = c.pubHistorico || [];
            }
          });
          if (alterado) {
            localStorage.setItem('klimatek_crm_db', JSON.stringify(atual));
          }
        } catch (errMig) {}
      }
    }

    function obterListaCRM() {
      inicializarBancoCRM();
      try {
        return JSON.parse(localStorage.getItem('klimatek_crm_db') || '[]');
      } catch (e) {
        return [];
      }
    }

    function salvarListaCRM(lista) {
      localStorage.setItem('klimatek_crm_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_crm_db', lista);
    }

    function atualizarBadgeCRM() {
      const badge = document.getElementById('badge-crm-total');
      if (!badge) return;
      const lista = obterListaCRM();
      badge.textContent = lista.length;
    }

    // Sincronização automática O.S. -> CRM (já cria etiqueta de 90 dias para retorno!)
    function sincronizarClienteOSnoCRM(novaOS) {
      if (!novaOS || !novaOS.cliente) return;
      const lista = obterListaCRM();
      const hoje = obterHojeISO();
      const telLimpo = (novaOS.telefone || '').replace(/\D/g, '');
      const nomeNorm = novaOS.cliente.trim().toLowerCase();

      let cliente = lista.find(c => {
        const cTel = (c.telefone || '').replace(/\D/g, '');
        const cNome = (c.nome || '').trim().toLowerCase();
        return (telLimpo && cTel && telLimpo === cTel) || (cNome === nomeNorm);
      });

      const aparelhoDesc = `${novaOS.marca || ''} ${novaOS.btu || ''} (${novaOS.tipoEq || 'Split'})`.trim();

      if (cliente) {
        if (!cliente.osHistorico) cliente.osHistorico = [];
        if (!cliente.osHistorico.includes(novaOS.id)) {
          cliente.osHistorico.push(novaOS.id);
        }
        if (cliente.statusFunil === 'lead' || cliente.statusFunil === 'orcamento') {
          cliente.statusFunil = 'ativo';
        }
        if (!cliente.endereco && novaOS.endereco) cliente.endereco = novaOS.endereco;
        if (!cliente.email && novaOS.email && novaOS.email !== '—') cliente.email = novaOS.email;
        if (aparelhoDesc) cliente.aparelhos = aparelhoDesc;
        cliente.obs = (cliente.obs ? cliente.obs + '\n' : '') + `[O.S. #${novaOS.id}] ${novaOS.tipoServ}: ${novaOS.desc || ''}`;
      } else {
        const isPJ = (novaOS.cpf && novaOS.cpf.includes('/')) || novaOS.cliente.toLowerCase().includes('ltda') || novaOS.cliente.toLowerCase().includes('tech') || novaOS.cliente.toLowerCase().includes('consult');
        cliente = {
          id: 'CRM-' + Date.now(),
          nome: novaOS.cliente.trim(),
          tipoPessoa: isPJ ? 'PJ' : 'PF',
          telefone: novaOS.telefone || '',
          email: (novaOS.email && novaOS.email !== '—') ? novaOS.email : '',
          endereco: novaOS.endereco || '',
          statusFunil: 'ativo',
          aparelhos: aparelhoDesc,
          valorPotencial: 'Em Execução',
          origem: 'O.S. #' + novaOS.id,
          dataCadastro: novaOS.dataAgendada || hoje,
          obs: `Cadastrado automaticamente via O.S. #${novaOS.id} (${novaOS.tipoServ}). ${novaOS.desc || ''}`,
          osHistorico: [novaOS.id],
          etiquetaNovo: true,
          pubCiclo: 0,
          pubProximaData: '',
          pubUltimaData: '',
          pubHistorico: []
        };
        lista.unshift(cliente);
      }

      salvarListaCRM(lista);
      atualizarBadgeCRM();
    }

    function filtrarFunilCRM(status, btnElement) {
      filtroFunilCRMAtual = status;
      document.querySelectorAll('.crm-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnElement) btnElement.classList.add('active');
      renderizarCRM();
    }

    function filtrarPublicidadeCRM(periodo, btnElement) {
      filtroPubCRMAtual = periodo;
      document.querySelectorAll('.crm-pub-btn').forEach(b => b.classList.remove('active'));
      if (btnElement) btnElement.classList.add('active');
      renderizarCRM();
    }

    function obterStatusPublicidadeInfo(c) {
      if (!c.pubCiclo || Number(c.pubCiclo) === 0 || !c.pubProximaData) {
        const semHistorico = !c.pubUltimaData && (!Array.isArray(c.pubHistorico) || c.pubHistorico.length === 0);
        if (c.etiquetaNovo || semHistorico) {
          return {
            classe: 'pub-novo',
            texto: 'NOVO • Programar Publicidade',
            diff: null,
            urgente: false,
            ehNovo: true
          };
        }
        return {
          classe: 'pub-none',
          texto: '🏷️ Sem etiqueta de publicidade',
          diff: null,
          urgente: false,
          ehNovo: false
        };
      }
      const diff = calcularDiffDiasHoje(c.pubProximaData);
      const cicloLabel = `${c.pubCiclo}d`;
      const dataFmt = formatarDataBR(c.pubProximaData);

      if (diff < 0) {
        const atraso = Math.abs(diff);
        return {
          classe: 'pub-urgente',
          texto: `🔥 Atrasada há ${atraso}d • ${dataFmt} (${cicloLabel})`,
          diff,
          urgente: true
        };
      }
      if (diff === 0) {
        return {
          classe: 'pub-urgente',
          texto: `🔥 Enviar Publicidade HOJE (${cicloLabel})`,
          diff,
          urgente: true
        };
      }
      if (diff <= 7) {
        return {
          classe: 'pub-semana',
          texto: `📅 Publicidade em ${diff} ${diff === 1 ? 'dia' : 'dias'} • ${dataFmt} (${cicloLabel})`,
          diff,
          urgente: false
        };
      }
      if (diff <= 30) {
        return {
          classe: 'pub-mes',
          texto: `🗓️ Publicidade em ${diff} dias • ${dataFmt} (${cicloLabel})`,
          diff,
          urgente: false
        };
      }
      return {
        classe: 'pub-futuro',
        texto: `📣 Agendada p/ ${dataFmt} (${cicloLabel})`,
        diff,
        urgente: false
      };
    }

    function renderizarCRM() {
      const lista = obterListaCRM();
      const container = document.getElementById('crm-cards-container');
      if (!container) return;

      // Atualizar contadores do funil
      const cTotal      = lista.length;
      const cLead       = lista.filter(c => c.statusFunil === 'lead').length;
      const cOrcamento  = lista.filter(c => c.statusFunil === 'orcamento').length;
      const cAtivo      = lista.filter(c => c.statusFunil === 'ativo').length;
      const cContrato   = lista.filter(c => c.statusFunil === 'contrato').length;

      // Atualizar contadores do Radar de Publicidade (Novos / Hoje / Semana / Mês / Sem etiqueta)
      const cPubNovos = lista.filter(c => obterStatusPublicidadeInfo(c).ehNovo).length;
      const cPubHoje = lista.filter(c => {
        if (!c.pubCiclo || !c.pubProximaData) return false;
        return calcularDiffDiasHoje(c.pubProximaData) <= 0;
      }).length;
      const cPubSemana = lista.filter(c => {
        if (!c.pubCiclo || !c.pubProximaData) return false;
        return calcularDiffDiasHoje(c.pubProximaData) <= 7;
      }).length;
      const cPubMes = lista.filter(c => {
        if (!c.pubCiclo || !c.pubProximaData) return false;
        return calcularDiffDiasHoje(c.pubProximaData) <= 30;
      }).length;
      const cPubSem = lista.filter(c => !c.pubCiclo || Number(c.pubCiclo) === 0 || !c.pubProximaData).length;

      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      setTxt('crm-stat-total', cTotal);
      setTxt('crm-stat-leads', cLead);
      setTxt('crm-stat-orcamentos', cOrcamento);
      setTxt('crm-stat-ativos', cAtivo);
      setTxt('count-crm-todos', cTotal);
      setTxt('count-crm-lead', cLead);
      setTxt('count-crm-orcamento', cOrcamento);
      setTxt('count-crm-ativo', cAtivo);
      setTxt('count-crm-contrato', cContrato);

      setTxt('count-pub-todos', cTotal);
      setTxt('count-pub-novos', cPubNovos);
      setTxt('count-pub-hoje', cPubHoje);
      setTxt('count-pub-semana', cPubSemana);
      setTxt('count-pub-mes', cPubMes);
      setTxt('count-pub-sem', cPubSem);

      atualizarBadgeCRM();

      // Aplicar filtros de busca, funil e radar de publicidade
      const buscaInput = document.getElementById('crm-busca');
      const termo = buscaInput ? buscaInput.value.toLowerCase().trim() : '';

      let listaExibicao = [...lista];
      if (filtroFunilCRMAtual !== 'todos') {
        listaExibicao = listaExibicao.filter(c => c.statusFunil === filtroFunilCRMAtual);
      }

      if (filtroPubCRMAtual === 'novo') {
        listaExibicao = listaExibicao.filter(c => obterStatusPublicidadeInfo(c).ehNovo);
      } else if (filtroPubCRMAtual === 'hoje') {
        listaExibicao = listaExibicao.filter(c => c.pubCiclo && c.pubProximaData && calcularDiffDiasHoje(c.pubProximaData) <= 0);
      } else if (filtroPubCRMAtual === 'semana') {
        listaExibicao = listaExibicao.filter(c => c.pubCiclo && c.pubProximaData && calcularDiffDiasHoje(c.pubProximaData) <= 7);
      } else if (filtroPubCRMAtual === 'mes') {
        listaExibicao = listaExibicao.filter(c => c.pubCiclo && c.pubProximaData && calcularDiffDiasHoje(c.pubProximaData) <= 30);
      } else if (filtroPubCRMAtual === 'sem') {
        listaExibicao = listaExibicao.filter(c => !c.pubCiclo || Number(c.pubCiclo) === 0 || !c.pubProximaData);
      }

      if (termo) {
        listaExibicao = listaExibicao.filter(c => {
          return (c.id && c.id.toLowerCase().includes(termo)) ||
                 (c.nome && c.nome.toLowerCase().includes(termo)) ||
                 (c.telefone && c.telefone.toLowerCase().includes(termo)) ||
                 (c.email && c.email.toLowerCase().includes(termo)) ||
                 (c.endereco && c.endereco.toLowerCase().includes(termo)) ||
                 (c.aparelhos && c.aparelhos.toLowerCase().includes(termo)) ||
                 (c.obs && c.obs.toLowerCase().includes(termo));
        });
      }

      // Quando filtrando por período de publicidade, ordenar pelos mais urgentes primeiro
      if (filtroPubCRMAtual === 'hoje' || filtroPubCRMAtual === 'semana' || filtroPubCRMAtual === 'mes') {
        listaExibicao.sort((a, b) => (calcularDiffDiasHoje(a.pubProximaData) ?? 9999) - (calcularDiffDiasHoje(b.pubProximaData) ?? 9999));
      }

      // ===== Organização: ordenação, índice A–Z e visão em lista =====
      const ordem = document.getElementById('crm-ordenacao')?.value || 'nome-asc';
      const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const letraDe = c => { const l = norm(c.nome).charAt(0).toUpperCase(); return /[A-Z]/.test(l) ? l : '#'; };
      const qtdOS = c => contarOSDoCliente(c);

      // Monta barra A–Z com base na lista já filtrada (antes do filtro de letra)
      const letrasDisponiveis = new Set(listaExibicao.map(letraDe));
      const azBar = document.getElementById('crm-az-bar');
      if (azBar) {
        const letras = ['TODOS', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'];
        azBar.innerHTML = letras.map(l => {
          const ativo = (l === 'TODOS' && filtroLetraCRM === 'todos') || l === filtroLetraCRM;
          const desab = l !== 'TODOS' && !letrasDisponiveis.has(l);
          return `<button class="crm-az-btn ${ativo ? 'active' : ''}" ${desab ? 'disabled' : ''} onclick="filtrarLetraCRM('${l === 'TODOS' ? 'todos' : l}')">${l === 'TODOS' ? 'Todos' : l}</button>`;
        }).join('');
      }
      if (filtroLetraCRM !== 'todos') {
        listaExibicao = listaExibicao.filter(c => letraDe(c) === filtroLetraCRM);
      }

      if (!(filtroPubCRMAtual === 'hoje' || filtroPubCRMAtual === 'semana' || filtroPubCRMAtual === 'mes')) {
        listaExibicao.sort((a, b) => {
          if (ordem === 'nome-desc') return norm(b.nome).localeCompare(norm(a.nome));
          if (ordem === 'recentes') return String(b.dataCadastro || '').localeCompare(String(a.dataCadastro || ''));
          if (ordem === 'mais-os') return qtdOS(b) - qtdOS(a);
          if (ordem === 'publicidade') return (calcularDiffDiasHoje(a.pubProximaData) ?? 99999) - (calcularDiffDiasHoje(b.pubProximaData) ?? 99999);
          return norm(a.nome).localeCompare(norm(b.nome));
        });
      }

      const countInfo = document.getElementById('crm-count-info');
      if (countInfo) countInfo.innerHTML = `Mostrando <strong>${listaExibicao.length}</strong> de <strong>${lista.length}</strong> clientes cadastrados${filtroLetraCRM !== 'todos' ? ` • Letra <strong>${filtroLetraCRM}</strong>` : ''}`;

      document.getElementById('crm-view-lista')?.classList.toggle('active', visaoCRMAtual === 'lista');
      document.getElementById('crm-view-cards')?.classList.toggle('active', visaoCRMAtual === 'cards');

      if (listaExibicao.length > 0 && visaoCRMAtual === 'lista') {
        let letraAtual = '';
        const agruparPorLetra = ordem === 'nome-asc' || ordem === 'nome-desc';
        const linhas = listaExibicao.map(c => {
          const tel = (c.telefone || '').replace(/\D/g, '');
          const pubInfo = obterStatusPublicidadeInfo(c);
          const funil = { lead: ['badge-lead', 'Lead'], orcamento: ['badge-orcamento', 'Orçamento'], ativo: ['badge-ativo', 'Ativo'], contrato: ['badge-contrato', 'PMOC'] }[c.statusFunil] || ['badge-lead', 'Lead'];
          const ini = (c.nome || '?').split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase();
          const ult = ultimoAtendimentoCliente(c);
          let sep = '';
          const l = letraDe(c);
          if (agruparPorLetra && l !== letraAtual) { letraAtual = l; sep = `<tr class="letra-sep"><td colspan="7">${l}</td></tr>`; }
          return `${sep}
            <tr onclick="abrirFichaCliente('${c.id}')">
              <td>
                <div style="display:flex;align-items:center;gap:10px;">
                  <div class="crm-avatar ${c.tipoPessoa === 'PJ' ? 'pj' : ''}">${ini}</div>
                  <div>
                    <div style="font-weight:800;color:#0b1324;">${c.nome}</div>
                    <div style="font-size:0.7rem;color:#94a3b8;">${c.tipoPessoa || 'PF'}${c.cpfCnpj ? ` • ${c.tipoPessoa === 'PJ' ? 'CNPJ' : 'CPF'}: ${escHtml(c.cpfCnpj)}` : ` • ${c.id}`}</div>
                  </div>
                </div>
              </td>
              <td>${c.telefone || '—'}<div style="font-size:0.72rem;color:#94a3b8;">${c.email || ''}</div></td>
              <td style="max-width:220px;">${c.endereco || '—'}</td>
              <td><span class="crm-funil-badge ${funil[0]}">${funil[1]}</span></td>
              <td style="text-align:center;font-weight:800;color:#0284c7;">${qtdOS(c)}</td>
              <td style="min-width:195px;"><div style="font-weight:600;margin-bottom:4px;">${ult ? formatarDataBR(ult) : '—'}</div><div><span class="pub-tag-badge ${pubInfo.classe}">${pubInfo.texto}</span></div></td>
              <td onclick="event.stopPropagation()">
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  <button class="crm-action-btn primary" style="padding:5px 9px;font-size:0.72rem;" onclick="abrirFichaCliente('${c.id}')">📂 Ficha</button>
                  ${tel.length >= 10 ? `<a class="crm-wa-btn" style="margin-left:0;" href="https://wa.me/55${tel}" target="_blank">💬</a>` : ''}
                  <button class="crm-action-btn" style="padding:5px 9px;font-size:0.72rem;" onclick="abrirModalFormCRM('${c.id}')">✏️</button>
                </div>
              </td>
            </tr>`;
        }).join('');

        container.innerHTML = `
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Cliente</th><th>Contato</th><th>Endereço</th><th>Funil</th><th style="text-align:center;">O.S.</th><th>Último Atend. / Publicidade</th><th>Ações</th></tr></thead>
              <tbody>${linhas}</tbody>
            </table>
          </div>`;
        return;
      }

      if (listaExibicao.length === 0) {
        container.innerHTML = `
          <div class="crm-empty-state">
            <span>📣</span>
            <div>Nenhuma atividade ou contato encontrado com os filtros atuais.</div>
            <button class="crm-action-btn primary" onclick="filtrarPublicidadeCRM('todos', document.getElementById('pub-filter-todos'))" style="margin-top:8px;">Mostrar Todos os Contatos</button>
          </div>
        `;
        return;
      }

      container.innerHTML = listaExibicao.map(c => {
        const telLimpo = (c.telefone || '').replace(/\D/g, '');
        const msgWa = encodeURIComponent(`Olá ${c.nome}! Aqui é da equipe técnica e comercial da AMPLIX Climatização. Como podemos te ajudar hoje?`);
        const linkWa = telLimpo.length >= 10 ? `https://wa.me/55${telLimpo}?text=${msgWa}` : '#';
        const linkMap = c.endereco ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.endereco)}` : '#';

        let funilClass = 'badge-lead';
        let funilLabel = '🟣 Lead / Prospect';
        if (c.statusFunil === 'orcamento') {
          funilClass = 'badge-orcamento';
          funilLabel = '🟡 Em Orçamento';
        } else if (c.statusFunil === 'ativo') {
          funilClass = 'badge-ativo';
          funilLabel = '🟢 Cliente Ativo';
        } else if (c.statusFunil === 'contrato') {
          funilClass = 'badge-contrato';
          funilLabel = '🔵 Contrato PMOC';
        }

        const pubInfo = obterStatusPublicidadeInfo(c);
        const ultimaPubTxt = c.pubUltimaData ? ` • Última enviada: ${formatarDataBR(c.pubUltimaData)}` : '';

        const chipsOS = (c.osHistorico && c.osHistorico.length > 0)
          ? `<div class="crm-info-item"><span style="font-size:0.95rem;">📋</span> <div><strong style="color:var(--cyan);">O.S. Vinculadas:</strong> <span class="crm-chips-wrap">${c.osHistorico.map(o => `<span class="os-chip">${o}</span>`).join(' ')}</span></div></div>`
          : '';

        const obsHtml = c.obs ? `<div class="crm-client-obs">📝 <strong>Histórico Comercial:</strong> ${c.obs}</div>` : '';

        return `
          <div class="crm-client-card funil-${c.statusFunil}">
            <div class="crm-client-header">
              <div class="crm-client-name" style="flex-wrap:wrap;">
                ${c.nome}
                <span class="badge-tipo">${c.tipoPessoa || 'PF'}</span>
                <span class="crm-funil-badge ${funilClass}">${funilLabel}</span>
                <span class="pub-tag-badge ${pubInfo.classe}">${pubInfo.texto}</span>
              </div>
              <div class="crm-action-group" style="flex-wrap:wrap;">
                <button class="crm-action-btn" style="background:#f8fafc;border-color:#94a3b8;color:#0b1324;" title="Abrir Ficha Completa (O.S., Laudos, Orçamentos e Pagamentos)" onclick="abrirFichaCliente('${c.id}')">
                  📂 Ficha
                </button>
                <button class="crm-action-btn pub-btn ${pubInfo.urgente ? 'pulse-urgente' : ''}" title="Enviar publicidade no WhatsApp e reetiquetar (30/60/90d)" onclick="abrirModalPublicidadeCRM('${c.id}')">
                  📣 Publicidade
                </button>
                <button class="crm-action-btn" style="background:linear-gradient(135deg,#0284c7,#2563eb);border-color:transparent;color:#ffffff;font-weight:800;" title="Abrir diretamente o Portal do Cliente (acesso Gerência)" onclick="abrirPortalDoCliente('${c.id}')">
                  🛡️ Abrir Portal
                </button>
                <button class="crm-action-btn" style="background:#eef2ff;border-color:#a5b4fc;color:#4338ca;" title="Ver QR Code exclusivo e Portal de Laudos deste cliente" onclick="abrirModalQRCliente('${c.id}')">
                  📱 QR do Cliente
                </button>
                <button class="crm-action-btn" style="background:#f0f9ff;border-color:#7dd3fc;color:#0369a1;" title="Gerar Orçamento em PDF para este cliente" onclick="criarOrcamentoParaClienteCRM('${c.id}')">
                  📝 Orçamento
                </button>
                <button class="crm-action-btn primary" title="Criar Ordem de Serviço com os dados deste cliente" onclick="criarOSParaClienteCRM('${c.id}')">
                  ➕ Criar O.S.
                </button>
                <button class="crm-action-btn" title="Editar dados cadastrais e etiqueta" onclick="abrirModalFormCRM('${c.id}')">
                  ✏️ Editar
                </button>
                <button class="crm-action-btn danger" title="Remover contato do CRM" onclick="excluirClienteCRM('${c.id}')">
                  🗑️
                </button>
              </div>
            </div>

            <div class="crm-client-body">
              <div class="crm-info-col">
                <div class="crm-info-item">
                  <span>📞</span>
                  <div>
                    <strong>WhatsApp / Tel:</strong> ${c.telefone || 'Não informado'}
                    ${telLimpo.length >= 10 ? `<a href="${linkWa}" target="_blank" class="crm-wa-btn">💬 Conversar</a>` : ''}
                  </div>
                </div>
                <div class="crm-info-item">
                  <span>✉️</span>
                  <div><strong>E-mail:</strong> ${c.email ? `<a href="mailto:${c.email}">${c.email}</a>` : 'Não informado'}</div>
                </div>
                <div class="crm-info-item">
                  <span>📍</span>
                  <div><strong>Endereço:</strong> ${c.endereco ? `<a href="${linkMap}" target="_blank" title="Abrir no Google Maps">${c.endereco}</a>` : 'Não informado'}</div>
                </div>
              </div>

              <div class="crm-info-col">
                <div class="crm-info-item">
                  <span>❄️</span>
                  <div><strong>Equipamento / Interesse:</strong> ${c.aparelhos || 'Não especificado'}</div>
                </div>
                <div class="crm-info-item">
                  <span>💰</span>
                  <div><strong>Valor Estimado / Status:</strong> <span style="color:#15803d;font-weight:700;">${c.valorPotencial || 'A negociar'}</span></div>
                </div>
                <div class="crm-info-item">
                  <span>🏷️</span>
                  <div><strong>Origem:</strong> <span style="color:var(--cyan);font-weight:600;">${c.origem || 'CRM'}</span> • Cadastro: ${formatarDataBR(c.dataCadastro)}${ultimaPubTxt}</div>
                </div>
                ${chipsOS}
              </div>

              ${obsHtml}
            </div>
          </div>
        `;
      }).join('');
    }

    /* ================= ORGANIZAÇÃO DE CLIENTES: LISTA, A–Z & FICHA COMPLETA ================= */
    let visaoCRMAtual = localStorage.getItem('klimatek_crm_visao') || 'lista';
    let filtroLetraCRM = 'todos';

    function trocarVisaoCRM(v) {
      visaoCRMAtual = v;
      localStorage.setItem('klimatek_crm_visao', v);
      renderizarCRM();
    }

    function filtrarLetraCRM(l) {
      filtroLetraCRM = l;
      renderizarCRM();
    }

    function osDoCliente(c) {
      const nome = (c.nome || '').trim().toLowerCase();
      const tel = (c.telefone || '').replace(/\D/g, '');
      const hist = (c.osHistorico || []).map(s => String(s).toUpperCase());
      return obterListaOS().filter(o =>
        hist.includes(String(o.id).toUpperCase()) ||
        (tel.length >= 8 && (o.telefone || '').replace(/\D/g, '') === tel) ||
        (nome && (o.cliente || '').trim().toLowerCase() === nome)
      );
    }

    function contarOSDoCliente(c) {
      return osDoCliente(c).length;
    }

    function ultimoAtendimentoCliente(c) {
      const datas = osDoCliente(c).map(o => o.dataAgendada).filter(Boolean).sort();
      return datas.length ? datas[datas.length - 1] : '';
    }

    function abrirFichaCliente(clienteId) {
      const c = obterListaCRM().find(x => x.id === clienteId);
      if (!c) return;
      const nome = (c.nome || '').trim().toLowerCase();
      const tel = (c.telefone || '').replace(/\D/g, '');
      const mesmo = (n, t) => (nome && (n || '').trim().toLowerCase() === nome) || (tel.length >= 8 && (t || '').replace(/\D/g, '') === tel);

      const oss = osDoCliente(c).sort((a, b) => String(b.dataAgendada || '').localeCompare(String(a.dataAgendada || '')));
      const laudos = (typeof obterLaudosDoCliente === 'function') ? obterLaudosDoCliente(c).filter(l => l.status === 'finalizado' || l._estado === 'ativa' || l._estado === 'expirada') : [];
      const orcs = obterListaOrcamentos().filter(o => mesmo(o.cliente, o.telefone));
      const fins = obterListaFinanceiro().filter(f => f.tipo === 'receita' && mesmo(f.cliente, ''));
      const totalPago = fins.filter(f => f.status === 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const pubInfo = obterStatusPublicidadeInfo(c);
      const funilLbl = { lead: '🟣 Lead', orcamento: '🟡 Em Orçamento', ativo: '🟢 Cliente Ativo', contrato: '🔵 Contrato PMOC' }[c.statusFunil] || 'Lead';
      const stIcon = s => s === 'finalizado' ? '✅' : s === 'andamento' ? '🔧' : '⏳';
      const vazio = t => `<div style="font-size:0.78rem;color:#94a3b8;padding:6px 2px;">${t}</div>`;
      const isGerente = tecnicoLogado && tecnicoLogado.cargo === 'gerente';

      document.getElementById('ficha-cliente-conteudo').innerHTML = `
        <div class="portal-cli-hero" style="margin-top:10px;">
          <div>
            <div class="portal-cli-name">${c.nome}</div>
            <div class="portal-cli-meta">
              <span>📞 ${c.telefone || '—'}</span>
              <span>✉️ ${c.email || '—'}</span>
              <span>📍 ${c.endereco || '—'}</span>
            </div>
            <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">
              <span class="badge-tipo">${c.tipoPessoa || 'PF'}</span>
              <span class="crm-funil-badge badge-${c.statusFunil || 'lead'}">${funilLbl}</span>
              <span class="pub-tag-badge ${pubInfo.classe}">${pubInfo.texto}</span>
            </div>
          </div>
          <div style="text-align:right;font-size:0.75rem;color:#64748b;">
            <div>Código</div><strong style="color:#0284c7;font-family:var(--font-heading);">${c.id}</strong>
            <div style="margin-top:4px;">Origem: ${c.origem || 'CRM'}</div>
            <div>Cadastro: ${formatarDataBR(c.dataCadastro)}</div>
          </div>
        </div>

        <div class="ficha-stats">
          <div class="ficha-stat"><strong>${oss.length}</strong><span>📋 O.S.</span></div>
          <div class="ficha-stat"><strong>${laudos.length}</strong><span>🛡️ Laudos</span></div>
          <div class="ficha-stat"><strong>${orcs.length}</strong><span>📝 Orçamentos</span></div>
          <div class="ficha-stat"><strong style="color:#15803d;font-size:0.95rem;">${formatarMoedaBR(totalPago)}</strong><span>💰 Total Pago</span></div>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${tel.length >= 10 ? `<a class="crm-action-btn" style="background:#dcfce7;border-color:#86efac;color:#15803d;" href="https://wa.me/55${tel}" target="_blank">💬 WhatsApp</a>` : ''}
          <button class="crm-action-btn" onclick="fecharModal('modal-ficha-cliente');abrirModalFormCRM('${c.id}')">✏️ Editar</button>
          ${isGerente ? `<button class="crm-action-btn primary" onclick="fecharModal('modal-ficha-cliente');criarOSParaClienteCRM('${c.id}')">➕ Nova O.S.</button>` : ''}
          ${isGerente ? `<button class="crm-action-btn" onclick="fecharModal('modal-ficha-cliente');criarOrcamentoParaClienteCRM('${c.id}')">📝 Orçamento</button>` : ''}
          <button class="crm-action-btn" onclick="fecharModal('modal-ficha-cliente');abrirModalQRCliente('${c.id}')">📱 QR / Portal</button>
          ${isGerente ? `<button class="crm-action-btn" style="background:#eff6ff;border-color:#93c5fd;color:#1d4ed8;font-weight:700;" onclick="enviarConvitePortalClienteCRM('${c.id}')">🔑 Convite Portal</button>` : ''}
          ${isGerente && c.email ? `<button class="crm-action-btn" style="background:#fffbeb;border-color:#fcd34d;color:#92400e;font-weight:700;" onclick="resetarSenhaPortalClienteGerente('${c.id}')">🔓 Resetar Senha</button>` : ''}
          <button class="crm-action-btn pub-btn" onclick="fecharModal('modal-ficha-cliente');abrirModalPublicidadeCRM('${c.id}')">📣 Publicidade</button>
        </div>

        <div class="ficha-sec">
          <h4>❄️ Equipamentos / Interesse</h4>
          <div style="font-size:0.82rem;color:#334155;">${c.aparelhos || 'Não informado'} • <strong style="color:#15803d;">${c.valorPotencial || ''}</strong></div>
        </div>

        <div class="ficha-sec">
          <h4>📋 Histórico de Ordens de Serviço (${oss.length})</h4>
          ${oss.length ? oss.map(o => `
            <div class="ficha-item">
              <span>${stIcon(o.status)} <strong>${o.id}</strong> • ${o.tipoServ || ''} • ${o.marca || ''} ${o.btu || ''}</span>
              <span style="color:#64748b;">📅 ${formatarDataBR(o.dataAgendada)} ${o.horaAgendada || ''} • 👷 ${o.tecnicoNome || ''}</span>
            </div>`).join('') : vazio('Nenhuma O.S. registrada para este cliente.')}
        </div>

        <div class="ficha-sec">
          <h4>🛡️ Laudos de Garantia (${laudos.length})</h4>
          ${laudos.length ? laudos.map((l, i) => `
            <div class="ficha-item">
              <span><strong>${l.numLaudo}</strong> • ${l.tipoServ || ''} • ${l.marca || ''} ${l.btu || ''}</span>
              <span style="display:flex;align-items:center;gap:6px;">
                <span style="color:${l._estado === 'expirada' ? '#dc2626' : '#15803d'};font-weight:700;">${l._estado === 'expirada' ? 'Expirada' : 'Válida'} até ${l.dataFimFmt || '—'}</span>
                <button class="crm-action-btn" style="padding:4px 8px;font-size:0.7rem;" onclick="verLaudoFicha('${c.id}', ${i})">👁️ Ver</button>
              </span>
            </div>`).join('') : vazio('Nenhum laudo emitido ainda.')}
        </div>

        <div class="ficha-sec">
          <h4>📝 Orçamentos (${orcs.length})</h4>
          ${orcs.length ? orcs.map(o => `
            <div class="ficha-item">
              <span><strong>${o.id}</strong> • ${formatarDataBR(o.dataEmissao)} • ${o.status === 'aprovado' ? '🟢 Aprovado' : o.status === 'recusado' ? '🔴 Recusado' : '🟡 Em aberto'}</span>
              <span style="display:flex;align-items:center;gap:6px;">
                <strong>${formatarMoedaBR(o.total)}</strong>
                <button class="crm-action-btn" style="padding:4px 8px;font-size:0.7rem;" onclick="imprimirOrcamentoPDF('${o.id}')">📄 PDF</button>
              </span>
            </div>`).join('') : vazio('Nenhum orçamento emitido.')}
        </div>

        <div class="ficha-sec">
          <h4>💰 Pagamentos (${fins.length})</h4>
          ${fins.length ? fins.map(f => `
            <div class="ficha-item">
              <span>${f.status === 'pago' ? '✅' : '⏳'} ${f.desc} • ${f.forma} • ${formatarDataBR(f.data)}</span>
              <span style="display:flex;align-items:center;gap:6px;">
                <strong style="color:${f.status === 'pago' ? '#15803d' : '#a16207'};">${formatarMoedaBR(f.valor)}</strong>
                <button class="crm-action-btn" style="padding:4px 8px;font-size:0.7rem;" onclick="imprimirReciboPagamentoPDF('${f.id}')">🧾</button>
              </span>
            </div>`).join('') : vazio('Nenhum pagamento registrado.')}
        </div>

        ${c.obs ? `<div class="ficha-sec"><h4>📝 Observações / Histórico Comercial</h4><div class="crm-client-obs" style="margin-top:0;">${c.obs}</div></div>` : ''}
      `;
      abrirModal('modal-ficha-cliente');
    }

    function verLaudoFicha(clienteId, idx) {
      const c = obterListaCRM().find(x => x.id === clienteId);
      if (!c) return;
      const laudos = obterLaudosDoCliente(c).filter(l => l.status === 'finalizado' || l._estado === 'ativa' || l._estado === 'expirada');
      if (laudos[idx]) {
        fecharModal('modal-ficha-cliente');
        renderizarCertificadoDigital(laudos[idx]);
      }
    }

    function atualizarDataPubFormulario() {
      const ciclo = Number(document.getElementById('crm-pub-ciclo')?.value || 0);
      const dataEl = document.getElementById('crm-pub-data');
      if (!dataEl) return;
      if (ciclo > 0) {
        dataEl.value = somarDiasISO(obterHojeISO(), ciclo);
      } else {
        dataEl.value = '';
      }
    }

    function atualizarCampoDocCRM() {
      const tipo = document.getElementById('crm-tipo-pessoa')?.value || 'PF';
      const lbl  = document.getElementById('crm-doc-label');
      const inp  = document.getElementById('crm-cpf-cnpj');
      if (!inp) return;
      if (tipo === 'PJ') {
        if (lbl) lbl.textContent = 'CNPJ (Pessoa Jurídica)';
        inp.placeholder = '00.000.000/0000-00';
        inp.maxLength = 18;
      } else {
        if (lbl) lbl.textContent = 'CPF (Pessoa Física)';
        inp.placeholder = '000.000.000-00';
        inp.maxLength = 14;
      }
      mascararDocCRM(inp);
    }

    function mascararDocCRM(inputEl) {
      if (!inputEl) return;
      const tipo = document.getElementById('crm-tipo-pessoa')?.value || 'PF';
      let d = String(inputEl.value || '').replace(/\D/g, '');
      if (tipo === 'PJ') {
        d = d.slice(0, 14);
        d = d.replace(/^(\d{2})(\d)/, '$1.$2');
        d = d.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3');
        d = d.replace(/\.(\d{3})(\d)/, '.$1/$2');
        d = d.replace(/(\d{4})(\d)/, '$1-$2');
      } else {
        d = d.slice(0, 11);
        d = d.replace(/(\d{3})(\d)/, '$1.$2');
        d = d.replace(/(\d{3})(\d)/, '$1.$2');
        d = d.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
      }
      inputEl.value = d;
    }

    async function buscarCepCRM(inputEl) {
      if (!inputEl) return;
      let d = String(inputEl.value || '').replace(/\D/g, '').slice(0, 8);
      inputEl.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
      if (d.length !== 8) return;
      try {
        const res = await fetch(`https://viacep.com.br/ws/${d}/json/`);
        if (!res.ok) return;
        const data = await res.json();
        if (data && !data.erro) {
          const elRua = document.getElementById('crm-end-rua');
          const elBairro = document.getElementById('crm-end-bairro');
          const elCidade = document.getElementById('crm-end-cidade');
          const elUf = document.getElementById('crm-end-uf');
          if (elRua && data.logradouro && !elRua.value.trim()) elRua.value = data.logradouro + ', ';
          if (elBairro && data.bairro) elBairro.value = data.bairro;
          if (elCidade && data.localidade) elCidade.value = data.localidade;
          if (elUf && data.uf) elUf.value = data.uf;
        }
      } catch (e) {}
    }

    function montarEnderecoCompletoCRM() {
      const rua = document.getElementById('crm-end-rua')?.value.trim() || '';
      const bairro = document.getElementById('crm-end-bairro')?.value.trim() || '';
      const cidade = document.getElementById('crm-end-cidade')?.value.trim() || '';
      const uf = document.getElementById('crm-end-uf')?.value.trim() || '';
      const cep = document.getElementById('crm-cep')?.value.trim() || '';
      const partes = [];
      if (rua) partes.push(rua);
      if (bairro) partes.push(bairro);
      const cidUf = cidade && uf ? `${cidade}/${uf}` : (cidade || uf);
      if (cidUf) partes.push(cidUf);
      let completo = partes.join(' — ');
      if (cep) completo += (completo ? ` (CEP ${cep})` : `CEP ${cep}`);
      return completo;
    }

    function abrirModalFormCRM(clienteId) {
      const form = document.getElementById('form-crm');
      if (!form) return;
      form.reset();

      if (clienteId) {
        const lista = obterListaCRM();
        const c = lista.find(item => item.id === clienteId);
        if (c) {
          document.getElementById('crm-id').value = c.id;
          document.getElementById('modal-crm-titulo').textContent = 'Editar Contato no CRM';
          document.getElementById('crm-nome').value = c.nome || '';
          document.getElementById('crm-tipo-pessoa').value = c.tipoPessoa || 'PF';
          const docEl = document.getElementById('crm-cpf-cnpj');
          if (docEl) docEl.value = c.cpfCnpj || c.cpf || '';
          document.getElementById('crm-telefone').value = c.telefone || '';
          document.getElementById('crm-email').value = c.email || '';
          const elCep = document.getElementById('crm-cep');
          const elRua = document.getElementById('crm-end-rua');
          const elBairro = document.getElementById('crm-end-bairro');
          const elCidade = document.getElementById('crm-end-cidade');
          const elUf = document.getElementById('crm-end-uf');
          if (elCep) elCep.value = c.cep || '';
          if (elRua) elRua.value = c.endRua || c.endereco || '';
          if (elBairro) elBairro.value = c.endBairro || '';
          if (elCidade) elCidade.value = c.endCidade || '';
          if (elUf) elUf.value = c.endUf || '';
          document.getElementById('crm-endereco').value = c.endereco || '';
          document.getElementById('crm-status-funil').value = c.statusFunil || 'lead';
          document.getElementById('crm-aparelhos').value = c.aparelhos || '';
          document.getElementById('crm-valor').value = c.valorPotencial || '';
          document.getElementById('crm-obs').value = c.obs || '';
          document.getElementById('crm-pub-ciclo').value = String(c.pubCiclo || 0);
          document.getElementById('crm-pub-data').value = c.pubProximaData || '';
        }
      } else {
        document.getElementById('crm-id').value = '';
        document.getElementById('modal-crm-titulo').textContent = 'Cadastrar Novo Lead / Cliente';
        document.getElementById('crm-tipo-pessoa').value = 'PF';
        const docEl = document.getElementById('crm-cpf-cnpj');
        if (docEl) docEl.value = '';
        const elUf = document.getElementById('crm-end-uf');
        if (elUf) elUf.value = 'SP';
        document.getElementById('crm-status-funil').value = 'lead';
        document.getElementById('crm-pub-ciclo').value = '0';
        document.getElementById('crm-pub-data').value = '';
      }

      atualizarCampoDocCRM();
      // Bloqueia sugestões de preenchimento automático do navegador (inclusive endereços salvos)
      const sufixoRnd = Date.now();
      form.querySelectorAll('input[type="text"], input[type="tel"], input[type="email"]').forEach((el, idx) => {
        el.setAttribute('autocomplete', 'one-time-code');
        el.setAttribute('aria-autocomplete', 'none');
        el.setAttribute('data-lpignore', 'true');
        el.setAttribute('data-form-type', 'other');
        el.setAttribute('name', `amplix_crm_${idx}_${sufixoRnd}`);
        el.setAttribute('readonly', 'readonly');
        el.onfocus = function () { this.removeAttribute('readonly'); };
      });
      form.querySelectorAll('select').forEach((el, idx) => {
        el.setAttribute('autocomplete', 'one-time-code');
        el.setAttribute('name', `amplix_crm_sel_${idx}_${sufixoRnd}`);
      });
      abrirModal('modal-form-crm');
      setTimeout(() => {
        const f = document.getElementById('crm-nome');
        if (f) {
          f.removeAttribute('readonly');
          f.focus();
        }
      }, 200);
    }

    function salvarClienteCRM(e) {
      e.preventDefault();
      const id = document.getElementById('crm-id').value.trim();
      const nome = document.getElementById('crm-nome').value.trim();
      const telefone = document.getElementById('crm-telefone').value.trim();
      const endRua = document.getElementById('crm-end-rua')?.value.trim() || '';
      const endBairro = document.getElementById('crm-end-bairro')?.value.trim() || '';
      const endCidade = document.getElementById('crm-end-cidade')?.value.trim() || '';
      const endUf = document.getElementById('crm-end-uf')?.value.trim() || '';
      const cep = document.getElementById('crm-cep')?.value.trim() || '';
      const enderecoCompleto = montarEnderecoCompletoCRM();

      if (!nome || !telefone) {
        alert('Por favor, preencha os campos obrigatórios: Nome e Telefone/WhatsApp.');
        return;
      }

      const lista = obterListaCRM();
      const hoje = obterHojeISO();
      const pubCiclo = Number(document.getElementById('crm-pub-ciclo')?.value || 0);
      let pubProximaData = document.getElementById('crm-pub-data')?.value || '';
      if (pubCiclo > 0 && !pubProximaData) {
        pubProximaData = somarDiasISO(hoje, pubCiclo);
      }
      if (pubCiclo === 0) {
        pubProximaData = '';
      }

      if (id) {
        const idx = lista.findIndex(c => c.id === id);
        if (idx !== -1) {
          lista[idx].nome = nome;
          lista[idx].tipoPessoa = document.getElementById('crm-tipo-pessoa').value;
          lista[idx].cpfCnpj = document.getElementById('crm-cpf-cnpj')?.value.trim() || '';
          lista[idx].telefone = telefone;
          lista[idx].email = document.getElementById('crm-email').value.trim();
          lista[idx].cep = cep;
          lista[idx].endRua = endRua;
          lista[idx].endBairro = endBairro;
          lista[idx].endCidade = endCidade;
          lista[idx].endUf = endUf;
          lista[idx].endereco = enderecoCompleto;
          lista[idx].statusFunil = document.getElementById('crm-status-funil').value;
          lista[idx].aparelhos = document.getElementById('crm-aparelhos').value.trim();
          lista[idx].valorPotencial = document.getElementById('crm-valor').value.trim();
          lista[idx].obs = document.getElementById('crm-obs').value.trim();
          lista[idx].pubCiclo = pubCiclo;
          lista[idx].pubProximaData = pubProximaData;
          if (pubCiclo > 0 && pubProximaData) lista[idx].etiquetaNovo = false;
        }
      } else {
        const novoCliente = {
          id: 'CRM-' + Date.now(),
          nome: nome,
          tipoPessoa: document.getElementById('crm-tipo-pessoa').value,
          cpfCnpj: document.getElementById('crm-cpf-cnpj')?.value.trim() || '',
          telefone: telefone,
          email: document.getElementById('crm-email').value.trim(),
          cep: cep,
          endRua: endRua,
          endBairro: endBairro,
          endCidade: endCidade,
          endUf: endUf,
          endereco: enderecoCompleto,
          statusFunil: document.getElementById('crm-status-funil').value,
          aparelhos: document.getElementById('crm-aparelhos').value.trim(),
          valorPotencial: document.getElementById('crm-valor').value.trim(),
          origem: 'Cadastro Manual CRM',
          dataCadastro: hoje,
          obs: document.getElementById('crm-obs').value.trim(),
          osHistorico: [],
          etiquetaNovo: !(pubCiclo > 0 && pubProximaData),
          pubCiclo: pubCiclo,
          pubProximaData: pubProximaData,
          pubUltimaData: '',
          pubHistorico: []
        };
        lista.unshift(novoCliente);
      }

      salvarListaCRM(lista);
      fecharModal('modal-form-crm');
      renderizarCRM();
      atualizarBadgeCRM();
    }

    /* ================= FLUXO DE PUBLICIDADE & REETIQUETAGEM ================= */
    function abrirModalPublicidadeCRM(clienteId) {
      const lista = obterListaCRM();
      const c = lista.find(item => item.id === clienteId);
      if (!c) return;

      document.getElementById('pub-cliente-id').value = c.id;
      document.getElementById('pub-cliente-nome').textContent = c.nome;
      document.getElementById('pub-cliente-tel').textContent = c.telefone || 'Sem telefone';

      const pubInfo = obterStatusPublicidadeInfo(c);
      const badgeEl = document.getElementById('pub-etiqueta-atual');
      badgeEl.className = `pub-tag-badge ${pubInfo.classe}`;
      badgeEl.textContent = pubInfo.texto;

      const totalEnviadas = (c.pubHistorico && c.pubHistorico.length) ? c.pubHistorico.length : 0;
      document.getElementById('pub-ultima-info').textContent = c.pubUltimaData
        ? `Última publicidade enviada em ${formatarDataBR(c.pubUltimaData)} • Total de campanhas enviadas: ${totalEnviadas}`
        : 'Última publicidade: Nenhuma campanha registrada ainda';

      document.getElementById('pub-wa-status').style.display = 'none';

      // Aplica template adequado (se veio da Loja, já abre com Oferta de Aparelho)
      const ehLeadLoja = String(c.origem || '').toLowerCase().includes('loja');
      const btnLoja = document.getElementById('pub-tpl-loja-btn');
      const firstTplBtn = document.querySelector('#modal-publicidade-crm .pub-tpl-btn');
      if (ehLeadLoja && btnLoja) {
        aplicarTemplatePublicidade('loja', btnLoja);
      } else {
        aplicarTemplatePublicidade('higienizacao', firstTplBtn);
      }

      // Pré-seleciona o ciclo atual do cliente (ou 30 dias se não tiver)
      const cicloSugerido = [30, 60, 90].includes(Number(c.pubCiclo)) ? Number(c.pubCiclo) : 30;
      selecionarReetiquetaPub(cicloSugerido, document.getElementById('retag-opt-' + cicloSugerido));

      abrirModal('modal-publicidade-crm');
    }

    function aplicarTemplatePublicidade(tipo, btnEl) {
      document.querySelectorAll('#modal-publicidade-crm .pub-tpl-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');

      const id = document.getElementById('pub-cliente-id').value;
      const lista = obterListaCRM();
      const cli = lista.find(item => item.id === id) || {};
      const nome = document.getElementById('pub-cliente-nome').textContent || 'Cliente';
      let msg = '';
      if (tipo === 'loja') {
        const eq = (cli.aparelhos && cli.aparelhos !== 'Interesse via Site') ? cli.aparelhos : 'Ar-Condicionado Inverter';
        const val = (cli.valorPotencial && cli.valorPotencial !== 'A avaliar') ? ` (a partir de ${cli.valorPotencial})` : '';
        msg = `Olá ${nome}! ❄️ Aqui é da *AMPLIX Climatização*.\n\nVi que você se interessou pelo *${eq}*${val} na nossa Loja Oficial!\n\nConseguimos uma condição especial de *pagamento facilitado e instalação profissional AMPLIX* com garantia digital.\n\nPosso reservar essa oferta para você hoje?`;
      } else if (tipo === 'higienizacao') {
        msg = `Olá ${nome}! ❄️ Aqui é da *AMPLIX Climatização*.\n\nPassando para lembrar da importância da *higienização e limpeza bactericida* do seu ar-condicionado para garantir ar puro, mais rendimento e economia de energia.\n\nEstamos com condições especiais nesta semana! Gostaria de agendar um horário?`;
      } else if (tipo === 'preventiva') {
        msg = `Olá ${nome}! 🔧 Aqui é da *AMPLIX Climatização*.\n\nEstamos com campanha especial de *Manutenção Preventiva e Revisão Técnica* para evitar falhas e reduzir o consumo elétrico dos seus equipamentos.\n\nPosso enviar um orçamento sem compromisso?`;
      } else {
        msg = `Olá ${nome}! 😊 Tudo bem? Aqui é da equipe *AMPLIX Climatização*.\n\nEstamos com condições promocionais para instalações, revisões e planos PMOC neste mês. Se precisar de qualquer atendimento ou orçamento, é só responder por aqui!`;
      }
      document.getElementById('pub-msg-texto').value = msg;
    }

    function selecionarReetiquetaPub(dias, btnEl) {
      novoCicloPubSelecionado = Number(dias || 0);
      document.querySelectorAll('#modal-publicidade-crm .retag-opt').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');

      const previewEl = document.getElementById('pub-proxima-preview');
      if (novoCicloPubSelecionado > 0) {
        const proxData = somarDiasISO(obterHojeISO(), novoCicloPubSelecionado);
        previewEl.innerHTML = `📅 Nova etiqueta: <strong>Publicidade em ${novoCicloPubSelecionado} dias</strong> • Próximo envio previsto para <strong>${formatarDataBR(proxData)}</strong>`;
      } else {
        previewEl.innerHTML = `🚫 A etiqueta de publicidade será <strong>removida</strong> deste contato.`;
      }
    }

    function abrirWhatsAppPublicidade() {
      const id = document.getElementById('pub-cliente-id').value;
      const lista = obterListaCRM();
      const c = lista.find(item => item.id === id);
      if (!c) return;

      const msg = document.getElementById('pub-msg-texto').value.trim();
      const telLimpo = (c.telefone || '').replace(/\D/g, '');
      const urlWa = telLimpo.length >= 10
        ? `https://wa.me/55${telLimpo}?text=${encodeURIComponent(msg)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;

      window.open(urlWa, '_blank');
      document.getElementById('pub-wa-status').style.display = 'block';
    }

    function confirmarPublicidadeEReetiquetar() {
      const id = document.getElementById('pub-cliente-id').value;
      const lista = obterListaCRM();
      const idx = lista.findIndex(item => item.id === id);
      if (idx === -1) return;

      const hoje = obterHojeISO();
      const msg = document.getElementById('pub-msg-texto').value.trim();
      const proxData = novoCicloPubSelecionado > 0 ? somarDiasISO(hoje, novoCicloPubSelecionado) : '';

      lista[idx].etiquetaNovo = false;
      lista[idx].pubUltimaData = hoje;
      lista[idx].pubCiclo = novoCicloPubSelecionado;
      lista[idx].pubProximaData = proxData;
      if (!lista[idx].pubHistorico) lista[idx].pubHistorico = [];
      lista[idx].pubHistorico.unshift({
        data: hoje,
        proximoCiclo: novoCicloPubSelecionado,
        proximaData: proxData,
        resumo: msg.slice(0, 90)
      });

      const logReetiqueta = novoCicloPubSelecionado > 0
        ? `[Publicidade ${formatarDataBR(hoje)}] Enviada e reetiquetado p/ +${novoCicloPubSelecionado} dias (${formatarDataBR(proxData)}).`
        : `[Publicidade ${formatarDataBR(hoje)}] Enviada (etiqueta pausada).`;
      lista[idx].obs = (lista[idx].obs ? lista[idx].obs + '\n' : '') + logReetiqueta;

      salvarListaCRM(lista);
      fecharModal('modal-publicidade-crm');
      renderizarCRM();
      atualizarBadgeCRM();
    }
