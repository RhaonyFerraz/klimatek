    /* ================= CHECK-IN (CHEGADA) & CHECK-OUT (SAÍDA) COM PROVA DE PRESENÇA GPS ================= */
    function formatarHoraAtualBR() {
      const agora = new Date();
      return String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');
    }

    function calcularDuracaoCampo(isoInicio, isoFim) {
      if (!isoInicio || !isoFim) return '';
      const diffMin = Math.max(1, Math.round((new Date(isoFim) - new Date(isoInicio)) / 60000));
      const h = Math.floor(diffMin / 60);
      const m = diffMin % 60;
      if (h > 0 && m > 0) return `${h}h ${m}min`;
      if (h > 0) return `${h}h`;
      return `${m}min`;
    }

    function capturarGPSParaOS(osId, tipo, pularEstadoCapturando = false) {
      const campoGps = tipo === 'checkin' ? 'checkinGps' : (tipo === 'inicio' ? 'inicioGps' : 'checkoutGps');
      const campoSt  = tipo === 'checkin' ? 'checkinGpsStatus' : (tipo === 'inicio' ? 'inicioGpsStatus' : 'checkoutGpsStatus');

      const atualizarOSGps = (dadosGps, statusStr) => {
        const lista = obterListaOS();
        const alvo = lista.find(o => o.id === osId);
        if (!alvo) return;
        alvo[campoGps] = dadosGps;
        alvo[campoSt]  = statusStr;
        salvarListaOS(lista);
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function' && document.getElementById('tab-content-escalacao')?.classList.contains('active')) {
          renderizarEscalacaoTecnicos();
        }
      };

      if (!('geolocation' in navigator)) {
        atualizarOSGps(null, 'indisponivel');
        return;
      }

      const salvarPosicao = (pos) => {
        const lat = Number(pos.coords.latitude).toFixed(6);
        const lng = Number(pos.coords.longitude).toFixed(6);
        const precisao = Math.round(pos.coords.accuracy || 0);
        atualizarOSGps({
          lat,
          lng,
          precisao,
          mapaUrl: `https://www.google.com/maps?q=${lat},${lng}`,
          hora: formatarHoraAtualBR()
        }, 'ok');
      };

      if (!pularEstadoCapturando) {
        atualizarOSGps(null, 'capturando');
      }

      // 1ª tentativa: alta precisão (timeout generoso p/ permitir pop-up de permissão e GPS frio)
      navigator.geolocation.getCurrentPosition(
        salvarPosicao,
        (err) => {
          if (err && err.code === 1) {
            atualizarOSGps(null, 'negado');
            return;
          }
          // 2ª tentativa automática: rede/Wi-Fi (muito mais rápida dentro de imóveis/prédios)
          navigator.geolocation.getCurrentPosition(
            salvarPosicao,
            (err2) => {
              const motivo = err2 && err2.code === 1 ? 'negado' : 'indisponivel';
              atualizarOSGps(null, motivo);
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
          );
        },
        { enableHighAccuracy: true, timeout: 18000, maximumAge: 30000 }
      );
    }

    function renderizarLinksGPS(os) {
      const partes = [];
      if (os.checkinGps && os.checkinGps.mapaUrl) {
        const acc = os.checkinGps.precisao ? ` (±${os.checkinGps.precisao}m)` : '';
        partes.push(`<a href="${os.checkinGps.mapaUrl}" target="_blank" rel="noopener" class="gps-map-pill in" title="Abrir localização exata da entrada/chegada no Google Maps (${os.checkinGps.lat}, ${os.checkinGps.lng})">📍 GPS Entrada${acc}</a>`);
      } else if (os.checkinGpsStatus === 'capturando') {
        partes.push(`<span class="gps-map-pill wait">📡 Capturando GPS Entrada...</span>`);
      } else if (os.checkinHora) {
        partes.push(`<button type="button" class="gps-map-pill off" style="cursor:pointer;" onclick="capturarGPSParaOS('${os.id}','checkin')" title="Clique para capturar novamente o GPS da entrada">🔄 Capturar GPS Entrada</button>`);
      }

      if (os.checkoutGps && os.checkoutGps.mapaUrl) {
        const acc = os.checkoutGps.precisao ? ` (±${os.checkoutGps.precisao}m)` : '';
        partes.push(`<a href="${os.checkoutGps.mapaUrl}" target="_blank" rel="noopener" class="gps-map-pill out" title="Abrir localização exata da saída no Google Maps (${os.checkoutGps.lat}, ${os.checkoutGps.lng})">🚪 GPS Saída${acc}</a>`);
      } else if (os.checkoutGpsStatus === 'capturando') {
        partes.push(`<span class="gps-map-pill wait">📡 Capturando GPS Saída...</span>`);
      } else if (os.checkoutHora) {
        partes.push(`<button type="button" class="gps-map-pill off" style="cursor:pointer;" onclick="capturarGPSParaOS('${os.id}','checkout')" title="Clique para capturar novamente o GPS da saída">🔄 Capturar GPS Saída</button>`);
      }

      if (os.retornoGps && os.retornoGps.mapaUrl) {
        const acc = os.retornoGps.precisao ? ` (±${os.retornoGps.precisao}m)` : '';
        partes.push(`<a href="${os.retornoGps.mapaUrl}" target="_blank" rel="noopener" class="gps-map-pill in" title="Abrir localização exata do retorno no Google Maps (${os.retornoGps.lat}, ${os.retornoGps.lng})">🔄 GPS Retorno${acc}</a>`);
      } else if (os.retornoGpsStatus === 'capturando') {
        partes.push(`<span class="gps-map-pill wait">📡 Capturando GPS Retorno...</span>`);
      }
      return partes.join('');
    }

    function renderizarBadgePontoCampo(os) {
      const gpsHtml = renderizarLinksGPS(os);
      const totalMovs = Array.isArray(os.registrosPonto) ? os.registrosPonto.length : 0;
      const movInfo = totalMovs > 0 ? ` • ${totalMovs} reg. ponto` : '';
      if (os.checkinHora && os.foraDoServico && os.status !== 'finalizado') {
        return `<div class="ponto-campo-bar" style="background:#fffbeb;border:1.5px solid #f59e0b;color:#92400e;">⏸️ <strong>Fora do serviço</strong> (saiu às <strong>${escHtml(os.ultimaSaidaHora || os.checkoutHora || '')}</strong> • chegou às ${escHtml(os.checkinHora)}${movInfo}) ${gpsHtml}</div>`;
      }
      if (os.checkinHora && !os.foraDoServico && os.status !== 'finalizado') {
        const voltaTxt = os.ultimoRetornoHora ? ` • <strong>Voltou às ${escHtml(os.ultimoRetornoHora)}</strong>` : '';
        return `<div class="ponto-campo-bar ativo"><span class="ponto-dot"></span> <strong>No serviço agora</strong> • Chegou às <strong>${escHtml(os.checkinHora)}</strong>${voltaTxt}${movInfo} ${gpsHtml}</div>`;
      }
      if (os.checkinHora && os.checkoutHora) {
        return `<div class="ponto-campo-bar concluido">⏱️ <strong>Chegou:</strong> ${escHtml(os.checkinHora)} &nbsp;•&nbsp; <strong>Últ. Saída:</strong> ${escHtml(os.checkoutHora)}${os.duracaoCampo ? ` &nbsp;•&nbsp; <strong>Duração:</strong> ${escHtml(os.duracaoCampo)}` : ''}${movInfo} ${gpsHtml}</div>`;
      }
      return '';
    }

    function capturarGPSParaRegistroPonto(osId, regId, tipoCampo) {
      const campoGps = tipoCampo === 'retorno' ? 'retornoGps' : 'checkoutGps';
      const campoSt  = tipoCampo === 'retorno' ? 'retornoGpsStatus' : 'checkoutGpsStatus';

      const salvarNoRegistro = (dadosGps, statusStr) => {
        const lista = obterListaOS();
        const alvo = lista.find(o => o.id === osId);
        if (!alvo) return;
        alvo[campoGps] = dadosGps;
        alvo[campoSt]  = statusStr;
        if (Array.isArray(alvo.registrosPonto)) {
          const item = alvo.registrosPonto.find(r => r.id === regId);
          if (item) {
            item.gps = dadosGps;
            item.gpsStatus = statusStr;
          }
        }
        salvarListaOS(lista);
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function' && document.getElementById('tab-content-escalacao')?.classList.contains('active')) {
          renderizarEscalacaoTecnicos();
        }
      };

      if (!('geolocation' in navigator)) {
        salvarNoRegistro(null, 'indisponivel');
        return;
      }

      const onPos = (pos) => {
        const lat = Number(pos.coords.latitude).toFixed(6);
        const lng = Number(pos.coords.longitude).toFixed(6);
        const precisao = Math.round(pos.coords.accuracy || 0);
        salvarNoRegistro({
          lat, lng, precisao,
          mapaUrl: `https://www.google.com/maps?q=${lat},${lng}`,
          hora: formatarHoraAtualBR()
        }, 'ok');
      };

      salvarNoRegistro(null, 'capturando');
      navigator.geolocation.getCurrentPosition(
        onPos,
        (err) => {
          if (err && err.code === 1) { salvarNoRegistro(null, 'negado'); return; }
          navigator.geolocation.getCurrentPosition(
            onPos,
            (err2) => { salvarNoRegistro(null, (err2 && err2.code === 1) ? 'negado' : 'indisponivel'); },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
          );
        },
        { enableHighAccuracy: true, timeout: 18000, maximumAge: 30000 }
      );
    }

    function alternarSaidaRetornoServico(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const hora = formatarHoraAtualBR();
      const agoraISO = new Date().toISOString();
      const dataHoraBR = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      const nomeTec = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : (os.tecnicoNome || 'Técnico');
      if (!Array.isArray(os.registrosPonto)) os.registrosPonto = [];

      const regId = 'PT-' + Date.now();
      if (!os.foraDoServico) {
        // Técnico está saindo do serviço (almoço, lanche, comprar peça/ferramenta, etc.)
        os.foraDoServico = true;
        os.ultimaSaidaHora = hora;
        os.checkoutHora = hora;
        os.checkoutISO = agoraISO;
        os.duracaoCampo = calcularDuracaoCampo(os.checkinISO, agoraISO);
        os.registrosPonto.push({
          id: regId,
          tipo: 'saida',
          hora,
          dataHora: dataHoraBR,
          iso: agoraISO,
          tecnico: nomeTec,
          gps: null,
          gpsStatus: 'capturando'
        });
        salvarListaOS(lista);
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
        if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();
        capturarGPSParaRegistroPonto(osId, regId, 'checkout');
      } else {
        // Técnico voltou para o serviço!
        os.foraDoServico = false;
        os.ultimoRetornoHora = hora;
        os.retornoHora = hora;
        os.retornoISO = agoraISO;
        os.registrosPonto.push({
          id: regId,
          tipo: 'retorno',
          hora,
          dataHora: dataHoraBR,
          iso: agoraISO,
          tecnico: nomeTec,
          gps: null,
          gpsStatus: 'capturando'
        });
        salvarListaOS(lista);
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
        if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();
        capturarGPSParaRegistroPonto(osId, regId, 'retorno');
      }
    }

    function registrarCheckinOS(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const hora = formatarHoraAtualBR();
      const nomeTec = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : (os.tecnicoNome || 'Técnico');
      os.checkinHora = hora;
      os.checkinISO = new Date().toISOString();
      os.checkinPor = nomeTec;
      os.checkinGpsStatus = 'capturando';
      os.foraDoServico = false;
      os.checkoutHora = '';
      os.checkoutISO = '';
      os.duracaoCampo = '';
      os.checkoutGps = null;
      os.checkoutGpsStatus = '';
      if (os.status === 'aberto') {
        os.status = 'andamento';
        if (!os.inicioAtendimentoEm) {
          os.inicioAtendimentoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          os.inicioAtendimentoPor = nomeTec;
        }
      }

      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
      if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();

      capturarGPSParaOS(osId, 'checkin', true);
    }

    function registrarCheckoutOS(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const hora = formatarHoraAtualBR();
      const fimISO = new Date().toISOString();
      os.checkoutHora = hora;
      os.checkoutISO = fimISO;
      os.checkoutGpsStatus = 'capturando';
      os.duracaoCampo = calcularDuracaoCampo(os.checkinISO, fimISO);

      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
      if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();

      capturarGPSParaOS(osId, 'checkout', true);

      if (os.status !== 'finalizado') {
        const isGerCk = Boolean(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
        const msgCk = isGerCk
          ? `🏁 Saída registrada às ${hora}${os.duracaoCampo ? ` (Duração: ${os.duracaoCampo})` : ''}!\n\nDeseja finalizar a O.S. ${os.id} e emitir o Laudo Técnico com QR Code agora?`
          : `🏁 Saída registrada às ${hora}${os.duracaoCampo ? ` (Duração: ${os.duracaoCampo})` : ''}!\n\nDeseja finalizar a O.S. ${os.id} e enviar o Laudo Técnico para revisão da Gerência agora?`;
        const concluir = confirm(msgCk);
        if (concluir) {
          const listaAtualizada = obterListaOS();
          const alvo = listaAtualizada.find(o => o.id === osId);
          if (alvo) {
            alvo.status = 'finalizado';
            salvarListaOS(listaAtualizada);
          }
          renderizarQuadroOS();
          if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
          concluirOSComLaudo(osId);
        }
      }
    }

    /* ================= ALTERAR STATUS DA O.S. ================= */
    function alterarStatusOS(osId, novoStatus) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      const statusAntigo = os.status;
      os.status = novoStatus;
      if (novoStatus === 'andamento') {
        const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        os.inicioAtendimentoEm = agoraStr;
        os.inicioAtendimentoPor = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : (os.tecnicoNome || 'Técnico');
        if (typeof registrarAuditoria === 'function') {
          registrarAuditoria('OS_INICIAR_ATENDIMENTO', `${os.id} (${os.cliente}) iniciado em ${agoraStr}`);
        }
      }
      if (novoStatus === 'finalizado') {
        os.finalizadoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        if (!os.checkoutHora) {
          os.checkoutHora = formatarHoraAtualBR();
          os.checkoutISO = new Date().toISOString();
          if (os.checkinISO) os.duracaoCampo = calcularDuracaoCampo(os.checkinISO, os.checkoutISO);
        }
      }
      salvarListaOS(lista);
      renderizarQuadroOS();

      // Quando muda para Em Andamento, captura GPS do início do trajeto e (se Gerente) abre aviso ao cliente
      if (novoStatus === 'andamento' && statusAntigo !== 'andamento') {
        capturarGPSParaOS(osId, 'inicio');
        if (usuarioPodeEnviarWhatsAppCliente()) {
          abrirModalNotificarCaminho(osId);
        }
        return;
      }

      if (novoStatus === 'finalizado' && statusAntigo !== 'finalizado') {
        const querEmitir = confirm(`🎉 Serviço "${os.id}" concluído com sucesso!\n\nDeseja abrir o formulário agora para emitir o Laudo de Garantia e gerar a Etiqueta com QR Code para colar no ar do cliente?`);
        if (querEmitir) {
          concluirOSComLaudo(osId);
        }
      }
    }

    function salvarVeiculoOS(osId, campo, valor) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const valLimpo = campo === 'veiculoPlaca' ? String(valor || '').trim().toUpperCase() : String(valor || '').trim();
      os[campo] = valLimpo;
      salvarListaOS(lista);
    }

    const osNfExpandido = new Set();

    function alternarPainelNFOS(osId) {
      if (osNfExpandido.has(osId)) osNfExpandido.delete(osId);
      else osNfExpandido.add(osId);
      renderizarQuadroOS();
    }

    function alterarEmitirNFOS(osId, valor) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.emitirNF = (valor === 'sim');
      osNfExpandido.add(osId);
      salvarListaOS(lista);
      renderizarQuadroOS();
    }

    function acionarNFAutomaticaOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const os = obterListaOS().find(o => o.id === osId);
      if (!os) return;
      alert(`⚡ NF Automática (${os.id} — ${os.cliente})\n\nBotão pronto! Aguardando a configuração das regras/API de emissão automática da NFS-e.`);
    }

    function enviarDadosNFContador(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      // Puxa CPF/CNPJ, Tipo PF/PJ e e-mail do CRM se disponível
      const cliCRM = obterListaCRM().find(c => c.nome && os.cliente && c.nome.trim().toLowerCase() === os.cliente.trim().toLowerCase());
      const tipoPessoa = (cliCRM && cliCRM.tipoPessoa) || 'PF';
      const docLabel   = tipoPessoa === 'PJ' ? 'CNPJ' : 'CPF';
      const cpfCnpj    = (cliCRM && (cliCRM.cpfCnpj || cliCRM.cpf)) || (os.cpf && os.cpf !== '—' ? os.cpf : 'A informar');
      const emailCli   = (cliCRM && cliCRM.email) || (os.email && os.email !== '—' ? os.email : '—');
      const telCli     = os.telefone || (cliCRM && cliCRM.telefone) || '—';

      // Busca valor do orçamento vinculado, se existir
      const orcVinc = os.modelo ? obterListaOrcamentos().find(o => o.id === os.modelo) : null;
      const valorNum = Number(os.valorTotalOrcamento || (orcVinc && orcVinc.total) || 0);
      const valorStr = valorNum > 0 ? formatarMoedaBR(valorNum) : 'A informar';
      const dataStr  = os.dataAgendada ? formatarDataBR(os.dataAgendada) : formatarDataBR(obterHojeISO());

      const msgContador =
        `Olá! Tudo bem? 🧾\n` +
        `Segue solicitação de *Emissão de Nota Fiscal (NFS-e)* — *AMPLIX Climatização* (CNPJ 26.265.129/0001-15):\n\n` +
        `📋 *Ordem de Serviço:* ${os.id}\n` +
        `👤 *Cliente:* ${os.cliente} (${tipoPessoa === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'})\n` +
        `🆔 *${docLabel}:* ${cpfCnpj}\n` +
        `📍 *Endereço:* ${os.endereco || '—'}\n` +
        `📱 *Telefone:* ${telCli}\n` +
        `📧 *E-mail:* ${emailCli}\n\n` +
        `❄️ *Serviço Prestado:* ${os.tipoServ || 'Serviço de Climatização / HVAC'}\n` +
        `📝 *Detalhes:* ${os.desc || '—'}\n` +
        `💰 *Valor Total:* ${valorStr}\n` +
        `📅 *Data do Serviço:* ${dataStr}\n\n` +
        `Por favor, enviar o PDF/XML da NF assim que emitida. Muito obrigado!`;

      const telCont = normalizarTelWhatsAppBR(AMPLIX_WA_CONTADOR) || ('55' + AMPLIX_WA_CONTADOR);
      const urlCont = `https://wa.me/${telCont}?text=${encodeURIComponent(msgContador)}`;

      os.nfEnviadaContadorEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      salvarListaOS(lista);
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('NF_ENVIADA_CONTADOR', `${os.id} (${os.cliente}) — ${valorStr}`);
      }
      renderizarQuadroOS();
      window.open(urlCont, '_blank', 'noopener');
    }

    function acionarUploadNFOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      let inp = document.getElementById('input-upload-nf-os-hidden');
      if (!inp) {
        inp = document.createElement('input');
        inp.type = 'file';
        inp.id = 'input-upload-nf-os-hidden';
        inp.accept = '.pdf,.xml,image/*';
        inp.style.display = 'none';
        document.body.appendChild(inp);
      }
      inp.value = '';
      inp.onchange = async (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
          alert('O arquivo da Nota Fiscal é muito grande (máximo 5 MB).');
          return;
        }
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result || '');
          const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          const chaveId = String(osId).replace(/[^a-zA-Z0-9_-]/g, '_');
          const pacoteNF = {
            osId,
            nome: file.name,
            tipo: file.type || 'application/pdf',
            tamanho: file.size,
            salvoEm: agoraStr,
            dataUrl
          };

          // Salva na nuvem Firebase em nó dedicado (não pesa klimatek_os_db)
          let salvouNuvem = false;
          try {
            const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
            if (cfg) {
              const res = await fetch(montarUrlEndpointNuvem(cfg, `nf_arquivos/${chaveId}`), {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pacoteNF)
              });
              salvouNuvem = res.ok;
            }
          } catch (e) {}

          // Salva também na VPS Hostinger 100 GB via proxy seguro
          try {
            fetch(`/api/vps/db/nf_arquivo_${chaveId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(pacoteNF)
            }).catch(() => {});
          } catch (e) {}

          // Também salva cópia local se couber no localStorage
          try { localStorage.setItem(`klimatek_nf_${chaveId}`, JSON.stringify(pacoteNF)); } catch (e) {}

          const lista = obterListaOS();
          const os = lista.find(o => o.id === osId);
          if (os) {
            os.nfArquivoNome = file.name;
            os.nfArquivoTipo = file.type || 'application/pdf';
            os.nfArquivoEm = agoraStr;
            os.nfArquivoNuvem = salvouNuvem;
            salvarListaOS(lista);
            renderizarQuadroOS();
          }
          if (typeof registrarAuditoria === 'function') {
            registrarAuditoria('NF_ANEXADA_OS', `${osId} — ${file.name}`);
          }
          alert(`✅ Nota Fiscal "${file.name}" anexada na O.S. ${osId} com sucesso!${salvouNuvem ? '\n☁️ Sincronizada na nuvem!' : ''}`);
        };
        reader.readAsDataURL(file);
      };
      inp.click();
    }

    async function abrirArquivoNFOS(osId) {
      const chaveId = String(osId).replace(/[^a-zA-Z0-9_-]/g, '_');
      let pacote = null;
      try {
        pacote = JSON.parse(localStorage.getItem(`klimatek_nf_${chaveId}`) || 'null');
      } catch (e) {}

      if (!pacote || !pacote.dataUrl) {
        try {
          const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
          if (cfg) {
            const res = await fetch(montarUrlEndpointNuvem(cfg, `nf_arquivos/${chaveId}`), { headers: obterHeadersNuvem(false) });
            if (res.ok) pacote = await res.json();
          }
        } catch (e) {}
      }

      if (!pacote || !pacote.dataUrl) {
        alert('Arquivo da Nota Fiscal não encontrado. Clique em "🔄 Trocar NF" para anexar novamente.');
        return;
      }

      // Se for PDF ou imagem, abre visualizador limpo em nova aba (sem caixa "Salvar como")
      const isPdf = (pacote.tipo || '').includes('pdf');
      const isImg = (pacote.tipo || '').startsWith('image/');
      if (isPdf || isImg) {
        const w = window.open('', '_blank');
        if (w) {
          w.document.open();
          w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>NF ${osId} — ${pacote.nome || ''}</title><style>*{margin:0;padding:0;box-sizing:border-box}body{background:#0f172a;font-family:Inter,sans-serif;color:#fff;min-height:100vh;display:flex;flex-direction:column}.bar{background:#0b1324;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b}.btn{background:#0284c7;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px}</style></head><body><div class="bar"><strong>🧾 ${pacote.nome || 'Nota Fiscal'} (${osId})</strong><a class="btn" href="${pacote.dataUrl}" download="${pacote.nome || 'NF-' + osId}">⬇️ Baixar</a></div>${isPdf ? `<iframe src="${pacote.dataUrl}" style="flex:1;width:100%;border:none;min-height:90vh;background:#fff;"></iframe>` : `<div style="padding:20px;text-align:center;"><img src="${pacote.dataUrl}" style="max-width:100%;max-height:85vh;border-radius:10px;" /></div>`}</body></html>`);
          w.document.close();
          return;
        }
      }

      // Para XML ou fallback, faz download
      const a = document.createElement('a');
      a.href = pacote.dataUrl;
      a.download = pacote.nome || `NF-${osId}.xml`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    /* ============================================================
       ANEXOS PDF NA ORDEM DE SERVIÇO (GERENTE ANEXA → TÉCNICO DESIGNADO VISUALIZA)
    ============================================================ */
    function renderizarAnexosPdfOS(os, isGerente) {
      const anexos = Array.isArray(os && os.anexosPdf) ? os.anexosPdf.filter(Boolean) : [];
      if (!anexos.length) return '';
      const chips = anexos.map(a => {
        const kb = a.tamanho ? (a.tamanho >= 1048576 ? (a.tamanho / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(a.tamanho / 1024)) + ' KB') : '';
        const safeOs = escHtml(os.id).replace(/'/g, "\\'");
        const safeAid = escHtml(a.id).replace(/'/g, "\\'");
        const safeNome = escHtml(a.nome || 'Documento.pdf').replace(/'/g, "\\'");
        return `
          <span style="display:inline-flex;align-items:center;gap:6px;background:#ffffff;border:1px solid #93c5fd;border-radius:9px;padding:5px 10px;font-size:0.76rem;font-weight:700;color:#1d4ed8;box-shadow:0 1px 2px rgba(15,23,42,0.04);">
            <button type="button" onclick="abrirPdfAnexoOS('${safeOs}','${safeAid}','${safeNome}')" style="border:none;background:transparent;color:#1d4ed8;font-weight:800;font-size:0.76rem;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:0;text-align:left;" title="Abrir / baixar PDF anexado">
              📄 ${escHtml(a.nome || 'Documento.pdf')}${kb ? ` <span style="font-weight:600;color:#64748b;font-size:0.69rem;">(${kb})</span>` : ''}
            </button>
            ${isGerente ? `<button type="button" onclick="removerPdfAnexoOS('${safeOs}','${safeAid}')" title="Remover PDF" style="border:none;background:#fee2e2;color:#b91c1c;width:18px;height:18px;border-radius:999px;font-size:0.7rem;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;">×</button>` : ''}
          </span>`;
      }).join('');
      return `
        <div style="margin-top:8px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:9px 11px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span style="font-size:0.72rem;font-weight:800;color:#1e40af;text-transform:uppercase;letter-spacing:0.03em;">
              📎 PDFs Anexados nesta O.S. (${anexos.length})
            </span>
            ${isGerente ? `<button type="button" onclick="anexarPdfOS('${escHtml(os.id).replace(/'/g, "\\'")}')" style="border:1px solid #93c5fd;background:#ffffff;color:#1d4ed8;border-radius:7px;padding:3px 9px;font-size:0.71rem;font-weight:800;cursor:pointer;">＋ Adicionar PDF</button>` : `<span style="font-size:0.69rem;color:#3b82f6;font-weight:700;">Toque no PDF para abrir</span>`}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">${chips}</div>
        </div>`;
    }

    function anexarPdfOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode anexar PDFs nas Ordens de Serviço.');
        return;
      }
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'application/pdf,.pdf';
      inp.multiple = true;
      inp.onchange = async () => {
        const files = Array.from(inp.files || []);
        if (!files.length) return;
        let adicionados = 0;
        for (const file of files) {
          const isPdf = (file.type || '').toLowerCase().includes('pdf') || /\.pdf$/i.test(file.name || '');
          if (!isPdf) {
            alert(`⚠️ "${file.name}" não é um arquivo PDF. Selecione apenas arquivos .pdf.`);
            continue;
          }
          if (file.size > 8 * 1024 * 1024) {
            alert(`⚠️ O PDF "${file.name}" é maior que 8 MB. Compacte o PDF antes de anexar.`);
            continue;
          }
          const dataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => reject(new Error('Falha ao ler arquivo'));
            r.readAsDataURL(file);
          }).catch(() => null);
          if (!dataUrl) continue;

          const anexoId = 'pdf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
          const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          const pacote = {
            id: anexoId,
            osId,
            nome: file.name,
            tipo: 'application/pdf',
            tamanho: file.size,
            salvoEm: agoraStr,
            salvoPor: tecnicoLogado.nome || tecnicoLogado.usuario || 'Gerência',
            dataUrl
          };

          let salvouNuvem = false;
          try {
            const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
            if (cfg) {
              const res = await fetch(montarUrlEndpointNuvem(cfg, `os_anexos_pdf/${anexoId}`), {
                method: 'PUT',
                headers: obterHeadersNuvem(true),
                body: JSON.stringify(pacote)
              });
              salvouNuvem = res.ok;
            }
          } catch (e) {}

          if (!salvouNuvem) {
            alert(`⚠️ Não foi possível enviar "${file.name}" para a nuvem. Verifique sua conexão e tente novamente.`);
            continue;
          }

          try { localStorage.setItem(`klimatek_os_pdf_${anexoId}`, JSON.stringify(pacote)); } catch (e) {}

          const lista = obterListaOS();
          const os = lista.find(o => o.id === osId);
          if (os) {
            if (!Array.isArray(os.anexosPdf)) os.anexosPdf = [];
            os.anexosPdf.push({
              id: anexoId,
              nome: file.name,
              tamanho: file.size,
              salvoEm: agoraStr,
              salvoPor: pacote.salvoPor
            });
            salvarListaOS(lista);
            adicionados++;
          }
        }
        if (adicionados > 0) {
          renderizarQuadroOS();
          if (typeof registrarAuditoria === 'function') {
            registrarAuditoria('PDF_ANEXADO_OS', `${osId} — ${adicionados} PDF(s) anexado(s)`);
          }
          alert(`✅ ${adicionados} PDF(s) anexado(s) na O.S. ${osId}!\nO técnico designado já pode abrir e visualizar direto na O.S. dele.`);
        }
      };
      inp.click();
    }

    async function abrirPdfAnexoOS(osId, anexoId, nomeHint) {
      let pacote = null;
      try {
        pacote = JSON.parse(localStorage.getItem(`klimatek_os_pdf_${anexoId}`) || 'null');
      } catch (e) {}

      if (!pacote || !pacote.dataUrl) {
        try {
          const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
          if (cfg) {
            const res = await fetch(montarUrlEndpointNuvem(cfg, `os_anexos_pdf/${anexoId}`), {
              headers: obterHeadersNuvem(false)
            });
            if (res.status === 403) {
              alert('🔒 Acesso negado: este PDF só pode ser visualizado pela Gerência ou pelo técnico designado nesta O.S.');
              return;
            }
            if (res.ok) {
              pacote = await res.json();
              if (pacote && pacote.dataUrl) {
                try { localStorage.setItem(`klimatek_os_pdf_${anexoId}`, JSON.stringify(pacote)); } catch (e) {}
              }
            }
          }
        } catch (e) {}
      }

      if (!pacote || !pacote.dataUrl) {
        alert('⚠️ Não foi possível carregar o PDF anexado. Verifique sua conexão e tente novamente.');
        return;
      }

      const nomeArq = pacote.nome || nomeHint || `Anexo-${osId}.pdf`;
      // Converte dataUrl base64 em Blob PDF para abrir suavemente no PC e no celular
      let blobUrl = '';
      try {
        const parts = String(pacote.dataUrl).split(',');
        const b64 = parts[1] || '';
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: 'application/pdf' });
        blobUrl = URL.createObjectURL(blob);
      } catch (e) {
        blobUrl = pacote.dataUrl;
      }

      const w = window.open('', '_blank');
      if (w) {
        w.document.open();
        w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${escHtml(nomeArq)} — ${escHtml(osId)}</title><style>*{margin:0;padding:0;box-sizing:border-box}body{background:#0f172a;font-family:Inter,Arial,sans-serif;color:#fff;min-height:100vh;display:flex;flex-direction:column}.bar{background:#0b1324;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:1px solid #1e293b}.btn{background:#0284c7;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px;white-space:nowrap}</style></head><body><div class="bar"><strong style="font-size:13px;">📄 ${escHtml(nomeArq)} (${escHtml(osId)})</strong><a class="btn" href="${blobUrl}" download="${escHtml(nomeArq)}">⬇️ Baixar PDF</a></div><iframe src="${blobUrl}" style="flex:1;width:100%;border:none;min-height:92vh;background:#fff;"></iframe></body></html>`);
        w.document.close();
        return;
      }

      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = nomeArq;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    async function removerPdfAnexoOS(osId, anexoId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      if (!confirm(`Remover este PDF anexado da O.S. ${osId}?`)) return;
      try { localStorage.removeItem(`klimatek_os_pdf_${anexoId}`); } catch (e) {}
      try {
        const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        if (cfg) {
          await fetch(montarUrlEndpointNuvem(cfg, `os_anexos_pdf/${anexoId}`), {
            method: 'DELETE',
            headers: obterHeadersNuvem(false)
          });
        }
      } catch (e) {}
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (os && Array.isArray(os.anexosPdf)) {
        os.anexosPdf = os.anexosPdf.filter(a => a && a.id !== anexoId);
        salvarListaOS(lista);
        renderizarQuadroOS();
      }
    }

    async function removerArquivoNFOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      if (!confirm(`Remover o arquivo de Nota Fiscal anexado na O.S. ${osId}?`)) return;
      const chaveId = String(osId).replace(/[^a-zA-Z0-9_-]/g, '_');
      try { localStorage.removeItem(`klimatek_nf_${chaveId}`); } catch (e) {}
      try {
        const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        if (cfg) {
          await fetch(montarUrlEndpointNuvem(cfg, `nf_arquivos/${chaveId}`), { method: 'DELETE' });
        }
      } catch (e) {}
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (os) {
        os.nfArquivoNome = '';
        os.nfArquivoTipo = '';
        os.nfArquivoEm = '';
        os.nfArquivoNuvem = false;
        salvarListaOS(lista);
        renderizarQuadroOS();
      }
    }

    let nfEnvioAtualOS = null;

    function abrirModalEnviarNFCliente(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const os = obterListaOS().find(o => o.id === osId);
      if (!os) return;
      nfEnvioAtualOS = os;

      const cliCRM = obterListaCRM().find(c => c.nome && os.cliente && c.nome.trim().toLowerCase() === os.cliente.trim().toLowerCase());
      const tel = os.telefone || (cliCRM && cliCRM.telefone) || '';
      const email = (os.email && os.email !== '—' ? os.email : '') || (cliCRM && cliCRM.email) || '';

      const tit = document.getElementById('env-nf-titulo');
      const sub = document.getElementById('env-nf-sub');
      if (tit) tit.textContent = `Enviar NF — ${os.id} (${os.cliente})`;
      if (sub) sub.textContent = `Arquivo anexado: ${os.nfArquivoNome || 'Nota Fiscal'} • Escolha WhatsApp, E-mail ou ambos:`;

      const telEl = document.getElementById('env-nf-tel');
      const emEl  = document.getElementById('env-nf-email');
      if (telEl) telEl.value = tel;
      if (emEl)  emEl.value  = email;

      const chkWa = document.getElementById('env-nf-chk-wa');
      const chkEm = document.getElementById('env-nf-chk-email');
      if (chkWa) chkWa.checked = true;
      if (chkEm) chkEm.checked = true;

      atualizarBotoesEnvioNFCliente();
      abrirModal('modal-enviar-nf-cliente');
    }

    function registrarEnvioNFCliente(osId, canal) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (os) {
        os.nfEnviadaClienteEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        salvarListaOS(lista);
        renderizarQuadroOS();
      }
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('NF_ENVIADA_CLIENTE', `${osId} via ${canal}`);
      }
    }

    function atualizarBotoesEnvioNFCliente() {
      if (!nfEnvioAtualOS) return;
      const os = nfEnvioAtualOS;
      const usarWa    = !!document.getElementById('env-nf-chk-wa')?.checked;
      const usarEmail = !!document.getElementById('env-nf-chk-email')?.checked;
      const telVal    = (document.getElementById('env-nf-tel')?.value || '').trim();
      const emailVal  = (document.getElementById('env-nf-email')?.value || '').trim();

      const linkNF = `https://www.grupoamplix.com.br/?nf=${encodeURIComponent(os.id)}`;
      const msgNF =
        `Olá ${os.cliente}! ❄️\n\n` +
        `Segue a *Nota Fiscal (NFS-e)* referente ao atendimento *${os.id}* (${os.tipoServ || 'AMPLIX Climatização'}):\n\n` +
        `📄 *Baixar / Visualizar Nota Fiscal:*\n${linkNF}\n\n` +
        `Qualquer dúvida, estamos à disposição!\n` +
        `Atenciosamente,\nAMPLIX Climatização & Sistemas HVAC\n📲 Canal Oficial: ${AMPLIX_WA_FORMATADO} • https://www.grupoamplix.com.br`;

      const prev = document.getElementById('env-nf-preview');
      if (prev) prev.value = msgNF;

      const assunto = `Nota Fiscal AMPLIX — ${os.id} (${os.cliente})`;
      const waUrl = montarUrlWhatsAppPadrao(telVal, msgNF);
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailVal)}&su=${encodeURIComponent(assunto)}&body=${encodeURIComponent(msgNF)}`;
      const mailtoUrl = `mailto:${encodeURIComponent(emailVal)}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(msgNF)}`;

      let html = '';
      if (!usarWa && !usarEmail) {
        html = `<div style="padding:10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:0.78rem;font-weight:700;text-align:center;">Marque pelo menos uma opção acima: WhatsApp, E-mail ou ambos.</div>`;
      } else {
        if (usarWa) {
          html += `
            <a href="${waUrl}" target="_blank" rel="noopener" onclick="registrarEnvioNFCliente('${escHtml(os.id)}','WhatsApp')" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#25d366,#16a34a);text-decoration:none;font-size:0.9rem;padding:12px;">
              💬 Enviar NF no WhatsApp de ${escHtml(os.cliente)}${telVal ? ` (${escHtml(telVal)})` : ''}
            </a>
          `;
        }
        if (usarEmail) {
          html += `
            <a href="${gmailUrl}" target="_blank" rel="noopener" onclick="registrarEnvioNFCliente('${escHtml(os.id)}','Gmail')" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#0284c7,#2563eb);text-decoration:none;font-size:0.88rem;padding:11px;">
              ✉️ Enviar NF via Gmail${emailVal ? ` para ${escHtml(emailVal)}` : ''}
            </a>
            <a href="${mailtoUrl}" onclick="registrarEnvioNFCliente('${escHtml(os.id)}','E-mail')" class="crm-action-btn" style="display:flex;justify-content:center;width:100%;padding:9px;text-decoration:none;font-weight:700;">
              📧 Abrir App de E-mail do Dispositivo (Outlook / Mail)
            </a>
          `;
        }
      }

      html += `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="crm-action-btn" style="justify-content:center;padding:9px;font-weight:700;" onclick="abrirArquivoNFOS('${escHtml(os.id)}')">
            📄 Baixar Arquivo NF
          </button>
          <button type="button" class="crm-action-btn" style="justify-content:center;padding:9px;font-weight:700;" onclick="copiarTextoEnvioNF(this)">
            📋 Copiar Mensagem + Link
          </button>
        </div>
      `;

      const acoes = document.getElementById('env-nf-acoes');
      if (acoes) acoes.innerHTML = html;
    }

    function copiarTextoEnvioNF(btnEl) {
      const txt = document.getElementById('env-nf-preview')?.value || '';
      if (!txt) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Copiado!';
        setTimeout(() => { btnEl.textContent = orig; }, 2000);
      }
    }

    function formatarDataHoraISO(isoStr, horaFallback) {
      if (isoStr) {
        try {
          const d = new Date(isoStr);
          if (!isNaN(d.getTime())) {
            return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          }
        } catch (e) {}
      }
      return horaFallback || '';
    }

    function abrirModalHistoricoOS(osId) {
      const os = obterListaOS().find(o => o.id === osId);
      if (!os) return;
      const tit = document.getElementById('hist-os-titulo');
      const sub = document.getElementById('hist-os-sub');
      const body = document.getElementById('hist-os-body');

      const stLabel = os.status === 'finalizado' ? '🟢 Finalizado' : (os.status === 'andamento' ? '🔵 Em Andamento' : '🟡 Aberto');
      if (tit) tit.textContent = `${os.id} — ${os.cliente}`;
      if (sub) {
        const veic = (os.veiculoCarro || os.veiculoPlaca)
          ? ` • 🚗 ${os.veiculoCarro || ''}${os.veiculoCor ? ' ' + os.veiculoCor : ''}${os.veiculoPlaca ? ' (' + os.veiculoPlaca + ')' : ''}`
          : '';
        sub.textContent = `👷 Técnico: ${os.tecnicoNome || 'A definir'}${veic} • Status: ${stLabel}`;
      }

      const inicioTxt = os.inicioAtendimentoEm || '';
      const chegadaTxt = formatarDataHoraISO(os.checkinISO, os.checkinHora);
      const terminoTxt = formatarDataHoraISO(os.checkoutISO, os.checkoutHora) || os.finalizadoEm || '';
      const gpsInicioLink = (os.inicioGps && os.inicioGps.lat && os.inicioGps.lng)
        ? `<a href="https://www.google.com/maps?q=${os.inicioGps.lat},${os.inicioGps.lng}" target="_blank" rel="noopener" style="margin-left:8px;font-size:0.72rem;font-weight:700;color:#0284c7;text-decoration:none;">📍 Ver GPS Início</a>`
        : '';
      const gpsChegadaLink = (os.checkinGps && os.checkinGps.lat && os.checkinGps.lng)
        ? `<a href="https://www.google.com/maps?q=${os.checkinGps.lat},${os.checkinGps.lng}" target="_blank" rel="noopener" style="margin-left:8px;font-size:0.72rem;font-weight:700;color:#0284c7;text-decoration:none;">📍 Ver GPS Entrada</a>`
        : '';
      const gpsSaidaLink = (os.checkoutGps && os.checkoutGps.lat && os.checkoutGps.lng)
        ? `<a href="https://www.google.com/maps?q=${os.checkoutGps.lat},${os.checkoutGps.lng}" target="_blank" rel="noopener" style="margin-left:8px;font-size:0.72rem;font-weight:700;color:#0284c7;text-decoration:none;">📍 Ver GPS Saída</a>`
        : '';

      const linhaItem = (icone, titulo, valor, feito, extraHtml = '') => `
        <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid ${feito ? '#bae6fd' : '#e2e8f0'};background:${feito ? '#f0f9ff' : '#f8fafc'};">
          <div style="font-size:1.15rem;line-height:1.2;">${icone}</div>
          <div style="flex:1;">
            <div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:${feito ? '#0369a1' : '#64748b'};">${titulo}</div>
            <div style="font-size:0.86rem;font-weight:700;color:${feito ? '#0b1324' : '#94a3b8'};margin-top:2px;">
              ${feito ? escHtml(valor) : '⏳ Ainda não registrado'}${extraHtml}
            </div>
          </div>
        </div>
      `;

      if (body) {
        const isGerHist = !!(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
        const infoAtual = String(os.infoAdicionaisGerente || '').trim();
        const infoData  = os.infoAdicionaisEm ? ` (atualizado em ${escHtml(os.infoAdicionaisEm)})` : '';

        // Marca leitura automática para o lado que abriu o Histórico (para de piscar)
        const precisouMarcarLidaTec = !isGerHist && (os.histNaoLidaTecnico || (os.infoAdicionaisNaoLida && infoAtual));
        const precisouMarcarLidaGer = isGerHist && os.histNaoLidaGerente;
        if (precisouMarcarLidaTec || precisouMarcarLidaGer) {
          const listaLida = obterListaOS();
          const alvoLida = listaLida.find(o => o.id === osId);
          if (alvoLida) {
            const agoraLida = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            if (precisouMarcarLidaTec) {
              alvoLida.histNaoLidaTecnico = false;
              alvoLida.infoAdicionaisNaoLida = false;
              alvoLida.infoAdicionaisLidaPor = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : 'Técnico';
              alvoLida.infoAdicionaisLidaEm = agoraLida;
              os.histNaoLidaTecnico = false;
              os.infoAdicionaisNaoLida = false;
              os.infoAdicionaisLidaPor = alvoLida.infoAdicionaisLidaPor;
              os.infoAdicionaisLidaEm = agoraLida;
            }
            if (precisouMarcarLidaGer) {
              alvoLida.histNaoLidaGerente = false;
              alvoLida.histLidaGerenteEm = agoraLida;
              os.histNaoLidaGerente = false;
              os.histLidaGerenteEm = agoraLida;
            }
            salvarListaOS(listaLida);
            renderizarQuadroOS();
          }
        }
        const statusLeituraHtml = (isGerHist && infoAtual)
          ? (os.infoAdicionaisNaoLida
              ? `<div style="font-size:0.72rem;font-weight:700;color:#b45309;margin-top:6px;">🔔 Aguardando leitura do técnico (botão Histórico piscando para ele)</div>`
              : (os.infoAdicionaisLidaPor ? `<div style="font-size:0.72rem;font-weight:700;color:#15803d;margin-top:6px;">✓ Visualizada por ${escHtml(os.infoAdicionaisLidaPor)}${os.infoAdicionaisLidaEm ? ` em ${escHtml(os.infoAdicionaisLidaEm)}` : ''}</div>` : ''))
          : '';

        const msgsInternas = Array.isArray(os.mensagensHistorico) ? os.mensagensHistorico : [];
        const listaMsgsHtml = msgsInternas.length > 0
          ? msgsInternas.map(m => {
              const ehGerMsg = m.cargo === 'gerente';
              const ehMinha = (isGerHist && ehGerMsg) || (!isGerHist && !ehGerMsg);
              return `
                <div style="align-self:${ehMinha ? 'flex-end' : 'flex-start'};max-width:88%;padding:8px 11px;border-radius:11px;background:${ehGerMsg ? '#fffbeb' : '#e0f2fe'};border:1px solid ${ehGerMsg ? '#fcd34d' : '#7dd3fc'};">
                  <div style="font-size:0.68rem;font-weight:800;color:${ehGerMsg ? '#92400e' : '#0369a1'};margin-bottom:2px;">
                    ${ehGerMsg ? '👑' : '👷'} ${escHtml(m.autor || (ehGerMsg ? 'Gerência' : 'Técnico'))} • <span style="font-weight:600;opacity:0.85;">${escHtml(m.dataHora || '')}</span>
                  </div>
                  <div style="font-size:0.82rem;color:#0f172a;white-space:pre-wrap;line-height:1.4;">${escHtml(m.texto || '')}</div>
                </div>
              `;
            }).join('')
          : `<div style="font-size:0.76rem;color:#64748b;text-align:center;padding:8px 0;">Nenhuma mensagem enviada nesta O.S. ainda. Use o campo abaixo para se comunicar entre Técnico e Gerência.</div>`;
        const movsPontoHtml = (Array.isArray(os.registrosPonto) && os.registrosPonto.length > 0)
          ? os.registrosPonto.map(r => {
              const isVolta = r.tipo === 'retorno';
              const gpsLk = (r.gps && r.gps.lat && r.gps.lng)
                ? `<a href="https://www.google.com/maps?q=${r.gps.lat},${r.gps.lng}" target="_blank" rel="noopener" style="margin-left:8px;font-size:0.72rem;font-weight:700;color:#0284c7;text-decoration:none;">📍 Ver GPS${r.gps.precisao ? ` (±${r.gps.precisao}m)` : ''}</a>`
                : (r.gpsStatus === 'capturando' ? `<span style="margin-left:8px;font-size:0.7rem;color:#64748b;">📡 Capturando GPS...</span>` : '');
              return linhaItem(
                isVolta ? '🔄' : '🚪',
                isVolta ? 'Retorno ao Serviço' : 'Saída do Serviço (Pausa / Deslocamento)',
                `${r.dataHora || r.hora || ''}${r.tecnico ? ` • por ${r.tecnico}` : ''}`,
                true,
                gpsLk
              );
            }).join('')
          : linhaItem('🏁', 'Término / Saída do Serviço', terminoTxt + (os.duracaoCampo ? ` • Duração: ${os.duracaoCampo}` : ''), Boolean(terminoTxt), gpsSaidaLink);

        body.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:9px;">
            ${linhaItem('📋', 'O.S. Criada / Registrada', os.dataCriacao || (os.dataAgendada ? formatarDataBR(os.dataAgendada) : '—'), Boolean(os.dataCriacao || os.dataAgendada))}
            ${linhaItem('▶', 'Início do Trajeto (Deslocamento)', inicioTxt + (os.inicioAtendimentoPor ? ` • por ${os.inicioAtendimentoPor}` : ''), Boolean(inicioTxt), gpsInicioLink)}
            ${linhaItem('📍', 'Entrada / Chegada no Serviço (Check-in)', chegadaTxt, Boolean(chegadaTxt), gpsChegadaLink)}
            ${movsPontoHtml}
          </div>

          <div style="margin-top:12px;border-top:1px solid #e2e8f0;padding-top:12px;">
            <div style="font-size:0.74rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#0369a1;margin-bottom:6px;">
              💬 Mensagens da O.S. (Técnico ↔ Gerência)
            </div>
            <div id="hist-chat-lista" style="display:flex;flex-direction:column;gap:7px;max-height:210px;overflow-y:auto;padding:8px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;">
              ${listaMsgsHtml}
            </div>
            <form onsubmit="enviarMensagemHistoricoOS(event, '${escHtml(os.id)}')" style="display:flex;gap:6px;margin-top:8px;">
              <input type="text" id="hist-chat-input" placeholder="${isGerHist ? 'Escreva uma mensagem para o técnico desta O.S....' : 'Escreva uma mensagem para a Gerência sobre esta O.S....'}" autocomplete="off" style="flex:1;padding:8px 11px;border-radius:9px;border:1.5px solid #cbd5e1;font-size:0.82rem;color:#0f172a;background:#ffffff;" />
              <button type="submit" class="btn-emitir" style="padding:8px 14px;font-size:0.8rem;white-space:nowrap;">
                Enviar ➤
              </button>
            </form>
          </div>

          <div style="margin-top:12px;border-top:1px solid #e2e8f0;padding-top:12px;">
            <button type="button" class="crm-action-btn" style="width:100%;justify-content:space-between;padding:9px 12px;font-weight:800;background:#fffbeb;border-color:#fcd34d;color:#92400e;" onclick="alternarInfoAdicionaisHistoricoOS()">
              <span>📝 Informações Adicionais${infoAtual ? ' (Preenchido ✓)' : ''}</span>
              <span id="hist-info-seta">▼</span>
            </button>
            <div id="hist-info-box" style="display:${infoAtual ? 'block' : 'none'};margin-top:8px;padding:10px 12px;border-radius:10px;border:1px solid #fde68a;background:#fffbeb;">
              ${isGerHist ? `
                <label for="hist-info-textarea" style="display:block;font-size:0.7rem;font-weight:800;text-transform:uppercase;color:#92400e;margin-bottom:5px;">Anotações da Gerência${infoData}</label>
                <textarea id="hist-info-textarea" rows="4" placeholder="Escreva aqui informações adicionais, observações internas, combinações com o cliente ou detalhes técnicos..." style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #fcd34d;background:#ffffff;font-size:0.82rem;color:#0f172a;resize:vertical;">${escHtml(infoAtual)}</textarea>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px;">
                  <div>${statusLeituraHtml}</div>
                  <button type="button" class="btn-emitir" style="padding:8px 14px;font-size:0.8rem;" onclick="salvarInfoAdicionaisOS('${escHtml(os.id)}', this)">
                    💾 Salvar Informações
                  </button>
                </div>
              ` : `
                <div style="font-size:0.7rem;font-weight:800;text-transform:uppercase;color:#92400e;margin-bottom:4px;">Anotações da Gerência${infoData}</div>
                <div style="font-size:0.84rem;color:#1e293b;white-space:pre-wrap;line-height:1.45;">${infoAtual ? escHtml(infoAtual) : 'Nenhuma informação adicional registrada pela gerência.'}</div>
              `}
            </div>
          </div>
        `;
        const seta = document.getElementById('hist-info-seta');
        if (seta && infoAtual) seta.textContent = '▲';
      }

      abrirModal('modal-historico-os');
    }

    function alternarInfoAdicionaisHistoricoOS() {
      const box = document.getElementById('hist-info-box');
      const seta = document.getElementById('hist-info-seta');
      if (!box) return;
      const aberto = box.style.display !== 'none';
      box.style.display = aberto ? 'none' : 'block';
      if (seta) seta.textContent = aberto ? '▼' : '▲';
      if (!aberto) {
        const ta = document.getElementById('hist-info-textarea');
        if (ta) setTimeout(() => ta.focus(), 60);
      }
    }

    function enviarMensagemHistoricoOS(e, osId) {
      if (e) e.preventDefault();
      if (!tecnicoLogado) return;
      const inp = document.getElementById('hist-chat-input');
      const texto = (inp ? inp.value : '').trim();
      if (!texto) return;

      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      if (!Array.isArray(os.mensagensHistorico)) os.mensagensHistorico = [];

      const isGer = tecnicoLogado.cargo === 'gerente';
      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

      os.mensagensHistorico.push({
        id: 'MSG-' + Date.now(),
        autor: tecnicoLogado.nome || (isGer ? 'Gerência' : 'Técnico'),
        cargo: isGer ? 'gerente' : 'tecnico',
        texto,
        dataHora: agoraStr
      });

      if (isGer) {
        os.histNaoLidaTecnico = true;
      } else {
        os.histNaoLidaGerente = true;
      }

      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('OS_MSG_HISTORICO', `${osId} (${isGer ? 'Gerência' : 'Técnico'}): ${texto.slice(0, 60)}`);
      }
      abrirModalHistoricoOS(osId);
      setTimeout(() => {
        const chatBox = document.getElementById('hist-chat-lista');
        if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
        document.getElementById('hist-chat-input')?.focus();
      }, 60);
    }

    function salvarInfoAdicionaisOS(osId, btnEl) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const texto = (document.getElementById('hist-info-textarea')?.value || '').trim();
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.infoAdicionaisGerente = texto;
      os.infoAdicionaisEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      os.infoAdicionaisNaoLida = Boolean(texto);
      os.infoAdicionaisLidaPor = '';
      os.infoAdicionaisLidaEm = '';
      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('OS_INFO_ADICIONAIS', `${osId} (${os.cliente})`);
      }
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Salvo na Nuvem!';
        setTimeout(() => { btnEl.textContent = orig; }, 1800);
      }
    }

    /* ================= AVISO DE TÉCNICO A CAMINHO NO WHATSAPP (EXCLUSIVO GERENTE + VEÍCULO) ================= */
    let osParaNotificarCaminho = null;

    function montarTextoAvisoCaminho(os) {
      const carro = String(os.veiculoCarro || '').trim();
      const cor   = String(os.veiculoCor || '').trim();
      const placa = String(os.veiculoPlaca || '').trim().toUpperCase();
      const temVeiculo = carro || cor || placa;
      const blocoVeiculo = temVeiculo
        ? `\n\n🚗 *Dados do Veículo (Segurança / Portaria):*\n` +
          (carro ? `• Veículo: *${carro}*\n` : '') +
          (cor   ? `• Cor: *${cor}*\n` : '') +
          (placa ? `• Placa: *${placa}*\n` : '')
        : '';
      return `Olá *${os.cliente}*! Aqui é da *AMPLIX Climatização* ❄️.\n\nInformamos que o nosso técnico *${os.tecnicoNome || 'AMPLIX'}* está a caminho para executar o trabalho referente à O.S. *${os.id}* (${os.tipoServ}).${blocoVeiculo}\nQualquer dúvida ou ponto de referência, pode nos responder por aqui!`;
    }

    function atualizarVeiculoNoModalCaminho() {
      if (!osParaNotificarCaminho) return;
      const carro = (document.getElementById('caminho-veiculo-carro')?.value || '').trim();
      const cor   = (document.getElementById('caminho-veiculo-cor')?.value || '').trim();
      const placa = (document.getElementById('caminho-veiculo-placa')?.value || '').trim().toUpperCase();

      osParaNotificarCaminho.veiculoCarro = carro;
      osParaNotificarCaminho.veiculoCor   = cor;
      osParaNotificarCaminho.veiculoPlaca = placa;

      const lista = obterListaOS();
      const idx = lista.findIndex(o => o.id === osParaNotificarCaminho.id);
      if (idx !== -1) {
        lista[idx].veiculoCarro = carro;
        lista[idx].veiculoCor   = cor;
        lista[idx].veiculoPlaca = placa;
        salvarListaOS(lista);
      }

      const prev = document.getElementById('caminho-msg-preview');
      if (prev) prev.textContent = padronizarMensagemWhatsApp(montarTextoAvisoCaminho(osParaNotificarCaminho));
    }

    function abrirModalNotificarCaminho(osId) {
      if (!usuarioPodeEnviarWhatsAppCliente()) return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      osParaNotificarCaminho = os;

      document.getElementById('caminho-cliente-nome').textContent = os.cliente;
      document.getElementById('caminho-cliente-tel').textContent = os.telefone || 'Sem telefone';
      document.getElementById('caminho-tec-nome').textContent = os.tecnicoNome || 'Não definido';
      document.getElementById('caminho-os-id').textContent = os.id;
      document.getElementById('caminho-tipo-serv').textContent = os.tipoServ;

      const cCarro = document.getElementById('caminho-veiculo-carro');
      const cCor   = document.getElementById('caminho-veiculo-cor');
      const cPlaca = document.getElementById('caminho-veiculo-placa');
      if (cCarro) cCarro.value = os.veiculoCarro || '';
      if (cCor)   cCor.value   = os.veiculoCor || '';
      if (cPlaca) cPlaca.value = os.veiculoPlaca || '';

      document.getElementById('caminho-msg-preview').textContent = padronizarMensagemWhatsApp(montarTextoAvisoCaminho(os));

      abrirModal('modal-notificar-caminho');
    }

    function confirmarEnvioMensagemCaminho() {
      if (!osParaNotificarCaminho || !usuarioPodeEnviarWhatsAppCliente()) return;
      atualizarVeiculoNoModalCaminho();
      const os = osParaNotificarCaminho;
      const telLimpo = os.telefone ? os.telefone.replace(/\D/g, '') : '';
      const textoMsg = montarTextoAvisoCaminho(os);
      const urlWa = montarUrlWhatsAppPadrao(telLimpo, textoMsg);
      window.open(urlWa, '_blank', 'noopener');
      fecharModal('modal-notificar-caminho');
      renderizarQuadroOS();
    }

    function buscarClienteCRMPorOS(os) {
      if (!os || typeof obterListaCRM !== 'function') return null;
      const crm = obterListaCRM();
      if (!Array.isArray(crm) || crm.length === 0) return null;
      const nomeAlvo = String(os.cliente || '').trim().toLowerCase();
      const telAlvo = String(os.telefone || '').replace(/\D/g, '');
      return crm.find(c =>
        (os.crmId && c.id === os.crmId) ||
        (nomeAlvo && String(c.nome || '').trim().toLowerCase() === nomeAlvo) ||
        (telAlvo && telAlvo.length >= 8 && String(c.telefone || '').replace(/\D/g, '') === telAlvo)
      ) || null;
    }

    /* ================= CONCLUIR O.S. E PREENCHER LAUDO AUTOMATICAMENTE ================= */
    function concluirOSComLaudo(osId, pularAutoRevisao) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      const isGerenteCheck = Boolean(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
      if (isGerenteCheck && !pularAutoRevisao && (os.laudoStatusCentral === 'pendente' || os.laudoNum || (Array.isArray(os.laudoFotos) && os.laudoFotos.length > 0))) {
        revisarLaudoCentralGerente(osId);
        return;
      }

      const cliCRM = buscarClienteCRMPorOS(os);
      const cpfReal = (os.cpf && os.cpf !== '—' ? os.cpf : '') || (cliCRM && (cliCRM.cpfCnpj || cliCRM.cpf)) || '';
      const telReal = (os.telefone && os.telefone !== '—' ? os.telefone : '') || (cliCRM && cliCRM.telefone) || '';
      const emailReal = (os.email && os.email !== '—' ? os.email : '') || (cliCRM && cliCRM.email) || '';
      const endReal = (os.endereco && os.endereco !== '—' ? os.endereco : '') || (cliCRM && cliCRM.endereco) || '';

      const isGerente = Boolean(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
      if (!isGerente) {
        const ehMinhaOS = (os.tecnicoId === tecnicoLogado?.usuario) || (os.tecnico && tecnicoLogado?.nome && os.tecnico.toLowerCase() === tecnicoLogado.nome.toLowerCase());
        const podePreencher = ehMinhaOS && (os.status === 'andamento' || (os.status === 'finalizado' && os.laudoStatusCentral !== 'aprovado'));
        if (!podePreencher) {
          alert('🔒 Você só pode preencher o laudo da O.S. que está executando (ou recém-finalizada antes da aprovação da Gerência).');
          return;
        }
        laudoOSVinculadaAtual = os.id;
      } else {
        laudoOSVinculadaAtual = '';
      }
      laudoEmRevisaoCentralNum = '';

      const tabLaudoEl = document.getElementById('tab-content-laudo');
      if (tabLaudoEl) {
        tabLaudoEl.classList.toggle('modo-tecnico', !isGerente);
        tabLaudoEl.classList.add('modo-os-vinculada');
      }

      // Preencher o formulário de laudo com os dados da O.S. (+ fallback automático do CRM)
      document.getElementById('l-cliente').value  = os.cliente || '';
      const elCpf = document.getElementById('l-cpf');
      if (elCpf) {
        elCpf.value = isGerente ? cpfReal : '';
        elCpf.dataset.realVal = cpfReal;
      }
      const elTel = document.getElementById('l-telefone');
      if (elTel) {
        if (isGerente) {
          elTel.value = telReal;
          elTel.dataset.realTel = telReal;
          elTel.readOnly = false;
        } else {
          elTel.value = 'Central AMPLIX';
          elTel.dataset.realTel = telReal;
          elTel.readOnly = true;
        }
      }
      const elEmail = document.getElementById('l-email');
      if (elEmail) {
        elEmail.value = isGerente ? emailReal : '';
        elEmail.dataset.realVal = emailReal;
      }
      document.getElementById('l-endereco').value = endReal;

      if (os.marca)  document.getElementById('l-marca').value   = os.marca;
      if (os.modelo) document.getElementById('l-modelo').value  = os.modelo;
      if (os.btu)    document.getElementById('l-btu').value     = os.btu;
      if (os.tipoEq) document.getElementById('l-tipo-eq').value = os.tipoEq;

      if (os.tipoServ) {
        const selServ = document.getElementById('l-tipo-serv');
        for (let opt of selServ.options) {
          if (os.tipoServ.includes(opt.value) || opt.value.includes(os.tipoServ)) {
            selServ.value = opt.value;
            break;
          }
        }
      }

      document.getElementById('l-os').value = os.id;
      document.getElementById('l-desc').value = `Serviço realizado conforme O.S. ${os.id}: ${os.desc || ''}. Testes de estanqueidade, vácuo e rendimento térmico aprovados dentro dos padrões dos fabricantes.`;
      document.getElementById('l-tecnico').value = os.tecnicoNome || (tecnicoLogado ? tecnicoLogado.nome : '');

      const btnTxt = document.getElementById('btn-emitir-laudo-texto');
      if (btnTxt) {
        btnTxt.textContent = isGerente
          ? 'Gerar Laudo PMOC + Garantia e QR Code'
          : '📤 Enviar Laudo para a O.S. da Gerência (Revisão)';
      }

      document.getElementById('laudo-origem-info').innerHTML = isGerente
        ? `<span style="color:var(--cyan);font-weight:700;">✓ Dados carregados da O.S. #${escHtml(os.id)} (${escHtml(os.cliente)}).</span> Revise e gere o Laudo com QR Code:`
        : `<span style="color:#0369a1;font-weight:800;">📋 Laudo vinculado à O.S. #${escHtml(os.id)} (${escHtml(os.cliente)}).</span> Preencha os dados técnicos, checklist e fotos e clique em <strong>Enviar Laudo para a O.S. da Gerência</strong>.`;

      trocarAbaPortal('laudo');
    }

    async function abrirLaudoAprovadoGerente(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const os = obterListaOS().find(o => o.id === osId);
      if (!os) return;
      let laudo = null;
      const osIdNormRev = String(os.id || '').replace(/^#/, '').trim().toUpperCase();
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        if (os.laudoNum && db[os.laudoNum]) laudo = db[os.laudoNum];
        else if (db[osIdNormRev]) laudo = db[osIdNormRev];
        else laudo = Object.values(db).find(l => l && String(l.os || '').replace(/^#/, '').trim().toUpperCase() === osIdNormRev);
      } catch (e) {}
      if ((!laudo || !Array.isArray(laudo.fotos) || laudo.fotos.length === 0) && os.laudoNum) {
        const cfgL = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        const urlsBusca = [
          montarUrlEndpointNuvem(cfgL, `klimatek_laudos_db/${encodeURIComponent(os.laudoNum)}`),
          montarUrlEndpointNuvem(cfgL, `laudos_publicos/${encodeURIComponent(os.laudoNum)}`)
        ];
        for (const u of urlsBusca) {
          try {
            const resL = await fetch(u, { headers: typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(false) : {} });
            if (resL.ok) {
              const lCloud = await resL.json();
              if (lCloud && typeof lCloud === 'object') {
                laudo = laudo ? { ...laudo, ...lCloud, fotos: (lCloud.fotos && lCloud.fotos.length) ? lCloud.fotos : (laudo.fotos || []) } : lCloud;
                if (laudo.fotos && laudo.fotos.length > 0) break;
              }
            }
          } catch (e) {}
        }
        if (laudo) salvarLaudoNoBanco(laudo);
      }
      if (laudo && (!Array.isArray(laudo.fotos) || laudo.fotos.length === 0) && Array.isArray(os.laudoFotos) && os.laudoFotos.length > 0) {
        laudo.fotos = os.laudoFotos.slice(0, 4);
      }
      if (!laudo) {
        alert('⚠️ Laudo não encontrado no banco. Clique em "Editar / Reenviar" para gerar novamente.');
        return;
      }
      laudoAbertoModoPublicoLGPD = false;
      renderizarCertificadoDigital(laudo);
    }

    async function revisarLaudoCentralGerente(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode revisar e liberar laudos enviados pelos técnicos.');
        return;
      }
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      let laudo = null;
      const osIdNormRev = String(os.id || '').replace(/^#/, '').trim().toUpperCase();
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        if (os.laudoNum && db[os.laudoNum]) laudo = db[os.laudoNum];
        else if (db[osIdNormRev]) laudo = db[osIdNormRev];
        else laudo = Object.values(db).find(l => l && String(l.os || '').replace(/^#/, '').trim().toUpperCase() === osIdNormRev);
      } catch (e) {}

      // Fallback na nuvem (klimatek_laudos_db + laudos_publicos) caso o técnico tenha enviado de outro aparelho
      if ((!laudo || !Array.isArray(laudo.fotos) || laudo.fotos.length === 0) && os.laudoNum) {
        const cfgL = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        const urlsBusca = [
          montarUrlEndpointNuvem(cfgL, `klimatek_laudos_db/${encodeURIComponent(os.laudoNum)}`),
          montarUrlEndpointNuvem(cfgL, `laudos_publicos/${encodeURIComponent(os.laudoNum)}`)
        ];
        for (const u of urlsBusca) {
          try {
            const resL = await fetch(u, { headers: typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(false) : {} });
            if (resL.ok) {
              const lCloud = await resL.json();
              if (lCloud && typeof lCloud === 'object') {
                laudo = laudo ? { ...laudo, ...lCloud, fotos: (lCloud.fotos && lCloud.fotos.length) ? lCloud.fotos : (laudo.fotos || []) } : lCloud;
                if (laudo.fotos && laudo.fotos.length > 0) break;
              }
            }
          } catch (e) {}
        }
        if (laudo) salvarLaudoNoBanco(laudo);
      }
      // Garante fotos salvas diretamente na O.S. como 3ª camada de segurança
      if (laudo && (!Array.isArray(laudo.fotos) || laudo.fotos.length === 0) && Array.isArray(os.laudoFotos) && os.laudoFotos.length > 0) {
        laudo.fotos = os.laudoFotos.slice(0, 4);
      }

      concluirOSComLaudo(osId, true);

      // Limpa previews antigos antes de carregar as fotos enviadas pelo técnico
      for (let s = 1; s <= 4; s++) {
        fotosLaudoTemp[s] = '';
        const pOld = document.getElementById('preview-foto-laudo-' + s);
        const bOld = document.getElementById('btn-rem-foto-' + s);
        if (pOld) { pOld.src = ''; pOld.classList.remove('show'); }
        if (bOld) bOld.style.display = 'none';
      }

      if (laudo) {
        laudoEmRevisaoCentralNum = laudo.numLaudo || os.laudoNum || '';
        const cliCRMRev = buscarClienteCRMPorOS(os);
        const cpfRev = (laudo.cpf && laudo.cpf !== '—' ? laudo.cpf : '') || (os.cpf && os.cpf !== '—' ? os.cpf : '') || (cliCRMRev && (cliCRMRev.cpfCnpj || cliCRMRev.cpf)) || '';
        const telRev = (laudo.telefone && laudo.telefone !== '—' && laudo.telefone !== 'Central AMPLIX' ? laudo.telefone : '') || (os.telefone || '') || (cliCRMRev && cliCRMRev.telefone) || '';
        const emailRev = (laudo.email && laudo.email !== '—' ? laudo.email : '') || (os.email || '') || (cliCRMRev && cliCRMRev.email) || '';
        const endRev = (laudo.endereco && laudo.endereco !== '—' ? laudo.endereco : '') || (os.endereco || '') || (cliCRMRev && cliCRMRev.endereco) || '';
        const setV = (id, v) => { const el = document.getElementById(id); if (el && v && v !== '—') el.value = v; };
        setV('l-cliente', laudo.cliente);
        setV('l-cpf', cpfRev);
        setV('l-telefone', telRev);
        setV('l-email', emailRev);
        setV('l-endereco', endRev);
        setV('l-marca', laudo.marca);
        setV('l-modelo', laudo.modelo);
        setV('l-btu', laudo.btu);
        setV('l-tipo-eq', laudo.tipoEq);
        setV('l-ns-evap', laudo.nsEvap);
        setV('l-ns-cond', laudo.nsCond);
        setV('l-tipo-serv', laudo.tipoServ);
        setV('l-data-serv', laudo.dataServStr || laudo.dataServ);
        setV('l-garantia', String(laudo.garantiaDias || 90));
        setV('l-desc', laudo.desc);
        setV('l-obs', laudo.obs);
        setV('l-pmoc-ambiente', laudo.pmocAmbiente);
        setV('l-pmoc-area', laudo.pmocArea);
        setV('l-pmoc-ocupantes', laudo.pmocOcupantes);
        setV('l-pmoc-periodicidade', laudo.pmocPeriodicidade);
        setV('l-pmoc-prox', laudo.pmocProxData);
        setV('l-pmoc-art', laudo.pmocArt);
        setV('l-pmoc-temp-ins', laudo.pmocTempIns);
        setV('l-pmoc-temp-ret', laudo.pmocTempRet);
        setV('l-pmoc-corrente', laudo.pmocCorrente);
        setV('l-pmoc-pressao', laudo.pmocPressao);
        setV('l-tecnico', laudo.tecnico);
        setV('l-crea', laudo.crea);
        setV('l-tel-tec', laudo.telTec);

        // Restaura checkboxes do checklist
        if (Array.isArray(laudo.checklist)) {
          document.querySelectorAll('.laudo-chk').forEach(chk => {
            chk.checked = laudo.checklist.includes(chk.value);
          });
        }
        // Restaura fotos enviadas pelo técnico (IDs corretos preview-foto-laudo-1..4 + classe .show)
        const fotosRestaurar = (Array.isArray(laudo.fotos) && laudo.fotos.length > 0)
          ? laudo.fotos
          : (Array.isArray(os.laudoFotos) ? os.laudoFotos : []);
        if (fotosRestaurar.length > 0) {
          for (let s = 1; s <= 4; s++) fotosLaudoTemp[s] = '';
          fotosRestaurar.filter(Boolean).slice(0, 4).forEach((f, idx) => {
            const slot = idx + 1;
            fotosLaudoTemp[slot] = f;
            const prev = document.getElementById('preview-foto-laudo-' + slot);
            const btnRem = document.getElementById('btn-rem-foto-' + slot);
            if (prev) {
              prev.src = f;
              prev.classList.add('show');
            }
            if (btnRem) btnRem.style.display = 'inline-flex';
          });
        }
      }

      const btnTxt = document.getElementById('btn-emitir-laudo-texto');
      if (btnTxt) btnTxt.textContent = '✅ Aprovar Laudo & Enviar para o Cliente';

      const info = document.getElementById('laudo-origem-info');
      if (info) {
        info.innerHTML = `<div style="background:#fffbeb;border:1.5px solid #f59e0b;border-radius:10px;padding:10px 12px;color:#92400e;font-size:0.82rem;">
          🔍 <strong>Revisão da Gerência:</strong> Laudo preenchido e enviado por <strong>${escHtml(os.laudoEnviadoPor || laudo?.enviadoPorTecnico || 'Técnico')}</strong> (${escHtml(os.laudoEnviadoEm || laudo?.enviadoParaCentralEm || '')}) para a O.S. <strong>#${escHtml(os.id)}</strong>. Confira todos os campos e clique em <strong>Aprovar Laudo &amp; Enviar para o Cliente</strong>.
        </div>`;
      }
    }

    /* ================= CADASTRAR NOVA O.S. (EXCLUSIVO RHAONY) ================= */
    function salvarNovaOS(e) {
      e.preventDefault();
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('❌ Apenas o Gerente Geral Rhaony tem permissão para cadastrar novas Ordens de Serviço.');
        return;
      }

      const lista = obterListaOS();
      const ano = new Date().getFullYear();
      const novoNum = Math.floor(Math.random() * 899) + 100;
      const novoId = `OS-${ano}-${novoNum}`;
      const numLaudo = `KTK-${ano}-${novoNum}`;

      const tecSelect = document.getElementById('cad-tecnico');
      const tecId = tecSelect.value;
      const tecObj = obterListaTecnicos().find(t => t.usuario === tecId);
      const tecNome = tecObj ? tecObj.nome : 'Rhaony';
      const dataHoje = new Date().toISOString().split('T')[0];
      const dataAgendada = document.getElementById('cad-data').value || dataHoje;
      const horaAgendada = document.getElementById('cad-hora')?.value || '09:00';

      // Detector de conflito de agenda do técnico
      const conflito = lista.find(o =>
        o.tecnicoId === tecId &&
        o.dataAgendada === dataAgendada &&
        (o.horaAgendada || '09:00') === horaAgendada &&
        o.status !== 'finalizado'
      );
      if (conflito) {
        if (!confirm(`⚠️ Conflito de Agenda!\n\n${tecNome} já possui a O.S. #${conflito.id} (${conflito.cliente}) agendada em ${formatarDataBR(dataAgendada)} às ${horaAgendada}.\n\nDeseja cadastrar mesmo assim?`)) {
          return;
        }
      }

      const novaOS = {
        id: novoId,
        numLaudo: numLaudo,
        cliente: document.getElementById('cad-cliente').value.trim(),
        cpf: document.getElementById('cad-cpf').value.trim() || '—',
        telefone: document.getElementById('cad-telefone').value.trim(),
        email: document.getElementById('cad-email').value.trim() || '—',
        endereco: document.getElementById('cad-endereco').value.trim(),
        marca: document.getElementById('cad-marca').value || 'A definir',
        modelo: '—',
        btu: document.getElementById('cad-btu').value || '',
        tipoEq: 'Split',
        tipoServ: document.getElementById('cad-tipo-serv').value,
        desc: document.getElementById('cad-desc').value.trim(),
        tecnicoId: tecId,
        tecnicoNome: tecNome,
        prioridade: document.getElementById('cad-prioridade').value,
        dataAgendada: dataAgendada,
        horaAgendada: horaAgendada,
        dataServFmt: new Date(dataAgendada + 'T12:00:00').toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric' }),
        status: 'aberto',
        dataCriacao: new Date().toLocaleString('pt-BR')
      };

      // Gerar URL pública do laudo e QR Code na hora do cadastro da O.S.
      const isLocNova = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const urlBase = isLocNova ? 'https://www.grupoamplix.com.br/' : (window.location.origin + window.location.pathname);
      const urlConsulta = `${urlBase}?laudo=${encodeURIComponent(numLaudo)}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=8&data=${encodeURIComponent(urlConsulta)}`;

      novaOS.urlConsulta = urlConsulta;
      novaOS.qrUrl = qrUrl;

      if (typeof registrarAuditoria === 'function') registrarAuditoria('NOVA_OS', `${novoId} — ${novaOS.cliente} (Técnico: ${tecNome})`);
      // Salva no banco de O.S.
      lista.unshift(novaOS);
      salvarListaOS(lista);

      // Sincroniza automaticamente o cliente no CRM Klimatek
      try {
        if (typeof sincronizarClienteOSnoCRM === 'function') {
          sincronizarClienteOSnoCRM(novaOS);
        }
      } catch (errSync) {
        console.warn('Erro ao sincronizar O.S. com CRM:', errSync);
      }

      // Define como laudoAtual para que a impressão da etiqueta e o WhatsApp funcionem na hora
      laudoAtual = {
        numLaudo: numLaudo,
        os: novoId,
        cliente: novaOS.cliente,
        cpf: novaOS.cpf,
        telefone: novaOS.telefone,
        email: novaOS.email,
        endereco: novaOS.endereco,
        marca: novaOS.marca,
        modelo: novaOS.modelo,
        btu: novaOS.btu,
        tipoEq: novaOS.tipoEq,
        tipoServ: novaOS.tipoServ,
        desc: novaOS.desc,
        obs: '—',
        tecnico: novaOS.tecnicoNome,
        crea: 'CREA-SP Autorizado',
        dataServFmt: novaOS.dataServFmt,
        dataFimFmt: 'Ativada após conclusão técnica',
        status: 'aberto',
        urlConsulta: urlConsulta,
        qrUrl: qrUrl
      };

      // Salva também no banco de laudos + nuvem pública para abrir pelo QR/link curto
      salvarLaudoNoBanco(laudoAtual);
      if (typeof publicarLaudoPublicoNuvem === 'function') publicarLaudoPublicoNuvem(laudoAtual);

      // Atualiza o modal de sucesso com os dados da etiqueta pronta
      document.getElementById('res-num-laudo').textContent = `${novoId} • ${numLaudo}`;
      document.getElementById('res-cliente-eq').textContent = `${novaOS.cliente} • ${novaOS.marca} ${novaOS.btu} • Técnico: ${tecNome}`;
      document.getElementById('res-qr-img').src = qrUrl;
      const linkElNova = document.getElementById('res-laudo-link');
      if (linkElNova) {
        linkElNova.href = urlConsulta;
        linkElNova.textContent = urlConsulta;
      }
      if (typeof inicializarEnvioLaudoModal === 'function') inicializarEnvioLaudoModal();

      document.getElementById('form-nova-os').reset();
      fecharModal('modal-portal');
      setTimeout(() => abrirModal('modal-sucesso-laudo'), 150);
    }

    /* ================= IMPRIMIR ETIQUETA DIRETO DA O.S. ================= */
    function imprimirEtiquetaOS(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      const ano = new Date().getFullYear();
      const numLaudo = os.numLaudo || os.laudoNum || `KTK-${ano}-${os.id.replace(/\D/g, '') || String(Date.now()).slice(-6)}`;
      const isLocEt = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const urlBase = isLocEt ? 'https://www.grupoamplix.com.br/' : (window.location.origin + window.location.pathname);
      const urlConsulta = `${urlBase}?laudo=${encodeURIComponent(numLaudo)}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=8&data=${encodeURIComponent(urlConsulta)}`;

      laudoAtual = {
        numLaudo: numLaudo,
        os: os.id,
        cliente: os.cliente,
        cpf: os.cpf || '—',
        telefone: os.telefone,
        email: os.email || '—',
        endereco: os.endereco,
        marca: os.marca || 'Ar Condicionado',
        modelo: os.modelo || '—',
        btu: os.btu || '',
        tipoEq: os.tipoEq || 'Split',
        tipoServ: os.tipoServ,
        desc: os.desc,
        obs: '—',
        tecnico: os.tecnicoNome,
        crea: 'CREA-SP Autorizado',
        dataServFmt: os.dataServFmt || os.dataAgendada || 'Em atendimento',
        dataFimFmt: os.status === 'finalizado' ? (os.dataFimFmt || 'Válido conforme laudo') : 'Ativada após conclusão técnica',
        status: os.status,
        urlConsulta: urlConsulta,
        qrUrl: qrUrl
      };

      salvarLaudoNoBanco(laudoAtual);
      if (typeof publicarLaudoPublicoNuvem === 'function') publicarLaudoPublicoNuvem(laudoAtual);
      imprimirEtiquetaAtual();
    }

    function limparFormLaudo() {
      if (!confirm('Deseja limpar todos os campos do formulário?')) return;
      const campos = ['l-cliente','l-cpf','l-telefone','l-email','l-endereco',
        'l-marca','l-modelo','l-btu','l-tipo-eq','l-ns-evap','l-ns-cond',
        'l-tipo-serv','l-garantia','l-os','l-desc','l-obs','l-crea','l-tel-tec',
        'l-pmoc-ambiente','l-pmoc-area','l-pmoc-ocupantes','l-pmoc-prox','l-pmoc-art',
        'l-pmoc-temp-ins','l-pmoc-temp-ret','l-pmoc-corrente','l-pmoc-pressao'];
      campos.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = id === 'l-data-serv' ? new Date().toISOString().split('T')[0] : '';
      });
      if (tecnicoLogado) document.getElementById('l-tecnico').value = tecnicoLogado.nome;
      document.getElementById('laudo-origem-info').textContent = 'Preencha os dados abaixo para emitir o laudo de garantia e criar a etiqueta adesiva da máquina.';
      if (typeof removerFotoLaudo === 'function') { removerFotoLaudo(1); removerFotoLaudo(2); removerFotoLaudo(3); removerFotoLaudo(4); }
      if (typeof limparAssinaturaCliente === 'function') limparAssinaturaCliente();
    }

    // Inicialização da página
    document.addEventListener('DOMContentLoaded', () => {
      inicializarBancoOS();
      inicializarBancoCRM();
      atualizarBadgeCRM();

      ['login-user','login-pass'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') fazerLogin(); });
      });
      const hoje = new Date().toISOString().split('T')[0];
      const dateField = document.getElementById('l-data-serv');
      if (dateField) dateField.value = hoje;
      const cadDateField = document.getElementById('cad-data');
      if (cadDateField) cadDateField.value = hoje;

      // Máscara no telefone do cadastro de O.S.
      const cadTel = document.getElementById('cad-telefone');
      if (cadTel) {
        cadTel.addEventListener('input', function () {
          let v = this.value.replace(/\D/g, '').slice(0, 11);
          if (v.length > 10) {
            v = v.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
          } else if (v.length > 6) {
            v = v.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
          } else if (v.length > 2) {
            v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
          } else if (v.length > 0) {
            v = v.replace(/^(\d{0,2})/, '($1');
          }
          this.value = v;
        });
      }

      // Máscara no telefone do CRM
      const crmTel = document.getElementById('crm-telefone');
      if (crmTel) {
        crmTel.addEventListener('input', function () {
          let v = this.value.replace(/\D/g, '').slice(0, 11);
          if (v.length > 10) {
            v = v.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
          } else if (v.length > 6) {
            v = v.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
          } else if (v.length > 2) {
            v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
          } else if (v.length > 0) {
            v = v.replace(/^(\d{0,2})/, '($1');
          }
          this.value = v;
        });
      }
    });

    /* ============================================================
       MÓDULO: LAUDO TÉCNICO DE VISITA (PRÉ-ORÇAMENTO)
    ============================================================ */
    let lvFiltroStatusAtual = 'todos';
    let lvFotosTemp = [];

    function obterListaLaudosVisita() {
      try {
        const raw = JSON.parse(localStorage.getItem('klimatek_laudos_visita_db') || '[]');
        return Array.isArray(raw) ? raw : [];
      } catch (e) {
        return [];
      }
    }

    function salvarListaLaudosVisita(lista) {
      localStorage.setItem('klimatek_laudos_visita_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_laudos_visita_db', lista);
      atualizarBadgeLaudosVisita();
    }

    function atualizarBadgeLaudosVisita() {
      const lista = obterListaLaudosVisita();
      const aguardando = lista.filter(v => (v.status || 'aguardando') === 'aguardando').length;
      const badge = document.getElementById('badge-laudos-visita');
      if (badge) badge.textContent = aguardando > 0 ? aguardando : lista.length;
    }

    function popularSelectCRMLaudoVisita() {
      const wrap = document.getElementById('lv-crm-picker-wrap');
      const sel = document.getElementById('lv-crm-select');
      if (!wrap || !sel) return;
      const isGerente = tecnicoLogado && tecnicoLogado.cargo === 'gerente';
      if (!isGerente || typeof obterListaCRM !== 'function') {
        wrap.style.display = 'none';
        return;
      }
      wrap.style.display = 'block';
      const clientes = obterListaCRM();
      sel.innerHTML = '<option value="">— Selecionar cliente já cadastrado ou preencher manualmente abaixo —</option>';
      clientes.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.nome}${c.telefone ? ' • ' + c.telefone : ''}${c.cidade ? ' (' + c.cidade + ')' : ''}`;
        sel.appendChild(opt);
      });
    }

    function preencherLaudoVisitaDoCRM(crmId) {
      if (!crmId || typeof obterListaCRM !== 'function') return;
      const c = obterListaCRM().find(x => x.id === crmId);
      if (!c) return;
      const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
      setV('lv-cliente', c.nome);
      setV('lv-telefone', c.telefone);
      setV('lv-doc', c.cpfCnpj || c.cpf || '');
      setV('lv-email', c.email);
      setV('lv-endereco', [c.endereco, c.bairro, c.cidade].filter(Boolean).join(' - '));
    }

    function atualizarDeltaTLaudoVisita() {
      const ret = parseFloat(document.getElementById('lv-m-ret')?.value);
      const ins = parseFloat(document.getElementById('lv-m-ins')?.value);
      const pill = document.getElementById('lv-delta-t-pill');
      if (!pill) return;
      if (!isNaN(ret) && !isNaN(ins)) {
        const dt = (ret - ins).toFixed(1);
        const statusTxt = dt >= 8 && dt <= 16 ? '✅ Rendimento térmico dentro da faixa ideal (8°C a 16°C)' : '⚠️ Delta T fora da faixa ideal — avaliar troca térmica / fluido / limpeza';
        pill.style.display = 'block';
        pill.textContent = `🌡️ Delta T (ΔT) calculado: ${dt}°C — ${statusTxt}`;
      } else {
        pill.style.display = 'none';
      }
    }

    function normalizarFotoLaudoVisita(f, idx) {
      if (typeof f === 'string') {
        return { src: f, titulo: `Registro Técnico 0${idx + 1}`, legenda: '', selo: 'CRÍTICO' };
      }
      return {
        src: (f && f.src) || '',
        titulo: (f && f.titulo) || `Registro Técnico 0${idx + 1}`,
        legenda: (f && f.legenda) || '',
        selo: (f && f.selo) || 'CRÍTICO'
      };
    }

    function atualizarCampoFotoLaudoVisita(idx, campo, valor) {
      if (!lvFotosTemp[idx]) return;
      lvFotosTemp[idx] = normalizarFotoLaudoVisita(lvFotosTemp[idx], idx);
      lvFotosTemp[idx][campo] = valor;
    }

    function renderizarPreviewFotosLaudoVisita() {
      const grid = document.getElementById('lv-fotos-preview');
      const st = document.getElementById('lv-fotos-status');
      if (!grid) return;
      if (st) st.textContent = lvFotosTemp.length ? `${lvFotosTemp.length}/4 foto(s) anexada(s) (melhoria automática aplicada).` : 'Nenhuma foto anexada.';
      grid.innerHTML = lvFotosTemp.map((raw, i) => {
        const f = normalizarFotoLaudoVisita(raw, i);
        const seloOpts = ['CRÍTICO', 'AVANÇADO', 'NÃO CONFORME', 'ATENÇÃO', 'OK']
          .map(op => `<option value="${op}" ${f.selo === op ? 'selected' : ''}>Selo: ${op}</option>`).join('');
        return `
          <div class="lv-foto-card">
            <div class="lv-foto-thumb">
              <img src="${f.src}" alt="Foto visita ${i + 1}" />
              <button type="button" class="lv-foto-del" title="Remover foto" onclick="removerFotoLaudoVisita(${i})">✕</button>
            </div>
            <div class="lv-foto-meta">
              <input type="text" placeholder="Título da Figura 0${i + 1} (ex: Circuito Elétrico)" value="${escHtml(f.titulo)}" oninput="atualizarCampoFotoLaudoVisita(${i}, 'titulo', this.value)" />
              <input type="text" placeholder="Legenda técnica da foto..." value="${escHtml(f.legenda)}" oninput="atualizarCampoFotoLaudoVisita(${i}, 'legenda', this.value)" />
              <select onchange="atualizarCampoFotoLaudoVisita(${i}, 'selo', this.value)">${seloOpts}</select>
            </div>
          </div>`;
      }).join('');
    }

    function removerFotoLaudoVisita(idx) {
      lvFotosTemp.splice(idx, 1);
      renderizarPreviewFotosLaudoVisita();
    }

    function adicionarFotosLaudoVisita(event) {
      const files = Array.from(event.target?.files || []);
      if (!files.length) return;
      const vagas = Math.max(0, 4 - lvFotosTemp.length);
      if (vagas === 0) {
        alert('Limite máximo de 4 fotos por Laudo de Visita atingido.');
        event.target.value = '';
        return;
      }
      files.slice(0, vagas).forEach(file => {
        const reader = new FileReader();
        reader.onload = function (ev) {
          const img = new Image();
          img.onload = function () {
            const maxDim = 960;
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w >= h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
              else { w = Math.round(w * (maxDim / h)); h = maxDim; }
            }
            const cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            const ctx = cv.getContext('2d');
            try { ctx.filter = 'brightness(1.08) contrast(1.14) saturate(1.06)'; } catch (e) {}
            ctx.drawImage(img, 0, 0, w, h);
            const idx = lvFotosTemp.length;
            lvFotosTemp.push({
              src: cv.toDataURL('image/jpeg', 0.78),
              titulo: `Registro Técnico 0${idx + 1}`,
              legenda: '',
              selo: 'CRÍTICO'
            });
            renderizarPreviewFotosLaudoVisita();
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
      event.target.value = '';
    }

    async function aprimorarTextoLaudoVisitaIA(btn) {
      const getV = id => (document.getElementById(id)?.value || '').trim();
      const getChk = id => Boolean(document.getElementById(id)?.checked);
      const diagBruto = getV('lv-diagnostico');
      const recBruta = getV('lv-recomendacao');
      if (!diagBruto && !recBruta) {
        alert('Escreva pelo menos algumas palavras no campo "Diagnóstico Técnico Constatado" antes de clicar em Aprimorar com IA.');
        return;
      }
      const txtOrig = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = '✨ Aprimorando parecer técnico...'; }
      try {
        const payload = {
          cliente: getV('lv-cliente'),
          administradora: getV('lv-administradora'),
          motivo: getV('lv-motivo'),
          tipoEq: getV('lv-tipo-eq'),
          marcaModelo: getV('lv-marca-modelo'),
          btu: getV('lv-btu'),
          diagnosticoBruto: diagBruto,
          recomendacaoBruta: recBruta,
          checklist: {
            eletricaAdequada: getChk('lv-chk-eletrica'),
            drenoOk: getChk('lv-chk-dreno'),
            tubulacaoOk: getChk('lv-chk-tubulacao'),
            acessoSeguro: getChk('lv-chk-acesso'),
            necessitaLimpeza: getChk('lv-chk-limpeza'),
            suspeitaVazamento: getChk('lv-chk-vazamento')
          },
          medicoes: {
            tensao: getV('lv-m-tensao'),
            corrente: getV('lv-m-corrente'),
            pressao: getV('lv-m-pressao'),
            retorno: getV('lv-m-ret'),
            insuflamento: getV('lv-m-ins')
          },
          fotosLegendas: lvFotosTemp.map((f, i) => normalizarFotoLaudoVisita(f, i)).map(f => `${f.titulo}: ${f.legenda} (${f.selo})`)
        };
        const res = await fetch('/api/ai/laudo-visita', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Não foi possível conectar à IA técnica.');
        }
        if (data.diagnostico) document.getElementById('lv-diagnostico').value = data.diagnostico;
        if (data.recomendacao) document.getElementById('lv-recomendacao').value = data.recomendacao;
        if (data.conclusao && document.getElementById('lv-conclusao')) document.getElementById('lv-conclusao').value = data.conclusao;
        alert('✨ Texto técnico aprimorado no padrão AMPLIX! Revise e clique em Salvar.');
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Falha ao aprimorar texto com IA.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = txtOrig || '✨ Aprimorar Texto Técnico com IA'; }
      }
    }

    async function publicarLaudoVisitaOnline(item) {
      if (!item || !item.id) return;
      try {
        const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        if (!cfg || typeof montarUrlEndpointNuvem !== 'function') return;
        const urlPub = montarUrlEndpointNuvem(cfg, `laudos_visita_publicos/${encodeURIComponent(item.id)}`);
        await fetch(urlPub, {
          method: 'PUT',
          headers: typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(true) : { 'Content-Type': 'application/json' },
          body: JSON.stringify(item)
        });
      } catch (e) {}
    }

    function obterLinkPublicoLaudoVisita(lvId) {
      return `https://www.grupoamplix.com.br/laudo-visita/${encodeURIComponent(lvId)}`;
    }

    function copiarLinkLaudoVisita(lvId, btn) {
      const link = obterLinkPublicoLaudoVisita(lvId);
      const okFeedback = () => {
        if (!btn) return;
        const orig = btn.textContent;
        btn.textContent = '✅ Link Copiado!';
        setTimeout(() => { btn.textContent = orig; }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(okFeedback).catch(() => prompt('Copie o link do Laudo de Visita:', link));
      } else {
        prompt('Copie o link do Laudo de Visita:', link);
      }
    }

    function abrirFormularioNovoLaudoVisita(lvId) {
      const wrap = document.getElementById('lv-form-wrap');
      const form = document.getElementById('form-laudo-visita');
      if (!wrap || !form) return;
      form.reset();
      lvFotosTemp = [];
      popularSelectCRMLaudoVisita();
      const hoje = typeof obterHojeISO === 'function' ? obterHojeISO() : new Date().toISOString().slice(0, 10);
      const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
      const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };

      if (lvId) {
        const item = obterListaLaudosVisita().find(x => x.id === lvId);
        if (item) {
          document.getElementById('lv-form-titulo').textContent = `✏️ Editar Laudo de Visita ${item.id}`;
          setV('lv-id', item.id);
          setV('lv-cliente', item.cliente);
          setV('lv-administradora', item.administradora);
          setV('lv-telefone', item.telefone);
          setV('lv-doc', item.doc);
          setV('lv-email', item.email);
          setV('lv-data', item.dataVisita || hoje);
          setV('lv-hora-ini', item.horaInicio);
          setV('lv-hora-fim', item.horaFim);
          setV('lv-motivo', item.motivo || 'Vistoria Técnica de Campo');
          setV('lv-endereco', item.endereco);
          setV('lv-urgencia', item.urgencia || 'normal');
          setV('lv-tipo-eq', item.tipoEq || 'Split Hi-Wall Inverter');
          setV('lv-marca-modelo', item.marcaModelo);
          setV('lv-btu', item.btu);
          setV('lv-ambiente', item.ambiente);
          setV('lv-rede', item.rede || '220V Monofásico/Bifásico');
          setV('lv-tecnico', item.tecnico || (tecnicoLogado ? tecnicoLogado.nome : ''));
          setV('lv-m-tensao', item.medicoes?.tensao);
          setV('lv-m-corrente', item.medicoes?.corrente);
          setV('lv-m-pressao', item.medicoes?.pressao);
          setV('lv-m-ret', item.medicoes?.retorno);
          setV('lv-m-ins', item.medicoes?.insuflamento);
          setChk('lv-chk-eletrica', item.checklist?.eletrica);
          setChk('lv-chk-dreno', item.checklist?.dreno);
          setChk('lv-chk-tubulacao', item.checklist?.tubulacao);
          setChk('lv-chk-acesso', item.checklist?.acesso);
          setChk('lv-chk-limpeza', item.checklist?.limpeza);
          setChk('lv-chk-vazamento', item.checklist?.vazamento);
          setV('lv-diagnostico', item.diagnostico);
          setV('lv-recomendacao', item.recomendacao);
          setV('lv-conclusao', item.conclusao);
          setV('lv-obs', item.obs);
          lvFotosTemp = Array.isArray(item.fotos) ? item.fotos.map((f, i) => normalizarFotoLaudoVisita(f, i)) : [];
        }
      } else {
        document.getElementById('lv-form-titulo').textContent = '📋 Novo Laudo Técnico de Visita — AMPLIX';
        setV('lv-id', '');
        setV('lv-data', hoje);
        setV('lv-tecnico', tecnicoLogado ? tecnicoLogado.nome : '');
      }

      atualizarDeltaTLaudoVisita();
      renderizarPreviewFotosLaudoVisita();
      wrap.style.display = 'block';
      wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function fecharFormularioLaudoVisita() {
      const wrap = document.getElementById('lv-form-wrap');
      if (wrap) wrap.style.display = 'none';
    }

    function salvarLaudoVisita(e, imprimirAgora = false) {
      if (e) e.preventDefault();
      const getV = id => (document.getElementById(id)?.value || '').trim();
      const getChk = id => Boolean(document.getElementById(id)?.checked);

      const cliente = getV('lv-cliente');
      const telefone = getV('lv-telefone');
      const endereco = getV('lv-endereco');
      const diagnostico = getV('lv-diagnostico');
      if (!cliente || !telefone || !endereco || !diagnostico) {
        alert('Preencha Cliente, WhatsApp, Endereço e Diagnóstico Técnico para salvar o Laudo de Visita.');
        return;
      }

      const ret = parseFloat(getV('lv-m-ret'));
      const ins = parseFloat(getV('lv-m-ins'));
      const deltaT = (!isNaN(ret) && !isNaN(ins)) ? (ret - ins).toFixed(1) : '';

      const lista = obterListaLaudosVisita();
      const idExistente = getV('lv-id');
      const ano = new Date().getFullYear();
      let itemFinal = null;

      const dados = {
        cliente,
        administradora: getV('lv-administradora'),
        telefone,
        doc: getV('lv-doc'),
        email: getV('lv-email'),
        dataVisita: getV('lv-data') || new Date().toISOString().slice(0, 10),
        horaInicio: getV('lv-hora-ini'),
        horaFim: getV('lv-hora-fim'),
        motivo: getV('lv-motivo'),
        endereco,
        urgencia: getV('lv-urgencia') || 'normal',
        tipoEq: getV('lv-tipo-eq'),
        marcaModelo: getV('lv-marca-modelo'),
        btu: getV('lv-btu'),
        ambiente: getV('lv-ambiente'),
        rede: getV('lv-rede'),
        tecnico: getV('lv-tecnico') || (tecnicoLogado ? tecnicoLogado.nome : 'Equipe AMPLIX'),
        tecnicoUsuario: tecnicoLogado ? tecnicoLogado.usuario : '',
        medicoes: {
          tensao: getV('lv-m-tensao'),
          corrente: getV('lv-m-corrente'),
          pressao: getV('lv-m-pressao'),
          retorno: getV('lv-m-ret'),
          insuflamento: getV('lv-m-ins'),
          deltaT
        },
        checklist: {
          eletrica: getChk('lv-chk-eletrica'),
          dreno: getChk('lv-chk-dreno'),
          tubulacao: getChk('lv-chk-tubulacao'),
          acesso: getChk('lv-chk-acesso'),
          limpeza: getChk('lv-chk-limpeza'),
          vazamento: getChk('lv-chk-vazamento')
        },
        diagnostico,
        recomendacao: getV('lv-recomendacao'),
        conclusao: getV('lv-conclusao'),
        obs: getV('lv-obs'),
        fotos: lvFotosTemp.slice(0, 4).map((f, i) => normalizarFotoLaudoVisita(f, i)),
        atualizadoEm: new Date().toISOString()
      };

      if (idExistente) {
        const idx = lista.findIndex(x => x.id === idExistente);
        if (idx !== -1) {
          lista[idx] = { ...lista[idx], ...dados };
          itemFinal = lista[idx];
        }
      }
      if (!itemFinal) {
        const seq = String(lista.length + 1).padStart(3, '0');
        itemFinal = {
          id: `AMPLIX-LV-${ano}-${seq}`,
          status: 'aguardando',
          criadoEm: new Date().toISOString(),
          ...dados
        };
        lista.unshift(itemFinal);
      }

      salvarListaLaudosVisita(lista);
      publicarLaudoVisitaOnline(itemFinal);
      fecharFormularioLaudoVisita();
      renderizarModuloLaudoVisita();
      if (imprimirAgora) {
        imprimirLaudoVisita(itemFinal.id);
      } else {
        alert(`✅ Laudo Técnico de Visita ${itemFinal.id} salvo e publicado online com QR Code!`);
      }
    }

    function filtrarLaudosVisita(status, btn) {
      lvFiltroStatusAtual = status;
      document.querySelectorAll('#lv-filter-pills .lv-pill').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarListaLaudosVisita();
    }

    function renderizarModuloLaudoVisita() {
      atualizarBadgeLaudosVisita();
      const lista = obterListaLaudosVisita();
      const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setT('lv-kpi-total', lista.length);
      setT('lv-kpi-aguardando', lista.filter(x => (x.status || 'aguardando') === 'aguardando').length);
      setT('lv-kpi-orcados', lista.filter(x => x.status === 'orcado').length);
      setT('lv-kpi-criticos', lista.filter(x => x.urgencia === 'critico').length);
      renderizarListaLaudosVisita();
    }

    function renderizarListaLaudosVisita() {
      const box = document.getElementById('lv-lista-container');
      if (!box) return;
      const termo = (document.getElementById('lv-busca')?.value || '').trim().toLowerCase();
      const isGerente = tecnicoLogado && tecnicoLogado.cargo === 'gerente';
      let lista = obterListaLaudosVisita();

      if (lvFiltroStatusAtual !== 'todos') {
        lista = lista.filter(x => (x.status || 'aguardando') === lvFiltroStatusAtual);
      }
      if (termo) {
        lista = lista.filter(x =>
          `${x.id} ${x.cliente} ${x.administradora || ''} ${x.telefone} ${x.marcaModelo} ${x.tipoEq} ${x.tecnico} ${x.diagnostico}`
            .toLowerCase().includes(termo)
        );
      }

      if (!lista.length) {
        box.innerHTML = `
          <div style="grid-column:1/-1;background:#fff;border:1px dashed #cbd5e1;border-radius:16px;padding:34px 20px;text-align:center;color:#64748b;">
            <div style="font-size:1.6rem;margin-bottom:6px;">📋</div>
            <strong style="color:#0f172a;display:block;margin-bottom:4px;">Nenhum Laudo de Visita encontrado</strong>
            <span style="font-size:0.82rem;">Clique em <strong>＋ Novo Laudo de Visita</strong> para emitir um parecer técnico no padrão executivo AMPLIX.</span>
          </div>`;
        return;
      }

      const urgLabel = { normal: '🟢 Normal', atencao: '🟡 Atenção', critico: '🔴 Crítico' };
      const stLabel = { aguardando: '⏳ Aguardando Orçamento', orcado: '💰 Orçamento Gerado' };

      box.innerHTML = lista.map(lv => {
        const st = lv.status || 'aguardando';
        const urg = lv.urgencia || 'normal';
        const dataBR = lv.dataVisita ? lv.dataVisita.split('-').reverse().join('/') : '—';
        const dtTxt = lv.medicoes?.deltaT ? `ΔT ${lv.medicoes.deltaT}°C` : '';
        const fotosCount = Array.isArray(lv.fotos) ? lv.fotos.length : 0;
        return `
          <div class="lv-card">
            <div class="lv-card-top">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="lv-badge-id">${escHtml(lv.id)}</span>
                <span class="lv-badge-st ${st}">${stLabel[st] || st}</span>
                <span class="lv-badge-urg ${urg}">${urgLabel[urg] || urg}</span>
              </div>
              <span style="font-size:0.74rem;color:#64748b;font-weight:700;">📅 ${dataBR}${lv.horaInicio ? ' • ' + escHtml(lv.horaInicio) : ''}</span>
            </div>

            <div>
              <div style="font-size:0.98rem;font-weight:800;color:#0b1324;">${escHtml(lv.cliente)}${lv.administradora ? ' <span style="font-weight:600;color:#0369a1;font-size:0.82rem;">(' + escHtml(lv.administradora) + ')</span>' : ''}</div>
              <div style="font-size:0.76rem;color:#64748b;">📱 ${escHtml(lv.telefone)} • 📍 ${escHtml(lv.endereco)}</div>
            </div>

            <div class="lv-card-meta">
              <span class="lv-meta-chip">🎯 ${escHtml(lv.motivo || 'Vistoria Técnica')}</span>
              <span class="lv-meta-chip">❄️ ${escHtml(lv.tipoEq || 'Equipamento')}${lv.btu ? ' • ' + escHtml(lv.btu) : ''}</span>
              ${dtTxt ? `<span class="lv-meta-chip">🌡️ ${escHtml(dtTxt)}</span>` : ''}
              <span class="lv-meta-chip">👷 ${escHtml(lv.tecnico || 'Técnico')}</span>
              ${fotosCount ? `<span class="lv-meta-chip">📷 ${fotosCount} foto(s)</span>` : ''}
            </div>

            <div class="lv-card-body">
              <strong>Diagnóstico:</strong> ${escHtml(lv.diagnostico).slice(0, 190)}${(lv.diagnostico || '').length > 190 ? '...' : ''}
            </div>

            <div class="lv-card-actions">
              <button type="button" class="lv-act-btn" onclick="imprimirLaudoVisita('${escHtml(lv.id)}')">🖨️ PDF Executivo</button>
              <button type="button" class="lv-act-btn wa" onclick="enviarWhatsAppLaudoVisita('${escHtml(lv.id)}')">💬 WhatsApp</button>
              <button type="button" class="lv-act-btn" onclick="copiarLinkLaudoVisita('${escHtml(lv.id)}', this)">🔗 Copiar Link</button>
              ${isGerente ? `<button type="button" class="lv-act-btn orc" onclick="gerarOrcamentoDeLaudoVisita('${escHtml(lv.id)}')">💰 Gerar Orçamento</button>` : ''}
              <button type="button" class="lv-act-btn" onclick="abrirFormularioNovoLaudoVisita('${escHtml(lv.id)}')">✏️ Editar</button>
              ${isGerente ? `<button type="button" class="lv-act-btn del" onclick="excluirLaudoVisita('${escHtml(lv.id)}')">🗑️</button>` : ''}
            </div>
          </div>`;
      }).join('');
    }

    function gerarOrcamentoDeLaudoVisita(lvId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode converter o Laudo de Visita em Orçamento em PDF.');
        return;
      }
      const lista = obterListaLaudosVisita();
      const idx = lista.findIndex(x => x.id === lvId);
      if (idx === -1) return;
      const lv = lista[idx];

      if (typeof abrirModalFormOrcamento !== 'function') {
        alert('Módulo de Orçamentos indisponível.');
        return;
      }

      abrirModalFormOrcamento();
      const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
      setV('orc-cliente', lv.administradora ? `${lv.administradora} (${lv.cliente})` : lv.cliente);
      setV('orc-telefone', lv.telefone);
      setV('orc-email', lv.email);
      setV('orc-endereco', lv.endereco);
      setV('orc-obs', `Referente ao Laudo Técnico de Visita ${lv.id}. Diagnóstico: ${lv.diagnostico}${lv.obs ? ' | Obs: ' + lv.obs : ''}`);

      const editor = document.getElementById('orc-items-editor');
      if (editor) {
        editor.innerHTML = '';
        const linhas = String(lv.recomendacao || '')
          .split(/\r?\n/)
          .map(s => s.replace(/^[-•*\d.)\s]+/, '').trim())
          .filter(Boolean);
        if (linhas.length > 0) {
          linhas.forEach(desc => adicionarItemOrcamento(desc, 1, 0));
        } else {
          adicionarItemOrcamento(`${lv.motivo || 'Serviço Técnico'} — ${lv.tipoEq || 'Equipamento'}${lv.btu ? ' ' + lv.btu : ''}`, 1, 0);
        }
        if (typeof recalcularTotalOrcamento === 'function') recalcularTotalOrcamento();
      }

      lista[idx].status = 'orcado';
      lista[idx].orcamentoGeradoEm = new Date().toISOString();
      salvarListaLaudosVisita(lista);
      renderizarModuloLaudoVisita();
    }

    function enviarWhatsAppLaudoVisita(lvId) {
      const lv = obterListaLaudosVisita().find(x => x.id === lvId);
      if (!lv) return;
      publicarLaudoVisitaOnline(lv);
      const fone = String(lv.telefone || '').replace(/\D/g, '');
      const foneFull = fone.length >= 10 && !fone.startsWith('55') ? '55' + fone : fone;
      const dataBR = lv.dataVisita ? lv.dataVisita.split('-').reverse().join('/') : '';
      const horTxt = (lv.horaInicio && lv.horaFim) ? ` (${lv.horaInicio} às ${lv.horaFim})` : (lv.horaInicio ? ` (${lv.horaInicio})` : '');
      const link = obterLinkPublicoLaudoVisita(lv.id);
      const linhas = [
        `Olá! Tudo bem? 👋`,
        ``,
        `Segue o *Laudo Técnico de Visita* referente à inspeção realizada em *${dataBR}${horTxt}*${lv.administradora ? ' no imóvel administrado pela *' + lv.administradora + '* (Inquilino: *' + lv.cliente + '*)' : ' para *' + lv.cliente + '*'}.`,
        ``,
        `📋 *Laudo Nº:* ${lv.id}`,
        `👷 *Responsável Técnico:* ${lv.tecnico || 'Equipe AMPLIX'}`,
        `🏢 *Empresa:* AMPLIX Climatização`,
        ``,
        `No documento constam todas as constatações técnicas, o registro fotográfico comentado e as recomendações corretivas.`,
        ``,
        `🔗 *Acesse o Laudo Digital Oficial (com opção para baixar o PDF):*`,
        link,
        ``,
        `Ficamos à disposição para esclarecer qualquer dúvida e encaminhar o orçamento completo dos serviços recomendados! ✅`
      ].join('\n');
      window.open(`https://wa.me/${foneFull}?text=${encodeURIComponent(linhas)}`, '_blank', 'noopener');
    }

    function imprimirLaudoVisita(lvId) {
      const lv = obterListaLaudosVisita().find(x => x.id === lvId);
      if (!lv) return;
      publicarLaudoVisitaOnline(lv);
      const origin = window.location.origin;
      const publicLink = obterLinkPublicoLaudoVisita(lv.id);
      const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=8&color=0b1324&bgcolor=ffffff&data=${encodeURIComponent(publicLink)}`;
      const logoSrc = `${origin}/imgamplix/logo-amplix.png`;
      const dataBR = lv.dataVisita ? lv.dataVisita.split('-').reverse().join('/') : '—';
      const horarioTxt = (lv.horaInicio || lv.horaFim)
        ? ` — ${lv.horaInicio ? 'Início às <strong>' + escHtml(lv.horaInicio) + '</strong>' : ''}${lv.horaInicio && lv.horaFim ? ' e ' : ''}${lv.horaFim ? 'término às <strong>' + escHtml(lv.horaFim) + '</strong>' : ''}`
        : '';
      const emissaoBR = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
      const admTxt = String(lv.administradora || '').trim();
      const subHeader = admTxt ? `${lv.id} • ${admTxt} (${lv.cliente})` : `${lv.id} • ${lv.cliente}`;
      const chk = lv.checklist || {};
      const med = lv.medicoes || {};

      const cardsCrit = [
        { cls: chk.eletrica ? 'ok' : 'red', pill: chk.eletrica ? 'Conforme' : 'Crítico', title: 'Circuito Elétrico', desc: chk.eletrica ? 'Ponto elétrico e proteção por disjuntor verificados em condições adequadas.' : 'Circuito elétrico sem adequação ou proteção exclusiva recomendada (ABNT NBR 5410).' },
        { cls: chk.vazamento ? 'red' : 'ok', pill: chk.vazamento ? 'Crítico' : 'Normal', title: 'Estanqueidade / Gás', desc: chk.vazamento ? 'Indício ou ponto de vazamento de fluido refrigerante identificado na vistoria.' : 'Sem indícios aparentes de vazamento nas conexões inspecionadas.' },
        { cls: chk.limpeza ? 'amber' : 'ok', pill: chk.limpeza ? 'Avançado' : 'Normal', title: 'Sujidade & Filtros', desc: chk.limpeza ? 'Filtros e componentes com excesso de impurezas, exigindo higienização técnica.' : 'Nível de limpeza e conservação dos filtros dentro do aceitável.' },
        { cls: (!chk.tubulacao || !chk.dreno) ? 'amber' : 'ok', pill: (!chk.tubulacao || !chk.dreno) ? 'Atenção' : 'Conforme', title: 'Infraestrutura', desc: (!chk.tubulacao || !chk.dreno) ? 'Tubulação, isolamento térmico ou drenagem necessitam revisão técnica.' : 'Tubulação, isolamento térmico e drenagem verificados na inspeção.' }
      ];

      const fotosNorm = (Array.isArray(lv.fotos) ? lv.fotos : []).slice(0, 4).map((f, idx) => normalizarFotoLaudoVisita(f, idx)).filter(f => f.src);
      const seloCls = (s) => {
        const u = String(s || '').toUpperCase();
        if (u.includes('CRÍT') || u.includes('CRIT')) return 'crit';
        if (u.includes('OK') || u.includes('CONF') || u.includes('NORM')) return 'ok';
        return 'warn';
      };

      const diagBlocos = String(lv.diagnostico || '').split(/\r?\n+/).map(s => s.trim()).filter(Boolean);
      const recBlocos = String(lv.recomendacao || '').split(/\r?\n+/).map(s => s.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean);
      const conclusaoTxt = String(lv.conclusao || '').trim() ||
        `Com base na inspeção presencial realizada em ${dataBR} e nas evidências técnicas registradas, recomenda-se a execução das adequações descritas na Seção ${fotosNorm.length ? '7' : '6'} para restabelecer a segurança elétrica, a eficiência térmica e a confiabilidade do equipamento. A AMPLIX Climatização permanece à disposição ${admTxt ? 'da ' + admTxt + ' e ' : ''}de ${lv.cliente} para o envio do orçamento detalhado e pronta execução dos serviços.`;

      const medItems = [
        med.tensao ? `Tensão: <strong>${escHtml(med.tensao)}</strong>` : '',
        med.corrente ? `Corrente: <strong>${escHtml(med.corrente)}</strong>` : '',
        med.pressao ? `Pressão: <strong>${escHtml(med.pressao)}</strong>` : '',
        med.retorno ? `Retorno: <strong>${escHtml(med.retorno)}°C</strong>` : '',
        med.insuflamento ? `Insufl.: <strong>${escHtml(med.insuflamento)}°C</strong>` : '',
        med.deltaT ? `Delta T: <strong>${escHtml(med.deltaT)}°C</strong>` : ''
      ].filter(Boolean);

      const totalPags = fotosNorm.length > 0 ? 3 : 2;

      const w = window.open('', '_blank', 'width=940,height=1120');
      if (!w) { alert('Libere pop-ups no navegador para abrir o PDF do Laudo de Visita.'); return; }
      w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8" />
        <title>Laudo Técnico de Visita ${escHtml(lv.id)} — AMPLIX Climatização</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Orbitron:wght@600;700;800;900&display=swap" rel="stylesheet" />
        <style>
          @page { size: A4 portrait; margin: 0; }
          * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { font-family: 'Inter', Arial, sans-serif; background: #e2e8f0; color: #0f172a; line-height: 1.5; }
          .toolbar-print { position: sticky; top: 0; z-index: 100; background: #060d1f; color: #f8fafc; padding: 12px 24px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(56,189,248,0.25); }
          .toolbar-print .left { display: flex; align-items: center; gap: 12px; font-size: 0.85rem; font-weight: 600; }
          .toolbar-print .left img { height: 28px; }
          .toolbar-print button { background: linear-gradient(135deg, #0284c7, #2563eb); color: #fff; border: none; padding: 9px 18px; border-radius: 9px; font-weight: 700; cursor: pointer; }
          .page { width: 210mm; height: 297mm; margin: 16px auto; background: #fff; overflow: hidden; box-shadow: 0 18px 50px rgba(15,23,42,0.18); page-break-after: always; break-after: page; display: flex; flex-direction: column; }
          .page:last-of-type { page-break-after: auto; break-after: auto; }
          @media print { body { background: #fff; } .toolbar-print { display: none !important; } .page { margin: 0; box-shadow: none; } }
          .inner-header { background: #060d1f; color: #fff; padding: 6mm 15mm; display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #0284c7; flex-shrink: 0; }
          .inner-header img { height: 30px; }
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
          .info-table th { width: 30%; text-align: left; padding: 6.5px 11px; background: #f1f5f9; color: #334155; font-weight: 700; font-size: 8.2pt; }
          .info-table td { padding: 6.5px 11px; color: #0f172a; }
          .prose { font-size: 9pt; color: #334155; text-align: justify; line-height: 1.58; }
          .crit-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3.2mm; }
          .crit-card { border-radius: 10px; padding: 3.2mm; border: 1px solid #e2e8f0; background: #f8fafc; border-top: 3.5px solid #0284c7; }
          .crit-card.red { border-top-color: #dc2626; background: #fef2f2; border-color: #fecaca; }
          .crit-card.amber { border-top-color: #d97706; background: #fffbeb; border-color: #fde68a; }
          .crit-card.ok { border-top-color: #16a34a; background: #f0fdf4; border-color: #bbf7d0; }
          .crit-pill { display: inline-block; font-size: 6.6pt; font-weight: 800; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; margin-bottom: 4px; color: #fff; background: #0284c7; }
          .crit-card.red .crit-pill { background: #dc2626; }
          .crit-card.amber .crit-pill { background: #d97706; }
          .crit-card.ok .crit-pill { background: #16a34a; }
          .crit-card h4 { font-size: 8.4pt; font-weight: 800; color: #0b1324; margin-bottom: 3px; }
          .crit-card p { font-size: 7.5pt; color: #475569; line-height: 1.38; }
          .scope-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.2mm 6mm; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 3.5mm 4.5mm; }
          .scope-item { display: flex; align-items: flex-start; gap: 7px; font-size: 8.4pt; color: #1e293b; }
          .scope-chk { color: #0284c7; font-weight: 900; }
          .med-strip { display: flex; flex-wrap: wrap; gap: 8px; padding: 3mm 4mm; border-radius: 9px; background: #f0f9ff; border: 1px solid #bae6fd; font-size: 8.2pt; color: #0c4a6e; }
          .photo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; flex: 1; }
          .photo-card { border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background: #fff; display: flex; flex-direction: column; }
          .photo-img-box { position: relative; height: 67mm; background: #0b1324; overflow: hidden; }
          .photo-img-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
          .photo-badge { position: absolute; top: 8px; left: 8px; background: rgba(6,13,31,0.85); color: #fff; font-family: 'Orbitron', sans-serif; font-size: 7pt; font-weight: 700; padding: 3px 9px; border-radius: 999px; border: 1px solid rgba(56,189,248,0.45); }
          .photo-sev { position: absolute; top: 8px; right: 8px; font-size: 6.8pt; font-weight: 800; padding: 3px 8px; border-radius: 999px; text-transform: uppercase; color: #fff; }
          .photo-sev.crit { background: #dc2626; }
          .photo-sev.warn { background: #d97706; }
          .photo-sev.ok { background: #16a34a; }
          .photo-cap { padding: 3.5mm 4mm 4mm; flex: 1; }
          .photo-cap h4 { font-size: 8.8pt; font-weight: 800; color: #0b1324; margin-bottom: 3px; }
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
        </style></head><body>
        <div class="toolbar-print">
          <div class="left"><img src="${logoSrc}" alt="AMPLIX" /><span>Laudo Técnico de Visita • ${escHtml(subHeader)}</span></div>
          <button type="button" onclick="window.print()">🖨️ Salvar em PDF / Imprimir A4</button>
        </div>

        <section class="page">
          <header class="inner-header">
            <img src="${logoSrc}" alt="AMPLIX" />
            <div class="inner-header-right"><span class="h-tag">Laudo Técnico de Visita</span><span class="h-sub">Nº ${escHtml(subHeader)}</span></div>
          </header>
          <main class="inner-body">
            <div>
              <div class="sec-head"><span class="sec-num">1</span><h2>Identificação da Vistoria e Partes Envolvidas</h2></div>
              <table class="info-table">
                <tr><th>Laudo Técnico Nº</th><td><strong>${escHtml(lv.id)}</strong></td></tr>
                ${admTxt ? `<tr><th>Administradora / Empresa</th><td><strong>${escHtml(admTxt)}</strong></td></tr>` : ''}
                <tr><th>${admTxt ? 'Inquilino / Ocupante' : 'Cliente'}</th><td><strong>${escHtml(lv.cliente)}</strong>${lv.telefone ? ' — ' + escHtml(lv.telefone) : ''}</td></tr>
                ${lv.endereco ? `<tr><th>Endereço do Local</th><td>${escHtml(lv.endereco)}</td></tr>` : ''}
                <tr><th>Data e Horário da Visita</th><td>${escHtml(dataBR)}${horarioTxt}</td></tr>
                <tr><th>Equipamento / Ambiente</th><td>${escHtml(lv.tipoEq || 'Equipamento')}${lv.marcaModelo ? ' • ' + escHtml(lv.marcaModelo) : ''}${lv.btu ? ' (' + escHtml(lv.btu) + ')' : ''}${lv.ambiente ? ' — ' + escHtml(lv.ambiente) : ''}</td></tr>
                <tr><th>Empresa Executora</th><td><strong>AMPLIX Climatização</strong></td></tr>
                <tr><th>Responsável Técnico</th><td><strong>${escHtml(lv.tecnico || 'Equipe AMPLIX')}</strong></td></tr>
              </table>
            </div>
            <div>
              <div class="sec-head"><span class="sec-num">2</span><h2>Objetivo do Laudo</h2></div>
              <p class="prose">O presente Laudo Técnico de Visita tem por objetivo registrar de forma clara, imparcial e documentada as condições reais de instalação, operação, alimentação elétrica, estanqueidade frigorígena e higienização constatadas durante a vistoria técnica realizada para <strong>${escHtml(admTxt || lv.cliente)}</strong>${admTxt ? ' (ocupante: <strong>' + escHtml(lv.cliente) + '</strong>)' : ''}. Este documento subsidia a tomada de decisão quanto às adequações corretivas e preventivas indispensáveis à segurança e ao correto funcionamento do equipamento de climatização.</p>
            </div>
            <div>
              <div class="sec-head"><span class="sec-num">3</span><h2>Resumo Executivo de Criticidade</h2></div>
              <div class="crit-grid">${cardsCrit.map(c => `<div class="crit-card ${c.cls}"><span class="crit-pill">${c.pill}</span><h4>${c.title}</h4><p>${c.desc}</p></div>`).join('')}</div>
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
          <footer class="inner-footer"><span><strong>AMPLIX Climatização</strong></span><span>Laudo Técnico de Visita nº ${escHtml(lv.id)} • <strong>Página 1 de ${totalPags}</strong></span></footer>
        </section>

        ${fotosNorm.length ? `
        <section class="page">
          <header class="inner-header">
            <img src="${logoSrc}" alt="AMPLIX" />
            <div class="inner-header-right"><span class="h-tag">Registro Fotográfico Técnico • Evidências de Campo</span><span class="h-sub">Nº ${escHtml(lv.id)} • Visita realizada em ${escHtml(dataBR)}</span></div>
          </header>
          <main class="inner-body">
            <div>
              <div class="sec-head"><span class="sec-num">5</span><h2>Registro Fotográfico Comentado</h2></div>
              <p class="prose">As imagens a seguir foram registradas in loco durante a vistoria técnica de ${escHtml(dataBR)}, comprovando as condições e não conformidades identificadas no equipamento.</p>
            </div>
            <div class="photo-grid">
              ${fotosNorm.map((f, i) => `
                <article class="photo-card">
                  <div class="photo-img-box"><img src="${f.src}" alt="Figura ${i + 1}" /><span class="photo-badge">FIGURA 0${i + 1}</span><span class="photo-sev ${seloCls(f.selo)}">${escHtml(f.selo)}</span></div>
                  <div class="photo-cap"><h4>${escHtml(f.titulo)}</h4><p>${escHtml(f.legenda || 'Evidência fotográfica registrada durante a vistoria técnica.')}</p></div>
                </article>`).join('')}
            </div>
          </main>
          <footer class="inner-footer"><span><strong>AMPLIX Climatização</strong></span><span>Laudo Técnico de Visita nº ${escHtml(lv.id)} • <strong>Página 2 de ${totalPags}</strong></span></footer>
        </section>` : ''}

        <section class="page">
          <header class="inner-header">
            <img src="${logoSrc}" alt="AMPLIX" />
            <div class="inner-header-right"><span class="h-tag">Parecer Técnico, Recomendações &amp; Conclusão</span><span class="h-sub">Nº ${escHtml(subHeader)}</span></div>
          </header>
          <main class="inner-body">
            <div>
              <div class="sec-head"><span class="sec-num">${fotosNorm.length ? '6' : '5'}</span><h2>Constatações Técnicas Detalhadas</h2></div>
              <div class="finding-list">${(diagBlocos.length ? diagBlocos : [lv.diagnostico || 'Vistoria técnica realizada.']).map((b, i) => `<div class="finding-item ${i >= 2 ? 'amber' : ''}">${escHtml(b)}</div>`).join('')}</div>
            </div>
            <div>
              <div class="sec-head"><span class="sec-num">${fotosNorm.length ? '7' : '6'}</span><h2>Recomendações Técnicas (Base para Orçamento)</h2></div>
              <div class="rec-grid">${(recBlocos.length ? recBlocos.slice(0, 6) : ['Elaborar proposta comercial detalhada para correção das não conformidades constatadas.']).map((r, i) => `<div class="rec-card"><span class="rec-n">AÇÃO 0${i + 1}</span><div>${escHtml(r)}</div></div>`).join('')}</div>
              ${lv.obs ? `<p class="prose" style="margin-top:3mm;"><strong>Observações Adicionais:</strong> ${escHtml(lv.obs)}</p>` : ''}
            </div>
            <div class="conclusion-box">
              <h3>${fotosNorm.length ? '8' : '7'}. Conclusão Técnica</h3>
              <p>${escHtml(conclusaoTxt)}</p>
            </div>
            <div class="sig-section">
              <div class="sig-box"><div class="sig-line"><strong>${escHtml(lv.tecnico || 'Equipe AMPLIX')}</strong><span>Responsável Técnico — AMPLIX Climatização</span></div></div>
              <div class="sig-box"><div class="sig-line"><strong>${escHtml(admTxt ? admTxt + ' / ' + lv.cliente : lv.cliente)}</strong><span>Ciência do Cliente / Responsável no Local</span><span>Documento emitido em ${escHtml(emissaoBR)}</span></div></div>
              <div class="qr-verify-box"><img src="${qrSrc}" alt="QR Code Laudo Digital" /><div class="qr-verify-txt"><strong>Laudo Digital</strong>Escaneie para abrir a versão online oficial e salvar o PDF.</div></div>
            </div>
          </main>
          <footer class="inner-footer"><span><strong>AMPLIX Climatização</strong></span><span>Laudo Técnico de Visita nº ${escHtml(lv.id)} • <strong>Página ${totalPags} de ${totalPags}</strong></span></footer>
        </section>
      </body></html>`);
      w.document.close();
    }

    function excluirLaudoVisita(lvId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      if (!confirm(`Deseja realmente excluir o Laudo de Visita ${lvId}?`)) return;
      const nova = obterListaLaudosVisita().filter(x => x.id !== lvId);
      salvarListaLaudosVisita(nova);
      renderizarModuloLaudoVisita();
    }
