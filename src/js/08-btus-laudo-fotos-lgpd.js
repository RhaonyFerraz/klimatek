    /* ============================================================
       CALCULADORA INTERATIVA DE BTUs (CAPTAÇÃO DE LEADS -> CRM)
    ============================================================ */
    const btuEstado = {
      fatorSol: 650,
      solLabel: 'Sol da Manhã',
      pessoas: 2,
      eletro: 1,
      tipoAmb: 'residencial',
      btuRecomendado: 12000,
      cargaEstimada: 10950
    };

    function selecionarSolBTU(fator, label, btnEl) {
      btuEstado.fatorSol = fator;
      btuEstado.solLabel = label;
      btnEl.parentElement.querySelectorAll('.btu-sun-btn').forEach(b => b.classList.remove('active'));
      btnEl.classList.add('active');
      calcularBTUsAoVivo();
    }

    function selecionarTipoAmbBTU(tipo, btnEl) {
      btuEstado.tipoAmb = tipo;
      btnEl.parentElement.querySelectorAll('.btu-sun-btn').forEach(b => b.classList.remove('active'));
      btnEl.classList.add('active');
      calcularBTUsAoVivo();
    }

    function alterarStepperBTU(campo, delta) {
      if (campo === 'pessoas') {
        btuEstado.pessoas = Math.max(1, Math.min(30, btuEstado.pessoas + delta));
        document.getElementById('btu-pessoas-val').textContent = btuEstado.pessoas;
      } else if (campo === 'eletro') {
        btuEstado.eletro = Math.max(0, Math.min(20, btuEstado.eletro + delta));
        document.getElementById('btu-eletro-val').textContent = btuEstado.eletro;
      }
      calcularBTUsAoVivo();
    }

    function calcularBTUsAoVivo() {
      const areaEl = document.getElementById('btu-area');
      if (!areaEl) return;
      const area = Number(areaEl.value || 15);
      document.getElementById('btu-area-label').textContent = `${area} m²`;

      // Cálculo padrão HVAC Brasil:
      // Base por m² (600 sombra / 650 manhã / 800 tarde) + pessoas extras (1ª inclusa) + eletrônicos
      const adicionalPessoa = btuEstado.fatorSol >= 800 ? 800 : 600;
      const pessoasExtras = Math.max(0, btuEstado.pessoas - 1);
      let carga = (area * btuEstado.fatorSol) + (pessoasExtras * adicionalPessoa) + (btuEstado.eletro * 600);
      if (btuEstado.tipoAmb === 'comercial') carga = Math.round(carga * 1.1);

      const faixas = [9000, 12000, 18000, 24000, 30000, 36000, 48000, 60000];
      const ideal = faixas.find(f => f >= carga) || 60000;

      btuEstado.cargaEstimada = Math.round(carga);
      btuEstado.btuRecomendado = ideal;

      const idealFmt = ideal.toLocaleString('pt-BR');
      const cargaFmt = btuEstado.cargaEstimada.toLocaleString('pt-BR');
      let modeloTxt = `Ideal: Split Hi-Wall Inverter ${idealFmt} BTU/h`;
      if (ideal >= 36000) modeloTxt = `Ideal: Cassete / Piso-Teto Inverter ${idealFmt} BTU/h`;
      else if (ideal >= 24000 && btuEstado.tipoAmb === 'comercial') modeloTxt = `Ideal: Split Inverter ou Cassete ${idealFmt} BTU/h`;

      document.getElementById('btu-resultado-ideal').textContent = `${idealFmt} BTU`;
      document.getElementById('btu-resultado-modelo').textContent = modeloTxt;
      document.getElementById('btu-resultado-carga').textContent = `Carga térmica estimada: ${cargaFmt} BTU/h • Tecnologia Inverter economiza até 60% de energia.`;

      const btnSub = document.getElementById('btn-btu-submit');
      if (btnSub) btnSub.textContent = `🚀 Solicitar Orçamento (${idealFmt} BTU)`;
    }

    async function enviarLeadCalculadoraBTU(e) {
      e.preventDefault();
      const nome = sanitizarTexto(document.getElementById('btu-lead-nome').value, 100);
      const tel  = sanitizarTexto(document.getElementById('btu-lead-tel').value, 30);
      const cidade = sanitizarTexto(document.getElementById('btu-lead-cidade')?.value || '', 100);
      if (!nome || !tel || !cidade) {
        alert('Por favor, informe seu nome, WhatsApp e sua cidade.');
        return;
      }

      const area = Number(document.getElementById('btu-area')?.value || 15);
      const idealFmt = btuEstado.btuRecomendado.toLocaleString('pt-BR');
      const cidLabel = cidade === '__CENTRAL__' ? 'Outra cidade' : cidade;
      const resumo = `Split Inverter ${idealFmt} BTU (${area}m² • ${btuEstado.solLabel})`;
      const obsDet = `Lead gerado pela Calculadora de BTUs do Site (${cidLabel}): Ambiente ${btuEstado.tipoAmb}, ${area}m², ${btuEstado.solLabel}, ${btuEstado.pessoas} pessoa(s), ${btuEstado.eletro} eletrônico(s). Carga estimada: ${btuEstado.cargaEstimada.toLocaleString('pt-BR')} BTU/h → Recomendado: ${idealFmt} BTU.`;

      const btnSub = document.getElementById('btn-btu-submit');
      const txtOrig = btnSub ? btnSub.textContent : '';
      if (btnSub) { btnSub.disabled = true; btnSub.textContent = '⏳ Direcionando para sua unidade...'; }

      let unidadeDestino = 'Central AMPLIX';
      let whatsappDestino = '5511998695746';

      try {
        const res = await fetch('/api/cloud/leads-publico', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nome,
            telefone: tel,
            cidade,
            servico: 'Instalação de Ar-Condicionado',
            origem: 'Calculadora de BTUs (Site)',
            aparelhos: resumo,
            tipoPessoa: btuEstado.tipoAmb === 'comercial' ? 'PJ' : 'PF',
            obs: obsDet
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          unidadeDestino = data.unidadeDestino || unidadeDestino;
          whatsappDestino = data.whatsappDestino || whatsappDestino;
        }
      } catch (err) {
        console.warn('Erro ao enviar lead da calculadora para nuvem:', err);
      } finally {
        if (btnSub) { btnSub.disabled = false; btnSub.textContent = txtOrig; }
      }

      document.getElementById('btu-lead-form-wrap').style.display = 'none';
      const suc = document.getElementById('btu-lead-sucesso');
      const unidEl = document.getElementById('btu-suc-unidade');
      if (unidEl) unidEl.textContent = unidadeDestino;
      document.getElementById('btu-suc-val').textContent = `${idealFmt} BTU`;
      const msgWa = encodeURIComponent(`Olá *${unidadeDestino}*! Fiz o cálculo na Calculadora de BTUs do site AMPLIX:\n• Nome: ${nome}\n• Cidade: ${cidLabel}\n• Ambiente: ${area}m² (${btuEstado.solLabel}, ${btuEstado.pessoas} pessoas)\n• Potência ideal: *${idealFmt} BTU*\n\nGostaria de um orçamento!`);
      document.getElementById('btu-suc-wa-link').href = `https://wa.me/${whatsappDestino}?text=${msgWa}`;
      suc.style.display = 'block';
    }

    document.addEventListener('DOMContentLoaded', () => {
      calcularBTUsAoVivo();
      const btuTel = document.getElementById('btu-lead-tel');
      if (btuTel) {
        btuTel.addEventListener('input', function () {
          let v = this.value.replace(/\D/g, '').slice(0, 11);
          if (v.length > 10) v = v.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
          else if (v.length > 6) v = v.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
          else if (v.length > 2) v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
          else if (v.length > 0) v = v.replace(/^(\d{0,2})/, '($1');
          this.value = v;
        });
      }
    });

    function excluirClienteCRM(clienteId) {
      const lista = obterListaCRM();
      const c = lista.find(item => item.id === clienteId);
      if (!c) return;

      if (confirm(`Tem certeza que deseja remover "${c.nome}" do CRM Klimatek?`)) {
        const novaLista = lista.filter(item => item.id !== clienteId);
        salvarListaCRM(novaLista);
        renderizarCRM();
        atualizarBadgeCRM();
      }
    }

    function criarOSParaClienteCRM(clienteId) {
      if (!tecnicoLogado) {
        abrirModal('modal-login');
        return;
      }
      if (tecnicoLogado.cargo !== 'gerente') {
        alert('ℹ️ Apenas o Gerente Geral (Rhaony) tem permissão para cadastrar novas Ordens de Serviço. Por favor, faça login com a conta de Gerente.');
        return;
      }
      const lista = obterListaCRM();
      const c = lista.find(item => item.id === clienteId);
      if (!c) return;

      // Preenche os campos do formulário de nova O.S.
      document.getElementById('cad-cliente').value = c.nome || '';
      document.getElementById('cad-telefone').value = c.telefone || '';
      document.getElementById('cad-email').value = (c.email && c.email !== '—') ? c.email : '';
      document.getElementById('cad-endereco').value = c.endereco || '';

      // Auto detecção de marca e btu se informado no interesse do cliente
      const ap = (c.aparelhos || '').toLowerCase();
      const marcas = ['Daikin', 'Midea', 'Samsung', 'LG', 'Springer', 'Fujitsu', 'Carrier', 'Hitachi', 'Electrolux', 'Consul'];
      const marcaFound = marcas.find(m => ap.includes(m.toLowerCase()));
      if (marcaFound) {
        document.getElementById('cad-marca').value = marcaFound;
      } else {
        document.getElementById('cad-marca').value = '';
      }

      const btus = ['7.000 BTU', '9.000 BTU', '12.000 BTU', '18.000 BTU', '24.000 BTU', '30.000 BTU', '36.000 BTU', '48.000 BTU', '60.000 BTU'];
      const btuFound = btus.find(b => ap.includes(b.split('.')[0]));
      if (btuFound) {
        document.getElementById('cad-btu').value = btuFound;
      } else {
        document.getElementById('cad-btu').value = '';
      }

      // Tipo de serviço sugerido
      if (c.statusFunil === 'contrato') {
        document.getElementById('cad-tipo-serv').value = 'Manutenção Preventiva';
      } else {
        document.getElementById('cad-tipo-serv').value = 'Instalação de Ar Condicionado';
      }

      // Descrição gerada a partir do histórico CRM
      let descTexto = `Atendimento iniciado a partir do CRM (${c.statusFunil.toUpperCase()}).`;
      if (c.aparelhos) descTexto += ` Interesse: ${c.aparelhos}.`;
      if (c.obs) descTexto += ` Histórico: ${c.obs}`;
      document.getElementById('cad-desc').value = descTexto;

      // Alternar diretamente para a aba de Nova O.S.
      trocarAbaPortal('nova-os');
      setTimeout(() => {
        const campoServ = document.getElementById('cad-tipo-serv');
        if (campoServ) campoServ.focus();
      }, 150);
    }

    /* ============================================================
       GERENCIAMENTO DE LAUDOS, QR CODE E ETIQUETAS DO AR CONDICIONADO
    ============================================================ */

    let laudoAtual = null;

    // Salvar laudo no banco local do navegador
    function salvarLaudoNoBanco(laudo) {
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        db[laudo.numLaudo] = laudo;
        if (laudo.os && laudo.os !== '—') {
          db[laudo.os.toUpperCase()] = laudo;
        }
        localStorage.setItem('klimatek_laudos_db', JSON.stringify(db));
        if (typeof enviarChaveNuvem === 'function') return enviarChaveNuvem('klimatek_laudos_db', db);
      } catch (e) {
        console.error('Erro ao salvar no localStorage:', e);
      }
      return Promise.resolve();
    }

    // Buscar laudo por código
    function buscarLaudoBanco(cod) {
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        const normalizado = cod.trim().toUpperCase();
        return db[normalizado] || null;
      } catch (e) {
        return null;
      }
    }

    let uploadsFotosLaudoEmAndamento = {};

    async function emitirLaudo() {
      // Aguarda qualquer upload de foto em andamento terminar antes de montar o laudo
      const pendentes = Object.values(uploadsFotosLaudoEmAndamento).filter(Boolean);
      if (pendentes.length > 0) {
        const btnTxtWait = document.getElementById('btn-emitir-laudo-texto');
        const txtOriginalWait = btnTxtWait ? btnTxtWait.textContent : '';
        if (btnTxtWait) btnTxtWait.textContent = '⏳ Finalizando envio das fotos...';
        try { await Promise.all(pendentes); } catch (e) {}
        if (btnTxtWait && txtOriginalWait) btnTxtWait.textContent = txtOriginalWait;
      }

      // Validação
      const obrigatorios = {
        'l-cliente':   'Nome do Cliente',
        'l-telefone':  'Telefone',
        'l-endereco':  'Endereço',
        'l-marca':     'Marca do Equipamento',
        'l-tipo-serv': 'Tipo de Serviço',
        'l-data-serv': 'Data do Serviço',
        'l-garantia':  'Período de Garantia',
        'l-desc':      'Descrição dos Serviços',
        'l-tecnico':   'Nome do Técnico',
      };
      for (const [id, label] of Object.entries(obrigatorios)) {
        const el = document.getElementById(id);
        if (!el || !el.value.trim()) {
          alert(`⚠️ Campo obrigatório não preenchido: "${label}"`);
          el && el.focus();
          return;
        }
      }

      // Coleta dos dados
      const D = id => document.getElementById(id)?.value.trim() || '—';
      const dataServStr  = D('l-data-serv');
      const dataServ     = new Date(dataServStr + 'T12:00:00');
      const garantiaDias = parseInt(D('l-garantia'), 10) || 90;
      const dataFim      = new Date(dataServ.getTime() + garantiaDias * 86400000);
      const fmtData      = d => d.toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric' });
      const anoAtual     = new Date().getFullYear();
      const isGerenteLaudo = Boolean(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
      const numLaudo     = laudoEmRevisaoCentralNum || `PMOC-${anoAtual}-${String(Date.now()).slice(-6)}`;
      const emissao      = new Date().toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' });
      const dataFimISO   = `${dataFim.getFullYear()}-${String(dataFim.getMonth() + 1).padStart(2, '0')}-${String(dataFim.getDate()).padStart(2, '0')}`;
      const elTelReal    = document.getElementById('l-telefone');
      const elCpfReal    = document.getElementById('l-cpf');
      const elEmailReal  = document.getElementById('l-email');
      const telFinalLaudo   = (!isGerenteLaudo && elTelReal?.dataset?.realTel) ? elTelReal.dataset.realTel : D('l-telefone');
      const cpfFinalLaudo   = (!isGerenteLaudo && elCpfReal?.dataset?.realVal) ? elCpfReal.dataset.realVal : D('l-cpf');
      const emailFinalLaudo = (!isGerenteLaudo && elEmailReal?.dataset?.realVal) ? elEmailReal.dataset.realVal : D('l-email');
      const agoraBRLaudo = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      const ehLaudoVinculadoOS = Boolean(laudoOSVinculadaAtual || document.getElementById('tab-content-laudo')?.classList.contains('modo-os-vinculada'));

      laudoAtual = {
        numLaudo:   numLaudo,
        emissao:    emissao,
        cliente:    D('l-cliente'),
        cpf:        cpfFinalLaudo,
        telefone:   telFinalLaudo,
        email:      emailFinalLaudo,
        endereco:   D('l-endereco'),
        marca:      D('l-marca'),
        modelo:     D('l-modelo'),
        btu:        D('l-btu'),
        tipoEq:     D('l-tipo-eq'),
        nsEvap:     D('l-ns-evap'),
        nsCond:     D('l-ns-cond'),
        tipoServ:   D('l-tipo-serv'),
        dataServ:   dataServStr,
        dataServStr:dataServStr,
        dataServFmt:fmtData(dataServ),
        garantiaDias:garantiaDias,
        dataFimISO: dataFimISO,
        dataFimFmt: fmtData(dataFim),
        dataFimTime:dataFim.getTime(),
        os:         D('l-os'),
        desc:       D('l-desc'),
        obs:        D('l-obs'),
        pmocAmbiente:      D('l-pmoc-ambiente'),
        pmocArea:          D('l-pmoc-area'),
        pmocOcupantes:     D('l-pmoc-ocupantes'),
        pmocPeriodicidade: D('l-pmoc-periodicidade'),
        pmocProxData:      document.getElementById('l-pmoc-prox')?.value || '',
        pmocArt:           D('l-pmoc-art'),
        pmocTempIns:       D('l-pmoc-temp-ins'),
        pmocTempRet:       D('l-pmoc-temp-ret'),
        pmocCorrente:      D('l-pmoc-corrente'),
        pmocPressao:       D('l-pmoc-pressao'),
        tecnico:    D('l-tecnico'),
        crea:       D('l-crea'),
        telTec:     D('l-tel-tec'),
        checklist:  Array.from(document.querySelectorAll('.laudo-chk:checked')).map(c => c.value),
        fotos:      [fotosLaudoTemp[1], fotosLaudoTemp[2], fotosLaudoTemp[3], fotosLaudoTemp[4]].filter(Boolean),
        assinaturaCliente: ehLaudoVinculadoOS ? '' : obterDataUrlAssinatura(),
        senhaAcesso: gerarSenhaLaudo4Digitos(),
        acessoPublico: false,
        statusRevisao: isGerenteLaudo ? 'aprovado_enviado' : 'pendente_central',
        enviadoPorTecnico: isGerenteLaudo ? '' : (tecnicoLogado ? tecnicoLogado.nome : D('l-tecnico')),
        enviadoParaCentralEm: isGerenteLaudo ? '' : agoraBRLaudo,
        status:     isGerenteLaudo ? 'finalizado' : 'pendente_central'
      };

      // Salvar no banco local (e sincronizar na nuvem) com checklist, fotos e assinatura
      const promLaudoDb = salvarLaudoNoBanco(laudoAtual);

      // Vincula status do laudo na O.S. correspondente (para notificar a Gerência / registrar aprovação)
      const osIdVincBruto = laudoOSVinculadaAtual || (laudoAtual.os && laudoAtual.os !== '—' ? laudoAtual.os : '');
      const osIdVincNorm = String(osIdVincBruto || '').replace(/^#/, '').trim().toUpperCase();
      let osIdVinc = osIdVincBruto;
      let promOsDb = Promise.resolve();
      if (osIdVincNorm) {
        const listaOSVinc = obterListaOS();
        const osAlvoVinc = listaOSVinc.find(o => o && String(o.id || '').replace(/^#/, '').trim().toUpperCase() === osIdVincNorm);
        if (osAlvoVinc) {
          osIdVinc = osAlvoVinc.id;
          osAlvoVinc.laudoNum = numLaudo;
          if (!isGerenteLaudo) {
            osAlvoVinc.laudoStatusCentral = 'pendente';
            osAlvoVinc.laudoEnviadoPor = tecnicoLogado ? tecnicoLogado.nome : D('l-tecnico');
            osAlvoVinc.laudoEnviadoEm = agoraBRLaudo;
          } else {
            osAlvoVinc.laudoStatusCentral = 'aprovado';
            osAlvoVinc.laudoAprovadoEm = agoraBRLaudo;
          }
          if (Array.isArray(laudoAtual.fotos) && laudoAtual.fotos.length > 0) {
            osAlvoVinc.laudoFotos = laudoAtual.fotos.slice(0, 4);
          }
          localStorage.setItem('klimatek_os_db', JSON.stringify(listaOSVinc));
          if (typeof enviarChaveNuvem === 'function') {
            promOsDb = enviarChaveNuvem('klimatek_os_db', listaOSVinc);
          }
        }
      }

      // Fluxo exclusivo do TÉCNICO: aguarda salvar O.S., banco de laudos e laudo público (com fotos!) antes de avisar
      if (!isGerenteLaudo) {
        try {
          await Promise.all([
            promLaudoDb,
            promOsDb,
            publicarLaudoPublicoNuvem(laudoAtual)
          ]);
        } catch (e) {
          console.warn('Aviso ao sincronizar envio do laudo:', e);
        }
        laudoOSVinculadaAtual = '';
        laudoEmRevisaoCentralNum = '';
        if (typeof registrarAuditoria === 'function') {
          registrarAuditoria('LAUDO_ENVIADO_CENTRAL', `Laudo ${numLaudo} da O.S. ${osIdVinc} enviado à Central por ${tecnicoLogado?.nome || 'Técnico'} (${(laudoAtual.fotos || []).length} foto(s))`);
        }
        trocarAbaPortal('os');
        alert(`✅ Laudo ${numLaudo} enviado para a O.S. da Gerência (${(laudoAtual.fotos || []).length} foto(s) anexada(s))!\n\nA Gerência já recebeu a notificação na O.S. ${osIdVinc} para revisar e encaminhar ao cliente.`);
        return;
      }

      laudoEmRevisaoCentralNum = '';

      // Gerar payload leve para a URL do QR Code (sem base64 pesado p/ manter o QR nítido e rápido de ler)
      let payload = '';
      try {
        const { fotos, assinaturaCliente, ...laudoLeve } = laudoAtual;
        payload = btoa(encodeURIComponent(JSON.stringify(laudoLeve)));
      } catch (err) {
        payload = '';
      }

      const isLocalLaudo = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const urlBase = isLocalLaudo ? 'https://www.grupoamplix.com.br/' : (window.location.origin + window.location.pathname);
      const urlConsulta = `${urlBase}?laudo=${encodeURIComponent(numLaudo)}`;
      laudoAtual.urlConsulta = urlConsulta;

      // Publica o laudo completo (com fotos antes/depois) na nuvem para abrir pelo link curto e QR Code
      publicarLaudoPublicoNuvem(laudoAtual);

      // Gerar URL do QR Code (link curto = QR nítido, nunca dá erro de tamanho!)
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=8&data=${encodeURIComponent(urlConsulta)}`;
      laudoAtual.qrUrl = qrUrl;

      // Atualizar modal de sucesso
      document.getElementById('res-num-laudo').textContent = numLaudo;
      document.getElementById('res-cliente-eq').textContent = `${laudoAtual.cliente} • ${laudoAtual.marca} ${laudoAtual.btu !== '—' ? laudoAtual.btu : ''}`;
      document.getElementById('res-qr-img').src = qrUrl;
      const linkEl = document.getElementById('res-laudo-link');
      if (linkEl) {
        linkEl.href = urlConsulta;
        linkEl.textContent = urlConsulta;
      }
      const pinValEl = document.getElementById('res-laudo-pin-val');
      if (pinValEl) pinValEl.textContent = laudoAtual.senhaAcesso || '----';
      inicializarEnvioLaudoModal();

      // Fechar modal do formulário e abrir o de sucesso com QR Code
      fecharModal('modal-portal');
      setTimeout(() => abrirModal('modal-sucesso-laudo'), 150);
    }

    function gerarSenhaLaudo4Digitos() {
      return String(Math.floor(1000 + Math.random() * 9000));
    }

    let laudoPendenteDesbloqueio = null;
    let laudoAbertoModoPublicoLGPD = false;

    function abrirLaudoComVerificacaoPrivacidade(laudo) {
      if (!laudo) return;
      const temEquipeLogada = !!(typeof tecnicoLogado !== 'undefined' && tecnicoLogado);
      const temClienteLogado = !!(typeof clientePortalLogado !== 'undefined' && clientePortalLogado);
      const estaBloqueado = laudo.acessoPublico === false && !!laudo.senhaAcesso;
      if (!estaBloqueado || temEquipeLogada || temClienteLogado) {
        // Se aberto publicamente (desbloqueado sem login de equipe nem portal do cliente), oculta dados pessoais (LGPD)
        laudoAbertoModoPublicoLGPD = (!temEquipeLogada && !temClienteLogado && laudo.acessoPublico === true);
        renderizarCertificadoDigital(laudo);
        return;
      }
      laudoPendenteDesbloqueio = laudo;
      laudoAbertoModoPublicoLGPD = false;
      const sub = document.getElementById('cadeado-laudo-sub');
      if (sub) {
        sub.textContent = `Para sua segurança, o laudo ${laudo.numLaudo || ''} está bloqueado para terceiros. Digite a senha de 4 dígitos enviada pela AMPLIX no seu WhatsApp ou E-mail:`;
      }
      const pinInp = document.getElementById('cadeado-laudo-pin');
      const errEl  = document.getElementById('cadeado-laudo-erro');
      const swEl   = document.getElementById('cadeado-switch-publico');
      const swSt   = document.getElementById('cadeado-switch-status');
      if (pinInp) pinInp.value = '';
      if (errEl) errEl.style.display = 'none';
      if (swEl) swEl.checked = laudo.acessoPublico === true;
      if (swSt) {
        swSt.textContent = laudo.acessoPublico === true ? '🔓 Desbloqueado (público sem dados pessoais)' : '🔒 Bloqueado (exige senha)';
        swSt.style.color = laudo.acessoPublico === true ? '#15803d' : '#b45309';
      }
      abrirModal('modal-cadeado-laudo');
      setTimeout(() => { if (pinInp) pinInp.focus(); }, 180);
    }

    async function alternarSwitchCadeadoModal(chkEl) {
      if (!laudoPendenteDesbloqueio || !chkEl) return;
      const digitada = (document.getElementById('cadeado-laudo-pin')?.value || '').trim();
      const correta  = String(laudoPendenteDesbloqueio.senhaAcesso || '').trim();
      const errEl    = document.getElementById('cadeado-laudo-erro');
      const swSt     = document.getElementById('cadeado-switch-status');
      if (digitada !== correta) {
        chkEl.checked = !chkEl.checked;
        if (errEl) {
          errEl.textContent = '🔒 Digite a senha de 4 dígitos acima antes de ligar ou desligar o desbloqueio.';
          errEl.style.display = 'block';
        }
        document.getElementById('cadeado-laudo-pin')?.focus();
        return;
      }
      if (errEl) errEl.style.display = 'none';
      const liberar = !!chkEl.checked;
      laudoPendenteDesbloqueio.acessoPublico = liberar;
      if (swSt) {
        swSt.textContent = '⏳ Salvando...';
        swSt.style.color = '#0369a1';
      }
      salvarLaudoNoBanco(laudoPendenteDesbloqueio);
      await publicarLaudoPublicoNuvem(laudoPendenteDesbloqueio);
      if (swSt) {
        swSt.textContent = liberar ? '🔓 Desbloqueado (público sem dados pessoais)' : '🔒 Bloqueado (exige senha)';
        swSt.style.color = liberar ? '#15803d' : '#b45309';
      }
    }

    function desbloquearLaudoComSenha(e) {
      if (e) e.preventDefault();
      if (!laudoPendenteDesbloqueio) return;
      const digitada = (document.getElementById('cadeado-laudo-pin')?.value || '').trim();
      const correta  = String(laudoPendenteDesbloqueio.senhaAcesso || '').trim();
      const errEl    = document.getElementById('cadeado-laudo-erro');
      if (digitada !== correta) {
        if (errEl) {
          errEl.textContent = '❌ Senha incorreta. Verifique a senha de 4 dígitos enviada no seu WhatsApp ou E-mail.';
          errEl.style.display = 'block';
        }
        return;
      }
      if (errEl) errEl.style.display = 'none';
      const alvo = laudoPendenteDesbloqueio;
      laudoPendenteDesbloqueio = null;
      laudoAbertoModoPublicoLGPD = false;
      fecharModal('modal-cadeado-laudo');
      renderizarCertificadoDigital(alvo);
    }

    function renderizarBarraPrivacidadeLaudo(laudo) {
      const box = document.getElementById('view-privacidade-bar');
      if (!box) return;
      if (!laudo || !laudo.senhaAcesso) {
        box.innerHTML = '';
        return;
      }
      if (laudoAbertoModoPublicoLGPD) {
        box.innerHTML = `
          <div style="padding:11px 13px;border-radius:11px;background:#f0f9ff;border:1.5px solid #38bdf8;text-align:left;">
            <div style="font-size:0.79rem;color:#0369a1;font-weight:800;margin-bottom:4px;">
              🛡️ Visualização Pública (Sem Informações Pessoais — LGPD)
            </div>
            <div style="font-size:0.74rem;color:#334155;line-height:1.45;">
              Este laudo está desbloqueado para visualização pública pelo link ou QR Code, <strong>sem as informações pessoais do cliente</strong>. Para ter acesso às informações pessoais, entre no site <strong>www.grupoamplix.com.br</strong> e acesse o <strong>Portal do Cliente</strong>.
            </div>
            <button type="button" class="btn-emitir" style="margin-top:8px;padding:6px 12px;font-size:0.74rem;" onclick="fecharModal('modal-ver-laudo'); abrirConsultaGarantia();">
              🔐 Acessar Portal do Cliente
            </button>
          </div>
        `;
        return;
      }
      const liberado = laudo.acessoPublico === true;
      box.innerHTML = `
        <div class="laudo-toggle-card" style="background:${liberado ? '#f0fdf4' : '#fffbeb'};border-color:${liberado ? '#86efac' : '#fcd34d'};text-align:left;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div>
              <div style="font-size:0.8rem;font-weight:800;color:${liberado ? '#15803d' : '#92400e'};">
                ${liberado ? '🔓 Laudo Desbloqueado (Link / QR Code)' : `🔒 Laudo Bloqueado (Senha ${escHtml(laudo.senhaAcesso)})`}
              </div>
              <div style="font-size:0.72rem;color:#475569;line-height:1.4;margin-top:3px;">
                Se o laudo estiver desbloqueado, qualquer pessoa pode ver o laudo pelo link ou QR Code, <strong>mas sem as informações pessoais do cliente</strong>. Para ter acesso às informações pessoais, entre no site <strong>www.grupoamplix.com.br</strong> e acesse o <strong>Portal do Cliente</strong>.
              </div>
            </div>
            <label class="kt-switch" title="Ligar/Desligar acesso público sem senha">
              <input type="checkbox" ${liberado ? 'checked' : ''} onchange="alternarPrivacidadeLaudoCliente(this.checked, this)" />
              <span class="kt-switch-slider"></span>
            </label>
          </div>
        </div>
      `;
    }

    async function alternarPrivacidadeLaudoCliente(liberar, el) {
      if (!laudoAtual) return;
      if (el) el.disabled = true;
      laudoAtual.acessoPublico = !!liberar;
      salvarLaudoNoBanco(laudoAtual);
      await publicarLaudoPublicoNuvem(laudoAtual);
      renderizarBarraPrivacidadeLaudo(laudoAtual);
    }

    function inicializarEnvioLaudoModal() {
      if (!laudoAtual) return;
      const cliCRM = obterListaCRM().find(c => c.nome && laudoAtual.cliente && c.nome.trim().toLowerCase() === laudoAtual.cliente.trim().toLowerCase());
      const emailInit = (laudoAtual.email && laudoAtual.email !== '—' ? laudoAtual.email : '') || (cliCRM && cliCRM.email) || '';
      const emInp = document.getElementById('res-laudo-email-inp');
      if (emInp) emInp.value = emailInit;
      const chkWa = document.getElementById('res-laudo-chk-wa');
      const chkEm = document.getElementById('res-laudo-chk-email');
      if (chkWa) chkWa.checked = true;
      if (chkEm) chkEm.checked = true;
      atualizarBotoesEnvioLaudoModal();
    }

    function atualizarBotoesEnvioLaudoModal() {
      if (!laudoAtual) return;
      const L = laudoAtual;
      const usarWa    = !!document.getElementById('res-laudo-chk-wa')?.checked;
      const usarEmail = !!document.getElementById('res-laudo-chk-email')?.checked;
      const emailVal  = (document.getElementById('res-laudo-email-inp')?.value || '').trim();
      const emailBox  = document.getElementById('res-laudo-email-box');
      if (emailBox) emailBox.style.display = usarEmail ? 'block' : 'none';

      const pinStr = L.senhaAcesso || '';
      const blocoPrivacidade = pinStr
        ? `\n*🔒 PRIVACIDADE E SEGURANÇA:*\n` +
          `O acesso direto via link ou QR Code da máquina está *protegido contra terceiros*.\n` +
          `• Sua senha exclusiva deste laudo: *${pinStr}*\n` +
          `• Caso deseje liberar o acesso sem senha no futuro, basta abrir o link acima, informar *${pinStr}* e clicar em *"Liberar Acesso"*.\n`
        : '';

      const cabMsg = (typeof obterCabecalhoUnidadePDF === 'function') ? obterCabecalhoUnidadePDF() : null;
      const nomeUnidadeMsg = (cabMsg && cabMsg.nome) ? cabMsg.nome : 'AMPLIX Climatização';
      const wppUnidadeMsg  = (cabMsg && cabMsg.whatsapp) ? cabMsg.whatsapp : AMPLIX_WA_FORMATADO;
      const emailPortalQ   = (emailVal || (L.email && L.email !== '—' ? L.email : '')) ? `&email=${encodeURIComponent(emailVal || L.email)}` : '';
      const urlPortalCliente = `https://www.grupoamplix.com.br/?portal_cliente=1${emailPortalQ}`;

      const msgTexto =
        `Olá *${L.cliente}*!\n\n` +
        `Aqui é a *${nomeUnidadeMsg}*.\n\n` +
        `Seu serviço de *${L.tipoServ || 'Climatização'}* no equipamento *${L.marca || 'Ar-Condicionado'}* foi concluído com sucesso pelo técnico *${L.tecnico || 'AMPLIX'}*!\n\n` +
        `*📋 Laudo Técnico & Termo de Garantia:*\n` +
        `• Código do Laudo: *${L.numLaudo}*\n` +
        `• Garantia válida até: *${L.dataFimFmt || 'Conforme laudo'}* (${L.garantiaDias || 90} dias)\n\n` +
        `*📄 1. Baixar / Abrir este Laudo Diretamente (PDF + Fotos Antes x Depois):*\n` +
        `${L.urlConsulta}\n` +
        `${blocoPrivacidade}\n` +
        `*🛡️ 2. Ver este e TODOS os seus Laudos no Portal do Cliente:*\n` +
        `Você também pode acompanhar este atendimento pelo *Portal do Cliente AMPLIX*. *Todos os seus laudos técnicos, fotos, certificados PMOC, histórico de manutenções e garantias* ficam salvos e organizados automaticamente por lá para consultar ou baixar quando precisar:\n` +
        `${urlPortalCliente}\n\n` +
        `Qualquer dúvida, estamos à disposição!\n` +
        `Atenciosamente,\n*${nomeUnidadeMsg}*\nCanal Oficial: ${wppUnidadeMsg} • https://www.grupoamplix.com.br`;

      const assunto = `Laudo Técnico & Garantia AMPLIX (${L.numLaudo}) — ${L.cliente}`;
      const waUrl = montarUrlWhatsAppPadrao(L.telefone, msgTexto);
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailVal)}&su=${encodeURIComponent(assunto)}&body=${encodeURIComponent(msgTexto)}`;
      const mailtoUrl = `mailto:${encodeURIComponent(emailVal)}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(msgTexto)}`;

      const isGer = usuarioPodeEnviarWhatsAppCliente();
      let html = '';
      if (!usarWa && !usarEmail) {
        html = `<div style="padding:8px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:0.76rem;font-weight:700;text-align:center;">Marque WhatsApp, E-mail ou ambos acima para liberar o envio.</div>`;
      } else {
        if (usarWa) {
          html += `
            <a href="${waUrl}" target="_blank" rel="noopener" class="btn-action-qr btn-action-wa" style="width:100%;text-decoration:none;justify-content:center;padding:11px;font-size:0.86rem;">
              💬 ${isGer ? `Enviar Laudo no WhatsApp de ${escHtml(L.cliente)}` : `Enviar Laudo p/ Central AMPLIX (${AMPLIX_WA_FORMATADO})`}
            </a>
          `;
        }
        if (usarEmail) {
          html += `
            <a href="${gmailUrl}" target="_blank" rel="noopener" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#0284c7,#2563eb);text-decoration:none;padding:10px;font-size:0.84rem;">
              ✉️ Enviar Laudo via Gmail${emailVal ? ` para ${escHtml(emailVal)}` : ''}
            </a>
            <a href="${mailtoUrl}" class="crm-action-btn" style="display:flex;justify-content:center;width:100%;padding:8px;text-decoration:none;font-weight:700;font-size:0.78rem;">
              📧 Abrir App de E-mail do Dispositivo (Outlook / Mail)
            </a>
          `;
        }
      }

      const acoes = document.getElementById('res-laudo-envio-acoes');
      if (acoes) acoes.innerHTML = html;
    }

    async function publicarLaudoPublicoNuvem(laudo) {
      if (!laudo || !laudo.numLaudo) return false;
      const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
      if (!cfg) return false;
      const chaveId = String(laudo.numLaudo).replace(/[^a-zA-Z0-9_-]/g, '_');
      try {
        const headersPub = (typeof obterHeadersNuvem === 'function') ? obterHeadersNuvem(true) : { 'Content-Type': 'application/json' };
        const res = await fetch(montarUrlEndpointNuvem(cfg, `laudos_publicos/${chaveId}`), {
          method: 'PUT',
          headers: headersPub,
          body: JSON.stringify(laudo)
        });
        return res.ok;
      } catch (e) {
        return false;
      }
    }

    async function buscarLaudoPublicoNuvem(numLaudo) {
      if (!numLaudo) return null;
      const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
      if (!cfg) return null;
      const chaveId = String(numLaudo).replace(/[^a-zA-Z0-9_-]/g, '_');
      try {
        const res = await fetch(montarUrlEndpointNuvem(cfg, `laudos_publicos/${chaveId}`));
        if (res.ok) {
          const data = await res.json();
          if (data && (data.numLaudo || data.id)) return data;
        }
      } catch (e) {}
      try {
        const resAll = await fetch(montarUrlEndpointNuvem(cfg, 'klimatek_laudos_db'));
        if (resAll.ok) {
          const db = await resAll.json();
          if (db && db[numLaudo]) return db[numLaudo];
        }
      } catch (e) {}
      return null;
    }

    function copiarLinkLaudoAtual(btnEl) {
      const url = (laudoAtual && laudoAtual.urlConsulta) || document.getElementById('res-laudo-link')?.href || '';
      if (!url) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Link Copiado!';
        setTimeout(() => { btnEl.textContent = orig; }, 2000);
      }
    }

    /* ============================================================
       CHECKLIST, FOTOS COMPRIMIDAS & ASSINATURA DIGITAL (CANVAS)
    ============================================================ */
    let fotosLaudoTemp = { 1: '', 2: '', 3: '', 4: '' };
    let sigCanvasPronto = false;
    let sigDesenhando = false;
    let sigTemTraco = false;

    function atualizarProxDataPMOC() {
      const per = document.getElementById('l-pmoc-periodicidade')?.value || '';
      const proxEl = document.getElementById('l-pmoc-prox');
      if (!proxEl) return;
      const base = document.getElementById('l-data-serv')?.value || obterHojeISO();
      const m = per.match(/(\d+)\s*dias/);
      proxEl.value = m ? somarDiasISO(base, Number(m[1])) : '';
    }

    function marcarTodosChecklist(marcar) {
      document.querySelectorAll('.laudo-chk').forEach(chk => { chk.checked = !!marcar; });
    }

    function obterConfigServidorFotos() {
      try {
        const cfg = JSON.parse(localStorage.getItem('klimatek_vps_fotos_cfg') || 'null');
        return (cfg && cfg.url) ? cfg : null;
      } catch (e) { return null; }
    }

    function atualizarStatusServidorFotos() {
      const cfg = obterConfigServidorFotos();
      const badge = document.getElementById('vps-fotos-status-badge');
      const uEl = document.getElementById('vps-fotos-url');
      const kEl = document.getElementById('vps-fotos-key');
      if (cfg) {
        if (uEl && !uEl.value) uEl.value = cfg.url;
        if (kEl && !kEl.value && cfg.key) kEl.value = cfg.key;
        if (badge) {
          badge.style.background = '#dcfce7';
          badge.style.color = '#15803d';
          badge.textContent = '🟢 VPS de Fotos Ativo';
        }
      } else if (badge) {
        badge.style.background = '#f1f5f9';
        badge.style.color = '#475569';
        badge.textContent = '💾 Modo Compacto (Base64)';
      }
    }

    async function salvarServidorFotosVPS() {
      const rawUrl = (document.getElementById('vps-fotos-url')?.value || '').trim().replace(/\/+$/, '');
      const key = (document.getElementById('vps-fotos-key')?.value || '').trim();
      if (!rawUrl || !/^https:\/\//i.test(rawUrl)) {
        alert('Informe uma URL HTTPS válida do seu servidor de fotos (ex.: https://fotos.seudominio.com.br).');
        return;
      }
      try {
        const res = await fetch(`${rawUrl}/health`, { method: 'GET' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (!data || !data.ok) throw new Error('Resposta inválida do servidor');
        localStorage.setItem('klimatek_vps_fotos_cfg', JSON.stringify({ url: rawUrl, key }));
        atualizarStatusServidorFotos();
        if (typeof registrarAuditoria === 'function') registrarAuditoria('VPS_FOTOS_CONECTADO', rawUrl);
        alert(`✅ Servidor de Fotos VPS conectado!\n\n📸 Fotos já armazenadas no VPS: ${data.fotosArmazenadas || 0}\nTodas as próximas fotos dos laudos PMOC serão salvas em alta qualidade direto no seu VPS!`);
      } catch (err) {
        alert(`❌ Não foi possível conectar em ${rawUrl}/health.\n\nVerifique se o serviço klimatek-fotos está rodando no VPS com HTTPS ativo.\nDetalhe: ${err.message}`);
      }
    }

    function desconectarServidorFotosVPS() {
      if (!confirm('Desconectar o Servidor de Fotos VPS? As fotos voltarão a ser salvas em modo compacto Base64.')) return;
      localStorage.removeItem('klimatek_vps_fotos_cfg');
      const uEl = document.getElementById('vps-fotos-url');
      const kEl = document.getElementById('vps-fotos-key');
      if (uEl) uEl.value = '';
      if (kEl) kEl.value = '';
      atualizarStatusServidorFotos();
    }

    async function enviarFotoParaVPSSeAtivo(dataUrl, slot) {
      const osRef = document.getElementById('l-os')?.value || ('slot' + slot);
      // 1. Envia automaticamente para os 100 GB NVMe da VPS Hostinger (proxy seguro /api/vps/upload-foto)
      try {
        const resProxy = await fetch('/api/vps/upload-foto', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl, laudo: osRef })
        });
        if (resProxy.ok) {
          const jsonP = await resProxy.json();
          if (jsonP && jsonP.ok && jsonP.url) return jsonP.url;
        }
      } catch (e) {}

      // 2. Fallback: configuração manual de VPS se existir
      const cfg = obterConfigServidorFotos();
      if (!cfg || !cfg.url) return dataUrl;
      try {
        const res = await fetch(`${cfg.url}/api/upload-foto`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Amplix-Key': cfg.key || ''
          },
          body: JSON.stringify({ dataUrl, laudo: osRef })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        if (json && json.ok && json.url) return json.url;
      } catch (err) {
        console.warn('Upload VPS indisponível, usando fallback compacto:', err);
      }
      return dataUrl;
    }

    function carregarFotoLaudo(slot, inputEl) {
      const file = inputEl.files?.[0];
      if (!file) return;
      const temVPS = true;
      const reader = new FileReader();
      reader.onload = function(ev) {
        const img = new Image();
        img.onload = async function() {
          // Alta qualidade (1080px) quando VPS 100GB está ativo; compacto (640px) no modo Base64
          const maxW = temVPS ? 1080 : 640;
          const qual = temVPS ? 0.82 : 0.72;
          const scale = img.width > maxW ? (maxW / img.width) : 1;
          const cv = document.createElement('canvas');
          cv.width  = Math.round(img.width * scale);
          cv.height = Math.round(img.height * scale);
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
          const dataUrl = cv.toDataURL('image/jpeg', qual);

          const prev = document.getElementById('preview-foto-laudo-' + slot);
          const btnRem = document.getElementById('btn-rem-foto-' + slot);
          if (prev) { prev.src = dataUrl; prev.classList.add('show'); }
          if (btnRem) btnRem.style.display = 'inline-flex';

          // Salva imediatamente no slot (evita foto perdida se clicar em Enviar antes do upload terminar)
          fotosLaudoTemp[slot] = dataUrl;

          // Envia para o VPS de 100 GB e substitui pelo link HTTPS leve assim que concluir
          const promUpload = enviarFotoParaVPSSeAtivo(dataUrl, slot)
            .then(urlFinal => {
              if (fotosLaudoTemp[slot]) fotosLaudoTemp[slot] = urlFinal;
              return urlFinal;
            })
            .catch(() => dataUrl)
            .finally(() => { delete uploadsFotosLaudoEmAndamento[slot]; });
          uploadsFotosLaudoEmAndamento[slot] = promUpload;
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }

    function removerFotoLaudo(slot) {
      fotosLaudoTemp[slot] = '';
      const prev = document.getElementById('preview-foto-laudo-' + slot);
      const btnRem = document.getElementById('btn-rem-foto-' + slot);
      const inp = document.getElementById('input-foto-laudo-' + slot);
      if (prev) { prev.src = ''; prev.classList.remove('show'); }
      if (btnRem) btnRem.style.display = 'none';
      if (inp) inp.value = '';
    }

    function inicializarCanvasAssinatura() {
      const cv = document.getElementById('canvas-assinatura-cliente');
      if (!cv) return;
      const rect = cv.getBoundingClientRect();
      if (rect.width > 0 && (cv.width !== Math.round(rect.width) || cv.height !== Math.round(rect.height))) {
        const backup = sigTemTraco ? cv.toDataURL('image/png') : null;
        cv.width  = Math.round(rect.width);
        cv.height = Math.round(rect.height);
        if (backup) {
          const im = new Image();
          im.onload = () => cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          im.src = backup;
        }
      }
      if (sigCanvasPronto) return;
      sigCanvasPronto = true;

      const ctx = cv.getContext('2d');
      const getPos = (e) => {
        const r = cv.getBoundingClientRect();
        const pt = e.touches ? e.touches[0] : e;
        return { x: pt.clientX - r.left, y: pt.clientY - r.top };
      };

      const startDraw = (e) => {
        e.preventDefault();
        sigDesenhando = true;
        sigTemTraco = true;
        const p = getPos(e);
        ctx.strokeStyle = '#0b1324';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        const st = document.getElementById('sig-status-label');
        if (st) { st.textContent = '✅ Assinatura digital capturada!'; st.style.color = '#15803d'; st.style.fontWeight = '700'; }
      };

      const moveDraw = (e) => {
        if (!sigDesenhando) return;
        e.preventDefault();
        const p = getPos(e);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };

      const endDraw = () => { sigDesenhando = false; };

      cv.addEventListener('mousedown', startDraw);
      cv.addEventListener('mousemove', moveDraw);
      window.addEventListener('mouseup', endDraw);
      cv.addEventListener('touchstart', startDraw, { passive: false });
      cv.addEventListener('touchmove', moveDraw, { passive: false });
      window.addEventListener('touchend', endDraw);
      window.addEventListener('resize', () => {
        if (document.getElementById('tab-content-laudo')?.classList.contains('active')) {
          inicializarCanvasAssinatura();
        }
      });
    }

    function limparAssinaturaCliente() {
      const cv = document.getElementById('canvas-assinatura-cliente');
      if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
      sigTemTraco = false;
      const st = document.getElementById('sig-status-label');
      if (st) { st.textContent = '✍️ Peça para o cliente assinar com o dedo ou mouse no quadro acima'; st.style.color = '#64748b'; st.style.fontWeight = '400'; }
    }

    function obterDataUrlAssinatura() {
      if (!sigTemTraco) return '';
      const cv = document.getElementById('canvas-assinatura-cliente');
      if (!cv) return '';
      try { return cv.toDataURL('image/png'); } catch (e) { return ''; }
    }

    function novoLaudo() {
      fecharModal('modal-sucesso-laudo');
      limparFormLaudo();
      setTimeout(() => abrirModal('modal-portal'), 150);
    }

    /* ============================================================
       IMPRESSÃO DA ETIQUETA ADESIVA PARA O AR CONDICIONADO
    ============================================================ */
    function imprimirEtiquetaAtual() {
      if (!laudoAtual) return;
      const L = laudoAtual;
      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;
      const faviconAbsUrl = new URL('imgamplix/favicon-amplix-192.png', window.location.href).href;

      const etiquetaHTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Etiqueta Adesiva — ${L.numLaudo}</title>
<link rel="icon" type="image/svg+xml" href="${faviconAbsUrl}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&family=Orbitron:wght@700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{
    font-family:'Inter',sans-serif;
    background:#e2e8f0;
    display:flex;
    align-items:center;
    justify-content:center;
    min-height:100vh;
    padding:20px;
  }
  /* Cartão/Adesivo de ar condicionado (~95mm x 60mm proporção) */
  .sticker{
    width:370px;
    height:235px;
    background:linear-gradient(160deg,#ffffff 0%,#eef7ff 100%);
    color:#0f172a;
    border-radius:12px;
    padding:14px 16px;
    position:relative;
    box-shadow:0 12px 30px rgba(15,23,42,0.15);
    border:2px solid #0284c7;
    display:flex;
    flex-direction:column;
    justify-content:space-between;
    overflow:hidden;
  }
  .sticker::before{
    content:'';
    position:absolute;
    top:0;right:0;width:90px;height:90px;
    background:radial-gradient(circle, rgba(0,212,255,0.25) 0%, transparent 70%);
    pointer-events:none;
  }
  .st-header{
    display:flex;
    align-items:center;
    justify-content:space-between;
    border-bottom:1.5px solid rgba(0,212,255,0.3);
    padding-bottom:8px;
  }
  .st-brand{
    font-family:'Orbitron',sans-serif;
    font-size:16px;
    font-weight:900;
    letter-spacing:0.06em;
  }
  .st-brand span{color:#0284c7;}
  .st-badge{
    background:#0284c7;
    color:#ffffff;
    font-family:'Orbitron',sans-serif;
    font-size:8px;
    font-weight:900;
    padding:3px 7px;
    border-radius:4px;
    letter-spacing:0.06em;
    text-transform:uppercase;
  }
  .st-body{
    display:flex;
    align-items:center;
    gap:12px;
    margin:6px 0;
  }
  .st-qr-wrap{
    background:#fff;
    padding:5px;
    border-radius:8px;
    flex-shrink:0;
    box-shadow:0 0 10px rgba(0,212,255,0.4);
  }
  .st-qr-wrap img{
    display:block;
    width:84px;
    height:84px;
  }
  .st-details{
    flex:1;
    display:flex;
    flex-direction:column;
    gap:3px;
  }
  .st-scan-call{
    font-size:8px;
    font-weight:700;
    color:#0284c7;
    text-transform:uppercase;
    letter-spacing:0.06em;
    margin-bottom:2px;
  }
  .st-row{
    font-size:9.5px;
    color:#475569;
    line-height:1.25;
  }
  .st-row strong{
    color:#0f172a;
  }
  .st-validade{
    background:rgba(34,197,94,0.18);
    border:1px solid #22c55e;
    color:#15803d;
    font-size:9px;
    font-weight:800;
    padding:3px 6px;
    border-radius:4px;
    display:inline-block;
    margin-top:2px;
    text-transform:uppercase;
  }
  .st-footer{
    border-top:1px solid #e2e8f0;
    padding-top:6px;
    display:flex;
    align-items:center;
    justify-content:space-between;
    font-size:8.5px;
    color:#64748b;
  }
  .st-footer strong{color:#0284c7;}

  @media print{
    body{
      background:#fff;
      padding:0;
      min-height:auto;
    }
    .sticker{
      box-shadow:none;
      -webkit-print-color-adjust:exact;
      print-color-adjust:exact;
      margin:0;
    }
  }
</style>
</head>
<body>
  <div class="sticker">
    <div class="st-header">
      <div class="st-brand" style="display:flex;align-items:center;gap:6px;"><img src="${logoAbsUrl}" alt="AMPLIX" style="height:26px;width:auto;display:block;" /></div>
      <div class="st-badge">SELO DE GARANTIA</div>
    </div>
    <div class="st-body">
      <div class="st-qr-wrap">
        <img src="${L.qrUrl}" alt="QR Code" />
      </div>
      <div class="st-details">
        <div class="st-scan-call">📱 Aponte a câmera p/ ver laudo</div>
        <div class="st-row"><strong>Eq.:</strong> ${L.marca} ${L.btu !== '—' ? L.btu : ''} ${L.modelo !== '—' ? '('+L.modelo+')' : ''}</div>
        <div class="st-row"><strong>Serviço:</strong> ${L.tipoServ}</div>
        <div class="st-row"><strong>Instalação:</strong> ${L.dataServFmt}</div>
        <div class="st-row"><strong>Técnico:</strong> ${L.tecnico}</div>
        ${L.status === 'finalizado' ? `
          <div class="st-validade">🛡️ Válido até: ${L.dataFimFmt}</div>
        ` : `
          <div class="st-validade" style="background:rgba(14,165,233,0.10);border:1px solid #0284c7;color:#0369a1;">
            🛡️ Selo O.S. ${L.os} • Garantia Ativa pós-serviço
          </div>
        `}
      </div>
    </div>
    <div class="st-footer">
      <div>Laudo: <strong>${L.numLaudo}</strong> • O.S.: ${L.os}</div>
      <div>WhatsApp: <strong>${escHtml((typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF().whatsappAtendimento : '') || '(11) 99869-5746')}</strong></div>
    </div>
  </div>
  <script>window.onload=function(){window.print();};<\/script>
</body>
</html>`;

      const win = window.open('', '_blank', 'width=500,height=420');
      win.document.write(etiquetaHTML);
      win.document.close();
    }

    /* ============================================================
       IMPRESSÃO DO LAUDO A4 COM QR CODE EMBUTIDO
    ============================================================ */
    function imprimirLaudoA4Atual() {
      if (laudoAtual) imprimirLaudoA4(laudoAtual);
    }

    function imprimirLaudoA4Visualizado() {
      if (laudoAtual) imprimirLaudoA4(laudoAtual);
    }

    function imprimirLaudoA4(L) {
      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;
      const faviconAbsUrl = new URL('imgamplix/favicon-amplix-192.png', window.location.href).href;
      const laudoHTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Laudo de Garantia AMPLIX — ${L.numLaudo}</title>
<link rel="icon" type="image/svg+xml" href="${faviconAbsUrl}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Orbitron:wght@400;700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',sans-serif;background:#fff;color:#111;font-size:13px;line-height:1.5}
  .page{max-width:820px;margin:0 auto;padding:30px 36px}

  /* Header */
  .doc-header{display:flex;align-items:flex-start;justify-content:space-between;padding-bottom:20px;border-bottom:3px solid #0a0e1a;margin-bottom:24px}
  .doc-logo{font-family:'Orbitron',sans-serif;font-size:28px;font-weight:900;letter-spacing:0.08em;color:#0a0e1a}
  .doc-logo span{color:#00b8d9}
  .doc-logo-sub{font-family:'Inter',sans-serif;font-size:11px;font-weight:500;color:#666;letter-spacing:0.12em;text-transform:uppercase;margin-top:3px}
  
  .header-right{display:flex;align-items:center;gap:18px;}
  .qr-box-doc{background:#fff;border:1.5px solid #0a0e1a;padding:5px;border-radius:6px;text-align:center;}
  .qr-box-doc img{display:block;width:82px;height:82px;}
  .qr-box-doc span{display:block;font-size:7.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#0a0e1a;margin-top:2px;}

  .doc-info{text-align:right}
  .doc-num{font-family:'Orbitron',sans-serif;font-size:10px;font-weight:700;color:#00b8d9;letter-spacing:0.1em;text-transform:uppercase}
  .doc-num-val{font-family:'Orbitron',sans-serif;font-size:13px;font-weight:900;color:#0a0e1a;margin:2px 0}
  .doc-emissao{font-size:10.5px;color:#888}

  /* Título central */
  .doc-title-block{background:linear-gradient(135deg,#0ea5e9,#2563eb);padding:14px 20px;border-radius:8px;text-align:center;margin-bottom:20px}
  .doc-title-block h1{font-family:'Orbitron',sans-serif;font-size:17px;font-weight:900;color:#fff;letter-spacing:0.06em;text-transform:uppercase}
  .doc-title-block p{font-size:10.5px;color:rgba(255,255,255,0.7);margin-top:4px;letter-spacing:0.08em;text-transform:uppercase}

  /* Status badge */
  .validity-banner{display:flex;align-items:center;justify-content:space-between;background:#f0fdf4;border:1.5px solid #22c55e;border-radius:8px;padding:10px 16px;margin-bottom:20px}
  .validity-label{font-size:11px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:0.08em}
  .validity-dates{display:flex;gap:24px}
  .validity-date{text-align:center}
  .validity-date span{display:block;font-size:9.5px;color:#888;text-transform:uppercase;letter-spacing:0.06em}
  .validity-date strong{font-size:12.5px;font-weight:700;color:#111}
  .validity-status{background:#22c55e;color:#fff;font-size:11px;font-weight:800;padding:4px 12px;border-radius:100px;text-transform:uppercase;letter-spacing:0.08em}

  /* Sections */
  .doc-section{margin-bottom:18px}
  .section-label{font-family:'Orbitron',sans-serif;font-size:9px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#00b8d9;margin-bottom:8px;display:flex;align-items:center;gap:8px}
  .section-label::after{content:'';flex:1;height:1px;background:#e5e7eb}
  .info-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
  .info-grid.cols-3{grid-template-columns:repeat(3,1fr)}
  .info-grid.cols-1{grid-template-columns:1fr}
  .info-item{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 12px}
  .info-item label{display:block;font-size:8.5px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:2px}
  .info-item p{font-size:11.5px;font-weight:600;color:#1e293b}

  /* Desc box */
  .desc-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:12px 14px}
  .desc-box p{font-size:11.5px;color:#374151;line-height:1.6;white-space:pre-wrap}

  /* Obs */
  .obs-box{background:#fffbeb;border:1px solid #fcd34d;border-radius:6px;padding:10px 14px}
  .obs-box p{font-size:11.5px;color:#78350f;line-height:1.5;white-space:pre-wrap}

  /* Garantia terms */
  .terms-box{background:#f1f5f9;border-radius:8px;padding:12px 16px;margin-top:4px}
  .terms-box h4{font-size:10.5px;font-weight:700;color:#0a0e1a;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.06em}
  .terms-box ul{padding-left:16px}
  .terms-box li{font-size:10px;color:#475569;margin-bottom:3px;line-height:1.4}

  /* Assinatura */
  .signatures{display:grid;grid-template-columns:1fr 1fr;gap:36px;margin-top:24px}
  .sig-block{text-align:center}
  .sig-line{border-top:1.5px solid #0a0e1a;margin-bottom:6px;padding-top:8px}
  .sig-name{font-size:10.5px;font-weight:700;color:#0a0e1a}
  .sig-role{font-size:9.5px;color:#888}
  .sig-cert{font-size:9.5px;color:#00b8d9;font-weight:600;margin-top:2px}

  /* Footer */
  .doc-footer{margin-top:22px;padding-top:14px;border-top:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between}
  .doc-footer-logo{font-family:'Orbitron',sans-serif;font-size:10.5px;font-weight:800;color:#0a0e1a}
  .doc-footer-logo span{color:#00b8d9}
  .doc-footer-contact{font-size:9.5px;color:#94a3b8;text-align:right}

  @media print{
    body{background:#fff}
    .page{padding:14px 20px}
    -webkit-print-color-adjust:exact;
    print-color-adjust:exact;
  }
</style>
</head>
<body>
<div class="page">

  <!-- Header -->
  <div class="doc-header">
    <div>
      <div class="doc-logo"><img src="${logoAbsUrl}" alt="AMPLIX" style="height:50px;width:auto;display:inline-block;background:#000000;padding:8px 16px;border-radius:10px;margin-bottom:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact;" /></div>
      <div class="doc-logo-sub">Especialistas em Climatização</div>
    </div>
    <div class="header-right">
      <div class="qr-box-doc">
        <img src="${L.qrUrl}" alt="QR Code" />
        <span>Autenticidade Digital</span>
      </div>
      <div class="doc-info">
        <div class="doc-num">Laudo Técnico PMOC</div>
        <div class="doc-num-val">${L.numLaudo}</div>
        <div class="doc-emissao">Emitido em: ${L.emissao}</div>
        <div class="doc-emissao">O.S.: ${L.os}${L.pmocArt && L.pmocArt !== '—' ? ' • ' + L.pmocArt : ''}</div>
      </div>
    </div>
  </div>

  <!-- Título Oficial PMOC + Garantia -->
  <div class="doc-title-block">
    <h1>Laudo Técnico PMOC & Certificado de Garantia</h1>
    <p>Plano de Manutenção, Operação e Controle — Lei Federal nº 13.589/2018 • Portaria MS nº 3.523/1998 • RE nº 09/2003 ANVISA</p>
  </div>

  <!-- Dados do Cliente & Ambiente PMOC -->
  <div class="doc-section">
    <div class="section-label">1. Identificação do Imóvel / Cliente & Ambiente Climatizado (PMOC)</div>
    <div class="info-grid">
      <div class="info-item"><label>Razão Social / Cliente</label><p>${L.cliente}</p></div>
      <div class="info-item"><label>CPF / CNPJ</label><p>${L.cpf}</p></div>
      <div class="info-item"><label>Telefone / WhatsApp</label><p>${L.telefone}</p></div>
      <div class="info-item"><label>E-mail</label><p>${L.email}</p></div>
    </div>
    <div class="info-grid cols-1" style="margin-top:8px">
      <div class="info-item"><label>Endereço do Imóvel</label><p>${L.endereco}</p></div>
    </div>
    <div class="info-grid cols-3" style="margin-top:8px">
      <div class="info-item"><label>Ambiente / Setor</label><p>${L.pmocAmbiente || 'Ambiente Climatizado'}</p></div>
      <div class="info-item"><label>Área / Ocupantes</label><p>${L.pmocArea || '—'} ${L.pmocOcupantes && L.pmocOcupantes !== '—' ? '• ' + L.pmocOcupantes : ''}</p></div>
      <div class="info-item"><label>Periodicidade / Próx. PMOC</label><p>${L.pmocPeriodicidade || 'Trimestral'} ${L.pmocProxData ? '• ' + formatarDataBR(L.pmocProxData) : ''}</p></div>
    </div>
  </div>

  <!-- Dados do Equipamento & Medições Técnicas -->
  <div class="doc-section">
    <div class="section-label">2. Identificação do Equipamento & Medições Técnicas de Campo</div>
    <div class="info-grid cols-3">
      <div class="info-item"><label>Marca</label><p>${L.marca}</p></div>
      <div class="info-item"><label>Modelo / Série</label><p>${L.modelo}</p></div>
      <div class="info-item"><label>Capacidade</label><p>${L.btu}</p></div>
      <div class="info-item"><label>Tipo</label><p>${L.tipoEq}</p></div>
      <div class="info-item"><label>N° Série Evaporadora</label><p>${L.nsEvap}</p></div>
      <div class="info-item"><label>N° Série Condensadora</label><p>${L.nsCond}</p></div>
    </div>
    <div class="info-grid" style="margin-top:8px;grid-template-columns:repeat(4,1fr);">
      <div class="info-item"><label>Temp. Insuflamento</label><p>${L.pmocTempIns || 'Conforme padrão'}</p></div>
      <div class="info-item"><label>Temp. Retorno</label><p>${L.pmocTempRet || 'Conforme padrão'}</p></div>
      <div class="info-item"><label>Corrente Elétrica</label><p>${L.pmocCorrente || 'Nominal OK'}</p></div>
      <div class="info-item"><label>Pressão / Fluido</label><p>${L.pmocPressao || 'Estabilizada OK'}</p></div>
    </div>
  </div>

  <!-- Rotinas PMOC Executadas -->
  ${Array.isArray(L.checklist) && L.checklist.length > 0 ? `
  <div class="doc-section">
    <div class="section-label">3. Rotinas de Manutenção, Operação e Controle (PMOC Executado)</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
      ${L.checklist.map(it => `<div style="background:#f0fdf4;border:1px solid #bbf7d0;color:#15803d;font-size:10px;font-weight:600;padding:5px 9px;border-radius:5px;">✓ ${it}</div>`).join('')}
    </div>
  </div>` : ''}

  <!-- Serviço Realizado -->
  <div class="doc-section">
    <div class="section-label">4. Relatório Técnico dos Serviços Executados (${L.tipoServ})</div>
    <div class="desc-box">
      <p>${L.desc}</p>
    </div>
    ${L.obs !== '—' ? `
    <div style="margin-top:8px">
      <div style="font-size:9.5px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">⚠ Recomendações Técnicas PMOC ao Responsável pelo Imóvel</div>
      <div class="obs-box"><p>${L.obs}</p></div>
    </div>` : ''}
  </div>

  <!-- Certificado de Garantia Integrado ao Laudo PMOC -->
  <div class="doc-section">
    <div class="section-label">5. Certificado de Garantia Técnica Integrado</div>
    <div class="validity-banner" style="margin-bottom:10px;">
      <div>
        <div class="validity-label">🛡️ Garantia Oficial AMPLIX em Vigor</div>
        <div style="font-size:10px;color:#555;margin-top:2px;">Serviços e procedimentos PMOC garantidos conforme prazos abaixo</div>
      </div>
      <div class="validity-dates">
        <div class="validity-date">
          <span>Data do Serviço</span>
          <strong>${L.dataServFmt}</strong>
        </div>
        <div class="validity-date">
          <span>Garantia Válida até</span>
          <strong>${L.dataFimFmt}</strong>
        </div>
        <div class="validity-date">
          <span>Prazo</span>
          <strong>${L.garantiaDias || 90} dias</strong>
        </div>
      </div>
      <div class="validity-status">✓ Garantido</div>
    </div>
    <div class="terms-box">
      <h4>Esta garantia cobre:</h4>
      <ul>
        <li>Defeitos de instalação, manutenção ou execução dos procedimentos PMOC descritos acima</li>
        <li>Retrabalho decorrente de falha técnica comprovada da equipe AMPLIX</li>
        <li>Peças substituídas durante o serviço (conforme termo e nota)</li>
      </ul>
      <h4 style="margin-top:8px">Esta garantia NÃO cobre:</h4>
      <ul>
        <li>Danos causados por mau uso, surtos elétricos, descargas atmosféricas ou acidentes externos</li>
        <li>Intervenção técnica realizada por terceiros não autorizados durante o período de vigência</li>
        <li>Descumprimento das rotinas periódicas de higienização previstas neste PMOC</li>
      </ul>
      <p style="margin-top:8px;font-size:10px;color:#64748b;">Para acionar a garantia ou consultar o histórico completo PMOC, aponte a câmera para o QR Code ou ligue: <strong>${escHtml((typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF().whatsappAtendimento : '') || '(11) 99869-5746')}</strong></p>
    </div>
  </div>

  <!-- Registro Fotográfico (se anexado) -->
  ${Array.isArray(L.fotos) && L.fotos.length > 0 ? `
  <div class="section">
    <div class="section-label">Registro Fotográfico do Atendimento</div>
    <div style="display:grid;grid-template-columns:repeat(${L.fotos.length > 2 ? 2 : L.fotos.length}, 1fr);gap:10px;">
      ${L.fotos.map((src, i) => `<div style="border:1px solid #e2e8f0;border-radius:6px;padding:4px;background:#f8fafc;text-align:center;"><img src="${src}" style="width:100%;max-height:150px;object-fit:cover;border-radius:4px;display:block;" /><div style="font-size:9px;color:#64748b;margin-top:3px;">Foto ${i + 1}</div></div>`).join('')}
    </div>
  </div>` : ''}

  <!-- Assinaturas -->
  <div class="signatures">
    <div class="sig-block">
      <div style="height:56px"></div>
      <div class="sig-line"></div>
      <div class="sig-name">${L.tecnico}</div>
      <div class="sig-role">Responsável Técnico AMPLIX</div>
      <div class="sig-cert">${L.crea}</div>
    </div>
    <div class="sig-block">
      <div style="height:56px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:4px;">
        ${L.assinaturaCliente ? `<img src="${L.assinaturaCliente}" alt="Assinatura Cliente" style="max-height:52px;max-width:100%;object-fit:contain;" />` : ''}
      </div>
      <div class="sig-line"></div>
      <div class="sig-name">${L.cliente}</div>
      <div class="sig-role">Cliente / Contratante ${L.assinaturaCliente ? '• Assinado Digitalmente' : ''}</div>
      <div class="sig-cert">CPF/CNPJ: ${L.cpf}</div>
    </div>
  </div>

  <!-- Footer -->
  <div class="doc-footer">
    ${(() => {
      const uPdf = typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX Climatização', endereco: 'São João da Boa Vista, SP', cnpj: '26.265.129/0001-15', whatsappAtendimento: '(11) 99869-5746', emailAtendimento: 'contato@grupoamplix.com.br' };
      const linhaInfo = [uPdf.nome, uPdf.endereco || uPdf.cidade, uPdf.cnpj ? 'CNPJ ' + uPdf.cnpj : ''].filter(Boolean).join(' • ');
      const linhaContato = [uPdf.whatsappAtendimento, uPdf.emailAtendimento].filter(Boolean).join(' • ');
      return `
    <div>
      <div class="doc-footer-logo"><img src="${logoAbsUrl}" alt="AMPLIX" style="height:22px;width:auto;display:block;" /></div>
      <div style="font-size:9.5px;color:#94a3b8;margin-top:2px">${escHtml(linhaInfo)}</div>
    </div>
    <div class="doc-footer-contact">
      ${escHtml(linhaContato)}<br>
      Documento com validação digital via QR Code • Ref.: ${L.numLaudo}
    </div>`;
    })()}
  </div>

</div>
<script>window.onload = function(){ window.print(); }<\/script>
</body></html>`;

      const win = window.open('', '_blank', 'width=900,height=750');
      win.document.write(laudoHTML);
      win.document.close();
    }

    /* ============================================================
       COMPARTILHAMENTO VIA WHATSAPP
    ============================================================ */
    function enviarWhatsAppAtual() {
      if (!laudoAtual) return;
      const L = laudoAtual;
      const msgTexto =
        `Olá *${L.cliente}*!\n\n` +
        `Aqui é a *AMPLIX Climatização*. ❄️\n\n` +
        `Seu serviço de *${L.tipoServ}* no equipamento *${L.marca}* foi concluído com sucesso pelo técnico *${L.tecnico}*!\n\n` +
        `📋 *Laudo & Termo de Garantia:*\n` +
        `• Código: ${L.numLaudo}\n` +
        `• Garantia válida até: *${L.dataFimFmt}* (${L.garantiaDias} dias)\n\n` +
        `🔗 *Acesse seu laudo digital completo e histórico da máquina pelo link:*\n` +
        `${L.urlConsulta}\n\n` +
        `Colamos também a etiqueta com QR Code no seu aparelho para facilitar qualquer atendimento futuro. Conte sempre conosco!`;
      abrirWhatsAppOficialCliente(L.telefone, msgTexto, `Laudo ${L.numLaudo}`);
    }

    function acionarGarantiaWhatsApp() {
      if (!laudoAtual) return;
      const L = laudoAtual;
      const msg = encodeURIComponent(
        `Olá AMPLIX! ❄️\n\n` +
        `Gostaria de atendimento referente ao meu ar-condicionado:\n` +
        `• Laudo: *${L.numLaudo}*\n` +
        `• Cliente: *${L.cliente}*\n` +
        `• Equipamento: *${L.marca} ${L.btu !== '—' ? L.btu : ''}*\n` +
        `• O.S.: *${L.os}*`
      );
      window.open(`https://wa.me/5511998695746?text=${msg}`, '_blank');
    }

    /* ============================================================
       EMERGÊNCIA VIA QR CODE + ALERTA INSTANTÂNEO GERENTE & DASHBOARD
    ============================================================ */
    let emergenciaToastAtualId = null;
    const emergenciasJaNotificadas = new Set();

    function obterEmergencias() {
      try { return JSON.parse(localStorage.getItem('klimatek_emergencias_db') || '[]'); } catch (e) { return []; }
    }

    function salvarEmergencias(lista) {
      localStorage.setItem('klimatek_emergencias_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_emergencias_db', lista);
    }

    function abrirModalEmergenciaCliente() {
      if (!laudoAtual) return;
      document.getElementById('emg-form-wrap').style.display = 'block';
      document.getElementById('emg-sucesso-wrap').style.display = 'none';

      const eqTxt = `${laudoAtual.marca || ''} ${laudoAtual.modelo && laudoAtual.modelo !== '—' ? laudoAtual.modelo : ''} ${laudoAtual.btu && laudoAtual.btu !== '—' ? '• ' + laudoAtual.btu : ''}`.trim();
      document.getElementById('emg-cli-eq').textContent = eqTxt || 'Ar-Condicionado';
      document.getElementById('emg-cli-nome').textContent = laudoAtual.cliente || 'Cliente';
      document.getElementById('emg-cli-laudo').textContent = laudoAtual.numLaudo || laudoAtual.os || '—';
      document.getElementById('emg-cli-tel').value = (laudoAtual.telefone && laudoAtual.telefone !== '—') ? laudoAtual.telefone : '';
      document.getElementById('emg-cli-desc').value = 'Ar-condicionado parou de gelar';

      abrirModal('modal-emergencia-cliente');
    }

    function selecionarSintomaEmergencia(texto, btnEl) {
      document.querySelectorAll('#modal-emergencia-cliente .pub-tpl-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      document.getElementById('emg-cli-desc').value = texto;
    }

    function enviarChamadoEmergencia() {
      if (!laudoAtual) return;
      const tel = sanitizarTexto(document.getElementById('emg-cli-tel').value, 30);
      const desc = sanitizarTexto(document.getElementById('emg-cli-desc').value, 350) || 'Emergência técnica solicitada via QR Code';
      if (!tel) {
        alert('Por favor, informe seu WhatsApp ou telefone para o técnico entrar em contato imediatamente.');
        document.getElementById('emg-cli-tel').focus();
        return;
      }

      const agora = new Date();
      const hojeISO = obterHojeISO();
      const horaAgora = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
      const osId = `OS-EMG-${String(Date.now()).slice(-5)}`;
      const eqDesc = `${laudoAtual.marca || 'Ar'} ${laudoAtual.btu && laudoAtual.btu !== '—' ? laudoAtual.btu : ''}`.trim();

      // 1. Cria imediatamente a O.S. URGENTE no banco de O.S. (e envia para a Nuvem!)
      const novaOS = {
        id: osId,
        numLaudo: laudoAtual.numLaudo || '—',
        cliente: laudoAtual.cliente || 'Cliente QR Code',
        cpf: laudoAtual.cpf || '—',
        telefone: tel,
        email: laudoAtual.email || '—',
        endereco: laudoAtual.endereco || 'Endereço conforme cadastro do laudo',
        marca: laudoAtual.marca || 'A definir',
        modelo: laudoAtual.modelo || '—',
        btu: laudoAtual.btu || '',
        tipoEq: laudoAtual.tipoEq || 'Split',
        tipoServ: '🚨 EMERGÊNCIA (Via QR Code)',
        desc: `[CHAMADO URGENTE QR CODE • Ref: ${laudoAtual.numLaudo || laudoAtual.os}] ${desc}`,
        tecnicoId: 'rhaony',
        tecnicoNome: 'Rhaony (Gerente Geral)',
        prioridade: 'urgente',
        dataAgendada: hojeISO,
        horaAgendada: horaAgora,
        status: 'aberto',
        origemEmergencia: true,
        dataCriacao: agora.toLocaleString('pt-BR')
      };

      const listaOS = obterListaOS();
      listaOS.unshift(novaOS);
      salvarListaOS(listaOS);
      if (typeof sincronizarClienteOSnoCRM === 'function') sincronizarClienteOSnoCRM(novaOS);

      // 2. Registra alerta instantâneo para o Gerente + Dashboard
      const emg = {
        id: 'EMG-' + Date.now(),
        osId: osId,
        laudoNum: laudoAtual.numLaudo || laudoAtual.os || '—',
        cliente: novaOS.cliente,
        telefone: tel,
        endereco: novaOS.endereco,
        equipamento: eqDesc,
        problema: desc,
        dataHora: agora.toLocaleString('pt-BR'),
        lido: false
      };
      const emgs = obterEmergencias();
      emgs.unshift(emg);
      salvarEmergencias(emgs);

      // Se o Gerente estiver logado no mesmo navegador/dispositivo, dispara o alerta na hora!
      if (tecnicoLogado && tecnicoLogado.cargo === 'gerente') {
        renderizarQuadroOS();
        renderizarDashboardGerencial();
        verificarEmergenciasGerente();
      }

      // 3. Feedback imediato ao cliente
      document.getElementById('emg-form-wrap').style.display = 'none';
      document.getElementById('emg-res-os').textContent = osId;
      const msgWa = encodeURIComponent(`🚨 *CHAMADO DE EMERGÊNCIA AMPLIX (${osId})*\n• Cliente: *${novaOS.cliente}*\n• Máquina: *${eqDesc}* (Ref: ${emg.laudoNum})\n• Problema: ${desc}\n• Telefone: ${tel}`);
      document.getElementById('emg-res-wa').href = `https://wa.me/5511998695746?text=${msgWa}`;
      document.getElementById('emg-sucesso-wrap').style.display = 'block';
    }

    function tocarSomAlertaEmergencia() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        [880, 1175].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          gain.gain.value = 0.14;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.18);
          osc.stop(ctx.currentTime + i * 0.18 + 0.14);
        });
      } catch (e) {}
    }

    function verificarEmergenciasGerente() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const pendentes = obterEmergencias().filter(e => !e.lido);
      renderizarEmergenciasNoDashboard();
      if (pendentes.length === 0) return;

      const maisRecente = pendentes[0];
      if (!emergenciasJaNotificadas.has(maisRecente.id)) {
        emergenciasJaNotificadas.add(maisRecente.id);
        emergenciaToastAtualId = maisRecente.id;

        const toast = document.getElementById('alerta-emergencia-gerente');
        const body  = document.getElementById('toast-emg-body');
        const hora  = document.getElementById('toast-emg-hora');
        const waBtn = document.getElementById('toast-emg-wa');
        if (toast && body) {
          hora.textContent = `${maisRecente.dataHora} • ${maisRecente.osId}`;
          body.innerHTML = `<strong>${escHtml(maisRecente.cliente)}</strong> (${escHtml(maisRecente.telefone)})<br>❄️ <strong>${escHtml(maisRecente.equipamento)}</strong> • Ref: ${escHtml(maisRecente.laudoNum)}<br>⚠️ <em>"${escHtml(maisRecente.problema)}"</em>`;
          const telDig = (maisRecente.telefone || '').replace(/\D/g, '');
          waBtn.href = telDig.length >= 10 ? `https://wa.me/55${telDig}?text=${encodeURIComponent(`Olá ${maisRecente.cliente}! Recebemos seu chamado de emergência (${maisRecente.osId}) na AMPLIX e já estamos acionando nossa equipe técnica!`)}` : '#';
          toast.classList.add('show');
        }

        tocarSomAlertaEmergencia();

        // Notificação nativa do sistema / PWA (mesmo com app minimizado)
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(`🚨 EMERGÊNCIA AMPLIX — ${maisRecente.osId}`, {
              body: `${maisRecente.cliente} (${maisRecente.equipamento}): ${maisRecente.problema}`,
              icon: 'imgamplix/favicon-amplix-192.png'
            });
          } catch (e) {}
        }
      }
    }

    function atenderEmergenciaToast() {
      if (emergenciaToastAtualId) marcarEmergenciaAtendida(emergenciaToastAtualId, false);
      document.getElementById('alerta-emergencia-gerente')?.classList.remove('show');
      abrirModal('modal-portal');
      trocarAbaPortal('os');
      renderizarQuadroOS();
    }

    function marcarEmergenciaAtendida(emgId, apenasMarcar = true) {
      const lista = obterEmergencias();
      const idx = lista.findIndex(e => e.id === emgId);
      if (idx !== -1) {
        lista[idx].lido = true;
        salvarEmergencias(lista);
      }
      renderizarEmergenciasNoDashboard();
      if (!apenasMarcar) renderizarQuadroOS();
    }

    function renderizarEmergenciasNoDashboard() {
      const box = document.getElementById('dash-emergencias-box');
      if (!box) return;
      const pendentes = obterEmergencias().filter(e => !e.lido);
      if (pendentes.length === 0) {
        box.className = 'dash-emg-panel';
        box.innerHTML = `<div style="font-size:0.84rem;font-weight:700;color:#15803d;">✅ Nenhum chamado de emergência pendente no momento.</div>`;
        return;
      }

      box.className = 'dash-emg-panel has-alert';
      box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <div style="font-family:var(--font-heading);font-size:0.85rem;font-weight:900;color:#dc2626;">
            🚨 ${pendentes.length} ${pendentes.length === 1 ? 'CHAMADO DE EMERGÊNCIA ATIVO' : 'CHAMADOS DE EMERGÊNCIA ATIVOS'} (VIA QR CODE)
          </div>
          <span style="font-size:0.74rem;color:#991b1b;font-weight:700;">O.S. Urgente criada automaticamente</span>
        </div>
        ${pendentes.map(e => {
          const telDig = (e.telefone || '').replace(/\D/g, '');
          const waLink = telDig.length >= 10 ? `https://wa.me/55${telDig}?text=${encodeURIComponent(`Olá ${e.cliente}! Recebemos seu chamado de emergência (${e.osId}) e já estamos providenciando o atendimento.`)}` : '#';
          return `
            <div class="dash-emg-item">
              <div>
                <div style="font-weight:800;color:#0b1324;">🔴 ${escHtml(e.osId)} — ${escHtml(e.cliente)} <span style="color:#64748b;font-weight:600;">(${escHtml(e.telefone)})</span></div>
                <div style="color:#475569;">❄️ <strong>${escHtml(e.equipamento)}</strong> • Ref: ${escHtml(e.laudoNum)} • 🕐 ${escHtml(e.dataHora)}</div>
                <div style="color:#b91c1c;font-weight:600;margin-top:2px;">⚠️ ${escHtml(e.problema)}</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="crm-action-btn primary" style="background:linear-gradient(135deg,#ef4444,#dc2626);" onclick="trocarAbaPortal('os')">📋 Ver O.S.</button>
                ${telDig.length >= 10 ? `<a href="${waLink}" target="_blank" class="crm-wa-btn" style="margin-left:0;">💬 WhatsApp</a>` : ''}
                <button class="crm-action-btn" onclick="marcarEmergenciaAtendida('${e.id}', true)">✅ Ciente / Atendido</button>
              </div>
            </div>
          `;
        }).join('')}
      `;
    }

    // Escuta instantânea entre abas no mesmo computador/dispositivo
    window.addEventListener('storage', (ev) => {
      if (ev.key === 'klimatek_emergencias_db' || ev.key === 'klimatek_os_db' || ev.key === 'klimatek_avaliacoes_db') {
        if (!tecnicoLogado) return;
        renderizarQuadroOS();
        if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();
        if (document.getElementById('tab-content-escalacao')?.classList.contains('active')) renderizarEscalacaoTecnicos();
        if (tecnicoLogado.cargo === 'gerente') {
          renderizarDashboardGerencial();
          verificarEmergenciasGerente();
        } else {
          verificarNovasOSTecnico(false);
        }
      }
    });

    /* ============================================================
       LOJA OFICIAL AMPLIX — VITRINE INVERTER AO VIVO (/api/loja/produtos)
    ============================================================ */
    let lojaCatalogoCompleto = [];
    let lojaFiltrados = [];
    let lojaCategoriaAtual = 'inverter';
    let lojaBTUAtual = '';
    let lojaLimiteExibicao = 12;
    let lojaCarregada = false;
    let lojaComparadorIds = [];

    function gerarSkeletonsLoja(qtd = 8) {
      return Array.from({ length: qtd }, () =>
        `<div class="loja-skel-card"><div class="loja-skel-img"></div><div class="loja-skel-line w60"></div><div class="loja-skel-line w90"></div><div class="loja-skel-line w45"></div><div class="loja-skel-btn"></div></div>`
      ).join('');
    }

    async function carregarCatalogoLoja(categoria = lojaCategoriaAtual) {
      const grid = document.getElementById('loja-grid');
      const cont = document.getElementById('loja-contador');
      if (!grid) return;
      lojaCategoriaAtual = categoria || 'inverter';
      grid.innerHTML = gerarSkeletonsLoja(8);
      try {
        const res = await fetch('/api/loja/produtos?categoria=' + encodeURIComponent(lojaCategoriaAtual));
        const data = await res.json();
        if (!res.ok || !data.ok || !Array.isArray(data.produtos)) {
          throw new Error(data.error || 'Catálogo indisponível');
        }
        lojaCatalogoCompleto = data.produtos;
        lojaCarregada = true;

        const selMarca = document.getElementById('loja-marca');
        if (selMarca && Array.isArray(data.marcasDisponiveis)) {
          selMarca.innerHTML = `<option value="">Todas as Marcas (${data.marcasDisponiveis.length})</option>` +
            data.marcasDisponiveis.map(m => `<option value="${escHtml(m)}">${escHtml(m)}</option>`).join('');
        }
        aplicarFiltrosLoja();
      } catch (err) {
        if (cont) cont.textContent = 'Catálogo temporariamente indisponível';
        grid.innerHTML = `
          <div class="loja-loading-box">
            ⚠️ Não foi possível carregar os aparelhos agora.
            <div style="margin-top:12px;">
              <button type="button" class="btn btn-primary" onclick="carregarCatalogoLoja()">🔄 Tentar Novamente</button>
            </div>
          </div>`;
      }
    }

    function selecionarCategoriaLoja(cat, btnEl) {
      lojaCategoriaAtual = cat || 'inverter';
      lojaBTUAtual = '';
      lojaLimiteExibicao = 12;
      document.querySelectorAll('#loja-cat-pills .loja-btu-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      else {
        const m = document.querySelector(`#loja-cat-pills .loja-btu-btn[data-cat="${lojaCategoriaAtual}"]`);
        if (m) m.classList.add('active');
      }
      document.querySelectorAll('#loja-btu-pills .loja-btu-btn').forEach(b => b.classList.toggle('active', b.dataset.btu === ''));
      const inpBusca = document.getElementById('loja-busca');
      if (inpBusca) inpBusca.value = '';
      carregarCatalogoLoja(lojaCategoriaAtual);
    }

    function abrirLojaComBTUCalculado() {
      const txt = document.getElementById('btu-resultado-ideal')?.textContent || '12000';
      const num = parseInt(txt.replace(/\D/g, ''), 10) || 12000;
      const btuAlvo = num >= 30000 ? '30000+' : String(num);
      const sec = document.getElementById('loja');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (lojaCategoriaAtual !== 'inverter') {
        selecionarCategoriaLoja('inverter');
        setTimeout(() => selecionarBTULoja(btuAlvo), 650);
      } else {
        selecionarBTULoja(btuAlvo);
      }
    }

    function selecionarBTULoja(btuVal, btnEl) {
      lojaBTUAtual = btuVal;
      lojaLimiteExibicao = 12;
      document.querySelectorAll('#loja-btu-pills .loja-btu-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      else {
        const match = document.querySelector(`#loja-btu-pills .loja-btu-btn[data-btu="${btuVal}"]`);
        if (match) match.classList.add('active');
      }
      aplicarFiltrosLoja();
    }

    function limparFiltrosLoja() {
      lojaBTUAtual = '';
      lojaLimiteExibicao = 12;
      const b = document.getElementById('loja-busca');
      const m = document.getElementById('loja-marca');
      const c = document.getElementById('loja-ciclo');
      const o = document.getElementById('loja-ordem');
      if (b) b.value = '';
      if (m) m.value = '';
      if (c) c.value = '';
      if (o) o.value = 'price_asc';
      selecionarBTULoja('');
    }

    function aplicarFiltrosLoja() {
      if (!lojaCarregada) return;
      const q = (document.getElementById('loja-busca')?.value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const marca = (document.getElementById('loja-marca')?.value || '').trim().toLowerCase();
      const ciclo = (document.getElementById('loja-ciclo')?.value || '').trim().toLowerCase();
      const ordem = document.getElementById('loja-ordem')?.value || 'price_asc';

      lojaFiltrados = lojaCatalogoCompleto.filter(p => {
        if (marca && p.marca.toLowerCase() !== marca) return false;
        if (ciclo && p.ciclo.toLowerCase() !== ciclo) return false;
        if (lojaBTUAtual) {
          if (lojaBTUAtual === '30000+') {
            if (p.btu < 30000) return false;
          } else if (p.btu !== parseInt(lojaBTUAtual, 10)) {
            return false;
          }
        }
        if (q) {
          const alvo = `${p.nome} ${p.marca} ${p.btu} ${p.ciclo} ${p.voltagem}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (!alvo.includes(q)) return false;
        }
        return true;
      });

      if (ordem === 'price_desc') lojaFiltrados.sort((a, b) => b.preco - a.preco);
      else if (ordem === 'name_asc') lojaFiltrados.sort((a, b) => a.nome.localeCompare(b.nome));
      else lojaFiltrados.sort((a, b) => a.preco - b.preco);

      renderizarGridLoja();
    }

    function renderizarGridLoja() {
      const grid = document.getElementById('loja-grid');
      const cont = document.getElementById('loja-contador');
      const pag  = document.getElementById('loja-paginacao');
      const btnM = document.getElementById('btn-loja-mais');
      if (!grid) return;

      const total = lojaFiltrados.length;
      const exibidos = lojaFiltrados.slice(0, lojaLimiteExibicao);
      if (cont) {
        cont.textContent = total === 0
          ? 'Nenhum aparelho encontrado com esses filtros'
          : `Mostrando ${exibidos.length} de ${total} aparelhos Inverter disponíveis`;
      }

      if (total === 0) {
        grid.innerHTML = `
          <div class="loja-loading-box">
            ❄️ Nenhum aparelho encontrado para esse filtro.
            <div style="margin-top:10px;"><button type="button" class="loja-limpar-btn" onclick="limparFiltrosLoja()">Ver todos os aparelhos Inverter</button></div>
          </div>`;
        if (pag) pag.style.display = 'none';
        return;
      }

      grid.innerHTML = exibidos.map(p => {
        const precoFmt = formatarMoedaBR(p.preco);
        const parcFmt  = formatarMoedaBR(p.preco / 10);
        const btuLabel = p.btu ? (p.btu.toLocaleString('pt-BR') + ' BTUs') : 'Inverter';
        const cmpAtivo = lojaComparadorIds.includes(p.id);
        return `
          <article class="loja-card">
            <div class="loja-card-img-wrap" onclick="abrirQuickViewLoja('${escHtml(p.id)}')" title="Clique para ver detalhes completos">
              <span class="loja-badge-marca">${escHtml(p.marca)}</span>
              ${p.descontoPct >= 3 ? `<span class="loja-badge-desc">-${p.descontoPct}%</span>` : ''}
              <img src="${escHtml(p.foto)}" alt="${escHtml(p.nome)}" loading="lazy" />
              <button type="button" class="loja-cmp-toggle ${cmpAtivo ? 'active' : ''}" onclick="event.stopPropagation(); alternarCompararLoja('${escHtml(p.id)}')">
                ${cmpAtivo ? '✓ Comparando' : '+ Comparar'}
              </button>
            </div>
            <div class="loja-card-body">
              <div class="loja-tags">
                <span class="loja-tag">${escHtml(btuLabel)}</span>
                <span class="loja-tag">${escHtml(p.ciclo)}</span>
                <span class="loja-tag">${escHtml(p.voltagem)}</span>
                ${p.wifi ? '<span class="loja-tag wifi">Wi-Fi</span>' : ''}
                ${p.gasR32 ? '<span class="loja-tag r32">R-32</span>' : ''}
              </div>
              <div class="loja-card-title" onclick="abrirQuickViewLoja('${escHtml(p.id)}')" title="${escHtml(p.nome)}">${escHtml(p.nome)}</div>
              <div class="loja-price-box">
                ${p.precoLista > p.preco ? `<div class="loja-price-old">${formatarMoedaBR(p.precoLista)}</div>` : ''}
                <div class="loja-price-main">${precoFmt}</div>
                <div class="loja-price-parc">ou 10x de ${parcFmt}</div>
              </div>
              <div class="loja-card-actions">
                <button type="button" class="loja-btn-wpp" onclick="pedirProdutoLojaWhatsApp('${escHtml(p.id)}', false)">
                  Comprar no WhatsApp
                </button>
                <button type="button" class="loja-btn-inst" onclick="pedirProdutoLojaWhatsApp('${escHtml(p.id)}', true)">
                  Quero c/ Instalação AMPLIX
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('');

      if (pag && btnM) {
        if (exibidos.length < total) {
          pag.style.display = 'block';
          btnM.textContent = `➕ Ver Mais Aparelhos (${total - exibidos.length} restantes)`;
        } else {
          pag.style.display = 'none';
        }
      }
    }

    function carregarMaisProdutosLoja() {
      lojaLimiteExibicao += 12;
      renderizarGridLoja();
    }

    function abrirQuickViewLoja(prodId) {
      const p = lojaCatalogoCompleto.find(x => x.id === prodId);
      const body = document.getElementById('loja-qv-body');
      if (!p || !body) return;
      const precoFmt = formatarMoedaBR(p.preco);
      const parcFmt  = formatarMoedaBR(p.preco / 10);
      body.innerHTML = `
        <div class="loja-qv-grid">
          <div class="loja-qv-imgbox">
            <img src="${escHtml(p.foto)}" alt="${escHtml(p.nome)}" />
          </div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
              <span class="loja-badge-marca" style="position:static;">${escHtml(p.marca)}</span>
              ${p.descontoPct >= 3 ? `<span class="loja-badge-desc" style="position:static;">-${p.descontoPct}% OFF</span>` : ''}
            </div>
            <h3 style="font-size:1.08rem;font-weight:800;color:#0b1324;line-height:1.35;margin:0 0 10px;">${escHtml(p.nome)}</h3>
            <div class="loja-qv-specs">
              <div class="loja-qv-spec">Capacidade<strong>${p.btu ? p.btu.toLocaleString('pt-BR') + ' BTUs' : 'Inverter'}</strong></div>
              <div class="loja-qv-spec">Ciclo<strong>${escHtml(p.ciclo)}</strong></div>
              <div class="loja-qv-spec">Voltagem<strong>${escHtml(p.voltagem)}</strong></div>
              <div class="loja-qv-spec">Recursos<strong>${[p.wifi ? 'Wi-Fi' : '', p.gasR32 ? 'Gás R-32' : '', 'Inverter'].filter(Boolean).join(' • ')}</strong></div>
            </div>
            <div style="margin:12px 0 14px;">
              ${p.precoLista > p.preco ? `<div class="loja-price-old">${formatarMoedaBR(p.precoLista)}</div>` : ''}
              <div class="loja-price-main" style="font-size:1.55rem;">${precoFmt}</div>
              <div class="loja-price-parc">ou 10x de ${parcFmt} • Preço atualizado em tempo real</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              <button type="button" class="loja-btn-wpp" style="padding:11px 14px;font-size:0.84rem;" onclick="pedirProdutoLojaWhatsApp('${escHtml(p.id)}', false)">
                Comprar no WhatsApp
              </button>
              <button type="button" class="loja-btn-inst" style="padding:10px 14px;font-size:0.82rem;" onclick="pedirProdutoLojaWhatsApp('${escHtml(p.id)}', true)">
                Quero c/ Instalação Profissional AMPLIX
              </button>
            </div>
          </div>
        </div>
      `;
      abrirModal('modal-loja-quickview');
    }

    function alternarCompararLoja(prodId) {
      const idx = lojaComparadorIds.indexOf(prodId);
      if (idx >= 0) {
        lojaComparadorIds.splice(idx, 1);
      } else {
        if (lojaComparadorIds.length >= 3) {
          alert('Você pode comparar até 3 aparelhos lado a lado. Remova um para adicionar outro.');
          return;
        }
        lojaComparadorIds.push(prodId);
      }
      atualizarBarraComparadorLoja();
      renderizarGridLoja();
    }

    function limparComparadorLoja() {
      lojaComparadorIds = [];
      atualizarBarraComparadorLoja();
      renderizarGridLoja();
    }

    function atualizarBarraComparadorLoja() {
      const bar = document.getElementById('loja-comparador-bar');
      const thumbs = document.getElementById('loja-cmp-thumbs');
      const cnt = document.getElementById('loja-cmp-count');
      if (!bar || !thumbs) return;
      const itens = lojaComparadorIds.map(id => lojaCatalogoCompleto.find(p => p.id === id)).filter(Boolean);
      if (cnt) cnt.textContent = itens.length;
      if (itens.length === 0) {
        bar.classList.remove('show');
        thumbs.innerHTML = '';
        return;
      }
      thumbs.innerHTML = itens.map(p => `
        <div class="loja-cmp-chip">
          <img src="${escHtml(p.foto)}" alt="${escHtml(p.marca)}" />
          <span>${escHtml(p.marca)} ${p.btu ? (p.btu / 1000) + 'k' : ''}</span>
          <button type="button" onclick="alternarCompararLoja('${escHtml(p.id)}')" aria-label="Remover">✕</button>
        </div>
      `).join('');
      bar.classList.add('show');
    }

    function abrirModalComparadorLoja() {
      const itens = lojaComparadorIds.map(id => lojaCatalogoCompleto.find(p => p.id === id)).filter(Boolean);
      if (itens.length < 2) {
        alert('Selecione pelo menos 2 aparelhos para comparar lado a lado.');
        return;
      }
      const menorPreco = Math.min(...itens.map(p => p.preco));
      const wrap = document.getElementById('loja-cmp-table-wrap');
      if (!wrap) return;
      wrap.innerHTML = `
        <table class="loja-cmp-table">
          <thead>
            <tr>
              <th>Modelo</th>
              ${itens.map(p => `
                <th>
                  <img src="${escHtml(p.foto)}" alt="${escHtml(p.nome)}" style="height:86px;object-fit:contain;margin:0 auto 8px;display:block;" />
                  <div style="font-size:0.76rem;color:#0b1324;font-weight:800;line-height:1.3;">${escHtml(p.nome)}</div>
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            <tr><td>Marca</td>${itens.map(p => `<td><strong>${escHtml(p.marca)}</strong></td>`).join('')}</tr>
            <tr><td>Capacidade</td>${itens.map(p => `<td>${p.btu ? p.btu.toLocaleString('pt-BR') + ' BTUs' : 'Inverter'}</td>`).join('')}</tr>
            <tr><td>Ciclo</td>${itens.map(p => `<td>${escHtml(p.ciclo)}</td>`).join('')}</tr>
            <tr><td>Voltagem</td>${itens.map(p => `<td>${escHtml(p.voltagem)}</td>`).join('')}</tr>
            <tr><td>Wi-Fi Integrado</td>${itens.map(p => `<td>${p.wifi ? '<span style="color:#15803d;font-weight:800;">✓ Sim</span>' : '—'}</td>`).join('')}</tr>
            <tr><td>Gás Ecológico R-32</td>${itens.map(p => `<td>${p.gasR32 ? '<span style="color:#15803d;font-weight:800;">✓ Sim</span>' : '—'}</td>`).join('')}</tr>
            <tr>
              <td>Preço Atual</td>
              ${itens.map(p => `
                <td>
                  <div style="font-family:var(--font-heading);font-size:1.08rem;font-weight:900;color:${p.preco === menorPreco ? '#15803d' : '#0369a1'};">
                    ${formatarMoedaBR(p.preco)}
                  </div>
                  ${p.preco === menorPreco ? '<div style="font-size:0.66rem;font-weight:800;color:#15803d;">MELHOR PREÇO</div>' : ''}
                </td>
              `).join('')}
            </tr>
            <tr>
              <td>Fechar Pedido</td>
              ${itens.map(p => `
                <td>
                  <div style="display:flex;flex-direction:column;gap:5px;">
                    <button type="button" class="loja-btn-wpp" style="padding:7px 8px;font-size:0.72rem;" onclick="pedirProdutoLojaWhatsApp('${escHtml(p.id)}', false)">Comprar</button>
                    <button type="button" class="loja-btn-inst" style="padding:6px 8px;font-size:0.7rem;" onclick="pedirProdutoLojaWhatsApp('${escHtml(p.id)}', true)">c/ Instalação</button>
                  </div>
                </td>
              `).join('')}
            </tr>
          </tbody>
        </table>
      `;
      abrirModal('modal-loja-comparar');
    }

    let lojaLeadProdutoAtual = null;
    let lojaLeadComInstalacao = false;
    let lojaLeadRascunhoSalvoKey = '';

    function pedirProdutoLojaWhatsApp(prodId, comInstalacao) {
      const p = lojaCatalogoCompleto.find(x => x.id === prodId);
      if (!p) return;
      lojaLeadProdutoAtual = p;
      lojaLeadComInstalacao = Boolean(comInstalacao);
      lojaLeadRascunhoSalvoKey = '';

      // Fecha QuickView ou Comparador se estiverem abertos
      fecharModal('modal-loja-quickview');
      fecharModal('modal-loja-comparar');

      const precoFmt = formatarMoedaBR(p.preco);
      const btuTxt = p.btu ? (p.btu.toLocaleString('pt-BR') + ' BTUs') : 'Inverter';

      const imgEl = document.getElementById('loja-lead-prod-img');
      const nomeEl = document.getElementById('loja-lead-prod-nome');
      const specsEl = document.getElementById('loja-lead-prod-specs');
      const precoEl = document.getElementById('loja-lead-prod-preco');
      const modEl = document.getElementById('loja-lead-prod-mod');
      const formEl = document.getElementById('form-loja-lead');
      const sucEl = document.getElementById('loja-lead-sucesso');

      if (imgEl) { imgEl.src = p.foto || ''; imgEl.alt = p.nome || ''; }
      if (nomeEl) nomeEl.textContent = p.nome || '';
      if (specsEl) specsEl.textContent = `${p.marca} • ${btuTxt} • ${p.ciclo} • ${p.voltagem}`;
      if (precoEl) precoEl.textContent = precoFmt;
      if (modEl) modEl.textContent = lojaLeadComInstalacao ? 'Aparelho + Instalação AMPLIX' : 'Compra do Aparelho';
      if (formEl) formEl.style.display = 'block';
      if (sucEl) sucEl.style.display = 'none';

      // Garante opções de cidades atualizadas mesmo se o cache já carregou
      const selLoja = document.getElementById('loja-lead-cidade');
      if (selLoja && selLoja.options.length <= 2 && Array.isArray(window.amplixCoberturaPublicaCache) && window.amplixCoberturaPublicaCache.length) {
        const ordenadas = [...window.amplixCoberturaPublicaCache].sort((a, b) => String(a.cidade || '').localeCompare(String(b.cidade || ''), 'pt-BR'));
        selLoja.innerHTML = '<option value="">Selecione sua cidade *</option>' +
          ordenadas.map(item => `<option value="${escHtml(item.cidade)}">${escHtml(item.cidade)}</option>`).join('') +
          '<option value="__CENTRAL__">Outra cidade (Atendimento Central AMPLIX)</option>';
      }

      // Pré-preenche se o visitante já informou seus dados nesta sessão
      try {
        const salvo = JSON.parse(sessionStorage.getItem('amplix_loja_visitante') || 'null');
        if (salvo) {
          const iNome = document.getElementById('loja-lead-nome');
          const iTel = document.getElementById('loja-lead-tel');
          const iEmail = document.getElementById('loja-lead-email');
          if (iNome && !iNome.value && salvo.nome) iNome.value = salvo.nome;
          if (iTel && !iTel.value && salvo.telefone) iTel.value = salvo.telefone;
          if (iEmail && !iEmail.value && salvo.email) iEmail.value = salvo.email;
          if (selLoja && !selLoja.value && salvo.cidade) selLoja.value = salvo.cidade;
        }
      } catch (e) {}

      abrirModal('modal-loja-lead');
    }

    function salvarRascunhoLeadLojaSilencioso() {
      const p = lojaLeadProdutoAtual;
      if (!p) return;
      const nome = sanitizarTexto(document.getElementById('loja-lead-nome')?.value || '', 100);
      const telefone = sanitizarTexto(document.getElementById('loja-lead-tel')?.value || '', 30);
      const cidade = sanitizarTexto(document.getElementById('loja-lead-cidade')?.value || '', 100);
      const email = sanitizarTexto(document.getElementById('loja-lead-email')?.value || '', 120);
      const aceitePub = document.getElementById('loja-lead-aceite-pub')?.checked !== false;
      const telDig = telefone.replace(/\D/g, '');
      if (nome.length < 2 || telDig.length < 10) return;

      const key = `${p.id}|${telDig}|${cidade}`;
      if (lojaLeadRascunhoSalvoKey === key) return;
      lojaLeadRascunhoSalvoKey = key;

      try {
        sessionStorage.setItem('amplix_loja_visitante', JSON.stringify({ nome, telefone, email, cidade }));
      } catch (e) {}

      const precoFmt = formatarMoedaBR(p.preco);
      const btuTxt = p.btu ? (p.btu.toLocaleString('pt-BR') + ' BTUs') : 'Inverter';
      const modTxt = lojaLeadComInstalacao ? 'Aparelho + Instalação AMPLIX' : 'Compra do Aparelho';

      fetch('/api/cloud/leads-publico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          nome,
          telefone,
          email,
          cidade: cidade || '__CENTRAL__',
          servico: modTxt,
          origem: 'Loja AMPLIX (Início de Compra)',
          aparelhos: `${p.nome} (${p.marca} • ${btuTxt})`,
          valorPotencial: precoFmt,
          pubHoje: true,
          pubCiclo: 15,
          aceitePublicidade: aceitePub,
          obs: `Cliente iniciou compra na Loja AMPLIX: ${p.nome} — ${precoFmt} (${modTxt}). ${aceitePub ? 'Aceitou receber publicidade/ofertas.' : 'Sem aceite de publicidade.'}`
        })
      }).catch(() => {});
    }

    function fecharModalLojaLead() {
      salvarRascunhoLeadLojaSilencioso();
      fecharModal('modal-loja-lead');
    }

    async function enviarLeadCompraLoja(e) {
      e.preventDefault();
      const p = lojaLeadProdutoAtual;
      if (!p) return;

      const nome = sanitizarTexto(document.getElementById('loja-lead-nome')?.value || '', 100);
      const telefone = sanitizarTexto(document.getElementById('loja-lead-tel')?.value || '', 30);
      const cidade = sanitizarTexto(document.getElementById('loja-lead-cidade')?.value || '', 100);
      const email = sanitizarTexto(document.getElementById('loja-lead-email')?.value || '', 120);
      const aceitePub = document.getElementById('loja-lead-aceite-pub')?.checked !== false;

      if (!nome || telefone.replace(/\D/g, '').length < 10 || !cidade) {
        alert('Por favor, informe seu Nome, WhatsApp com DDD e sua Cidade.');
        return;
      }

      try {
        sessionStorage.setItem('amplix_loja_visitante', JSON.stringify({ nome, telefone, email, cidade }));
      } catch (errS) {}

      const btnSub = document.getElementById('btn-loja-lead-submit');
      const txtOrig = btnSub ? btnSub.textContent : '';
      if (btnSub) { btnSub.disabled = true; btnSub.textContent = '⏳ Salvando pré-reserva...'; }

      const precoFmt = formatarMoedaBR(p.preco);
      const btuTxt = p.btu ? (p.btu.toLocaleString('pt-BR') + ' BTUs') : 'Inverter';
      const modTxt = lojaLeadComInstalacao ? 'Aparelho + Instalação AMPLIX' : 'Compra do Aparelho';
      const cidLabel = cidade === '__CENTRAL__' ? 'Outra cidade' : cidade;

      let unidadeDestino = 'AMPLIX Climatização';
      let whatsappDestino = '5511998695746';

      // Marca como já salvo para evitar duplicação no blur/close
      lojaLeadRascunhoSalvoKey = `${p.id}|${telefone.replace(/\D/g, '')}|${cidade}`;

      try {
        const res = await fetch('/api/cloud/leads-publico', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nome,
            telefone,
            email,
            cidade,
            servico: modTxt,
            origem: lojaLeadComInstalacao ? 'Loja AMPLIX (Aparelho + Instalação)' : 'Loja AMPLIX (Início de Compra)',
            aparelhos: `${p.nome} (${p.marca} • ${btuTxt})`,
            valorPotencial: precoFmt,
            pubHoje: true,
            pubCiclo: 15,
            aceitePublicidade: aceitePub,
            obs: `Início de compra confirmado na Loja AMPLIX (${cidLabel}): ${p.nome} — ${precoFmt} (${modTxt}). ${aceitePub ? 'Aceitou receber publicidade/ofertas.' : 'Sem aceite de publicidade.'}`
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          unidadeDestino = data.unidadeDestino || unidadeDestino;
          whatsappDestino = data.whatsappDestino || whatsappDestino;
        }
      } catch (errLead) {
        console.warn('Erro ao salvar lead da loja:', errLead);
      } finally {
        if (btnSub) { btnSub.disabled = false; btnSub.textContent = txtOrig; }
      }

      const tipoPedido = lojaLeadComInstalacao
        ? '🔧 *Quero o aparelho + Instalação Profissional AMPLIX*'
        : '📦 *Quero comprar o aparelho*';
      const msg =
        `Olá *${unidadeDestino}*! Vim pela *Loja Oficial no site* e tenho interesse neste equipamento:\n\n` +
        `👤 *Cliente:* ${nome} (${cidLabel})\n` +
        `❄️ *${p.nome}*\n` +
        `• Marca: ${p.marca} | ${btuTxt} | ${p.ciclo} | ${p.voltagem}\n` +
        `• Valor exibido na loja: *${precoFmt}*\n` +
        `• Modalidade: ${tipoPedido}\n\n` +
        `Pode me passar as condições de pagamento e prazo?`;

      const waUrl = `https://wa.me/${whatsappDestino}?text=${encodeURIComponent(msg)}`;
      const formEl = document.getElementById('form-loja-lead');
      const sucEl = document.getElementById('loja-lead-sucesso');
      const sucUnid = document.getElementById('loja-lead-suc-unidade');
      const waLink = document.getElementById('loja-lead-wa-link');
      if (sucUnid) sucUnid.textContent = unidadeDestino;
      if (waLink) waLink.href = waUrl;
      if (formEl) formEl.style.display = 'none';
      if (sucEl) sucEl.style.display = 'block';

      window.open(waUrl, '_blank', 'noopener');
    }

    // Máscara automática de WhatsApp no modal de início de compra da Loja
    document.addEventListener('DOMContentLoaded', () => {
      const lojaTel = document.getElementById('loja-lead-tel');
      if (lojaTel) {
        lojaTel.addEventListener('input', function () {
          let v = this.value.replace(/\D/g, '').slice(0, 11);
          if (v.length > 10) v = v.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
          else if (v.length > 6) v = v.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
          else if (v.length > 2) v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
          this.value = v;
        });
      }
    });

    // Carrega o catálogo da Loja sob demanda ao se aproximar da seção #loja (reduz TBT e rede inicial)
    window.addEventListener('DOMContentLoaded', () => {
      const secLoja = document.getElementById('loja');
      const abrirLojaDireto = window.location.pathname.toLowerCase().startsWith('/loja')
        || window.location.hash === '#loja'
        || new URLSearchParams(window.location.search).get('loja') === '1';
      if (abrirLojaDireto || !secLoja || typeof IntersectionObserver === 'undefined') {
        carregarCatalogoLoja();
        return;
      }
      const obsLoja = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting)) {
          obsLoja.disconnect();
          if (!lojaCarregada) carregarCatalogoLoja();
        }
      }, { rootMargin: '700px 0px' });
      obsLoja.observe(secLoja);
    });
