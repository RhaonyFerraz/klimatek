    /* ================= FILTROS E RENDERIZAÇÃO DE O.S. ================= */
    function filtrarStatusOS(status, btn) {
      filtroStatusOSAtual = status;
      document.querySelectorAll('.os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarQuadroOS();
    }

    function renderizarQuadroOS() {
      if (!tecnicoLogado) return;
      const todasOS = obterListaOS();
      const container = document.getElementById('os-cards-container');
      const isGerente = (tecnicoLogado.cargo === 'gerente');

      // Filtro de técnico
      let filtroTecnico = 'todos';
      const selTec = document.getElementById('os-filtro-tecnico');
      if (isGerente && selTec) {
        filtroTecnico = selTec.value;
      }

      // Atualiza contador do Arquivo OS no menu lateral da Gerência
      const badgeArq = document.getElementById('badge-arquivo-os');
      if (badgeArq) {
        badgeArq.textContent = todasOS.filter(o => o && o.arquivada === true).length;
      }

      // Se for técnico comum, só vê as dele! Se for Rhaony, obedece o seletor (e oculta O.S. arquivadas do quadro ativo)
      let listaBase = todasOS.filter(os => {
        if (os && os.arquivada === true) return false;
        if (!isGerente) {
          return os.tecnicoId === tecnicoLogado.usuario;
        }
        if (filtroTecnico !== 'todos') {
          return os.tecnicoId === filtroTecnico;
        }
        return true;
      });

      // Atualizar contadores
      const cAberto     = listaBase.filter(o => o.status === 'aberto').length;
      const cAndamento  = listaBase.filter(o => o.status === 'andamento').length;
      const cFinalizado = listaBase.filter(o => o.status === 'finalizado').length;
      const cTodos      = listaBase.length;

      document.getElementById('count-todos').textContent = cTodos;
      document.getElementById('count-aberto').textContent = cAberto;
      document.getElementById('count-andamento').textContent = cAndamento;
      document.getElementById('count-finalizado').textContent = cFinalizado;
      document.getElementById('badge-os-pendentes').textContent = (cAberto + cAndamento);
      if (typeof atualizarBadgeEscalacao === 'function') atualizarBadgeEscalacao();
      if (typeof atualizarBadgeContratosPMOC === 'function') atualizarBadgeContratosPMOC();
      if (typeof atualizarBadgeEstoque === 'function') atualizarBadgeEstoque();
      if (typeof atualizarBadgeCRM === 'function') atualizarBadgeCRM();
      if (typeof atualizarBadgeFinanceiro === 'function') atualizarBadgeFinanceiro();

      // Banner exclusivo do técnico mostrando os trabalhos designados a ele
      const bannerTec = document.getElementById('banner-trabalhos-tecnico');
      if (bannerTec) {
        if (!isGerente) {
          const hojeISO = obterHojeISO();
          const cHoje = listaBase.filter(o => o.dataAgendada === hojeISO && o.status !== 'finalizado').length;
          bannerTec.style.display = 'flex';
          bannerTec.innerHTML = `
            <div>
              <div class="tech-jobs-title">👷 Meus Trabalhos Designados — ${escHtml(tecnicoLogado.nome)}</div>
              <div class="tech-jobs-sub">Todas as Ordens de Serviço atribuídas a você pelo gerente aparecem aqui automaticamente.</div>
            </div>
            <div class="tech-jobs-stats">
              <span class="tjs-pill hoje">📅 Hoje: <strong>${cHoje}</strong></span>
              <span class="tjs-pill aberto">🟡 Abertos: <strong>${cAberto}</strong></span>
              <span class="tjs-pill andamento">🔵 Em Curso: <strong>${cAndamento}</strong></span>
              <span class="tjs-pill done">🟢 Concluídos: <strong>${cFinalizado}</strong></span>
              <button type="button" class="tjs-pill" style="background:#0284c7;border-color:#38bdf8;color:#fff;cursor:pointer;font-weight:800;" onclick="abrirModalIndicarClienteTec()">➕ Indicar Cliente</button>
            </div>
          `;
        } else {
          bannerTec.style.display = 'none';
        }
      }

      const tecnicosAtivosOS = obterListaTecnicos().filter(t => t.ativo !== false);

      // Aplicar filtro de status ativo
      let listaExibicao = listaBase;
      if (filtroStatusOSAtual !== 'todos') {
        listaExibicao = listaBase.filter(o => o.status === filtroStatusOSAtual);
      }

      if (listaExibicao.length === 0) {
        container.innerHTML = `
          <div class="os-empty-state">
            <span>❄️</span>
            Nenhum serviço ${filtroStatusOSAtual !== 'todos' ? 'com status "' + filtroStatusOSAtual + '"' : ''} encontrado no momento.
          </div>
        `;
        return;
      }

      const orcsMapaObs = {};
      try {
        obterListaOrcamentos().forEach(o => { if (o && o.id && o.obs) orcsMapaObs[o.id] = String(o.obs).trim(); });
      } catch (e) {}

      const listaOrcsOS = isGerente && typeof obterListaOrcamentos === 'function' ? obterListaOrcamentos() : [];
      const listaFinOS  = isGerente && typeof obterListaFinanceiro === 'function' ? obterListaFinanceiro() : [];
      const obterValorDescontoOS = (osItem) => {
        if (!isGerente || !osItem) return { valor: 0, desconto: 0 };
        let valor = Number(osItem.valorOrcamento || osItem.valor || 0);
        let desconto = Number(osItem.descontoOrcamento || osItem.desconto || 0);
        const mOrc = String(osItem.origemOrcamentoId || osItem.modelo || osItem.tipoServ || osItem.desc || '').match(/ORC-\d{4}-\d+/i);
        const codOrc = mOrc ? mOrc[0].toUpperCase() : '';
        if (codOrc && listaOrcsOS.length > 0) {
          const orc = listaOrcsOS.find(x => x && String(x.id || '').toUpperCase() === codOrc);
          if (orc) {
            if (!valor) valor = Number(orc.total || orc.valor || 0);
            if (!desconto) desconto = Number(orc.desconto || 0);
          }
        }
        if (!valor && listaFinOS.length > 0) {
          const fin = listaFinOS.find(f => f && f.tipo === 'receita' && (
            (codOrc && (String(f.refOrcId || '').toUpperCase() === codOrc || String(f.desc || '').toUpperCase().includes(codOrc))) ||
            String(f.desc || '').toUpperCase().includes(String(osItem.id || '').toUpperCase())
          ));
          if (fin) valor = Number(fin.valor || 0);
        }
        const subtotal = (desconto > 0 && valor > 0) ? (valor + desconto) : valor;
        return { valor, desconto, subtotal };
      };

      container.innerHTML = listaExibicao.map(os => {
        const finCardOS = isGerente ? obterValorDescontoOS(os) : { valor: 0, desconto: 0, subtotal: 0 };
        const blocoValorGerente = (isGerente && (finCardOS.valor > 0 || finCardOS.desconto > 0)) ? `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;">
            ${finCardOS.desconto > 0 && finCardOS.subtotal > 0 ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:7px;background:#f1f5f9;border:1px solid #cbd5e1;color:#475569;font-size:0.75rem;font-weight:700;">💵 Sem Desconto: ${formatarMoedaBR(finCardOS.subtotal)}</span>` : ''}
            ${finCardOS.desconto > 0 ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:7px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;font-size:0.75rem;font-weight:800;">🏷️ Desconto: ${formatarMoedaBR(finCardOS.desconto)}</span>` : ''}
            ${finCardOS.valor > 0 ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:7px;background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;font-size:0.78rem;font-weight:800;">💰 ${finCardOS.desconto > 0 ? 'Valor Final' : 'Valor'}: ${formatarMoedaBR(finCardOS.valor)}</span>` : ''}
          </div>
        ` : '';
        const obsOrcTexto = String(os.obsOrcamento || (os.modelo && orcsMapaObs[os.modelo]) || '').trim();
        const blocoObsOrc = obsOrcTexto
          ? `<div style="margin-top:5px;padding:5px 9px;border-radius:6px;background:#fef3c7;border:1px solid #fcd34d;font-size:0.76rem;color:#92400e;line-height:1.35;"><strong>📝 Obs. do Orçamento:</strong> ${escHtml(obsOrcTexto)}</div>`
          : '';
        const telLimpo = os.telefone ? os.telefone.replace(/\D/g, '') : '';
        const msgWaGerente = `Olá *${os.cliente}*! ❄️ Aqui é a *KLIMATEK Climatização* sobre o seu atendimento de *${os.tipoServ}* (${os.id}).`;
        const msgWaCentralTec = `Olá Central KLIMATEK (${KLIMATEK_WA_FORMATADO})! ❄️ Sou o técnico *${tecnicoLogado?.nome || os.tecnicoNome}* falando sobre a O.S. *${os.id}* — Cliente: *${os.cliente}* (${os.tipoServ}).`;
        const linkWa = isGerente
          ? montarUrlWhatsAppPadrao(telLimpo, msgWaGerente)
          : montarUrlWhatsAppPadrao(KLIMATEK_WA_NUM_OFICIAL, msgWaCentralTec, { somenteCentral: true, mensagemCentral: msgWaCentralTec });
        const linkTel = telLimpo.length >= 8 ? `tel:+55${telLimpo}` : '';
        const linkMap = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(os.endereco || '')}`;

        const prioClass = os.prioridade === 'urgente' ? 'prio-urgente' : os.prioridade === 'alta' ? 'prio-alta' : 'prio-normal';
        const prioLabel = os.prioridade === 'urgente' ? '🔴 Urgente' : os.prioridade === 'alta' ? '🟡 Alta' : 'Normal';

        const selClass = os.status === 'aberto' ? 'sel-aberto' : os.status === 'andamento' ? 'sel-andamento' : 'sel-finalizado';

        // ===== MODO CAMPO 1-MÃO (BOTÕES GRANDES + WAZE + MAPS + GPS) =====
        if (modoCampoOSAtivo) {
          const dtCampo = os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje';
          const hrCampo = os.horaAgendada || '09:00';
          const emAndamentoCampo = os.status === 'andamento';
          return `
            <div class="os-card os-field-card status-${os.status}${emAndamentoCampo ? ' os-card-piscando-azul' : ''}">
              ${emAndamentoCampo ? `
                <div class="os-aviso-banner azul">
                  <span>${os.checkinHora ? `🔵 NO LOCAL EM SERVIÇO — Chegou às ${escHtml(os.checkinHora)}` : `🔵 TRAJETO INICIADO${os.inicioAtendimentoEm ? ` em ${escHtml(os.inicioAtendimentoEm)}` : ''}`}</span>
                </div>
              ` : ''}
              <div class="field-card-top">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="os-code-badge">${escHtml(os.id)}</span>
                  <span class="os-priority-badge ${prioClass}">${prioLabel}</span>
                </div>
                <span class="field-when-pill">📅 ${dtCampo} • ⏰ ${escHtml(hrCampo)}</span>
              </div>

              <div class="field-client-block">
                <div class="field-client-name">👤 ${escHtml(os.cliente)}</div>
                <div class="field-addr">📍 ${escHtml(os.endereco || 'Endereço a confirmar')}</div>
                ${(os.marca && os.marca !== 'Conforme Orçamento') ? `<div class="field-equip">❄️ <strong>${escHtml(os.marca)}</strong> ${os.btu ? '• ' + escHtml(os.btu) : ''} — <span style="color:#0284c7;font-weight:700;">${escHtml(os.tipoServ)}</span></div>` : `<div class="field-equip"><span style="color:#0284c7;font-weight:700;">❄️ ${escHtml(os.tipoServ)}</span></div>`}
                <div class="field-desc">${escHtml(os.desc || '')}</div>
                ${blocoObsOrc}
                ${renderizarBadgePontoCampo(os)}
                ${typeof renderizarResumoMateriaisOS === 'function' ? renderizarResumoMateriaisOS(os.id) : ''}
              </div>

              <div class="field-nav-grid">
                <a href="${linkMap}" target="_blank" rel="noopener" class="field-big-btn maps">🗺️ Maps</a>
                <a href="${linkWa}" target="_blank" rel="noopener" class="field-big-btn wa">${isGerente ? '💬 WhatsApp' : '🏢 Central'}</a>
                ${isGerente && linkTel ? `<a href="${linkTel}" class="field-big-btn call">📞 Ligar</a>` : (isGerente ? `<button type="button" class="field-big-btn call" onclick="abrirModalNotificarCaminho('${os.id}')">🚗 A Caminho</button>` : `<a href="${linkWa}" target="_blank" rel="noopener" class="field-big-btn call">📞 Central</a>`)}
              </div>

              <div class="field-primary-stack">
                ${!os.checkinHora && os.status !== 'finalizado' ? `
                  <button type="button" class="field-hero-btn checkin" onclick="registrarCheckinOS('${os.id}')">
                    📍 CHEGUEI NO SERVIÇO (REGISTRAR GPS)
                  </button>
                ` : ''}

                ${os.checkinHora && !os.checkoutHora ? `
                  <button type="button" class="field-hero-btn checkout" onclick="registrarCheckoutOS('${os.id}')">
                    🏁 SAÍ DO SERVIÇO (FINALIZAR PONTO GPS)
                  </button>
                  <button type="button" class="field-hero-btn laudo" onclick="concluirOSComLaudo('${os.id}')">
                    📄 CONCLUIR &amp; EMITIR LAUDO PMOC
                  </button>
                ` : ''}

                ${os.status === 'andamento' && (!os.checkinHora || os.checkoutHora) ? `
                  <button type="button" class="field-hero-btn laudo" onclick="concluirOSComLaudo('${os.id}')">
                    📄 CONCLUIR &amp; EMITIR LAUDO PMOC
                  </button>
                ` : ''}

                ${os.status === 'finalizado' ? `
                  <button type="button" class="field-hero-btn laudo" onclick="concluirOSComLaudo('${os.id}')">
                    📄 ${os.laudoNum ? 'VER / 2ª VIA DO LAUDO PMOC' : 'EMITIR LAUDO PMOC'}
                  </button>
                ` : ''}

                <div class="field-sec-row">
                  <button type="button" class="field-sec-btn" onclick="abrirModalHistoricoOS('${os.id}')">📜 Histórico</button>
                  ${isGerente ? `<button type="button" class="field-sec-btn" onclick="abrirModalNotificarCaminho('${os.id}')">🚗 Avisar a Caminho</button>` : ''}
                  <button type="button" class="field-sec-btn" onclick="imprimirEtiquetaOS('${os.id}')">🏷️ Etiqueta QR</button>
                  ${isGerente ? `<button type="button" class="field-sec-btn" onclick="abrirModalSaidaEstoque('${os.id}')">📦 Materiais</button>` : ''}
                </div>
              </div>
            </div>
          `;
        }

        const tecDefinido = os.tecnicoSelecionadoGerente === true || (!os.origemAprovacaoDigital && !!os.tecnicoId);
        const pagConfirmado = os.pagamentoOk === true;
        const piscarAzul = os.status === 'andamento';
        const piscarVermelho = isGerente && !piscarAzul && os.origemAprovacaoDigital === true && !os.pagamentoRecebidoCliente && !os.avisouKlimatek && !pagConfirmado;
        const piscarVerde = isGerente && !piscarAzul && !piscarVermelho && (os.pagamentoRecebidoCliente === true || os.avisouKlimatek === true) && (!tecDefinido || !pagConfirmado);
        const classePiscar = piscarAzul ? ' os-card-piscando-azul' : (piscarVermelho ? ' os-card-piscando-vermelho' : (piscarVerde ? ' os-card-piscando' : ''));

        return `
          <div class="os-card status-${os.status}${classePiscar}">
            ${piscarAzul ? `
              <div class="os-aviso-banner azul">
                <span>${os.checkinHora ? `🔵 NO LOCAL EM SERVIÇO — Chegou às <strong>${escHtml(os.checkinHora)}</strong>` : `🔵 TRAJETO INICIADO — em <strong>${escHtml(os.inicioAtendimentoEm || 'Agora')}</strong>`}${os.inicioAtendimentoPor ? ` por ${escHtml(os.inicioAtendimentoPor)}` : ''}</span>
              </div>
            ` : ''}
            ${piscarVermelho ? `
              <div class="os-aviso-banner vermelho">
                <span>🔴 ORÇAMENTO APROVADO — AGUARDANDO PAGAMENTO (PIX / CARTÃO)</span>
                <div class="os-aviso-checks">
                  <span class="os-aviso-chip pendente">⏳ Aguardando Pagamento</span>
                  <span class="os-aviso-chip ${tecDefinido ? 'ok' : 'pendente'}">${tecDefinido ? '✅ Técnico Selecionado' : '⏳ Selecionar Técnico'}</span>
                </div>
              </div>
            ` : ''}
            ${piscarVerde ? `
              <div class="os-aviso-banner">
                <span>🟢 PAGAMENTO RECEBIDO / INFORMADO${os.pagamentoFormaCliente ? ` — ${escHtml(os.pagamentoFormaCliente)}` : ''}${os.avisouKlimatekEm ? ` (${escHtml(os.avisouKlimatekEm)})` : ''}!</span>
                <div class="os-aviso-checks">
                  <span class="os-aviso-chip ${tecDefinido ? 'ok' : 'pendente'}">${tecDefinido ? '✅ Técnico Selecionado' : '⏳ Selecionar Técnico'}</span>
                  <span class="os-aviso-chip ${pagConfirmado ? 'ok' : 'pendente'}">${pagConfirmado ? '✅ Pagamento OK' : '⏳ Marcar Pagamento OK'}</span>
                </div>
              </div>
            ` : ''}
            <div class="os-card-header">
              <div class="os-id-title">
                <span class="os-code-badge">${os.id}</span>
                <span class="os-priority-badge ${prioClass}">${prioLabel}</span>
                <span style="font-size:0.75rem;color:var(--text-muted);">Agendado: <strong>${os.dataAgendada || 'Hoje'}</strong></span>
              </div>
              <div class="os-status-control" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                ${isGerente && os.status === 'finalizado' ? `
                  <button type="button" class="btn-os-mini" style="background:#f1f5f9;border:1px solid #94a3b8;color:#334155;font-weight:800;padding:5px 10px;" onclick="arquivarOS('${os.id}')" title="Mover esta O.S. finalizada para a aba Arquivo OS (preserva histórico, laudo, GPS e NF)">
                    🗄️ Arquivar O.S.
                  </button>
                ` : ''}
                <select class="os-status-select ${selClass}" onchange="alterarStatusOS('${os.id}', this.value)">
                  <option value="aberto" ${os.status === 'aberto' ? 'selected' : ''}>🟡 Aberto</option>
                  <option value="andamento" ${os.status === 'andamento' ? 'selected' : ''}>🔵 Em Andamento</option>
                  <option value="finalizado" ${os.status === 'finalizado' ? 'selected' : ''}>🟢 Finalizado</option>
                </select>
              </div>
            </div>

            <div class="os-card-body">
              <div class="os-info-block">
                <div class="os-info-line">👤 <strong>${os.cliente}</strong>${isGerente && os.telefone ? ` • ${escHtml(os.telefone)}` : ''}</div>
                <div class="os-info-line" style="font-size:0.8rem;color:var(--text-muted);">📍 ${os.endereco}</div>
                ${blocoValorGerente}
                ${(os.marca && os.marca !== 'Conforme Orçamento') ? `
                <div class="os-info-line" style="margin-top:4px;">
                  ❄️ <strong>${escHtml(os.marca)}</strong> ${os.btu ? '• ' + escHtml(os.btu) : ''} ${(os.tipoEq && os.tipoEq !== 'Climatização / HVAC') ? '(' + escHtml(os.tipoEq) + ')' : ''}
                </div>` : ''}
              </div>

              <div class="os-info-block" style="background:rgba(15,23,42,0.04);padding:8px 12px;border-radius:6px;border:1px solid rgba(15,23,42,0.04);">
                <div style="font-size:0.72rem;color:var(--cyan);font-weight:700;text-transform:uppercase;">${os.tipoServ}</div>
                <div style="font-size:0.82rem;color:var(--text);margin-top:2px;line-height:1.4;">${os.desc}</div>
                ${blocoObsOrc}
              </div>
              ${renderizarBadgePontoCampo(os)}
              ${typeof renderizarResumoMateriaisOS === 'function' ? renderizarResumoMateriaisOS(os.id) : ''}
            </div>

            <div class="os-card-actions">
              <div class="os-tech-tag" style="flex-wrap:wrap;gap:6px;">
                ${isGerente ? `
                  👷 Técnico:
                  <select class="os-tech-select" onchange="reatribuirTecnicoOS('${os.id}', this.value)" title="Selecionar ou trocar o técnico que vai executar este trabalho">
                    ${!os.tecnicoId ? `<option value="" selected disabled>⏳ Selecionar Técnico...</option>` : ''}
                    ${tecnicosAtivosOS.map(t => `<option value="${escHtml(t.usuario)}" ${os.tecnicoId === t.usuario ? 'selected' : ''}>${escHtml(t.nome)}${t.cargo === 'gerente' ? ' (Gerente)' : ''}</option>`).join('')}
                    ${os.tecnicoId && !tecnicosAtivosOS.some(t => t.usuario === os.tecnicoId) ? `<option value="${escHtml(os.tecnicoId)}" selected>${escHtml(os.tecnicoNome || 'Não definido')}</option>` : ''}
                  </select>
                  <span style="display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;margin-left:4px;">
                    🚗
                    <input type="text" value="${escHtml(os.veiculoCarro || '')}" placeholder="Carro/Modelo" onchange="salvarVeiculoOS('${os.id}','veiculoCarro',this.value)" title="Carro utilizado neste atendimento" style="width:108px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.72rem;background:#fff;color:#0f172a;" />
                    <input type="text" value="${escHtml(os.veiculoCor || '')}" placeholder="Cor" onchange="salvarVeiculoOS('${os.id}','veiculoCor',this.value)" title="Cor do veículo" style="width:74px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.72rem;background:#fff;color:#0f172a;" />
                    <input type="text" value="${escHtml(os.veiculoPlaca || '')}" placeholder="Placa" onchange="salvarVeiculoOS('${os.id}','veiculoPlaca',this.value)" title="Placa do veículo" style="width:82px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.72rem;background:#fff;color:#0f172a;text-transform:uppercase;" />
                  </span>
                ` : `
                  👷 Técnico: <strong>${escHtml(os.tecnicoNome || 'A definir')}</strong>
                  ${(os.veiculoCarro || os.veiculoPlaca) ? `<span style="margin-left:6px;color:#475569;">🚗 ${escHtml(os.veiculoCarro || '')}${os.veiculoCor ? ' ' + escHtml(os.veiculoCor) : ''}${os.veiculoPlaca ? ' • ' + escHtml(os.veiculoPlaca) : ''}</span>` : ''}
                `}
              </div>

              <div class="os-action-btns">
                ${isGerente ? `
                  <button type="button" class="btn-os-mini" style="${os.nfArquivoNome ? 'background:#dcfce7;border:1px solid #16a34a;color:#15803d;' : (os.emitirNF ? 'background:#ede9fe;border:1.5px solid #7c3aed;color:#6d28d9;' : 'background:#f8fafc;border:1px solid #cbd5e1;color:#475569;')}" onclick="alternarPainelNFOS('${os.id}')" title="Abrir / recolher todas as opções de Nota Fiscal desta O.S.">
                    🧾 NF${os.nfArquivoNome ? ' ✓' : (os.emitirNF ? ' • Sim' : '')} ${osNfExpandido.has(os.id) ? '▲' : '▼'}
                  </button>
                  <button class="btn-os-mini btn-pag-ok${pagConfirmado ? ' confirmado' : ''}" onclick="alternarPagamentoOkOS('${os.id}')" title="Confirmar que o pagamento desta O.S. está OK">
                    ${pagConfirmado ? '✅ Pagamento OK' : '💳 Marcar Pagamento OK'}
                  </button>
                  <button class="btn-os-mini" style="background:rgba(14,165,233,0.12);border:1px solid #0284c7;color:#0369a1;" onclick="notificarTecnicoWhatsApp('${os.id}')" title="Enviar esta O.S. para o WhatsApp do técnico designado">
                    📲 Avisar Técnico
                  </button>
                  <button class="btn-os-mini" style="background:#f0fdf4;border:1px solid #86efac;color:#15803d;" onclick="abrirModalSaidaEstoque('${os.id}')" title="Marcar peças, gás ou materiais enviados para esta O.S.">
                    📦 Materiais
                  </button>
                ` : ''}
                ${(() => {
                  const msgNaoLidaTec = !isGerente && (Boolean(os.histNaoLidaTecnico) || Boolean(os.infoAdicionaisNaoLida && String(os.infoAdicionaisGerente || '').trim()));
                  const msgNaoLidaGer = isGerente && Boolean(os.histNaoLidaGerente);
                  const piscarHist = msgNaoLidaTec || msgNaoLidaGer;
                  const totalMsgsHist = Array.isArray(os.mensagensHistorico) ? os.mensagensHistorico.length : 0;
                  return `
                    <button class="btn-os-mini${piscarHist ? ' btn-hist-nao-lida' : ''}" style="${piscarHist ? '' : 'background:#f1f5f9;border:1px solid #94a3b8;color:#334155;'}" onclick="abrirModalHistoricoOS('${os.id}')" title="${piscarHist ? (isGerente ? 'Nova mensagem do Técnico no Histórico! Clique para ler.' : 'Nova mensagem da Gerência no Histórico! Clique para ler.') : 'Ver histórico completo: deslocamento, GPS, saídas/retornos e mensagens internas'}">
                      ${piscarHist ? '🔔 Histórico • Nova Msg!' : `📜 Histórico${totalMsgsHist > 0 ? ` (${totalMsgsHist})` : ''}`}
                    </button>
                  `;
                })()}
                <button class="btn-os-mini" style="background:rgba(14,165,233,0.15);border:1.5px solid var(--cyan);color:var(--cyan);" onclick="imprimirEtiquetaOS('${os.id}')" title="Imprimir etiqueta adesiva com QR Code para o técnico levar e colar na máquina">
                  🏷️ Imprimir Etiqueta
                </button>
                <a href="${linkWa}" target="_blank" rel="noopener" class="btn-os-mini btn-os-wa" title="${isGerente ? 'Chamar cliente pelo WhatsApp Oficial KLIMATEK (+55 11 99869-5746)' : 'Falar com a Central KLIMATEK (+55 11 99869-5746) sobre esta O.S.'}">
                  ${isGerente ? '💬 WhatsApp' : '🏢 Central KLIMATEK'}
                </a>
                <a href="${linkMap}" target="_blank" rel="noopener" class="btn-os-mini btn-os-map" title="Abrir rota no Google Maps">
                  📍 Maps
                </a>

                ${!os.checkinHora && os.status !== 'finalizado' ? `
                  <button class="btn-os-mini btn-checkin-campo" onclick="registrarCheckinOS('${os.id}')" title="Registrar horário exato de chegada no local do cliente">
                    📍 Cheguei no Serviço
                  </button>
                ` : ''}

                ${!isGerente && os.checkinHora && os.status !== 'finalizado' ? (os.foraDoServico ? `
                  <button class="btn-os-mini" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#ffffff;border:none;font-weight:800;" onclick="alternarSaidaRetornoServico('${os.id}')" title="Registrar retorno ao serviço com horário e localização GPS">
                    🔄 Voltei para o Serviço
                  </button>
                ` : `
                  <button class="btn-os-mini" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#ffffff;border:none;font-weight:800;" onclick="alternarSaidaRetornoServico('${os.id}')" title="Registrar saída temporária ou término com horário e GPS (almoço, lanche, comprar peça/ferramenta)">
                    🚪 Saí do Serviço
                  </button>
                `) : ''}

                ${os.status === 'aberto' ? `
                  <button class="btn-os-mini btn-os-concluir" onclick="alterarStatusOS('${os.id}', 'andamento')">
                    ▶ Iniciar Trajeto
                  </button>
                ` : ''}

                ${os.status === 'andamento' ? `
                  ${!os.checkinHora ? (isGerente ? `
                    <button type="button" class="btn-os-mini btn-os-andamento-piscando" onclick="abrirModalNotificarCaminho('${os.id}')" title="Clique para avisar o cliente no WhatsApp com os dados do técnico e do veículo">
                      🔵 Em Trajeto${os.inicioAtendimentoEm ? ` • ${escHtml(os.inicioAtendimentoEm)}` : ''}
                    </button>
                  ` : `
                    <span class="btn-os-mini btn-os-andamento-piscando" style="cursor:default;" title="Em trajeto para o atendimento">
                      🔵 Em Trajeto${os.inicioAtendimentoEm ? ` • ${escHtml(os.inicioAtendimentoEm)}` : ''}
                    </span>
                  `) : ''}
                  ${isGerente ? `
                    <button class="btn-os-mini btn-os-concluir" onclick="concluirOSComLaudo('${os.id}')">
                      ✓ Concluir e Emitir Laudo
                    </button>
                  ` : (os.laudoStatusCentral === 'pendente' ? `
                    <button class="btn-os-mini" style="background:#dbeafe;border:1px solid #3b82f6;color:#1d4ed8;" onclick="concluirOSComLaudo('${os.id}')" title="Laudo enviado à Central — clique para ajustar se necessário">
                      ✅ Laudo Enviado à Central
                    </button>
                  ` : `
                    <button class="btn-os-mini btn-os-concluir" onclick="concluirOSComLaudo('${os.id}')">
                      📋 Preencher Laudo da O.S.
                    </button>
                  `)}
                ` : ''}

                ${os.status === 'finalizado' ? (isGerente ? `
                  <button class="btn-os-mini btn-os-verlaudo" onclick="concluirOSComLaudo('${os.id}')">
                    📄 ${os.laudoNum ? '2ª Via do Laudo' : 'Emitir Laudo'}
                  </button>
                ` : (os.laudoStatusCentral === 'pendente' ? `
                  <span class="btn-os-mini" style="background:#fef3c7;border:1px solid #f59e0b;color:#92400e;cursor:default;">
                    ⏳ Laudo Enviado à Gerência
                  </span>
                ` : (os.laudoStatusCentral === 'aprovado' ? `
                  <span class="btn-os-mini" style="background:#dcfce7;border:1px solid #22c55e;color:#166534;cursor:default;">
                    ✅ Laudo Aprovado pela Gerência
                  </span>
                ` : `
                  <button class="btn-os-mini btn-os-concluir" onclick="concluirOSComLaudo('${os.id}')">
                    📤 Enviar Laudo p/ Gerência
                  </button>
                `))) : ''}
              </div>
            </div>
            ${isGerente ? `
              <div style="margin-top:8px;padding:8px 11px;border-radius:9px;background:#f8fafc;border:1px solid #cbd5e1;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                  <label for="obs-finais-${escHtml(os.id)}" style="font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#334155;">
                    📌 Observações Finais (Exclusivo Gerência)${os.obsFinaisGerenteEm ? ` <span style="font-weight:600;color:#64748b;text-transform:none;">• salvo em ${escHtml(os.obsFinaisGerenteEm)}</span>` : ''}
                  </label>
                  <button type="button" class="btn-os-mini" style="background:#0f172a;color:#ffffff;border:none;padding:4px 10px;font-size:0.72rem;" onclick="salvarObsFinaisOS('${os.id}', this)">
                    💾 Salvar Obs.
                  </button>
                </div>
                <textarea id="obs-finais-${escHtml(os.id)}" rows="2" placeholder="Escreva observações finais internas desta O.S. (visível apenas para a Gerência)..." onchange="salvarObsFinaisOS('${os.id}')" style="width:100%;padding:7px 9px;border-radius:7px;border:1px solid #cbd5e1;background:#ffffff;font-size:0.8rem;color:#0f172a;resize:vertical;font-family:inherit;">${escHtml(os.obsFinaisGerente || '')}</textarea>
              </div>
            ` : ''}
            ${isGerente && os.laudoStatusCentral === 'pendente' ? `
              <div class="os-laudo-central-banner">
                <span>📋 <strong>Laudo enviado por ${escHtml(os.laudoEnviadoPor || os.tecnico || 'Técnico')}</strong>${os.laudoEnviadoEm ? ` em ${escHtml(os.laudoEnviadoEm)}` : ''} — aguardando sua verificação para envio ao cliente.</span>
                <button type="button" class="btn-revisar-laudo-central" onclick="revisarLaudoCentralGerente('${os.id}')">
                  🔍 Revisar &amp; Enviar ao Cliente
                </button>
              </div>
            ` : ''}
            ${isGerente && os.laudoStatusCentral === 'aprovado' ? `
              <div class="os-laudo-central-banner aprovado">
                <span>✅ Laudo <strong>${escHtml(os.laudoNum || '')}</strong> revisado pela Gerência e liberado para envio ao cliente${os.laudoAprovadoEm ? ` (${escHtml(os.laudoAprovadoEm)})` : ''}.</span>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-revisar-laudo-central" style="background:linear-gradient(135deg,#16a34a,#15803d);box-shadow:0 3px 10px rgba(22,163,74,0.25);" onclick="abrirLaudoAprovadoGerente('${os.id}')">
                    📄 Ver Laudo
                  </button>
                  <button type="button" class="btn-revisar-laudo-central" style="background:#ffffff;color:#166534;border:1px solid #86efac;box-shadow:none;" onclick="revisarLaudoCentralGerente('${os.id}')">
                    ✏️ Editar / Reenviar
                  </button>
                </div>
              </div>
            ` : ''}
            ${isGerente && osNfExpandido.has(os.id) ? `
              <div class="os-nf-drawer">
                <div class="os-nf-drawer-top">
                  <span>🧾 Gestão de Nota Fiscal (NFS-e) — ${escHtml(os.id)}</span>
                  <div style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #c4b5fd;border-radius:6px;padding:2px 8px;">
                    <span style="font-size:0.72rem;color:#475569;">Emitir NF?</span>
                    <select onchange="alterarEmitirNFOS('${os.id}', this.value)" style="border:none;background:transparent;font-size:0.74rem;font-weight:800;color:${os.emitirNF ? '#15803d' : '#64748b'};cursor:pointer;outline:none;">
                      <option value="nao" ${!os.emitirNF ? 'selected' : ''}>Não</option>
                      <option value="sim" ${os.emitirNF ? 'selected' : ''}>Sim</option>
                    </select>
                  </div>
                </div>
                ${os.emitirNF ? `
                  <div class="os-nf-drawer-actions">
                    <button type="button" class="btn-os-mini" style="background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#ffffff;border:1px solid #5b21b6;" onclick="enviarDadosNFContador('${os.id}')">
                      📲 ${os.nfEnviadaContadorEm ? 'Contador Avisado ✓ (Reenviar)' : 'Enviar Dados p/ Contador'}
                    </button>
                    ${os.nfArquivoNome ? `
                      <button type="button" class="btn-os-mini" style="background:#dcfce7;border:1px solid #16a34a;color:#15803d;" onclick="abrirArquivoNFOS('${os.id}')" title="${escHtml(os.nfArquivoNome)}">
                        📄 Ver NF (${escHtml(os.nfArquivoNome.length > 16 ? os.nfArquivoNome.slice(0, 16) + '…' : os.nfArquivoNome)})
                      </button>
                      <button type="button" class="btn-os-mini" style="background:linear-gradient(135deg,#0284c7,#2563eb);color:#ffffff;border:1px solid #1d4ed8;" onclick="abrirModalEnviarNFCliente('${os.id}')">
                        📤 ${os.nfEnviadaClienteEm ? 'Enviada ao Cliente ✓' : 'Enviar NF p/ Cliente'}
                      </button>
                      <button type="button" class="btn-os-mini" style="background:#ffffff;border:1px solid #cbd5e1;color:#475569;" onclick="acionarUploadNFOS('${os.id}')">
                        🔄 Trocar NF
                      </button>
                      <button type="button" class="btn-os-mini" style="background:#fee2e2;border:1px solid #fca5a5;color:#b91c1c;" onclick="removerArquivoNFOS('${os.id}')">
                        🗑️ Remover
                      </button>
                    ` : `
                      <button type="button" class="btn-os-mini" style="background:#ffffff;border:1.5px solid #8b5cf6;color:#6d28d9;" onclick="acionarUploadNFOS('${os.id}')">
                        📎 Anexar Arquivo NF (PDF / XML / Imagem)
                      </button>
                    `}
                  </div>
                ` : `
                  <div style="font-size:0.75rem;color:#64748b;">Marque <strong>Emitir NF? → Sim</strong> acima para liberar o envio ao Contador, anexo do arquivo da NF e envio ao cliente.</div>
                `}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    function abrirModalIndicarClienteTec() {
      const form = document.getElementById('form-indicar-cliente-tec');
      if (form) form.reset();
      abrirModal('modal-indicar-cliente-tec');
    }

    function salvarIndicacaoClienteTec(e) {
      e.preventDefault();
      if (!tecnicoLogado) return;
      const nome = (document.getElementById('ind-cli-nome')?.value || '').trim();
      const tipoPessoa = document.getElementById('ind-cli-tipo')?.value || 'PF';
      const telefone = (document.getElementById('ind-cli-tel')?.value || '').trim();
      const serv = document.getElementById('ind-cli-serv')?.value || 'Orçamento Geral';
      const endereco = (document.getElementById('ind-cli-end')?.value || '').trim();
      const obs = (document.getElementById('ind-cli-obs')?.value || '').trim();
      if (!nome || !telefone) return;

      const hoje = obterHojeISO();
      const listaCRM = obterListaCRM();
      const novoLead = {
        id: 'CRM-IND-' + String(Date.now()).slice(-5),
        nome,
        tipoPessoa,
        telefone,
        email: '',
        endereco,
        statusFunil: 'lead',
        aparelhos: serv,
        valorPotencial: 'A orçar',
        origem: `Indicação Técnico: ${tecnicoLogado.nome}`,
        dataCadastro: hoje,
        obs: obs || `Possível cliente indicado em campo por ${tecnicoLogado.nome} (${serv}).`,
        osHistorico: [],
        pubCiclo: 30,
        pubProximaData: hoje,
        pubUltimaData: '',
        pubHistorico: []
      };
      listaCRM.unshift(novoLead);
      salvarListaCRM(listaCRM);

      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('INDICACAO_CLIENTE_TEC', `${nome} (${telefone}) — ${serv}`);
      }
      fecharModal('modal-indicar-cliente-tec');
      alert(`✅ Indicação enviada com sucesso!\n\n👤 ${nome} foi registrado como novo Lead no CRM da Gerência sob sua autoria (${tecnicoLogado.nome}).`);
    }

    /* ================= REATRIBUIR TÉCNICO DA O.S. & AVISAR NO WHATSAPP ================= */
    function reatribuirTecnicoOS(osId, novoTecId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const tecObj = obterListaTecnicos().find(t => t.usuario === novoTecId);
      if (!tecObj) return;

      os.tecnicoId = tecObj.usuario;
      os.tecnicoNome = tecObj.nome;
      os.tecnicoSelecionadoGerente = true;
      os.delegadoEm = new Date().toISOString();
      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();
      if (typeof renderizarEscalacaoTecnicos === 'function' && document.getElementById('tab-content-escalacao')?.classList.contains('active')) {
        renderizarEscalacaoTecnicos();
      }
    }

    function alternarPagamentoOkOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.pagamentoOk = !os.pagamentoOk;
      os.pagamentoOkEm = os.pagamentoOk
        ? new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '';
      salvarListaOS(lista);
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria(os.pagamentoOk ? 'OS_PAGAMENTO_OK' : 'OS_PAGAMENTO_PENDENTE', `${os.id} (${os.cliente})`);
      }
      renderizarQuadroOS();
    }

    function notificarTecnicoWhatsApp(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const tecObj = obterListaTecnicos().find(t => t.usuario === os.tecnicoId);
      const telTec = (tecObj && tecObj.telefone) ? tecObj.telefone.replace(/\D/g, '') : '';
      const dataFmt = os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje';
      const horaFmt = os.horaAgendada || '09:00';
      const texto = `👷 *NOVA ORDEM DE SERVIÇO — KLIMATEK*\n\n` +
        `📋 *O.S.:* ${os.id}\n` +
        `👨‍🔧 *Técnico:* ${os.tecnicoNome}\n` +
        `👤 *Cliente:* ${os.cliente}\n` +
        `📍 *Endereço:* ${os.endereco || 'A confirmar'}\n` +
        `📅 *Agendamento:* ${dataFmt} às ${horaFmt}\n` +
        `❄️ *Serviço:* ${os.tipoServ}\n` +
        `📝 *Detalhes:* ${os.desc || '—'}\n\n` +
        `Acesse seu *App KlimaTek Pro* para iniciar o atendimento e emitir o laudo.`;
      const url = telTec.length >= 10
        ? `https://wa.me/55${telTec}?text=${encodeURIComponent(texto)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;
      window.open(url, '_blank');
    }

    let osConhecidasTecnico = new Set();
    let osTecUsuarioSeed = null;

    function tocarSomNovaOS() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        [660, 880].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          gain.gain.value = 0.14;
          osc.connect(gain);
          gain.connect(ctx.destination);
          const t0 = ctx.currentTime + i * 0.16;
          osc.start(t0);
          osc.stop(t0 + 0.14);
        });
      } catch (e) {}
    }

    function verificarNovasOSTecnico(silenciosoInicial = false) {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const minhasOS = obterListaOS().filter(o => o.tecnicoId === tecnicoLogado.usuario);

      if (silenciosoInicial || osTecUsuarioSeed !== tecnicoLogado.usuario) {
        osConhecidasTecnico = new Set(minhasOS.map(o => o.id));
        osTecUsuarioSeed = tecnicoLogado.usuario;
        return;
      }

      const novas = minhasOS.filter(o => !osConhecidasTecnico.has(o.id) && o.status !== 'finalizado');
      minhasOS.forEach(o => osConhecidasTecnico.add(o.id));
      if (novas.length === 0) return;

      const os = novas[0];
      const toast = document.getElementById('alerta-nova-os-tecnico');
      const body  = document.getElementById('toast-os-tec-body');
      const hora  = document.getElementById('toast-os-tec-hora');
      if (toast && body) {
        hora.textContent = `${os.id} • ${os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje'} às ${os.horaAgendada || '09:00'}`;
        body.innerHTML = `<strong>${escHtml(os.cliente)}</strong><br>📍 ${escHtml(os.endereco || '—')}<br>❄️ <strong>${escHtml(os.tipoServ || 'Atendimento')}</strong>`;
        toast.classList.add('show');
      }

      tocarSomNovaOS();
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(`📋 Nova O.S. KLIMATEK — ${os.id}`, {
            body: `${os.cliente} • ${os.tipoServ} (${os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje'} às ${os.horaAgendada || '09:00'})`,
            icon: 'img/favicon-klimatek-192.png'
          });
        } catch (e) {}
      }
    }

    function abrirNovaOSToast() {
      document.getElementById('alerta-nova-os-tecnico')?.classList.remove('show');
      abrirModal('modal-portal');
      trocarAbaPortal('os');
      renderizarQuadroOS();
    }

    /* ================= IMPRIMIR FOLHA DE SERVIÇOS DO TÉCNICO (A4 — 1 OU 2 VIAS) ================= */
    function abrirModalFolhaTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const sel = document.getElementById('folha-tec-select');
      const listaTec = obterListaTecnicos();
      const filtroAtual = document.getElementById('os-filtro-tecnico')?.value || 'todos';
      if (sel) {
        sel.innerHTML = '<option value="todos">Todos os Técnicos (Geral)</option>' +
          listaTec.map(t => `<option value="${escHtml(t.usuario)}">${escHtml(t.nome)}${t.cargo === 'gerente' ? ' (Gerente)' : ' (Técnico)'}</option>`).join('');
        if (filtroAtual && (filtroAtual === 'todos' || listaTec.some(t => t.usuario === filtroAtual))) {
          sel.value = filtroAtual;
        }
      }
      const dtEl = document.getElementById('folha-tec-data');
      if (dtEl) dtEl.value = '';
      const stEl = document.getElementById('folha-tec-status');
      if (stEl) stEl.value = 'pendentes';
      atualizarResumoFolhaTecnico();
      abrirModal('modal-folha-tecnico');
    }

    function obterServicosFolhaTecnico() {
      const tecId  = document.getElementById('folha-tec-select')?.value || 'todos';
      const modo   = document.getElementById('folha-tec-status')?.value || 'pendentes';
      const dataF  = document.getElementById('folha-tec-data')?.value || '';
      const hoje   = obterHojeISO();

      let lista = obterListaOS().slice();
      if (tecId !== 'todos') {
        lista = lista.filter(o => o.tecnicoId === tecId);
      }
      if (modo === 'pendentes') {
        lista = lista.filter(o => o.status !== 'finalizado');
      } else if (modo === 'aberto') {
        lista = lista.filter(o => o.status === 'aberto');
      } else if (modo === 'hoje') {
        lista = lista.filter(o => (o.dataAgendada || hoje) === hoje);
      }
      if (dataF) {
        lista = lista.filter(o => o.dataAgendada === dataF);
      }

      lista.sort((a, b) => {
        const da = (a.dataAgendada || '9999-99-99') + ' ' + (a.horaAgendada || '09:00');
        const db = (b.dataAgendada || '9999-99-99') + ' ' + (b.horaAgendada || '09:00');
        return da.localeCompare(db);
      });
      return lista;
    }

    function atualizarResumoFolhaTecnico() {
      const box = document.getElementById('folha-tec-preview-count');
      if (!box) return;
      const itens = obterServicosFolhaTecnico();
      const urg = itens.filter(o => o.prioridade === 'urgente').length;
      if (itens.length === 0) {
        box.style.background = '#fef2f2';
        box.style.borderColor = '#fecaca';
        box.style.color = '#b91c1c';
        box.textContent = '⚠️ Nenhum serviço encontrado com os filtros selecionados.';
      } else {
        box.style.background = '#f0f9ff';
        box.style.borderColor = '#bae6fd';
        box.style.color = '#0369a1';
        box.textContent = `✅ ${itens.length} ${itens.length === 1 ? 'serviço selecionado' : 'serviços selecionados'} para impressão${urg > 0 ? ` (incluindo ${urg} urgente${urg > 1 ? 's' : ''})` : ''}.`;
      }
    }

    function imprimirFolhaTecnico() {
      const itens = obterServicosFolhaTecnico();
      if (itens.length === 0) {
        alert('Nenhum serviço encontrado com os filtros selecionados para imprimir.');
        return;
      }

      const tecId = document.getElementById('folha-tec-select')?.value || 'todos';
      const tecObj = obterListaTecnicos().find(t => t.usuario === tecId);
      const tecNome = tecId === 'todos' ? 'Todos os Técnicos (Equipe KLIMATEK)' : (tecObj ? tecObj.nome : tecId);
      const modo = document.getElementById('folha-tec-status')?.value || 'pendentes';
      const dataF = document.getElementById('folha-tec-data')?.value || '';
      const vias = document.getElementById('folha-tec-vias')?.value || '2';

      const mapaModo = {
        pendentes: 'Serviços Pendentes (Abertos + Em Andamento)',
        aberto: 'Somente Serviços Abertos',
        hoje: 'Agendados para Hoje (' + formatarDataBR(obterHojeISO()) + ')',
        todos: 'Todos os Serviços'
      };
      const filtroTexto = mapaModo[modo] + (dataF ? ' • Data: ' + formatarDataBR(dataF) : '');
      const emitidoEm = new Date().toLocaleString('pt-BR');
      const logoUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'img/Logo%20KlimaTek%20em%20azul%20met%C3%A1lico%20e%20swooshes%20brilhantes.png';

      const totalAb = itens.filter(o => o.status === 'aberto').length;
      const totalAn = itens.filter(o => o.status === 'andamento').length;
      const totalUrg = itens.filter(o => o.prioridade === 'urgente').length;

      const montarVia = (tituloVia, corVia, quebraPagina) => `
        <div class="folha-page" style="${quebraPagina ? 'page-break-after:always;' : ''}">
          <div class="header">
            <div class="brand">
              <img src="${logoUrl}" alt="KLIMATEK" class="logo" />
              <div>
                <div class="doc-title">FOLHA DE SERVIÇOS — ROTEIRO DO TÉCNICO</div>
                <div class="doc-sub">KLIMATEK Climatização &amp; Sistemas HVAC • Controle Operacional de Campo</div>
              </div>
            </div>
            <div class="via-badge" style="background:${corVia};">${tituloVia}</div>
          </div>

          <div class="meta-grid">
            <div class="meta-box">
              <span class="meta-lbl">Técnico Responsável</span>
              <span class="meta-val">${escHtml(tecNome)}</span>
            </div>
            <div class="meta-box">
              <span class="meta-lbl">Filtro / Período</span>
              <span class="meta-val">${escHtml(filtroTexto)}</span>
            </div>
            <div class="meta-box">
              <span class="meta-lbl">Emitido em</span>
              <span class="meta-val">${escHtml(emitidoEm)}</span>
            </div>
            <div class="meta-box">
              <span class="meta-lbl">Resumo da Folha</span>
              <span class="meta-val">${itens.length} O.S. (${totalAb} Abertas • ${totalAn} Em Curso${totalUrg > 0 ? ' • ' + totalUrg + ' Urgente' : ''})</span>
            </div>
          </div>

          <div class="os-list">
            ${itens.map((os, idx) => {
              const prioTag = os.prioridade === 'urgente'
                ? '<span class="prio urg">URGENTE</span>'
                : os.prioridade === 'alta'
                  ? '<span class="prio alta">ALTA</span>'
                  : '<span class="prio norm">NORMAL</span>';
              const stLabel = os.status === 'finalizado' ? 'Finalizado' : os.status === 'andamento' ? 'Em Andamento' : 'Aberto';
              const dtFmt = os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje';
              const hrFmt = os.horaAgendada || '09:00';
              return `
                <div class="os-row">
                  <div class="os-row-top">
                    <div>
                      <span class="seq">#${idx + 1}</span>
                      <strong class="os-id">${escHtml(os.id)}</strong>
                      ${prioTag}
                      <span class="st-pill">${stLabel}</span>
                      ${tecId === 'todos' ? `<span class="tec-pill">👷 ${escHtml(os.tecnicoNome || '—')}</span>` : ''}
                    </div>
                    <div class="os-when">📅 ${dtFmt} • ⏰ ${escHtml(hrFmt)}</div>
                  </div>
                  <div class="os-row-grid">
                    <div>
                      <div><strong>Cliente:</strong> ${escHtml(os.cliente)} &nbsp;|&nbsp; <strong>Central KLIMATEK:</strong> (11) 99869-5746</div>
                      <div><strong>Endereço:</strong> ${escHtml(os.endereco || '—')}</div>
                    </div>
                    <div>
                      <div><strong>Serviço:</strong> ${escHtml(os.tipoServ || '—')}</div>
                      <div><strong>Equipamento:</strong> ${escHtml(os.marca || 'Ar-Condicionado')} ${os.btu ? '• ' + escHtml(os.btu) : ''} ${os.tipoEq ? '(' + escHtml(os.tipoEq) + ')' : ''}</div>
                    </div>
                  </div>
                  <div class="os-desc"><strong>Relato / Instruções:</strong> ${escHtml(os.desc || '—')}</div>
                  <div class="campo-ctrl">
                    <span>[ ${os.status === 'finalizado' ? 'X' : '&nbsp;'} ] Concluído &nbsp; [ &nbsp; ] Pendência</span>
                    <span>Chegada: ${os.checkinHora ? '<strong>' + escHtml(os.checkinHora) + '</strong>' : '____:____'} &nbsp; Saída: ${os.checkoutHora ? '<strong>' + escHtml(os.checkoutHora) + '</strong>' : '____:____'}</span>
                    ${os.checkinGps && os.checkinGps.lat ? `<span>GPS: <strong>${escHtml(os.checkinGps.lat)}, ${escHtml(os.checkinGps.lng)}</strong></span>` : '<span>Valor/Obs: _______________________</span>'}
                    <span>Visto Cliente: ___________________</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="notes-box">
            <div class="notes-title">Anotações de Campo / Peças, Gás ou Materiais Retirados:</div>
            <div class="notes-line"></div>
            <div class="notes-line"></div>
          </div>

          <div class="sigs">
            <div class="sig-col">
              <div class="sig-line"></div>
              <div class="sig-name">${escHtml(tecNome)}</div>
              <div class="sig-role">Assinatura do Técnico (Recebi os serviços acima)</div>
            </div>
            <div class="sig-col">
              <div class="sig-line"></div>
              <div class="sig-name">${escHtml(tecnicoLogado.nome || 'Rhaony')} — Gerência KLIMATEK</div>
              <div class="sig-role">Controle &amp; Liberação de Ordem de Serviço</div>
            </div>
          </div>
        </div>
      `;

      const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Folha de Serviços — ${escHtml(tecNome)} — KLIMATEK</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #fff; font-size: 11px; line-height: 1.4; }
    .folha-page { width: 100%; }
    .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2.5px solid #0b1324; padding-bottom: 10px; margin-bottom: 12px; gap: 12px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { height: 42px; width: auto; background: #0b1324; padding: 5px 10px; border-radius: 8px; }
    .doc-title { font-size: 14px; font-weight: 900; color: #0b1324; letter-spacing: 0.03em; }
    .doc-sub { font-size: 10px; color: #475569; margin-top: 2px; }
    .via-badge { color: #fff; font-size: 10px; font-weight: 800; padding: 6px 12px; border-radius: 6px; letter-spacing: 0.04em; white-space: nowrap; }
    .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .meta-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; background: #f8fafc; }
    .meta-lbl { display: block; font-size: 8.5px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .meta-val { display: block; font-size: 10.5px; font-weight: 700; color: #0b1324; margin-top: 2px; }
    .os-list { display: flex; flex-direction: column; gap: 9px; }
    .os-row { border: 1.2px solid #94a3b8; border-radius: 8px; padding: 8px 10px; page-break-inside: avoid; }
    .os-row-top { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; margin-bottom: 6px; gap: 8px; }
    .seq { display: inline-block; background: #0b1324; color: #38bdf8; font-weight: 800; font-size: 10px; padding: 2px 6px; border-radius: 4px; margin-right: 6px; }
    .os-id { font-size: 11.5px; color: #0b1324; margin-right: 6px; }
    .prio { font-size: 9px; font-weight: 800; padding: 2px 6px; border-radius: 4px; margin-right: 4px; }
    .prio.urg { background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; }
    .prio.alta { background: #fef3c7; color: #b45309; border: 1px solid #fcd34d; }
    .prio.norm { background: #e0f2fe; color: #0369a1; }
    .st-pill { font-size: 9px; font-weight: 700; color: #334155; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; }
    .tec-pill { font-size: 9.5px; font-weight: 700; color: #0369a1; margin-left: 6px; }
    .os-when { font-weight: 700; color: #0b1324; font-size: 10.5px; }
    .os-row-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 8px; font-size: 10.5px; margin-bottom: 5px; }
    .os-desc { background: #f8fafc; border-left: 3px solid #0284c7; padding: 4px 8px; font-size: 10px; color: #1e293b; margin-bottom: 6px; }
    .campo-ctrl { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; padding-top: 5px; border-top: 1px dashed #cbd5e1; font-size: 9.5px; color: #334155; font-weight: 600; }
    .notes-box { margin-top: 12px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; page-break-inside: avoid; }
    .notes-title { font-size: 9.5px; font-weight: 700; color: #475569; margin-bottom: 12px; }
    .notes-line { border-bottom: 1px dashed #94a3b8; height: 18px; margin-bottom: 6px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 26px; page-break-inside: avoid; }
    .sig-col { text-align: center; }
    .sig-line { border-top: 1px solid #0f172a; margin-bottom: 4px; }
    .sig-name { font-weight: 700; font-size: 10.5px; color: #0b1324; }
    .sig-role { font-size: 9px; color: #64748b; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  ${montarVia('1ª VIA — TÉCNICO (CAMPO)', '#0284c7', vias === '2')}
  ${vias === '2' ? montarVia('2ª VIA — CONTROLE GERÊNCIA', '#0b1324', false) : ''}
  <script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;

      const win = window.open('', '_blank');
      if (!win) {
        alert('Permita pop-ups no navegador para abrir a folha de impressão.');
        return;
      }
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
      fecharModal('modal-folha-tecnico');
    }

    /* ================= MÓDULO ESCALAÇÃO DE TÉCNICOS (HOJE E PRÓXIMOS DIAS) ================= */
    let escalacaoDiasFiltro = 7;

    function mudarPeriodoEscalacao(dias, btn) {
      escalacaoDiasFiltro = Number(dias);
      document.querySelectorAll('.esc-pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarEscalacaoTecnicos();
    }

    function atualizarBadgeEscalacao() {
      const badge = document.getElementById('badge-escalacao-hoje');
      if (!badge || !tecnicoLogado) return;
      const hoje = obterHojeISO();
      const isGerente = (tecnicoLogado.cargo === 'gerente');
      const osHoje = obterListaOS().filter(o => {
        const dt = o.dataAgendada || hoje;
        if (dt !== hoje || o.status === 'finalizado') return false;
        return isGerente ? true : (o.tecnicoId === tecnicoLogado.usuario);
      });
      badge.textContent = osHoje.length;
    }

    function formatarTituloDiaEscalacao(dataISO) {
      const hoje = obterHojeISO();
      const amanha = somarDiasISO(hoje, 1);
      const d = new Date(dataISO + 'T12:00:00');
      const diaSem = d.toLocaleDateString('pt-BR', { weekday: 'long' });
      const cap = diaSem.charAt(0).toUpperCase() + diaSem.slice(1);
      const br = formatarDataBR(dataISO);
      if (dataISO === hoje) return `Hoje — ${cap} (${br})`;
      if (dataISO === amanha) return `Amanhã — ${cap} (${br})`;
      return `${cap} — ${br}`;
    }

    function imprimirFolhaDiretoTecnicoDia(tecId, dataISO) {
      abrirModalFolhaTecnico();
      const sel = document.getElementById('folha-tec-select');
      const dt = document.getElementById('folha-tec-data');
      const st = document.getElementById('folha-tec-status');
      if (sel) sel.value = tecId;
      if (st) st.value = 'todos';
      if (dt) dt.value = dataISO || '';
      atualizarResumoFolhaTecnico();
    }

    function renderizarEscalacaoTecnicos() {
      if (!tecnicoLogado) return;
      const hojeBox = document.getElementById('escalacao-hoje-container');
      const proxBox = document.getElementById('escalacao-proximos-container');
      if (!hojeBox || !proxBox) return;

      const isGerente = (tecnicoLogado.cargo === 'gerente');
      const btnImp = document.getElementById('btn-esc-imprimir');
      if (btnImp) btnImp.style.display = isGerente ? 'inline-flex' : 'none';

      const hoje = obterHojeISO();
      const dataLimite = somarDiasISO(hoje, escalacaoDiasFiltro);
      const todosTec = obterListaTecnicos().filter(t => t.ativo !== false);
      const tecnicosVisiveis = isGerente ? todosTec : todosTec.filter(t => t.usuario === tecnicoLogado.usuario);
      const todasOS = obterListaOS();

      const ordenarOS = (arr) => arr.slice().sort((a, b) => (a.horaAgendada || '09:00').localeCompare(b.horaAgendada || '09:00'));

      const renderLinhaOS = (os) => {
        const stCor = os.status === 'finalizado' ? '#16a34a' : os.status === 'andamento' ? '#0284c7' : '#d97706';
        const stTxt = os.status === 'finalizado' ? '🟢 Finalizado' : os.status === 'andamento' ? '🔵 Em Curso' : '🟡 Aberto';
        const prioBadge = os.prioridade === 'urgente'
          ? '<span class="esc-prio urg">🔴 URGENTE</span>'
          : os.prioridade === 'alta'
            ? '<span class="esc-prio alta">🟡 ALTA</span>'
            : '';

        const podeBaterPonto = (os.tecnicoId === tecnicoLogado.usuario) || isGerente;
        const gpsLinksHtml = renderizarLinksGPS(os);
        let pontoHtml = '';
        if (os.checkinHora && !os.checkoutHora) {
          pontoHtml = `<span class="esc-ponto-tag ativo"><span class="ponto-dot"></span> No serviço • Chegou ${escHtml(os.checkinHora)}</span> ${gpsLinksHtml}`;
        } else if (os.checkinHora && os.checkoutHora) {
          pontoHtml = `<span class="esc-ponto-tag done">⏱️ Chegou ${escHtml(os.checkinHora)} • Saiu ${escHtml(os.checkoutHora)}${os.duracaoCampo ? ' (' + escHtml(os.duracaoCampo) + ')' : ''}</span> ${gpsLinksHtml}`;
        } else {
          pontoHtml = `<span class="esc-ponto-tag wait">⏳ Aguardando chegada</span>`;
        }

        let btnPontoHtml = '';
        if (podeBaterPonto && os.status !== 'finalizado') {
          if (!os.checkinHora) {
            btnPontoHtml = `<button type="button" class="esc-ponto-btn in" onclick="registrarCheckinOS('${os.id}')">📍 Cheguei</button>`;
          } else if (!os.checkoutHora) {
            btnPontoHtml = `<button type="button" class="esc-ponto-btn out" onclick="registrarCheckoutOS('${os.id}')">🏁 Saí</button>`;
          }
        }

        return `
          <div class="esc-os-item ${os.checkinHora && !os.checkoutHora ? 'em-servico-agora' : ''}">
            <div class="esc-os-row-main">
              <div class="esc-os-time">${escHtml(os.horaAgendada || '09:00')}</div>
              <div class="esc-os-info">
                <div class="esc-os-top">
                  <strong>${escHtml(os.id)}</strong> • ${escHtml(os.cliente)} ${prioBadge}
                </div>
                <div class="esc-os-meta">❄️ ${escHtml(os.tipoServ || 'Atendimento')} • 📍 ${escHtml(os.endereco || 'Endereço a confirmar')}</div>
              </div>
              <div class="esc-os-status" style="color:${stCor};">${stTxt}</div>
            </div>
            <div class="esc-os-ponto-row">
              <div class="esc-ponto-left">${pontoHtml}</div>
              ${btnPontoHtml}
            </div>
          </div>
        `;
      };

      // ===== 1. ESCALAÇÃO DE HOJE =====
      const osHojeTodas = todasOS.filter(o => (o.dataAgendada || hoje) === hoje);
      const escaladosHoje = tecnicosVisiveis.filter(t => osHojeTodas.some(o => o.tecnicoId === t.usuario));

      hojeBox.innerHTML = `
        <div class="esc-section-head">
          <div class="esc-section-title">📅 Escalação de Hoje — ${formatarDataBR(hoje)}</div>
          <span class="esc-section-count">${escaladosHoje.length} de ${tecnicosVisiveis.length} ${tecnicosVisiveis.length === 1 ? 'técnico escalado' : 'técnicos escalados'}</span>
        </div>
        <div class="esc-tech-grid">
          ${tecnicosVisiveis.map(t => {
            const servs = ordenarOS(osHojeTodas.filter(o => o.tecnicoId === t.usuario));
            const temServ = servs.length > 0;
            const pendentes = servs.filter(o => o.status !== 'finalizado').length;
            const osEmCampoAgora = servs.find(o => o.checkinHora && !o.checkoutHora);
            return `
              <div class="esc-tech-card ${osEmCampoAgora ? 'no-servico' : (temServ ? 'escalado' : 'disponivel')}">
                <div class="esc-tech-head">
                  <div>
                    <div class="esc-tech-name">👷 ${escHtml(t.nome)} ${t.usuario === tecnicoLogado.usuario ? '<span class="esc-me-tag">Você</span>' : ''}</div>
                    <div class="esc-tech-role">${escHtml(t.cargo === 'gerente' ? (t.titulo || 'Gerente Geral') : (t.titulo || 'Técnico de Campo'))}</div>
                  </div>
                  <div class="esc-tech-badges">
                    <span class="esc-status-pill ${osEmCampoAgora ? 'live' : (temServ ? 'on' : 'free')}">
                      ${osEmCampoAgora ? `🟢 NO SERVIÇO (desde ${escHtml(osEmCampoAgora.checkinHora)})` : (temServ ? `🔥 Escalado (${servs.length} O.S.${pendentes > 0 ? ' • ' + pendentes + ' pend.' : ''})` : '✅ Disponível Hoje')}
                    </span>
                    ${isGerente && temServ ? `
                      <button type="button" class="esc-mini-print" onclick="imprimirFolhaDiretoTecnicoDia('${escHtml(t.usuario)}', '${hoje}')" title="Imprimir folha de hoje para ${escHtml(t.nome)}">🖨️</button>
                    ` : ''}
                  </div>
                </div>
                <div class="esc-os-list">
                  ${temServ ? servs.map(renderLinhaOS).join('') : `<div class="esc-empty-day">Nenhum serviço atribuído para hoje. Técnico livre para novos chamados ou emergências.</div>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      // ===== 2. PRÓXIMOS DIAS =====
      if (escalacaoDiasFiltro === 0) {
        proxBox.innerHTML = '';
        atualizarBadgeEscalacao();
        return;
      }

      const osFuturas = todasOS.filter(o => {
        if (!o.dataAgendada) return false;
        if (o.dataAgendada <= hoje || o.dataAgendada > dataLimite) return false;
        return isGerente ? true : (o.tecnicoId === tecnicoLogado.usuario);
      });

      const datasUnicas = Array.from(new Set(osFuturas.map(o => o.dataAgendada))).sort();

      if (datasUnicas.length === 0) {
        proxBox.innerHTML = `
          <div class="esc-section-head">
            <div class="esc-section-title">📆 Próximos ${escalacaoDiasFiltro} Dias</div>
          </div>
          <div class="esc-empty-future">
            Nenhum serviço agendado nos próximos ${escalacaoDiasFiltro} dias. Ao cadastrar uma nova O.S. com data futura, a escalação aparecerá aqui automaticamente.
          </div>
        `;
      } else {
        proxBox.innerHTML = `
          <div class="esc-section-head">
            <div class="esc-section-title">📆 Escalação dos Próximos ${escalacaoDiasFiltro} Dias</div>
            <span class="esc-section-count">${osFuturas.length} ${osFuturas.length === 1 ? 'serviço agendado' : 'serviços agendados'} em ${datasUnicas.length} ${datasUnicas.length === 1 ? 'dia' : 'dias'}</span>
          </div>
          <div class="esc-days-stack">
            ${datasUnicas.map(dataISO => {
              const osDia = osFuturas.filter(o => o.dataAgendada === dataISO);
              const tecIdsDia = Array.from(new Set(osDia.map(o => o.tecnicoId)));
              return `
                <div class="esc-day-block">
                  <div class="esc-day-header">
                    <strong>🗓️ ${formatarTituloDiaEscalacao(dataISO)}</strong>
                    <span>${tecIdsDia.length} ${tecIdsDia.length === 1 ? 'técnico escalado' : 'técnicos escalados'} • ${osDia.length} O.S.</span>
                  </div>
                  <div class="esc-tech-grid">
                    ${tecIdsDia.map(tid => {
                      const tObj = todosTec.find(t => t.usuario === tid);
                      const servs = ordenarOS(osDia.filter(o => o.tecnicoId === tid));
                      const nomeTec = tObj ? tObj.nome : (servs[0]?.tecnicoNome || tid);
                      return `
                        <div class="esc-tech-card escalado">
                          <div class="esc-tech-head">
                            <div>
                              <div class="esc-tech-name">👷 ${escHtml(nomeTec)} ${tid === tecnicoLogado.usuario ? '<span class="esc-me-tag">Você</span>' : ''}</div>
                              <div class="esc-tech-role">${servs.length} ${servs.length === 1 ? 'serviço atribuído' : 'serviços atribuídos'}</div>
                            </div>
                            ${isGerente ? `
                              <button type="button" class="esc-mini-print" onclick="imprimirFolhaDiretoTecnicoDia('${escHtml(tid)}', '${dataISO}')" title="Imprimir folha de ${formatarDataBR(dataISO)} para ${escHtml(nomeTec)}">🖨️ Folha</button>
                            ` : ''}
                          </div>
                          <div class="esc-os-list">
                            ${servs.map(renderLinhaOS).join('')}
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      atualizarBadgeEscalacao();
    }

    /* ================= MÓDULO ARQUIVO OS (EXCLUSIVO GERÊNCIA) ================= */
    function salvarObsFinaisOS(osId, btnEl) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const ta = document.getElementById('obs-finais-' + osId);
      if (!ta) return;
      const texto = ta.value.trim();
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.obsFinaisGerente = texto;
      os.obsFinaisGerenteEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      salvarListaOS(lista);
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_OBS_FINAIS', `${osId} (${os.cliente})`);
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Salvo!';
        setTimeout(() => { btnEl.textContent = orig; }, 1600);
      }
    }

    function arquivarOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.arquivada = true;
      os.arquivadaEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      salvarListaOS(lista);
      renderizarQuadroOS();
      if (document.getElementById('tab-content-arquivo-os')?.classList.contains('active')) renderizarArquivoOS();
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_ARQUIVADA', `${os.id} (${os.cliente})`);
    }

    function arquivarTodasOSFinalizadas() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const candidatas = lista.filter(o => o && o.status === 'finalizado' && !o.arquivada);
      if (candidatas.length === 0) {
        alert('ℹ️ Não há nenhuma O.S. finalizada ativa para arquivar no momento.');
        return;
      }
      if (!confirm(`🗄️ Deseja mover ${candidatas.length} O.S. finalizada(s) para o Arquivo OS?\n\nTodo o histórico, fotos, GPS, laudos e NFs continuam salvos e acessíveis na aba Arquivo OS.`)) return;
      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      candidatas.forEach(o => {
        o.arquivada = true;
        o.arquivadaEm = agoraStr;
      });
      salvarListaOS(lista);
      renderizarQuadroOS();
      renderizarArquivoOS();
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_ARQUIVAR_LOTE', `${candidatas.length} O.S. finalizadas arquivadas`);
    }

    function restaurarOSDoArquivo(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.arquivada = false;
      salvarListaOS(lista);
      renderizarQuadroOS();
      renderizarArquivoOS();
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_RESTAURADA', `${os.id} (${os.cliente})`);
    }

    function excluirOSArquivadaDefinitivo(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      if (!confirm(`⚠️ EXCLUIR DEFINITIVAMENTE a O.S. ${os.id} (${os.cliente})?\n\nEsta ação não pode ser desfeita.`)) return;
      const nova = lista.filter(o => o.id !== osId);
      salvarListaOS(nova);
      renderizarQuadroOS();
      renderizarArquivoOS();
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_EXCLUIDA_ARQUIVO', `${os.id} (${os.cliente})`);
    }

    function renderizarArquivoOS() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const box = document.getElementById('arquivo-os-lista');
      if (!box) return;

      const todas = obterListaOS();
      const arquivadas = todas.filter(o => o && o.arquivada === true);
      const badgeArq = document.getElementById('badge-arquivo-os');
      if (badgeArq) badgeArq.textContent = arquivadas.length;

      const q = (document.getElementById('arquivo-os-busca')?.value || '').trim().toLowerCase();
      const mes = (document.getElementById('arquivo-os-mes')?.value || '').trim();

      const filtradas = arquivadas.filter(o => {
        if (mes) {
          const bateMes = String(o.dataAgendada || '').startsWith(mes) || String(o.checkoutISO || '').startsWith(mes) || String(o.dataCriacao || '').startsWith(mes);
          if (!bateMes) return false;
        }
        if (q) {
          const txt = `${o.id} ${o.cliente || ''} ${o.tecnicoNome || ''} ${o.tipoServ || ''} ${o.desc || ''} ${o.laudoNum || ''}`.toLowerCase();
          if (!txt.includes(q)) return false;
        }
        return true;
      });

      if (filtradas.length === 0) {
        const finAtivas = todas.filter(o => o && o.status === 'finalizado' && !o.arquivada).length;
        box.innerHTML = `
          <div style="text-align:center;padding:34px 16px;background:#ffffff;border:1.5px dashed #cbd5e1;border-radius:14px;color:#64748b;">
            <div style="font-size:2rem;margin-bottom:6px;">🗄️</div>
            <div style="font-weight:800;color:#0f172a;font-size:0.95rem;">${arquivadas.length === 0 ? 'Nenhuma O.S. arquivada ainda' : 'Nenhuma O.S. encontrada com esses filtros'}</div>
            <div style="font-size:0.8rem;margin-top:4px;">
              ${finAtivas > 0 ? `Você tem <strong>${finAtivas} O.S. finalizada(s)</strong> no quadro ativo pronta(s) para arquivar clicando em <strong>🗄️ Arquivar Todas Finalizadas</strong> acima.` : 'Quando uma O.S. for finalizada, clique em "🗄️ Arquivar O.S." para guardá-la aqui.'}
            </div>
          </div>
        `;
        return;
      }

      let dbLaudosArq = {};
      try { dbLaudosArq = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}'); } catch (e) {}
      const laudosArrArq = Object.values(dbLaudosArq).filter(Boolean);
      const buscarLaudoDaOSArq = (osItem) => {
        if (!osItem) return null;
        if (osItem.laudoNum && dbLaudosArq[osItem.laudoNum]) return dbLaudosArq[osItem.laudoNum];
        if (osItem.id && dbLaudosArq[osItem.id.toUpperCase()]) return dbLaudosArq[osItem.id.toUpperCase()];
        return laudosArrArq.find(l => l && (l.os === osItem.id || (osItem.laudoNum && l.numLaudo === osItem.laudoNum))) || null;
      };

      box.innerHTML = filtradas.map(os => {
        const laudoVinc = buscarLaudoDaOSArq(os);
        const codLaudoExib = os.laudoNum || (laudoVinc && laudoVinc.numLaudo) || '';
        const qtdFotosLaudo = (laudoVinc && Array.isArray(laudoVinc.fotos) && laudoVinc.fotos.length)
          ? laudoVinc.fotos.length
          : (Array.isArray(os.laudoFotos) ? os.laudoFotos.length : 0);
        const temLaudo = Boolean(codLaudoExib || laudoVinc);
        return `
        <div style="background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid ${temLaudo ? '#16a34a' : '#64748b'};border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div style="min-width:220px;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-family:var(--font-heading);font-size:0.88rem;color:#0f172a;">${escHtml(os.id)}</strong>
                <span style="font-size:0.72rem;font-weight:700;padding:2px 8px;border-radius:999px;background:#f1f5f9;color:#475569;">🗄️ Arquivada${os.arquivadaEm ? ` em ${escHtml(os.arquivadaEm)}` : ''}</span>
                ${temLaudo ? `<span style="font-size:0.72rem;font-weight:800;padding:2px 8px;border-radius:999px;background:#dcfce7;color:#15803d;">📄 Laudo ${escHtml(codLaudoExib || 'Emitido')}</span>` : `<span style="font-size:0.72rem;font-weight:700;padding:2px 8px;border-radius:999px;background:#fef3c7;color:#92400e;">Sem laudo vinculado</span>`}
                ${os.nfArquivoNome ? `<span style="font-size:0.72rem;font-weight:700;padding:2px 8px;border-radius:999px;background:#ede9fe;color:#6d28d9;">🧾 NF ✓</span>` : ''}
              </div>
              <div style="font-size:0.86rem;font-weight:700;color:#1e293b;margin-top:4px;">
                👤 ${escHtml(os.cliente || '—')} <span style="font-weight:500;color:#64748b;">• 👷 ${escHtml(os.tecnicoNome || '—')} • 📅 ${escHtml(os.dataAgendada ? formatarDataBR(os.dataAgendada) : '—')}</span>
              </div>
              <div style="font-size:0.78rem;color:#475569;margin-top:2px;">${escHtml(os.tipoServ || '')}${os.desc ? ` — ${escHtml(String(os.desc).slice(0, 120))}` : ''}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <button type="button" class="btn-os-mini" style="background:#f1f5f9;border:1px solid #94a3b8;color:#334155;" onclick="abrirModalHistoricoOS('${os.id}')">📜 Histórico</button>
              ${temLaudo ? `<button type="button" class="btn-os-mini" style="background:linear-gradient(135deg,#16a34a,#15803d);border:none;color:#ffffff;font-weight:800;" onclick="abrirLaudoAprovadoGerente('${os.id}')">📄 Ver Laudo</button>` : `<button type="button" class="btn-os-mini" style="background:#f0f9ff;border:1px solid #38bdf8;color:#0369a1;" onclick="concluirOSComLaudo('${os.id}')">📄 Emitir Laudo</button>`}
              ${temLaudo ? `<button type="button" class="btn-os-mini" style="background:#ffffff;border:1px solid #86efac;color:#166534;" onclick="revisarLaudoCentralGerente('${os.id}')">✏️ Editar / Reenviar</button>` : ''}
              ${os.nfArquivoNome ? `<button type="button" class="btn-os-mini" style="background:#ede9fe;border:1px solid #7c3aed;color:#6d28d9;" onclick="abrirArquivoNFOS('${os.id}')">🧾 Ver NF</button>` : ''}
              <button type="button" class="btn-os-mini" style="background:#e0f2fe;border:1px solid #0284c7;color:#0369a1;" onclick="restaurarOSDoArquivo('${os.id}')">♻️ Restaurar</button>
              <button type="button" class="btn-os-mini" style="background:#fef2f2;border:1px solid #ef4444;color:#b91c1c;" onclick="excluirOSArquivadaDefinitivo('${os.id}')">🗑️</button>
            </div>
          </div>
          ${os.obsFinaisGerente ? `
            <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:9px;padding:7px 11px;font-size:0.76rem;color:#334155;">
              <strong>📌 Observações Finais (Gerência):</strong> <span style="white-space:pre-wrap;">${escHtml(os.obsFinaisGerente)}</span>
            </div>
          ` : ''}
          ${temLaudo ? `
            <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:9px;padding:8px 11px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:0.76rem;color:#166534;">
              <div>
                <strong>📋 Laudo Emitido:</strong> ${escHtml(codLaudoExib || 'Registrado')}
                ${laudoVinc?.marca ? ` • ❄️ ${escHtml(laudoVinc.marca)}${laudoVinc.btu && laudoVinc.btu !== '—' ? ' ' + escHtml(laudoVinc.btu) : ''}` : ''}
                ${laudoVinc?.dataFimFmt ? ` • 🛡️ Garantia até <strong>${escHtml(laudoVinc.dataFimFmt)}</strong>` : ''}
                ${qtdFotosLaudo > 0 ? ` • 📸 ${qtdFotosLaudo} foto(s)` : ''}
              </div>
              <button type="button" style="border:none;background:#16a34a;color:#fff;font-size:0.72rem;font-weight:800;padding:4px 10px;border-radius:7px;cursor:pointer;" onclick="abrirLaudoAprovadoGerente('${os.id}')">
                Abrir Certificado &amp; PDF ↗
              </button>
            </div>
          ` : ''}
        </div>
      `; }).join('');
    }
