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

    function capturarGPSParaOS(osId, tipo) {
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

      atualizarOSGps(null, 'capturando');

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
      os.checkinHora = hora;
      os.checkinISO = new Date().toISOString();
      os.checkoutHora = '';
      os.checkoutISO = '';
      os.duracaoCampo = '';
      os.checkoutGps = null;
      os.checkoutGpsStatus = '';
      if (os.status === 'aberto') {
        os.status = 'andamento';
        if (!os.inicioAtendimentoEm) {
          os.inicioAtendimentoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          os.inicioAtendimentoPor = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : (os.tecnicoNome || 'Técnico');
        }
      }

      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
      if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();

      capturarGPSParaOS(osId, 'checkin');
    }

    function registrarCheckoutOS(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const hora = formatarHoraAtualBR();
      const fimISO = new Date().toISOString();
      os.checkoutHora = hora;
      os.checkoutISO = fimISO;
      os.duracaoCampo = calcularDuracaoCampo(os.checkinISO, fimISO);

      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
      if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();

      capturarGPSParaOS(osId, 'checkout');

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
            const res = await fetch(montarUrlEndpointNuvem(cfg, `nf_arquivos/${chaveId}`));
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

      const linkNF = `https://klimatek.com.br/?nf=${encodeURIComponent(os.id)}`;
      const msgNF =
        `Olá ${os.cliente}! ❄️\n\n` +
        `Segue a *Nota Fiscal (NFS-e)* referente ao atendimento *${os.id}* (${os.tipoServ || 'AMPLIX Climatização'}):\n\n` +
        `📄 *Baixar / Visualizar Nota Fiscal:*\n${linkNF}\n\n` +
        `Qualquer dúvida, estamos à disposição!\n` +
        `Atenciosamente,\nAMPLIX Climatização & Sistemas HVAC\n📲 Canal Oficial: ${AMPLIX_WA_FORMATADO} • https://klimatek.com.br`;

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
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        if (os.laudoNum && db[os.laudoNum]) laudo = db[os.laudoNum];
        else laudo = Object.values(db).find(l => l && l.os === os.id);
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
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        if (os.laudoNum && db[os.laudoNum]) laudo = db[os.laudoNum];
        else laudo = Object.values(db).find(l => l && l.os === os.id);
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
        if (Array.isArray(laudo.fotos) && laudo.fotos.length > 0) {
          fotosLaudoTemp = { 1: '', 2: '', 3: '', 4: '' };
          laudo.fotos.filter(Boolean).slice(0, 4).forEach((f, idx) => {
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
      const urlBase = isLocNova ? 'https://klimatek.com.br/' : (window.location.origin + window.location.pathname);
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
      const urlBase = isLocEt ? 'https://klimatek.com.br/' : (window.location.origin + window.location.pathname);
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

    function renderizarPreviewFotosLaudoVisita() {
      const grid = document.getElementById('lv-fotos-preview');
      const st = document.getElementById('lv-fotos-status');
      if (!grid) return;
      if (st) st.textContent = lvFotosTemp.length ? `${lvFotosTemp.length}/4 foto(s) anexada(s).` : 'Nenhuma foto anexada.';
      grid.innerHTML = lvFotosTemp.map((src, i) => `
        <div class="lv-foto-thumb">
          <img src="${src}" alt="Foto visita ${i + 1}" />
          <button type="button" class="lv-foto-del" title="Remover foto" onclick="removerFotoLaudoVisita(${i})">✕</button>
        </div>
      `).join('');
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
            cv.getContext('2d').drawImage(img, 0, 0, w, h);
            lvFotosTemp.push(cv.toDataURL('image/jpeg', 0.72));
            renderizarPreviewFotosLaudoVisita();
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
      event.target.value = '';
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
          setV('lv-telefone', item.telefone);
          setV('lv-doc', item.doc);
          setV('lv-email', item.email);
          setV('lv-data', item.dataVisita || hoje);
          setV('lv-motivo', item.motivo || 'Avaliação para Instalação');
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
          setV('lv-obs', item.obs);
          lvFotosTemp = Array.isArray(item.fotos) ? [...item.fotos] : [];
        }
      } else {
        document.getElementById('lv-form-titulo').textContent = '📋 Novo Laudo Técnico de Visita (Pré-Orçamento)';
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
        telefone,
        doc: getV('lv-doc'),
        email: getV('lv-email'),
        dataVisita: getV('lv-data') || new Date().toISOString().slice(0, 10),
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
        obs: getV('lv-obs'),
        fotos: lvFotosTemp.slice(0, 4),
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
        const seq = String(lista.length + 1).padStart(3, '0') + String(Math.floor(Math.random() * 90 + 10));
        itemFinal = {
          id: `LV-${ano}-${seq}`,
          status: 'aguardando',
          criadoEm: new Date().toISOString(),
          ...dados
        };
        lista.unshift(itemFinal);
      }

      salvarListaLaudosVisita(lista);
      fecharFormularioLaudoVisita();
      renderizarModuloLaudoVisita();
      if (imprimirAgora) {
        imprimirLaudoVisita(itemFinal.id);
      } else {
        alert(`✅ Laudo Técnico de Visita ${itemFinal.id} salvo com sucesso!`);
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
          `${x.id} ${x.cliente} ${x.telefone} ${x.marcaModelo} ${x.tipoEq} ${x.tecnico} ${x.diagnostico}`
            .toLowerCase().includes(termo)
        );
      }

      if (!lista.length) {
        box.innerHTML = `
          <div style="grid-column:1/-1;background:#fff;border:1px dashed #cbd5e1;border-radius:16px;padding:34px 20px;text-align:center;color:#64748b;">
            <div style="font-size:1.6rem;margin-bottom:6px;">📋</div>
            <strong style="color:#0f172a;display:block;margin-bottom:4px;">Nenhum Laudo de Visita encontrado</strong>
            <span style="font-size:0.82rem;">Clique em <strong>＋ Novo Laudo de Visita</strong> para emitir um parecer técnico antes do orçamento.</span>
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
              <span style="font-size:0.74rem;color:#64748b;font-weight:700;">📅 ${dataBR}</span>
            </div>

            <div>
              <div style="font-size:0.98rem;font-weight:800;color:#0b1324;">${escHtml(lv.cliente)}</div>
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
              <button type="button" class="lv-act-btn" onclick="imprimirLaudoVisita('${escHtml(lv.id)}')">🖨️ PDF / Imprimir</button>
              <button type="button" class="lv-act-btn wa" onclick="enviarWhatsAppLaudoVisita('${escHtml(lv.id)}')">💬 WhatsApp</button>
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
      setV('orc-cliente', lv.cliente);
      setV('orc-telefone', lv.telefone);
      setV('orc-email', lv.email);
      setV('orc-endereco', lv.endereco);
      setV('orc-obs', `Referente ao Laudo Técnico de Visita ${lv.id} (${lv.motivo || 'Vistoria'}). Diagnóstico: ${lv.diagnostico}${lv.obs ? ' | Obs: ' + lv.obs : ''}`);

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
      const fone = String(lv.telefone || '').replace(/\D/g, '');
      const foneFull = fone.length >= 10 && !fone.startsWith('55') ? '55' + fone : fone;
      const dataBR = lv.dataVisita ? lv.dataVisita.split('-').reverse().join('/') : '';
      const linhas = [
        `❄️ *AMPLIX Climatização & Sistemas HVAC*`,
        `📋 *LAUDO TÉCNICO DE VISITA (PRÉ-ORÇAMENTO)*`,
        `━━━━━━━━━━━━━━━━━━━━━━`,
        `*Nº do Laudo:* ${lv.id}`,
        `*Data da Visita:* ${dataBR}`,
        `*Cliente:* ${lv.cliente}`,
        `*Equipamento:* ${lv.tipoEq || '-'}${lv.marcaModelo ? ' — ' + lv.marcaModelo : ''}${lv.btu ? ' (' + lv.btu + ')' : ''}`,
        ``,
        `🔍 *Diagnóstico Constatado:*`,
        lv.diagnostico || '-',
        lv.recomendacao ? `\n✅ *Serviços / Peças Recomendadas:*\n${lv.recomendacao}` : '',
        ``,
        `📌 _Este laudo técnico precede o envio da proposta comercial (orçamento). Em breve enviaremos os valores detalhados._`,
        `Qualquer dúvida, estamos à disposição!`
      ].filter(Boolean).join('\n');
      window.open(`https://wa.me/${foneFull}?text=${encodeURIComponent(linhas)}`, '_blank', 'noopener');
    }

    function imprimirLaudoVisita(lvId) {
      const lv = obterListaLaudosVisita().find(x => x.id === lvId);
      if (!lv) return;
      const dataBR = lv.dataVisita ? lv.dataVisita.split('-').reverse().join('/') : '—';
      const urgMap = { normal: 'Normal (Preventivo / Planejamento)', atencao: 'Atenção (Intervenção Breve)', critico: 'CRÍTICO (Parada Iminente / Risco)' };
      const chk = lv.checklist || {};
      const med = lv.medicoes || {};
      const chkRows = [
        ['Ponto elétrico / disjuntor adequado', chk.eletrica],
        ['Ponto de dreno disponível / desobstruído', chk.dreno],
        ['Tubulação de cobre / isolamento OK', chk.tubulacao],
        ['Acesso seguro / suporte verificado', chk.acesso],
        ['Necessita higienização / limpeza química', chk.limpeza],
        ['Suspeita de vazamento / baixa carga de gás', chk.vazamento]
      ].map(([lbl, ok]) => `<li><span class="chk-box">${ok ? '✓' : '—'}</span> ${escHtml(lbl)}</li>`).join('');

      const fotosHtml = (Array.isArray(lv.fotos) && lv.fotos.length) ? `
        <div class="sec">
          <h3>Registro Fotográfico da Vistoria</h3>
          <div class="fotos">${lv.fotos.map((src, i) => `<div class="foto"><img src="${src}" alt="Foto ${i + 1}" /></div>`).join('')}</div>
        </div>` : '';

      const recLinhas = String(lv.recomendacao || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const recHtml = recLinhas.length
        ? `<ul class="rec-list">${recLinhas.map(l => `<li>${escHtml(l)}</li>`).join('')}</ul>`
        : `<p>A definir conforme análise complementar de engenharia.</p>`;

      const w = window.open('', '_blank', 'width=920,height=1080');
      if (!w) { alert('Libere pop-ups no navegador para abrir o PDF do Laudo de Visita.'); return; }
      w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8" />
        <title>Laudo Técnico de Visita ${escHtml(lv.id)} — AMPLIX</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: 'Inter', Arial, sans-serif; color: #0f172a; margin: 0; padding: 24px; background: #fff; }
          .sheet { max-width: 820px; margin: 0 auto; }
          .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0284c7; padding-bottom: 14px; margin-bottom: 16px; gap: 16px; }
          .hdr img { height: 48px; background: #0b1324; padding: 8px 14px; border-radius: 10px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .hdr-info { font-size: 11px; color: #475569; line-height: 1.45; }
          .doc-badge { text-align: right; }
          .doc-badge .tag { display: inline-block; background: #e0f2fe; color: #0369a1; font-size: 10px; font-weight: 800; padding: 4px 10px; border-radius: 999px; letter-spacing: 0.08em; }
          .doc-badge h1 { font-size: 17px; margin: 6px 0 2px; color: #0b1324; }
          .doc-badge .num { font-size: 13px; font-weight: 800; color: #0284c7; }
          .sec { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; margin-bottom: 12px; page-break-inside: avoid; }
          .sec h3 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #0369a1; margin: 0 0 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; }
          .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 12px; }
          .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px 12px; font-size: 12px; }
          .med-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; text-align: center; }
          .med-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px; }
          .med-box small { display: block; font-size: 10px; color: #64748b; }
          .med-box strong { font-size: 13px; color: #0b1324; }
          .chk-list { list-style: none; padding: 0; margin: 8px 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 5px 12px; font-size: 11.5px; }
          .chk-box { display: inline-block; width: 16px; text-align: center; font-weight: 800; color: #0284c7; }
          .txt { font-size: 12.5px; line-height: 1.55; white-space: pre-wrap; margin: 0; }
          .rec-list { margin: 4px 0 0; padding-left: 18px; font-size: 12.5px; line-height: 1.55; }
          .fotos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
          .foto img { width: 100%; height: 180px; object-fit: cover; border-radius: 8px; border: 1px solid #cbd5e1; }
          .nota { background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 9px 12px; font-size: 11px; color: #0c4a6e; margin-bottom: 16px; }
          .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-top: 28px; page-break-inside: avoid; }
          .sig-line { border-top: 1px solid #475569; padding-top: 6px; text-align: center; font-size: 11px; color: #334155; }
          .no-print { text-align: center; margin-bottom: 16px; }
          .no-print button { padding: 10px 20px; border-radius: 8px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer; }
          @media print { .no-print { display: none; } body { padding: 0; } }
        </style></head><body>
        <div class="no-print"><button onclick="window.print()">🖨️ Imprimir / Salvar em PDF</button></div>
        <div class="sheet">
          <div class="hdr">
            <div>
              <img src="${window.location.origin}/imgamplix/logo-amplix.png" alt="AMPLIX" />
              <div class="hdr-info">
                <strong>AMPLIX Climatização &amp; Sistemas HVAC</strong> • CNPJ: 26.265.129/0001-15<br/>
                Rua Antonio Luiz Pires, 1359 — Itobi/SP • WhatsApp: (11) 99869-5746 • contato@klimatek.com.br
              </div>
            </div>
            <div class="doc-badge">
              <span class="tag">PRÉ-ORÇAMENTO • VISTORIA TÉCNICA</span>
              <h1>Laudo Técnico de Visita</h1>
              <div class="num">${escHtml(lv.id)} • ${dataBR}</div>
            </div>
          </div>

          <div class="sec">
            <h3>1. Identificação do Cliente e da Visita</h3>
            <div class="grid2">
              <div><strong>Cliente:</strong> ${escHtml(lv.cliente)}</div>
              <div><strong>WhatsApp:</strong> ${escHtml(lv.telefone)}</div>
              <div><strong>CPF/CNPJ:</strong> ${escHtml(lv.doc || '—')}</div>
              <div><strong>Finalidade:</strong> ${escHtml(lv.motivo || 'Vistoria Técnica')}</div>
              <div style="grid-column:1/-1;"><strong>Endereço:</strong> ${escHtml(lv.endereco)}</div>
              <div><strong>Técnico Responsável:</strong> ${escHtml(lv.tecnico || '—')}</div>
              <div><strong>Classificação:</strong> ${escHtml(urgMap[lv.urgencia] || 'Normal')}</div>
            </div>
          </div>

          <div class="sec">
            <h3>2. Equipamento e Infraestrutura Avaliada</h3>
            <div class="grid3">
              <div><strong>Tipo:</strong> ${escHtml(lv.tipoEq || '—')}</div>
              <div><strong>Marca / Modelo:</strong> ${escHtml(lv.marcaModelo || '—')}</div>
              <div><strong>Capacidade:</strong> ${escHtml(lv.btu || '—')}</div>
              <div><strong>Ambiente / Setor:</strong> ${escHtml(lv.ambiente || '—')}</div>
              <div style="grid-column:span 2;"><strong>Rede Elétrica:</strong> ${escHtml(lv.rede || '—')}</div>
            </div>
          </div>

          <div class="sec">
            <h3>3. Medições em Campo &amp; Checklist</h3>
            <div class="med-grid">
              <div class="med-box"><small>Tensão</small><strong>${escHtml(med.tensao || '—')}</strong></div>
              <div class="med-box"><small>Corrente</small><strong>${escHtml(med.corrente || '—')}</strong></div>
              <div class="med-box"><small>Pressão</small><strong>${escHtml(med.pressao || '—')}</strong></div>
              <div class="med-box"><small>Retorno</small><strong>${med.retorno ? escHtml(med.retorno) + '°C' : '—'}</strong></div>
              <div class="med-box"><small>Insufl.</small><strong>${med.insuflamento ? escHtml(med.insuflamento) + '°C' : '—'}</strong></div>
              <div class="med-box"><small>Delta T (ΔT)</small><strong>${med.deltaT ? escHtml(med.deltaT) + '°C' : '—'}</strong></div>
            </div>
            <ul class="chk-list">${chkRows}</ul>
          </div>

          <div class="sec">
            <h3>4. Diagnóstico Técnico Constatado</h3>
            <p class="txt">${escHtml(lv.diagnostico)}</p>
          </div>

          <div class="sec">
            <h3>5. Solução e Itens Recomendados para Orçamento</h3>
            ${recHtml}
            ${lv.obs ? `<p class="txt" style="margin-top:8px;"><strong>Observações:</strong> ${escHtml(lv.obs)}</p>` : ''}
          </div>

          ${fotosHtml}

          <div class="nota">
            <strong>Nota Técnica:</strong> Este Laudo Técnico de Visita registra as condições constatadas no local na data da vistoria e serve de base técnica para a elaboração da proposta comercial (Orçamento). Não substitui o Laudo PMOC pós-serviço.
          </div>

          <div class="sigs">
            <div class="sig-line"><strong>${escHtml(lv.tecnico || 'Técnico AMPLIX')}</strong><br/>Responsável Técnico — AMPLIX</div>
            <div class="sig-line"><strong>${escHtml(lv.cliente)}</strong><br/>Ciência do Cliente / Responsável no Local</div>
          </div>
        </div>
        <script>setTimeout(function(){ window.print(); }, 350);</script>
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
