    /* ============================================================
       PORTAL DO CLIENTE (LOGIN E-MAIL/SENHA + CONSULTA + LINHA DO TEMPO)
    ============================================================ */
    async function abrirConsultaGarantia(e) {
      if (e) e.preventDefault();
      document.getElementById('hamburger')?.classList.remove('open');
      document.getElementById('nav-mobile')?.classList.remove('open');

      // Se um Gerente está logado no ERP, entra direto no Portal do Cliente em Modo Gerente (sem precisar de senha do cliente!)
      if (typeof tecnicoLogado !== 'undefined' && tecnicoLogado && tecnicoLogado.cargo === 'gerente') {
        abrirPortalClienteModoGerente();
        return;
      }

      // Se o cliente já está logado nesta sessão, abre direto o Portal do Cliente atualizado da nuvem!
      try {
        const sessao = JSON.parse(localStorage.getItem('klimatek_cliente_sessao') || 'null');
        if (sessao && sessao.email) {
          if (typeof sincronizarDaNuvem === 'function') await sincronizarDaNuvem(false);
          const cli = localizarClientePorEmail(sessao.email) || { id: sessao.id || 'CLI', nome: sessao.nome || sessao.email, email: sessao.email, telefone: sessao.telefone || '', endereco: sessao.endereco || '' };
          abrirPortalDoCliente(cli);
          return;
        }
      } catch (err) {}

      trocarAbaLoginCliente('login');
      abrirModal('modal-consulta');
      setTimeout(() => document.getElementById('pcli-login-email')?.focus(), 200);
    }

    function trocarAbaLoginCliente(aba) {
      const abas = ['login', 'cadastro', 'codigo', 'reset'];
      abas.forEach(a => {
        const btn = document.getElementById('pcli-tab-' + a);
        const frm = document.getElementById('pcli-auth-' + a);
        if (btn) btn.classList.toggle('active', a === aba);
        if (frm) frm.style.display = (a === aba) ? 'block' : 'none';
      });
      ['pcli-login-erro', 'pcli-cad-erro', 'pcli-rst-erro'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
    }

    async function redefinirSenhaEsquecidaCliente(e) {
      if (e) e.preventDefault();
      const email = (document.getElementById('pcli-rst-email')?.value || '').trim().toLowerCase();
      const ult4  = String(document.getElementById('pcli-rst-ult4')?.value || '').replace(/\D/g, '');
      const nova  = document.getElementById('pcli-rst-senha')?.value || '';
      const errEl = document.getElementById('pcli-rst-erro');
      const btn   = document.getElementById('btn-pcli-rst');
      if (errEl) errEl.style.display = 'none';

      if (ult4.length !== 4) {
        if (errEl) { errEl.textContent = 'Informe exatamente os 4 últimos dígitos do seu WhatsApp/telefone.'; errEl.style.display = 'block'; }
        return;
      }
      if (nova.length < 4) {
        if (errEl) { errEl.textContent = 'A nova senha deve ter pelo menos 4 caracteres.'; errEl.style.display = 'block'; }
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = '⏳ Validando...'; }
      try {
        const cliSrv = await carregarDadosIsoladosClienteServidor(email);
        const cli = cliSrv || localizarClientePorEmail(email);
        if (!cli) {
          if (errEl) { errEl.textContent = 'E-mail não encontrado nos registros da AMPLIX.'; errEl.style.display = 'block'; }
          return;
        }
        const telDig = String(cli.telefone || '').replace(/\D/g, '');
        if (telDig.length < 4 || telDig.slice(-4) !== ult4) {
          if (errEl) { errEl.textContent = '❌ Os 4 últimos dígitos do telefone não conferem com o cadastro. Solicite o reset no WhatsApp Oficial.'; errEl.style.display = 'block'; }
          return;
        }

        const chave = chaveAuthEmailCliente(email);
        const hash = await gerarHashSenha(nova);
        const pacoteAuth = {
          email,
          nome: cli.nome || email,
          id: cli.id || 'AMPLIX',
          telefone: cli.telefone || '',
          endereco: cli.endereco || '',
          hash,
          redefinidoEm: new Date().toISOString()
        };
        try {
          const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
          if (cfg) {
            await fetch(montarUrlEndpointNuvem(cfg, `clientes_auth/${chave}`), {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(pacoteAuth)
            });
          }
        } catch (err) {}
        try { localStorage.setItem(`klimatek_cli_auth_${chave}`, JSON.stringify(pacoteAuth)); } catch (err) {}
        localStorage.setItem('klimatek_cliente_sessao', JSON.stringify({ email, nome: cli.nome, id: cli.id, telefone: cli.telefone || '', endereco: cli.endereco || '' }));

        alert('✅ Nova senha cadastrada com sucesso! Entrando no seu Portal do Cliente...');
        fecharModal('modal-consulta');
        abrirPortalDoCliente(cli);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🔄 Redefinir Senha e Entrar'; }
      }
    }

    function enviarConvitePortalClienteCRM(clienteId) {
      if (!usuarioPodeEnviarWhatsAppCliente()) return;
      const c = obterListaCRM().find(item => item.id === clienteId);
      if (!c) return;
      const emailQ = c.email ? `&email=${encodeURIComponent(c.email.trim())}` : '';
      const linkPortal = `https://www.grupoamplix.com.br/?portal_cliente=1${emailQ}`;
      const msg =
        `Olá ${c.nome}!\n\n` +
        `Seu acesso exclusivo ao *Portal do Cliente AMPLIX* já está liberado!\n\n` +
        `Lá você acompanha em tempo real:\n` +
        `- Todos os seus Laudos PMOC com fotos Antes x Depois e download em PDF\n` +
        `- Status das suas Garantias Ativas\n` +
        `- Notas Fiscais, Orçamentos e Linha do Tempo completa\n` +
        `- Assistente IA 24h exclusivo da sua conta\n\n` +
        `*Como acessar:*\n` +
        `1. Clique no link: ${linkPortal}\n` +
        `2. Em *"1º Acesso"*, use o e-mail *${c.email || '(seu e-mail cadastrado)'}* e crie sua senha pessoal!\n\n` +
        `Atenciosamente,\nAMPLIX Climatização & Sistemas HVAC\nCanal Oficial: ${AMPLIX_WA_FORMATADO} • https://www.grupoamplix.com.br`;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(linkPortal).catch(() => {});
      }
      abrirWhatsAppOficialCliente(c.telefone, msg, `Convite Portal do Cliente (${c.nome})`);
    }

    async function resetarSenhaPortalClienteGerente(clienteId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const c = obterListaCRM().find(item => item.id === clienteId);
      if (!c || !c.email) {
        alert('Este cliente precisa ter um e-mail cadastrado no CRM para resetar a senha.');
        return;
      }
      if (!confirm(`🔓 Resetar a senha do Portal do Cliente para ${c.nome} (${c.email})?\n\nApós o reset, o cliente poderá criar uma nova senha em "✨ 1º Acesso".`)) return;

      const chave = chaveAuthEmailCliente(c.email);
      try { localStorage.removeItem(`klimatek_cli_auth_${chave}`); } catch (e) {}
      try {
        const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        if (cfg) {
          await fetch(montarUrlEndpointNuvem(cfg, `clientes_auth/${chave}`), { method: 'DELETE' });
        }
      } catch (e) {}

      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('RESET_SENHA_PORTAL_CLIENTE', `${c.nome} (${c.email})`);
      }

      if (confirm(`✅ Senha de ${c.nome} resetada com sucesso!\n\nDeseja enviar agora no WhatsApp do cliente o link para ele criar uma nova senha?`)) {
        enviarConvitePortalClienteCRM(c.id);
      }
    }

    async function carregarDadosIsoladosClienteServidor(email, unidadeIdOpcional = '') {
      const em = String(email || '').trim().toLowerCase();
      if (!em) return null;
      try {
        const res = await fetch('/api/cloud/cliente/buscar-dados', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: em, unidadeId: unidadeIdOpcional || '' })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok || !data.dados) return null;
        // Se não estiver logado como equipe ERP, isola o localStorage APENAS com os dados deste cliente na unidade dele!
        if (!tecnicoLogado) {
          Object.entries(data.dados).forEach(([k, v]) => {
            try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
          });
          localStorage.setItem('amplix_ultima_unidade_local', 'cli:' + (data.unidadeId || 'matriz'));
        }
        return data.cliente || null;
      } catch (e) {
        return null;
      }
    }

    function chaveAuthEmailCliente(email) {
      const norm = String(email || '').trim().toLowerCase();
      return 'cli_' + sha256Sync('klimatek_cli_' + norm).slice(0, 24);
    }

    function localizarClientePorEmail(email) {
      const em = String(email || '').trim().toLowerCase();
      if (!em) return null;

      // 1. Procura no CRM
      const crm = obterListaCRM().find(c => c.email && String(c.email).trim().toLowerCase() === em);
      if (crm) return crm;

      // 2. Procura em Laudos
      const dbLaudos = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
      const laudoMatch = Object.values(dbLaudos).find(l => l && l.email && String(l.email).trim().toLowerCase() === em);
      if (laudoMatch) {
        return {
          id: laudoMatch.os || laudoMatch.numLaudo || 'AMPLIX',
          nome: laudoMatch.cliente || em,
          email: em,
          telefone: laudoMatch.telefone || '',
          endereco: laudoMatch.endereco || ''
        };
      }

      // 3. Procura em Ordens de Serviço
      const osMatch = obterListaOS().find(o => o && o.email && String(o.email).trim().toLowerCase() === em);
      if (osMatch) {
        return {
          id: osMatch.id,
          nome: osMatch.cliente || em,
          email: em,
          telefone: osMatch.telefone || '',
          endereco: osMatch.endereco || ''
        };
      }

      // 4. Procura em Orçamentos
      const orcMatch = obterListaOrcamentos().find(o => o && o.email && String(o.email).trim().toLowerCase() === em);
      if (orcMatch) {
        return {
          id: orcMatch.id,
          nome: orcMatch.cliente || em,
          email: em,
          telefone: orcMatch.telefone || '',
          endereco: orcMatch.endereco || ''
        };
      }

      return null;
    }

    async function entrarPortalClienteEmailSenha(e) {
      if (e) e.preventDefault();
      const email = (document.getElementById('pcli-login-email')?.value || '').trim().toLowerCase();
      const senha = document.getElementById('pcli-login-senha')?.value || '';
      const errEl = document.getElementById('pcli-login-erro');
      const btn   = document.getElementById('btn-pcli-entrar');
      if (errEl) errEl.style.display = 'none';
      if (!email || !senha) return;

      if (btn) { btn.disabled = true; btn.textContent = '⏳ Entrando...'; }
      try {
        const cliSrv = await carregarDadosIsoladosClienteServidor(email);
        const chave = chaveAuthEmailCliente(email);

        let reg = null;
        try {
          const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
          if (cfg) {
            const res = await fetch(montarUrlEndpointNuvem(cfg, `clientes_auth/${chave}`));
            if (res.ok) reg = await res.json();
          }
        } catch (err) {}
        if (!reg) {
          try { reg = JSON.parse(localStorage.getItem(`klimatek_cli_auth_${chave}`) || 'null'); } catch (err) {}
        }

        if (!reg || !reg.hash) {
          if (errEl) {
            errEl.textContent = 'Este e-mail ainda não tem senha criada. Clique em "✨ 1º Acesso" acima para criar sua senha agora!';
            errEl.style.display = 'block';
          }
          return;
        }
        const senhaValida = typeof verificarSenhaHash === 'function'
          ? await verificarSenhaHash(senha, reg.hash)
          : (reg.hash === await gerarHashSenha(senha));
        if (!senhaValida) {
          if (errEl) {
            errEl.textContent = '❌ Senha incorreta. Tente novamente.';
            errEl.style.display = 'block';
          }
          return;
        }
        // Upgrade silencioso de hash legado SHA-256 para PBKDF2 com salt único
        if (typeof ehHashSenhaForte === 'function' && !ehHashSenhaForte(reg.hash)) {
          try {
            const novoHashCli = await gerarHashSenhaForte(senha);
            const pacoteUp = { ...reg, hash: novoHashCli, migradoEm: new Date().toISOString() };
            delete pacoteUp.senha;
            const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
            if (cfg) {
              fetch(montarUrlEndpointNuvem(cfg, `clientes_auth/${chave}`), {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pacoteUp)
              }).catch(() => {});
            }
            localStorage.setItem(`klimatek_cli_auth_${chave}`, JSON.stringify(pacoteUp));
          } catch (eUp) {}
        }

        const cli = cliSrv || localizarClientePorEmail(email) || { id: reg.id || 'AMPLIX', nome: reg.nome || email, email, telefone: reg.telefone || '', endereco: reg.endereco || '' };
        localStorage.setItem('klimatek_cliente_sessao', JSON.stringify({ email, nome: cli.nome, id: cli.id, telefone: cli.telefone || '', endereco: cli.endereco || '' }));
        fecharModal('modal-consulta');
        abrirPortalDoCliente(cli);
      } catch (err) {
        console.error('Erro ao entrar no Portal do Cliente:', err);
        if (errEl) {
          errEl.textContent = '❌ Erro ao acessar o Portal do Cliente. Recarregue a página e tente novamente.';
          errEl.style.display = 'block';
        }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🔐 Entrar no Portal do Cliente'; }
      }
    }

    async function criarSenhaPrimeiroAcessoCliente(e) {
      if (e) e.preventDefault();
      const email  = (document.getElementById('pcli-cad-email')?.value || '').trim().toLowerCase();
      const senha1 = document.getElementById('pcli-cad-senha')?.value || '';
      const senha2 = document.getElementById('pcli-cad-senha2')?.value || '';
      const errEl  = document.getElementById('pcli-cad-erro');
      const btn    = document.getElementById('btn-pcli-criar');
      if (errEl) errEl.style.display = 'none';

      if (senha1.length < 4) {
        if (errEl) { errEl.textContent = 'A senha deve ter pelo menos 4 caracteres.'; errEl.style.display = 'block'; }
        return;
      }
      if (senha1 !== senha2) {
        if (errEl) { errEl.textContent = 'As senhas digitadas não conferem.'; errEl.style.display = 'block'; }
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = '⏳ Verificando cadastro...'; }
      try {
        const cliSrv = await carregarDadosIsoladosClienteServidor(email);
        const cli = cliSrv || localizarClientePorEmail(email);
        if (!cli) {
          if (errEl) {
            errEl.textContent = 'E-mail não encontrado nos registros da AMPLIX. Use o mesmo e-mail informado no seu orçamento/serviço ou fale conosco no WhatsApp (11) 99869-5746.';
            errEl.style.display = 'block';
          }
          return;
        }

        const chave = chaveAuthEmailCliente(email);
        const hash = await gerarHashSenha(senha1);
        const pacoteAuth = {
          email,
          nome: cli.nome || email,
          id: cli.id || 'AMPLIX',
          telefone: cli.telefone || '',
          endereco: cli.endereco || '',
          hash,
          criadoEm: new Date().toISOString()
        };

        try {
          const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
          if (cfg) {
            await fetch(montarUrlEndpointNuvem(cfg, `clientes_auth/${chave}`), {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(pacoteAuth)
            });
          }
        } catch (err) {}
        try { localStorage.setItem(`klimatek_cli_auth_${chave}`, JSON.stringify(pacoteAuth)); } catch (err) {}
        localStorage.setItem('klimatek_cliente_sessao', JSON.stringify({ email, nome: cli.nome, id: cli.id, telefone: cli.telefone || '', endereco: cli.endereco || '' }));

        fecharModal('modal-consulta');
        abrirPortalDoCliente(cli);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '✨ Criar Senha e Entrar'; }
      }
    }

    function sairPortalCliente() {
      localStorage.removeItem('klimatek_cliente_sessao');
      fecharModal('modal-portal-cliente');
      if (document.body.classList.contains('pcli-app-mode')) {
        trocarAbaLoginCliente('login');
        abrirModal('modal-consulta');
      }
    }

    /* ==================== PWA EXCLUSIVO DO CLIENTE (SOMENTE PORTAL DO CLIENTE) ==================== */
    function ativarModoPWACliente() {
      if (typeof tecnicoLogado !== 'undefined' && tecnicoLogado) return;
      try { localStorage.setItem('klimatek_pwa_modo', 'cliente'); } catch (e) {}
      let link = document.getElementById('klimatek-pwa-manifest');
      if (!link) {
        link = document.createElement('link');
        link.id = 'klimatek-pwa-manifest';
        link.rel = 'manifest';
        document.head.appendChild(link);
      }
      link.href = 'cliente.webmanifest';

      if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
      detectarDispositivoGuiaAppCliente();
      atualizarBotaoAppClientePWA();
    }

    function detectarDispositivoGuiaAppCliente() {
      const ua = navigator.userAgent || '';
      const isIOS = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isAndroid = /Android/i.test(ua);
      selecionarGuiaAppCliente(isIOS ? 'ios' : (isAndroid ? 'android' : 'desktop'));
    }

    function selecionarGuiaAppCliente(osTipo) {
      ['android', 'ios', 'desktop'].forEach(t => {
        const btn = document.getElementById('pcli-os-btn-' + t);
        const pnl = document.getElementById('pcli-os-panel-' + t);
        if (btn) btn.classList.toggle('active', t === osTipo);
        if (pnl) pnl.style.display = (t === osTipo) ? 'grid' : 'none';
      });
    }

    function atualizarBotaoAppClientePWA() {
      const btn = document.getElementById('btn-pcli-instalar-app');
      const pill = document.getElementById('pcli-app-status-pill');
      if (!btn) return;
      const standalone = typeof estaEmModoStandalonePWA === 'function' && estaEmModoStandalonePWA();
      if (standalone) {
        btn.textContent = '✅ App AMPLIX Cliente Instalado';
        btn.classList.add('installed');
        if (pill) pill.textContent = '📱 Você já está usando o App';
      } else if (typeof deferredInstallPromptCliente !== 'undefined' && deferredInstallPromptCliente) {
        btn.textContent = '📲 Instalar App Agora (1 Clique)';
        btn.classList.remove('installed');
        if (pill) pill.textContent = '⚡ Pronto para instalar neste aparelho';
      } else {
        btn.textContent = '📲 Instalar App no Meu Aparelho';
        btn.classList.remove('installed');
        if (pill) pill.textContent = '📱 Android, iPhone e Computador';
      }
    }

    async function instalarAppClientePWA() {
      if (typeof estaEmModoStandalonePWA === 'function' && estaEmModoStandalonePWA()) {
        alert('✅ O App AMPLIX Cliente já está instalado e ativo neste aparelho!');
        return;
      }
      ativarModoPWACliente();
      if (typeof deferredInstallPromptCliente !== 'undefined' && deferredInstallPromptCliente) {
        deferredInstallPromptCliente.prompt();
        const choice = await deferredInstallPromptCliente.userChoice;
        if (choice && choice.outcome === 'accepted') {
          deferredInstallPromptCliente = null;
          atualizarBotaoAppClientePWA();
        }
        return;
      }
      const guide = document.getElementById('pcli-app-guide-box');
      if (guide) {
        guide.scrollIntoView({ behavior: 'smooth', block: 'center' });
        guide.style.boxShadow = '0 0 0 3px rgba(14, 165, 233, 0.45)';
        setTimeout(() => { guide.style.boxShadow = ''; }, 1800);
      }
    }

    /* ============================================================
       QR CODE EXCLUSIVO DO CLIENTE & PORTAL MULTI-LAUDOS
    ============================================================ */
    let clienteQRAtual = null;
    let portalClienteAtual = null;
    let portalClienteLaudos = [];
    let filtroPortalClienteAtual = 'todos';

    function inicializarLaudosExemploCliente() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        if (Object.keys(db).length === 0) {
          const hoje = obterHojeISO();
          const fimAtivo = somarDiasISO(hoje, 150);
          const fimAntigo = somarDiasISO(hoje, -45);
          const l1 = {
            numLaudo: 'KTK-2026-892110',
            os: 'OS-2024-103',
            cliente: 'Nexus Tech Brasil',
            cpf: '12.345.678/0001-90',
            telefone: '(11) 97654-1122',
            email: 'facilities@nexustech.com',
            endereco: 'Av. Paulista, 1000, 10º Andar - Bela Vista, São Paulo - SP',
            marca: 'Midea',
            modelo: 'V6 VRF System',
            btu: '60.000 BTU',
            tipoEq: 'Central (VRF/VRV)',
            nsEvap: 'MD-VRF-8842',
            nsCond: 'MD-CND-9901',
            tipoServ: 'Higienização e Limpeza',
            dataServ: hoje,
            dataServFmt: formatarDataBR(hoje),
            dataFimISO: fimAtivo,
            dataFimFmt: formatarDataBR(fimAtivo),
            garantiaDias: 180,
            desc: 'Higienização completa dos dutos e serpentinas do CPD e sala de servidores com aplicação de bactericida certificado.',
            obs: 'Próxima higienização recomendada em 90 dias.',
            tecnico: 'Ana Ferreira',
            crea: 'CREA-SP 506912/D',
            emissao: formatarDataBR(hoje),
            status: 'finalizado'
          };
          const l2 = {
            numLaudo: 'KTK-2025-441020',
            os: 'OS-2025-044',
            cliente: 'Nexus Tech Brasil',
            cpf: '12.345.678/0001-90',
            telefone: '(11) 97654-1122',
            email: 'facilities@nexustech.com',
            endereco: 'Av. Paulista, 1000, 10º Andar - Bela Vista, São Paulo - SP',
            marca: 'Daikin',
            modelo: 'SkyAir Inverter',
            btu: '36.000 BTU',
            tipoEq: 'Cassete',
            nsEvap: 'DK-CAS-2201',
            nsCond: 'DK-CND-2202',
            tipoServ: 'Instalação',
            dataServ: somarDiasISO(hoje, -410),
            dataServFmt: formatarDataBR(somarDiasISO(hoje, -410)),
            dataFimISO: fimAntigo,
            dataFimFmt: formatarDataBR(fimAntigo),
            garantiaDias: 365,
            desc: 'Instalação completa de Cassete Daikin 36.000 BTU na sala de reuniões principal com teste de vácuo e estanqueidade.',
            obs: 'Garantia anual de instalação concluída.',
            tecnico: 'Rhaony',
            crea: 'CREA-SP Autorizado',
            emissao: formatarDataBR(somarDiasISO(hoje, -410)),
            status: 'finalizado'
          };
          db[l1.numLaudo] = l1;
          db[l1.os] = l1;
          db[l2.numLaudo] = l2;
          db[l2.os] = l2;
          localStorage.setItem('klimatek_laudos_db', JSON.stringify(db));
        if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_laudos_db', db);
        }
      } catch (e) {}
    }

    function classificarStatusLaudoItem(L) {
      if (L.status === 'aberto' || L.status === 'andamento') {
        return { estado: 'andamento', dias: null };
      }
      if (L.dataFimISO) {
        const diff = calcularDiffDiasHoje(L.dataFimISO);
        if (diff !== null) {
          return diff >= 0 ? { estado: 'ativa', dias: diff } : { estado: 'expirada', dias: diff };
        }
      }
      return { estado: 'ativa', dias: null };
    }

    function obterLaudosDoCliente(clienteObj) {
      inicializarLaudosExemploCliente();
      if (!clienteObj) return [];

      const nomeNorm  = (clienteObj.nome || '').trim().toLowerCase();
      const emailNorm = (clienteObj.email || '').trim().toLowerCase();
      const telDig    = (clienteObj.telefone || '').replace(/\D/g, '');
      const osHist    = Array.isArray(clienteObj.osHistorico) ? clienteObj.osHistorico.map(s => String(s).toUpperCase()) : [];

      const mapa = new Map();

      const pertence = (item) => {
        if (!item) return false;
        const iNome  = (item.cliente || '').trim().toLowerCase();
        const iEmail = (item.email || '').trim().toLowerCase();
        const iTel   = (item.telefone || '').replace(/\D/g, '');
        const iOS    = String(item.os || item.id || '').toUpperCase();
        if (osHist.length > 0 && iOS && osHist.includes(iOS)) return true;
        if (emailNorm && iEmail && emailNorm === iEmail) return true;
        if (telDig.length >= 8 && iTel.length >= 8 && telDig.slice(-8) === iTel.slice(-8)) return true;
        if (nomeNorm && iNome && iNome === nomeNorm) return true;
        return false;
      };

      // 1. Laudos emitidos no banco klimatek_laudos_db
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        Object.values(db).forEach(L => {
          if (pertence(L)) {
            const chave = String(L.os || L.numLaudo || Math.random()).toUpperCase();
            // Prioriza laudo finalizado sobre rascunho/aberto
            const prev = mapa.get(chave);
            if (!prev || (prev.status !== 'finalizado' && L.status === 'finalizado')) {
              mapa.set(chave, L);
            }
          }
        });
      } catch (e) {}

      // 2. Ordens de Serviço em klimatek_os_db que ainda não estão no banco de laudos
      try {
        const listaOS = obterListaOS();
        listaOS.forEach(os => {
          if (pertence(os)) {
            const chave = String(os.id).toUpperCase();
            if (!mapa.has(chave)) {
              const numL = os.numLaudo || os.laudoNum || `KTK-${new Date().getFullYear()}-${os.id.replace(/\D/g, '')}`;
              mapa.set(chave, {
                numLaudo: numL,
                os: os.id,
                cliente: os.cliente,
                cpf: os.cpf || '—',
                telefone: os.telefone || '',
                email: os.email || '—',
                endereco: os.endereco || '',
                marca: os.marca || 'A definir',
                modelo: os.modelo || '—',
                btu: os.btu || '—',
                tipoEq: os.tipoEq || 'Split',
                tipoServ: os.tipoServ || 'Serviço AMPLIX',
                dataServ: os.dataAgendada || obterHojeISO(),
                dataServFmt: os.dataServFmt || formatarDataBR(os.dataAgendada),
                dataFimFmt: os.status === 'finalizado' ? 'Garantia ativa conforme laudo' : 'Ativada após conclusão técnica',
                desc: os.desc || 'Atendimento técnico AMPLIX.',
                obs: '—',
                tecnico: os.tecnicoNome || 'Equipe AMPLIX',
                crea: 'CREA-SP Autorizado',
                emissao: formatarDataBR(os.dataAgendada || obterHojeISO()),
                status: os.status || 'aberto'
              });
            }
          }
        });
      } catch (e) {}

      const resultado = Array.from(mapa.values()).map(item => {
        const info = classificarStatusLaudoItem(item);
        return { ...item, _estado: info.estado, _dias: info.dias };
      });

      // Ordena: mais recentes primeiro
      resultado.sort((a, b) => String(b.dataServ || '').localeCompare(String(a.dataServ || '')));
      return resultado;
    }

    function gerarUrlQRCliente(cliente) {
      const urlBase = window.location.origin + window.location.pathname;
      const laudos = obterLaudosDoCliente(cliente);
      // Payload compacto para funcionar inclusive em outro dispositivo sem banco compartilhado
      const compacto = {
        id: cliente.id,
        nome: cliente.nome,
        telefone: cliente.telefone || '',
        endereco: cliente.endereco || '',
        laudos: laudos.slice(0, 8).map(l => ({
          numLaudo: l.numLaudo,
          os: l.os,
          marca: l.marca,
          btu: l.btu,
          tipoServ: l.tipoServ,
          dataServFmt: l.dataServFmt,
          dataFimISO: l.dataFimISO || '',
          dataFimFmt: l.dataFimFmt || '',
          tecnico: l.tecnico || '',
          status: l.status || 'finalizado',
          desc: (l.desc || '').slice(0, 120)
        }))
      };
      let cd = '';
      try { cd = btoa(encodeURIComponent(JSON.stringify(compacto))); } catch (e) {}
      const urlPortal = `${urlBase}?cliente=${encodeURIComponent(cliente.id)}&cn=${encodeURIComponent(cliente.nome)}${cd && cd.length < 1800 ? '&cd=' + encodeURIComponent(cd) : ''}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=8&data=${encodeURIComponent(urlPortal)}`;
      return { urlPortal, qrUrl, qtdLaudos: laudos.length };
    }

    function abrirModalQRCliente(clienteId) {
      const c = obterListaCRM().find(item => item.id === clienteId);
      if (!c) return;
      const { urlPortal, qrUrl, qtdLaudos } = gerarUrlQRCliente(c);
      clienteQRAtual = { ...c, urlPortal, qrUrl, qtdLaudos };

      document.getElementById('qr-cli-nome').textContent = c.nome;
      document.getElementById('qr-cli-id').textContent = `${c.id} • ${c.telefone || 'Cliente AMPLIX'}`;
      document.getElementById('qr-cli-qtd-laudos').textContent = `${qtdLaudos} ${qtdLaudos === 1 ? 'laudo / serviço vinculado' : 'laudos / serviços vinculados'} no portal`;
      document.getElementById('qr-cli-img').src = qrUrl;

      abrirModal('modal-qr-cliente');
    }

    function abrirPortalClienteAtual() {
      if (!clienteQRAtual) return;
      fecharModal('modal-qr-cliente');
      abrirPortalDoCliente(clienteQRAtual);
    }

    function copiarLinkPortalCliente() {
      if (!clienteQRAtual || !clienteQRAtual.urlPortal) return;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(clienteQRAtual.urlPortal).then(() => {
          alert('✅ Link exclusivo do Portal de Laudos copiado! Você já pode colar e enviar para o cliente.');
        });
      } else {
        prompt('Copie o link exclusivo do Portal do Cliente:', clienteQRAtual.urlPortal);
      }
    }

    function enviarPortalClienteWhatsApp() {
      if (!clienteQRAtual) return;
      const tel = (clienteQRAtual.telefone || '').replace(/\D/g, '');
      const msg = `Olá *${clienteQRAtual.nome}*! ❄️\n\nAqui está o acesso ao seu *Portal Exclusivo de Garantias AMPLIX*, onde você pode consultar todos os seus laudos técnicos emitidos, validades e baixar os certificados em PDF:\n\n🔗 ${clienteQRAtual.urlPortal}\n\nQualquer dúvida, estamos à disposição!`;
      abrirWhatsAppOficialCliente(clienteQRAtual.telefone, msg, `Portal Cliente ${clienteQRAtual.nome}`);
    }

    function imprimirEtiquetaQRCliente() {
      if (!clienteQRAtual) return;
      const C = clienteQRAtual;
      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;
      const faviconAbsUrl = new URL('imgamplix/favicon-amplix-192.png', window.location.href).href;

      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Etiqueta QR Exclusiva — ${C.nome}</title>
<link rel="icon" type="image/svg+xml" href="${faviconAbsUrl}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&family=Orbitron:wght@700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',sans-serif;background:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px}
  .sticker{width:380px;height:240px;background:linear-gradient(150deg,#ffffff 0%,#eef7ff 100%);border:2.5px solid #0284c7;border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 12px 28px rgba(15,23,42,0.16)}
  .hdr{display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid #bae6fd;padding-bottom:8px}
  .badge{background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;font-family:'Orbitron',sans-serif;font-size:8px;font-weight:900;padding:4px 8px;border-radius:5px;letter-spacing:0.06em;text-transform:uppercase}
  .body{display:flex;align-items:center;gap:14px;margin:6px 0}
  .qr{background:#fff;padding:6px;border-radius:10px;border:1.5px solid #bae6fd;flex-shrink:0}
  .qr img{width:96px;height:96px;display:block}
  .info h3{font-size:12px;font-weight:800;color:#0b1324;margin-bottom:4px}
  .info p{font-size:9.5px;color:#475569;line-height:1.35;margin-bottom:6px}
  .pill{display:inline-block;background:#dcfce7;border:1px solid #86efac;color:#15803d;font-size:8.5px;font-weight:800;padding:3px 8px;border-radius:100px}
  .ftr{border-top:1px solid #e2e8f0;padding-top:6px;display:flex;justify-content:space-between;font-size:8.5px;color:#64748b}
  .ftr strong{color:#0284c7}
  @media print{body{background:#fff;padding:0;min-height:auto}.sticker{box-shadow:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>
</head>
<body>
  <div class="sticker">
    <div class="hdr">
      <img src="${logoAbsUrl}" alt="AMPLIX" style="height:26px;width:auto;display:block;" />
      <div class="badge">PORTAL DE LAUDOS</div>
    </div>
    <div class="body">
      <div class="qr"><img src="${C.qrUrl}" alt="QR Code Cliente" /></div>
      <div class="info">
        <div style="font-size:8px;font-weight:800;color:#0284c7;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:3px;">📱 Aponte a câmera do celular</div>
        <h3>${C.nome}</h3>
        <p>Acesse o banco de dados com <strong>todos os seus Laudos de Garantia</strong>, históricos técnicos e PDFs oficiais.</p>
        <div class="pill">🛡️ ID: ${C.id}</div>
      </div>
    </div>
    <div class="ftr">
      <span>Suporte Técnico: <strong>(11) 99869-5746</strong></span>
      <span><strong>AMPLIX</strong> Climatização</span>
    </div>
  </div>
  <script>window.onload = function(){ setTimeout(() => window.print(), 450); };<\/script>
</body>
</html>`;
      const win = window.open('', '_blank', 'width=500,height=380');
      if (!win) { alert('Permita pop-ups para imprimir a etiqueta QR do cliente.'); return; }
      win.document.open(); win.document.write(html); win.document.close();
    }

    function abrirPortalClienteModoGerente(clienteIdPreferido = null) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Acesso direto ao Portal do Cliente exclusivo para Gerentes.');
        return;
      }
      const lista = typeof obterListaCRM === 'function' ? obterListaCRM() : [];
      if (lista.length === 0) {
        alert('Ainda não há clientes cadastrados no CRM para visualizar no Portal do Cliente.');
        return;
      }
      const alvo = (clienteIdPreferido && lista.find(c => c.id === clienteIdPreferido))
        || (portalClienteAtual && lista.find(c => c.id === portalClienteAtual.id))
        || lista[0];
      abrirPortalDoCliente(alvo);
    }

    function trocarClientePortalGerente(clienteId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const c = (typeof obterListaCRM === 'function' ? obterListaCRM() : []).find(item => item.id === clienteId);
      if (c) abrirPortalDoCliente(c);
    }

    function abrirPortalDoCliente(clienteIdOuObj, laudosExtrasFallback = null) {
      let cliente = null;
      if (typeof clienteIdOuObj === 'string') {
        cliente = obterListaCRM().find(c => c.id === clienteIdOuObj);
      } else if (clienteIdOuObj && typeof clienteIdOuObj === 'object') {
        cliente = clienteIdOuObj;
      }
      if (!cliente) return;

      portalClienteAtual = cliente;
      filtroPortalClienteAtual = 'todos';

      let laudos = obterLaudosDoCliente(cliente);
      if (laudos.length === 0 && Array.isArray(laudosExtrasFallback) && laudosExtrasFallback.length > 0) {
        laudos = laudosExtrasFallback.map(l => {
          const info = classificarStatusLaudoItem(l);
          return { ...l, cliente: cliente.nome, telefone: cliente.telefone, endereco: cliente.endereco, _estado: info.estado, _dias: info.dias };
        });
      }
      portalClienteLaudos = laudos;

      document.getElementById('pcli-nome').textContent = cliente.nome || 'Cliente AMPLIX';
      document.getElementById('pcli-tel').textContent  = '📞 ' + (cliente.telefone || 'Não informado') + (cliente.email ? ' • ✉️ ' + cliente.email : '');
      document.getElementById('pcli-end').textContent  = '📍 ' + (cliente.endereco || 'Endereço não informado');
      document.getElementById('pcli-id').textContent   = cliente.id || 'AMPLIX';

      const btnSair = document.getElementById('btn-pcli-sair');
      if (btnSair) btnSair.style.display = localStorage.getItem('klimatek_cliente_sessao') ? 'inline-flex' : 'none';

      // Modo Gerente: exibe seletor rápido para alternar entre qualquer cliente do CRM sem precisar de senha
      const gerWrap = document.getElementById('pcli-gerente-seletor-wrap');
      const gerSel = document.getElementById('pcli-gerente-seletor');
      const ehGerente = typeof tecnicoLogado !== 'undefined' && tecnicoLogado && tecnicoLogado.cargo === 'gerente';
      if (gerWrap && gerSel) {
        if (ehGerente) {
          const todosCli = typeof obterListaCRM === 'function' ? obterListaCRM() : [];
          gerSel.innerHTML = todosCli.map(c =>
            `<option value="${escHtml(c.id)}" ${c.id === cliente.id ? 'selected' : ''}>${escHtml(c.nome || c.email || c.id)}</option>`
          ).join('');
          gerWrap.style.display = 'inline-flex';
        } else {
          gerWrap.style.display = 'none';
        }
      }

      const buscaEl = document.getElementById('pcli-busca');
      if (buscaEl) buscaEl.value = '';

      document.querySelectorAll('#pcli-sec-laudos .os-filter-btn').forEach(b => b.classList.remove('active'));
      const fltTodos = document.getElementById('pcli-flt-todos');
      if (fltTodos) fltTodos.classList.add('active');

      trocarAbaInternaPortalCliente('laudos');
      renderizarLaudosPortalCliente();
      renderizarBIPortalCliente();
      renderizarLinhaDoTempoPortalCliente();
      renderizarDocsPortalCliente();
      if (typeof resetarChatBotCliente === 'function') resetarChatBotCliente();
      if (typeof ativarModoPWACliente === 'function') ativarModoPWACliente();
      if (typeof atualizarBotaoPushCliente === 'function') atualizarBotaoPushCliente();
      if (typeof verificarAvisosPushCliente === 'function') verificarAvisosPushCliente();
      abrirModal('modal-portal-cliente');
    }

    /* ==================== ASSISTENTE IA DO PORTAL DO CLIENTE (ISOLADO POR CLIENTE) ==================== */
    let pcliBotHistorico = [];

    function resetarChatBotCliente() {
      pcliBotHistorico = [];
      const win = document.getElementById('pcli-bot-window');
      if (win) win.classList.remove('open');
      const msgs = document.getElementById('pcli-bot-msgs');
      const sub  = document.getElementById('pcli-bot-sub');
      const nomeCli = (portalClienteAtual && portalClienteAtual.nome) ? portalClienteAtual.nome : 'Cliente';
      if (sub) sub.textContent = `Privado • Apenas dados de ${nomeCli}`;
      if (msgs) {
        msgs.innerHTML = '';
        adicionarBolhaBotCliente('bot', `Olá, ${nomeCli}! 👋\nSou o Assistente IA da AMPLIX. Tenho acesso exclusivo aos seus laudos, garantias, ordens de serviço, orçamentos e notas fiscais.\n\nComo posso te ajudar hoje?`);
      }
    }

    function alternarChatBotCliente(forcar) {
      const win = document.getElementById('pcli-bot-window');
      if (!win) return;
      const abrir = (typeof forcar === 'boolean') ? forcar : !win.classList.contains('open');
      win.classList.toggle('open', abrir);
      if (abrir) {
        const msgs = document.getElementById('pcli-bot-msgs');
        if (msgs && msgs.children.length === 0) resetarChatBotCliente();
        setTimeout(() => document.getElementById('pcli-bot-input')?.focus(), 120);
      }
    }

    function adicionarBolhaBotCliente(role, texto) {
      const msgs = document.getElementById('pcli-bot-msgs');
      if (!msgs) return null;
      const div = document.createElement('div');
      div.className = 'pcli-bot-msg ' + (role === 'user' ? 'user' : 'bot');
      div.textContent = texto;
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      return div;
    }

    function montarContextoSeguroClienteBot() {
      if (!portalClienteAtual) return {};
      const c = portalClienteAtual;
      const nomeNorm = String(c.nome || '').trim().toLowerCase();
      const emailNorm = String(c.email || '').trim().toLowerCase();
      const telNorm = String(c.telefone || '').replace(/\D/g, '');
      const pertence = (obj) => {
        if (!obj) return false;
        const n = String(obj.cliente || obj.nome || '').trim().toLowerCase();
        const em = String(obj.email || '').trim().toLowerCase();
        const t = String(obj.telefone || '').replace(/\D/g, '');
        if (emailNorm && em && em === emailNorm) return true;
        if (telNorm.length >= 8 && t.length >= 8 && t.slice(-8) === telNorm.slice(-8)) return true;
        if (nomeNorm && n && n === nomeNorm) return true;
        return false;
      };

      const laudos = (portalClienteLaudos || []).map(l => ({
        codigo: l.numLaudo || l.os || '',
        servico: l.tipoServ || '',
        equipamento: `${l.marca || ''} ${l.btu || ''}`.trim(),
        tecnico: l.tecnico || '',
        dataServico: l.dataServFmt || l.dataServStr || '',
        garantiaAte: l.dataFimFmt || '',
        statusGarantia: l._estado || l.status || '',
        diasRestantes: l._dias || 0
      }));

      const ordens = obterListaOS().filter(pertence).map(o => ({
        id: o.id,
        servico: o.tipoServ || '',
        status: o.status || '',
        dataAgendada: o.dataAgendada ? formatarDataBR(o.dataAgendada) : '',
        tecnico: o.tecnicoNome || 'A definir',
        inicioTrajeto: o.inicioAtendimentoEm || '',
        chegada: o.checkinHora || '',
        termino: o.checkoutHora || '',
        temNotaFiscal: Boolean(o.nfArquivoNome),
        notaFiscalArquivo: o.nfArquivoNome || ''
      }));

      const orcamentos = obterListaOrcamentos().filter(pertence).map(o => ({
        id: o.id,
        status: o.status || 'pendente',
        total: formatarMoedaBR(o.total || 0),
        emissao: o.dataEmissao ? formatarDataBR(o.dataEmissao) : '',
        pagamento: o.pagamento || '',
        garantia: o.garantia || ''
      }));

      return {
        cliente: {
          nome: c.nome || '',
          email: c.email || '',
          telefone: c.telefone || '',
          endereco: c.endereco || ''
        },
        resumo: {
          totalLaudos: laudos.length,
          garantiasAtivas: laudos.filter(l => l.statusGarantia === 'ativa').length,
          totalOrdensServico: ordens.length,
          totalNotasFiscais: ordens.filter(o => o.temNotaFiscal).length,
          totalOrcamentos: orcamentos.length
        },
        laudos,
        ordensServico: ordens,
        orcamentos
      };
    }

    function responderBotLocalFallback(pergunta, ctx) {
      const p = String(pergunta || '').toLowerCase();
      const cli = ctx.cliente?.nome || 'Cliente';
      const laudos = ctx.laudos || [];
      const osList = ctx.ordensServico || [];
      const orcs   = ctx.orcamentos || [];

      if (p.includes('garantia') || p.includes('laudo')) {
        const ativas = laudos.filter(l => l.statusGarantia === 'ativa');
        if (ativas.length === 0) {
          return `${cli}, no momento você possui ${laudos.length} registro(s) de laudo e nenhuma garantia ativa listada. Você pode conferir todos os detalhes na aba "Meus Laudos & Garantias".`;
        }
        const linhas = ativas.map(l => `• ${l.codigo} (${l.equipamento || l.servico}) — válida até ${l.garantiaAte}`).join('\n');
        return `${cli}, você tem ${ativas.length} garantia(s) ativa(s):\n\n${linhas}\n\nPara baixar o PDF ou ver as fotos Antes × Depois, clique no laudo desejado na aba "Meus Laudos & Garantias".`;
      }

      if (p.includes('nota') || p.includes('nf') || p.includes('orçamento') || p.includes('orcamento') || p.includes('proposta')) {
        const nfs = osList.filter(o => o.temNotaFiscal);
        const linhasNf = nfs.length ? nfs.map(o => `• NF da O.S. ${o.id} (${o.notaFiscalArquivo})`).join('\n') : '• Nenhuma Nota Fiscal anexada ainda.';
        const linhasOrc = orcs.length ? orcs.slice(0, 5).map(o => `• ${o.id} — ${o.total} (${o.status})`).join('\n') : '• Nenhum orçamento encontrado.';
        return `Resumo de documentos de ${cli}:\n\n🧾 Notas Fiscais:\n${linhasNf}\n\n📋 Orçamentos:\n${linhasOrc}\n\nAcesse todos para download na aba "Notas Fiscais & Orçamentos"!`;
      }

      if (p.includes('atendimento') || p.includes('serviço') || p.includes('servico') || p.includes('os') || p.includes('tecnico') || p.includes('técnico')) {
        if (osList.length === 0) return `${cli}, não encontrei Ordens de Serviço registradas ainda.`;
        const linhas = osList.slice(0, 5).map(o => `• ${o.id} (${o.servico}) — Status: ${o.status} • Data: ${o.dataAgendada || 'A confirmar'} • Técnico: ${o.tecnico}`).join('\n');
        return `Seus últimos atendimentos (${osList.length} no total):\n\n${linhas}\n\nVeja o histórico cronológico completo na aba "Minha Linha do Tempo".`;
      }

      return `Olá ${cli}! Na sua conta AMPLIX constam:\n• ${ctx.resumo?.totalLaudos || 0} laudo(s) (${ctx.resumo?.garantiasAtivas || 0} garantia(s) ativa(s))\n• ${ctx.resumo?.totalOrdensServico || 0} ordem(ns) de serviço\n• ${ctx.resumo?.totalNotasFiscais || 0} nota(s) fiscal(is) e ${ctx.resumo?.totalOrcamentos || 0} orçamento(s)\n\nPergunte sobre suas garantias, atendimentos, notas fiscais ou orçamentos — ou chame nossa equipe no WhatsApp oficial (+55 11 99869-5746)!`;
    }

    function enviarMensagemBotClienteForm(e) {
      if (e) e.preventDefault();
      const inp = document.getElementById('pcli-bot-input');
      if (!inp) return;
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      enviarMensagemBotCliente(txt);
    }

    async function enviarMensagemBotCliente(texto) {
      const pergunta = String(texto || '').trim();
      if (!pergunta || !portalClienteAtual) return;

      adicionarBolhaBotCliente('user', pergunta);
      const loadingEl = adicionarBolhaBotCliente('bot', '⏳ Consultando seus dados...');
      const btn = document.getElementById('pcli-bot-send');
      if (btn) btn.disabled = true;

      const ctx = montarContextoSeguroClienteBot();
      let respostaFinal = '';

      try {
        const res = await fetch('/api/ai/cliente', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pergunta,
            contextoCliente: ctx,
            historico: pcliBotHistorico.slice(-6)
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data && data.ok && data.resposta) {
          respostaFinal = data.resposta;
        } else {
          respostaFinal = responderBotLocalFallback(pergunta, ctx);
        }
      } catch (e) {
        respostaFinal = responderBotLocalFallback(pergunta, ctx);
      } finally {
        if (btn) btn.disabled = false;
      }

      if (loadingEl) loadingEl.textContent = respostaFinal;
      pcliBotHistorico.push({ role: 'user', texto: pergunta });
      pcliBotHistorico.push({ role: 'bot', texto: respostaFinal });
      const msgs = document.getElementById('pcli-bot-msgs');
      if (msgs) msgs.scrollTop = msgs.scrollHeight;
    }

    function trocarAbaInternaPortalCliente(aba) {
      const abas = ['laudos', 'bi', 'timeline', 'docs', 'app'];
      abas.forEach(a => {
        const sec = document.getElementById('pcli-sec-' + a);
        const btn = document.getElementById('pcli-view-btn-' + a);
        const bnav = document.getElementById('pcli-bnav-' + a);
        if (sec) sec.style.display = (a === aba) ? 'block' : 'none';
        if (btn) btn.classList.toggle('active', a === aba);
        if (bnav) bnav.classList.toggle('active', a === aba);
      });
      if (aba === 'bi') renderizarBIPortalCliente();
      if (aba === 'timeline') renderizarLinhaDoTempoPortalCliente();
      if (aba === 'docs') renderizarDocsPortalCliente();
      if (aba === 'app' && typeof ativarModoPWACliente === 'function') ativarModoPWACliente();
    }

    /* ==================== GRÁFICOS BI DINÂMICOS DO CLIENTE (100% PRIVADO) ==================== */
    function renderizarBIPortalCliente() {
      const root = document.getElementById('pcli-bi-root');
      if (!root || !portalClienteAtual) return;

      const c = portalClienteAtual;
      const nomeNorm = String(c.nome || '').trim().toLowerCase();
      const emailNorm = String(c.email || '').trim().toLowerCase();
      const telNorm = String(c.telefone || '').replace(/\D/g, '');
      const pertence = (obj) => {
        if (!obj) return false;
        const n = String(obj.cliente || obj.nome || '').trim().toLowerCase();
        const em = String(obj.email || '').trim().toLowerCase();
        const t = String(obj.telefone || '').replace(/\D/g, '');
        if (emailNorm && em && em === emailNorm) return true;
        if (telNorm.length >= 8 && t.length >= 8 && t.slice(-8) === telNorm.slice(-8)) return true;
        if (nomeNorm && n && n === nomeNorm) return true;
        return false;
      };

      const laudos = portalClienteLaudos || [];
      const ordens = obterListaOS().filter(pertence);
      const orcamentos = obterListaOrcamentos().filter(pertence);

      // 1. Garantias (Donut)
      const gAtivas = laudos.filter(l => l._estado === 'ativa').length;
      const gAndamento = laudos.filter(l => l._estado === 'andamento').length;
      const gExpiradas = laudos.filter(l => l._estado === 'expirada').length;
      const gTotal = laudos.length;
      const pctProtegido = gTotal > 0 ? Math.round(((gAtivas + gAndamento) / gTotal) * 100) : 100;

      // 2. Investimento total do cliente (orçamentos aprovados)
      const orcAprov = orcamentos.filter(o => o.status === 'aprovado');
      const totalInvestido = orcAprov.reduce((s, o) => s + Number(o.total || o.valor || 0), 0);
      const qtdNFs = ordens.filter(o => o.nfArquivoNome).length;

      // 3. Equipamentos únicos + próxima manutenção
      const equipMap = {};
      laudos.forEach(l => {
        const eq = `${l.marca || 'Ar-Condicionado'} ${l.btu && l.btu !== '—' ? l.btu : ''}`.trim();
        equipMap[eq] = (equipMap[eq] || 0) + 1;
      });
      const totalEquip = Object.keys(equipMap).length || ordens.length;

      const ativasComDias = laudos.filter(l => l._estado === 'ativa' && typeof l._dias === 'number').sort((a, b) => a._dias - b._dias);
      const proxVenc = ativasComDias[0] || null;
      const proxTexto = proxVenc
        ? `${proxVenc._dias} dia(s)`
        : (gExpiradas > 0 ? 'Preventiva recomendada' : 'Em dia');
      const proxSub = proxVenc
        ? `Próxima validade: ${proxVenc.dataFimFmt || '—'} (${proxVenc.marca || 'Equipamento'})`
        : (gExpiradas > 0 ? 'Agende sua higienização preventiva PMOC' : 'Todos os serviços acompanhados pela AMPLIX');

      // 4. Série dos últimos 6 meses (Atendimentos + Investimento)
      const mesesNomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      const agora = new Date();
      const serie6m = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
        const pref = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const qtdOsM = ordens.filter(o => String(o.dataAgendada || o.dataCriacao || '').startsWith(pref)).length;
        const qtdLaudM = laudos.filter(l => String(l.dataServStr || l.dataServ || '').startsWith(pref)).length;
        const invM = orcAprov.filter(o => String(o.dataEmissao || o.data || '').startsWith(pref)).reduce((s, o) => s + Number(o.total || o.valor || 0), 0);
        serie6m.push({
          label: `${mesesNomes[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`,
          qtd: Math.max(qtdOsM, qtdLaudM),
          valor: invM
        });
      }
      const maxQtd = Math.max(1, ...serie6m.map(m => m.qtd));

      // SVG Barras 6 meses
      const barW = 46;
      const gap = 22;
      const chartW = serie6m.length * (barW + gap) + 30;
      const chartH = 155;
      const barsSvg = `
        <svg viewBox="0 0 ${chartW} ${chartH}" style="width:100%;height:auto;display:block;overflow:visible;">
          <defs>
            <linearGradient id="pcliBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#38bdf8"/>
              <stop offset="100%" stop-color="#2563eb"/>
            </linearGradient>
          </defs>
          <line x1="12" y1="122" x2="${chartW - 12}" y2="122" stroke="#e2e8f0" stroke-width="1.5"/>
          ${serie6m.map((m, idx) => {
            const x = 18 + idx * (barW + gap);
            const h = m.qtd > 0 ? Math.max(14, Math.round((m.qtd / maxQtd) * 86)) : 4;
            const y = 122 - h;
            return `
              <g>
                <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="7" fill="${m.qtd > 0 ? 'url(#pcliBarGrad)' : '#e2e8f0'}"/>
                <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="800" fill="${m.qtd > 0 ? '#0369a1' : '#94a3b8'}">${m.qtd}</text>
                <text x="${x + barW / 2}" y="140" text-anchor="middle" font-size="10.5" font-weight="700" fill="#64748b">${m.label}</text>
              </g>
            `;
          }).join('')}
        </svg>
      `;

      // SVG Donut Garantias
      const r = 52;
      const circ = 2 * Math.PI * r;
      const segs = [
        { val: gAtivas, cor: '#16a34a', lbl: '✅ Garantias Ativas' },
        { val: gAndamento, cor: '#0ea5e9', lbl: '🔧 Em Atendimento' },
        { val: gExpiradas, cor: '#f59e0b', lbl: '⚠️ Expiradas / Revisar' }
      ];
      let offset = 0;
      const donutArcs = gTotal > 0 ? segs.map(s => {
        if (s.val <= 0) return '';
        const dash = (s.val / gTotal) * circ;
        const arc = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${s.cor}" stroke-width="18" stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 70 70)"/>`;
        offset += dash;
        return arc;
      }).join('') : `<circle cx="70" cy="70" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="18"/>`;

      const donutSvg = `
        <svg viewBox="0 0 140 140" style="width:144px;height:144px;flex-shrink:0;">
          <circle cx="70" cy="70" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="18"/>
          ${donutArcs}
          <text x="70" y="66" text-anchor="middle" font-size="22" font-weight="900" fill="#0b1324">${pctProtegido}%</text>
          <text x="70" y="83" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">PROTEGIDO</text>
        </svg>
      `;

      // 5. Serviços por tipo (Barras Horizontais)
      const tipoMap = {};
      [...laudos, ...ordens].forEach(item => {
        const tp = String(item.tipoServ || item.servico || 'Climatização / PMOC').trim();
        tipoMap[tp] = (tipoMap[tp] || 0) + 1;
      });
      const tiposOrdenados = Object.entries(tipoMap).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const totalTipos = tiposOrdenados.reduce((s, [, v]) => s + v, 0) || 1;
      const coresBarras = ['#0284c7', '#16a34a', '#7c3aed', '#f59e0b', '#ec4899'];

      const servicosHtml = tiposOrdenados.length > 0 ? tiposOrdenados.map(([nome, qtd], i) => {
        const pct = Math.round((qtd / totalTipos) * 100);
        return `
          <div class="pcli-bi-bar-row">
            <div class="pcli-bi-bar-meta">
              <span>${escHtml(nome)}</span>
              <span style="color:#0369a1;">${qtd} (${pct}%)</span>
            </div>
            <div class="pcli-bi-bar-track">
              <div class="pcli-bi-bar-fill" style="width:${pct}%;background:${coresBarras[i % coresBarras.length]};"></div>
            </div>
          </div>
        `;
      }).join('') : `<div style="font-size:0.8rem;color:#64748b;text-align:center;padding:18px;">Seus serviços aparecerão aqui assim que realizados.</div>`;

      // 6. Termômetro de Garantia por Equipamento
      const termometroHtml = laudos.length > 0 ? laudos.slice(0, 6).map(l => {
        const eq = `${l.marca || 'Equipamento'} ${l.btu && l.btu !== '—' ? '• ' + l.btu : ''}`.trim();
        let pct = 100, cor = '#16a34a', statusTxt = 'Garantia Ativa';
        if (l._estado === 'expirada') {
          pct = 8; cor = '#ef4444'; statusTxt = 'Expirada — Recomenda-se revisão';
        } else if (l._estado === 'andamento') {
          pct = 50; cor = '#0ea5e9'; statusTxt = 'Em atendimento técnico';
        } else if (typeof l._dias === 'number') {
          const base = Number(l.garantiaDias || 180);
          pct = Math.max(12, Math.min(100, Math.round((l._dias / base) * 100)));
          cor = l._dias <= 30 ? '#f59e0b' : '#16a34a';
          statusTxt = `Restam ${l._dias} dia(s) • até ${l.dataFimFmt || '—'}`;
        }
        return `
          <div class="pcli-bi-bar-row">
            <div class="pcli-bi-bar-meta">
              <span>❄️ ${escHtml(eq)} <span style="color:#64748b;font-weight:600;">(${escHtml(l.numLaudo || l.os || '')})</span></span>
              <span style="color:${cor};font-size:0.72rem;">${escHtml(statusTxt)}</span>
            </div>
            <div class="pcli-bi-bar-track">
              <div class="pcli-bi-bar-fill" style="width:${pct}%;background:${cor};"></div>
            </div>
          </div>
        `;
      }).join('') : `<div style="font-size:0.8rem;color:#64748b;text-align:center;padding:18px;">Nenhum laudo de equipamento registrado ainda.</div>`;

      const msgAgendar = encodeURIComponent(`Olá AMPLIX! Vi no meu Painel BI do Portal do Cliente (${c.nome || ''}) e gostaria de agendar uma manutenção preventiva.`);

      root.innerHTML = `
        <div class="pcli-bi-header">
          <div>
            <div style="font-size:0.68rem;font-weight:800;letter-spacing:0.06em;color:#7dd3fc;text-transform:uppercase;">📊 Inteligência Exclusiva da Sua Conta</div>
            <h3 style="font-family:var(--font-heading);font-size:1.12rem;margin:4px 0 2px;color:#ffffff;">Meu Painel BI de Climatização</h3>
            <div style="font-size:0.78rem;color:#cbd5e1;">Acompanhe em tempo real a saúde das suas garantias, histórico de atendimentos e cuidados dos seus equipamentos.</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" onclick="exportarExcelPortalCliente()"
              style="padding:9px 15px;border-radius:10px;border:1px solid rgba(56,189,248,0.55);background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff;font-size:0.78rem;font-weight:800;cursor:pointer;white-space:nowrap;">
              📊 Baixar Excel Completo
            </button>
            <a href="https://wa.me/5511998695746?text=${msgAgendar}" target="_blank" rel="noopener"
              style="padding:9px 15px;border-radius:10px;background:linear-gradient(135deg,#25d366,#16a34a);color:#fff;font-size:0.78rem;font-weight:800;text-decoration:none;white-space:nowrap;">
              📅 Agendar Preventiva
            </a>
          </div>
        </div>

        <div class="pcli-bi-insights">
          <div class="pcli-bi-insight" style="border-top:4px solid #16a34a;">
            <div class="pcli-bi-insight-lbl">🛡️ Saúde das Garantias</div>
            <div class="pcli-bi-insight-val" style="color:#15803d;">${pctProtegido}%</div>
            <div class="pcli-bi-insight-sub">${gAtivas} ativa(s) de ${gTotal} laudo(s) registrado(s)</div>
          </div>
          <div class="pcli-bi-insight" style="border-top:4px solid #0ea5e9;">
            <div class="pcli-bi-insight-lbl">❄️ Equipamentos / Serviços</div>
            <div class="pcli-bi-insight-val" style="color:#0369a1;">${totalEquip}</div>
            <div class="pcli-bi-insight-sub">${ordens.length} O.S. • ${qtdNFs} Nota(s) Fiscal(is)</div>
          </div>
          <div class="pcli-bi-insight" style="border-top:4px solid #7c3aed;">
            <div class="pcli-bi-insight-lbl">💰 Total Investido</div>
            <div class="pcli-bi-insight-val" style="color:#6d28d9;">${formatarMoedaBR(totalInvestido)}</div>
            <div class="pcli-bi-insight-sub">${orcAprov.length} proposta(s) aprovada(s)</div>
          </div>
          <div class="pcli-bi-insight" style="border-top:4px solid #f59e0b;">
            <div class="pcli-bi-insight-lbl">📅 Próxima Revisão</div>
            <div class="pcli-bi-insight-val" style="color:#b45309;font-size:1.05rem;">${escHtml(proxTexto)}</div>
            <div class="pcli-bi-insight-sub">${escHtml(proxSub)}</div>
          </div>
        </div>

        <div class="pcli-bi-grid">
          <div class="pcli-bi-card">
            <div class="pcli-bi-card-head">
              <div>
                <h4 class="pcli-bi-card-title">🛡️ Saúde das Minhas Garantias</h4>
                <p class="pcli-bi-card-sub">Distribuição atual de todos os seus certificados PMOC</p>
              </div>
              <span class="pcli-bi-pill">${gTotal} Total</span>
            </div>
            <div class="pcli-bi-donut-wrap">
              ${donutSvg}
              <div class="pcli-bi-leg">
                ${segs.map(s => `
                  <div class="pcli-bi-leg-item">
                    <span style="display:inline-flex;align-items:center;gap:7px;">
                      <span style="width:10px;height:10px;border-radius:999px;background:${s.cor};display:inline-block;"></span>
                      ${s.lbl}
                    </span>
                    <strong style="color:${s.cor};">${s.val}</strong>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="pcli-bi-card">
            <div class="pcli-bi-card-head">
              <div>
                <h4 class="pcli-bi-card-title">📈 Atendimentos nos Últimos 6 Meses</h4>
                <p class="pcli-bi-card-sub">Evolução mensal das manutenções e serviços realizados</p>
              </div>
              <span class="pcli-bi-pill">6 Meses</span>
            </div>
            <div style="padding-top:6px;">${barsSvg}</div>
          </div>

          <div class="pcli-bi-card">
            <div class="pcli-bi-card-head">
              <div>
                <h4 class="pcli-bi-card-title">🔧 Serviços Realizados por Tipo</h4>
                <p class="pcli-bi-card-sub">O que mais cuidamos nos seus ambientes</p>
              </div>
              <span class="pcli-bi-pill">Perfil Técnico</span>
            </div>
            <div>${servicosHtml}</div>
          </div>

          <div class="pcli-bi-card">
            <div class="pcli-bi-card-head">
              <div>
                <h4 class="pcli-bi-card-title">🌡️ Termômetro de Garantia por Equipamento</h4>
                <p class="pcli-bi-card-sub">Tempo restante de cobertura de cada máquina</p>
              </div>
              <span class="pcli-bi-pill">Ao Vivo</span>
            </div>
            <div>${termometroHtml}</div>
          </div>
        </div>
      `;
    }

    /* ==================== EXPORTAÇÃO EXCEL HARMONIOSA MULTI-ABAS (EXCLUSIVA DO CLIENTE) ==================== */
    function exportarExcelPortalCliente() {
      if (!portalClienteAtual) {
        alert('Acesse seu Portal do Cliente primeiro para baixar sua planilha.');
        return;
      }
      const c = portalClienteAtual;
      const nomeNorm = String(c.nome || '').trim().toLowerCase();
      const emailNorm = String(c.email || '').trim().toLowerCase();
      const telNorm = String(c.telefone || '').replace(/\D/g, '');
      const pertence = (obj) => {
        if (!obj) return false;
        const n = String(obj.cliente || obj.nome || '').trim().toLowerCase();
        const em = String(obj.email || '').trim().toLowerCase();
        const t = String(obj.telefone || '').replace(/\D/g, '');
        if (emailNorm && em && em === emailNorm) return true;
        if (telNorm.length >= 8 && t.length >= 8 && t.slice(-8) === telNorm.slice(-8)) return true;
        if (nomeNorm && n && n === nomeNorm) return true;
        return false;
      };

      const laudos = portalClienteLaudos || [];
      const ordens = obterListaOS().filter(pertence);
      const orcamentos = obterListaOrcamentos().filter(pertence);

      const gAtivas = laudos.filter(l => l._estado === 'ativa').length;
      const gAndamento = laudos.filter(l => l._estado === 'andamento').length;
      const gExpiradas = laudos.filter(l => l._estado === 'expirada').length;
      const pctProt = laudos.length > 0 ? Math.round(((gAtivas + gAndamento) / laudos.length) * 100) : 100;
      const orcAprov = orcamentos.filter(o => o.status === 'aprovado');
      const totalInvestido = orcAprov.reduce((s, o) => s + Number(o.total || o.valor || 0), 0);
      const qtdNFs = ordens.filter(o => o.nfArquivoNome).length;
      const emitidoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

      const xEsc = (v) => String(v === null || typeof v === 'undefined' ? '' : v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

      const cellStr = (val, style = 'sCell', mergeAcross = 0) =>
        `<Cell ss:StyleID="${style}"${mergeAcross > 0 ? ` ss:MergeAcross="${mergeAcross}"` : ''}><Data ss:Type="String">${xEsc(val)}</Data></Cell>`;
      const cellNum = (val, style = 'sNum') =>
        `<Cell ss:StyleID="${style}"><Data ss:Type="Number">${Number(val || 0)}</Data></Cell>`;

      // ABA 1: RESUMO GERAL
      const sheetResumo = `
        <Worksheet ss:Name="Resumo Geral">
          <Table>
            <Column ss:Width="210"/>
            <Column ss:Width="280"/>
            <Column ss:Width="170"/>
            <Column ss:Width="190"/>
            <Row ss:Height="34">
              ${cellStr('AMPLIX CLIMATIZAÇÃO & SISTEMAS HVAC — RELATÓRIO EXCLUSIVO DO CLIENTE', 'sBanner', 3)}
            </Row>
            <Row ss:Height="22">
              ${cellStr('Portal do Cliente • Emitido em ' + emitidoEm + ' • WhatsApp Oficial: +55 11 99869-5746 • www.grupoamplix.com.br', 'sSubBanner', 3)}
            </Row>
            <Row ss:Height="10"/>
            <Row ss:Height="24">
              ${cellStr('DADOS CADASTRAIS DO CLIENTE', 'sSecTitle', 3)}
            </Row>
            <Row ss:Height="22">${cellStr('Nome / Razão Social', 'sLabel')}${cellStr(c.nome || '—', 'sVal', 2)}</Row>
            <Row ss:Height="22">${cellStr('Código do Cliente', 'sLabel')}${cellStr(c.id || 'AMPLIX', 'sVal')}${cellStr('Telefone / WhatsApp', 'sLabel')}${cellStr(c.telefone || '—', 'sVal')}</Row>
            <Row ss:Height="22">${cellStr('E-mail Cadastrado', 'sLabel')}${cellStr(c.email || '—', 'sVal')}${cellStr('Endereço', 'sLabel')}${cellStr(c.endereco || '—', 'sVal')}</Row>
            <Row ss:Height="12"/>
            <Row ss:Height="24">
              ${cellStr('INDICADORES CONSOLIDADOS (PAINEL BI)', 'sSecTitle', 3)}
            </Row>
            <Row ss:Height="24">
              ${cellStr('Indicador', 'sTh')}
              ${cellStr('Resultado', 'sTh')}
              ${cellStr('Detalhamento', 'sTh', 1)}
            </Row>
            <Row ss:Height="22">${cellStr('Total de Laudos PMOC', 'sCell')}${cellNum(laudos.length, 'sNumCenter')}${cellStr(`${gAtivas} ativa(s) • ${gAndamento} em atendimento • ${gExpiradas} expirada(s)`, 'sCell', 1)}</Row>
            <Row ss:Height="22">${cellStr('Saúde das Garantias', 'sCellAlt')}${cellStr(pctProt + '% Protegido', 'sOk')}${cellStr('Percentual de equipamentos com garantia ativa ou em atendimento', 'sCellAlt', 1)}</Row>
            <Row ss:Height="22">${cellStr('Ordens de Serviço (O.S.)', 'sCell')}${cellNum(ordens.length, 'sNumCenter')}${cellStr('Histórico completo de atendimentos realizados e agendados', 'sCell', 1)}</Row>
            <Row ss:Height="22">${cellStr('Propostas / Orçamentos', 'sCellAlt')}${cellNum(orcamentos.length, 'sNumCenter')}${cellStr(`${orcAprov.length} proposta(s) aprovada(s) • ${orcamentos.length - orcAprov.length} pendente(s)`, 'sCellAlt', 1)}</Row>
            <Row ss:Height="22">${cellStr('Total Investido em Climatização', 'sCell')}${cellNum(totalInvestido, 'sMoneyBold')}${cellStr('Soma das propostas comerciais aprovadas', 'sCell', 1)}</Row>
            <Row ss:Height="22">${cellStr('Notas Fiscais (NFS-e)', 'sCellAlt')}${cellNum(qtdNFs, 'sNumCenter')}${cellStr('Disponíveis para download no Portal do Cliente AMPLIX', 'sCellAlt', 1)}</Row>
          </Table>
        </Worksheet>`;

      // ABA 2: LAUDOS E GARANTIAS
      const rowsLaudos = laudos.length > 0 ? laudos.map((l, idx) => {
        const st = idx % 2 === 1 ? 'sCellAlt' : 'sCell';
        const stBadge = l._estado === 'ativa' ? 'sOk' : (l._estado === 'andamento' ? 'sInfo' : 'sWarn');
        const stTxt = l._estado === 'ativa' ? 'Garantia Ativa' : (l._estado === 'andamento' ? 'Em Atendimento' : 'Garantia Expirada');
        const eq = `${l.marca || '—'} ${l.modelo && l.modelo !== '—' ? l.modelo : ''}`.trim();
        return `<Row ss:Height="22">
          ${cellStr(l.numLaudo || l.os || '—', st)}
          ${cellStr(l.os || '—', st)}
          ${cellStr(eq, st)}
          ${cellStr(l.btu || '—', st)}
          ${cellStr(l.tipoServ || 'Climatização', st)}
          ${cellStr(l.tecnico || 'Equipe AMPLIX', st)}
          ${cellStr(l.dataServFmt || formatarDataBR(l.dataServ || l.dataServStr || '') || '—', st)}
          ${cellStr(l.dataFimFmt || '—', st)}
          ${cellStr(typeof l._dias === 'number' ? (l._dias > 0 ? `${l._dias} dia(s)` : 'Expirada') : '—', st)}
          ${cellStr(stTxt, stBadge)}
        </Row>`;
      }).join('') : `<Row ss:Height="22">${cellStr('Nenhum laudo registrado ainda.', 'sCell', 9)}</Row>`;

      const sheetLaudos = `
        <Worksheet ss:Name="Laudos e Garantias">
          <Table>
            <Column ss:Width="130"/><Column ss:Width="110"/><Column ss:Width="150"/><Column ss:Width="90"/>
            <Column ss:Width="170"/><Column ss:Width="135"/><Column ss:Width="95"/><Column ss:Width="105"/>
            <Column ss:Width="95"/><Column ss:Width="120"/>
            <Row ss:Height="30">${cellStr('LAUDOS TÉCNICOS PMOC & CERTIFICADOS DE GARANTIA — ' + (c.nome || 'CLIENTE'), 'sBanner', 9)}</Row>
            <Row ss:Height="24">
              ${cellStr('Código Laudo', 'sTh')}${cellStr('Nº O.S.', 'sTh')}${cellStr('Equipamento / Marca', 'sTh')}${cellStr('BTUs', 'sTh')}
              ${cellStr('Tipo de Serviço', 'sTh')}${cellStr('Técnico', 'sTh')}${cellStr('Data Serviço', 'sTh')}${cellStr('Garantia Até', 'sTh')}
              ${cellStr('Dias Restantes', 'sTh')}${cellStr('Status', 'sTh')}
            </Row>
            ${rowsLaudos}
          </Table>
        </Worksheet>`;

      // ABA 3: ORDENS DE SERVIÇO
      const rowsOS = ordens.length > 0 ? ordens.map((o, idx) => {
        const st = idx % 2 === 1 ? 'sCellAlt' : 'sCell';
        const stBadge = o.status === 'finalizado' ? 'sOk' : (o.status === 'andamento' ? 'sInfo' : 'sWarn');
        const stTxt = o.status === 'finalizado' ? 'Concluído' : (o.status === 'andamento' ? 'Em Execução' : 'Agendado');
        const eq = [o.marca, o.modelo, o.btu].filter(Boolean).join(' ') || '—';
        return `<Row ss:Height="22">
          ${cellStr(o.id || '—', st)}
          ${cellStr(o.dataAgendada ? formatarDataBR(o.dataAgendada) : (o.dataCriacao || '—'), st)}
          ${cellStr(o.tipoServ || o.servico || 'Atendimento', st)}
          ${cellStr(eq, st)}
          ${cellStr(o.tecnicoNome || 'Equipe AMPLIX', st)}
          ${cellStr(stTxt, stBadge)}
          ${cellStr(o.checkinHora || '—', st)}
          ${cellStr(o.checkoutHora || '—', st)}
          ${cellStr(o.nfArquivoNome ? 'Disponível (' + o.nfArquivoNome + ')' : '—', st)}
        </Row>`;
      }).join('') : `<Row ss:Height="22">${cellStr('Nenhuma Ordem de Serviço registrada ainda.', 'sCell', 8)}</Row>`;

      const sheetOS = `
        <Worksheet ss:Name="Ordens de Servico">
          <Table>
            <Column ss:Width="115"/><Column ss:Width="95"/><Column ss:Width="175"/><Column ss:Width="160"/>
            <Column ss:Width="135"/><Column ss:Width="110"/><Column ss:Width="85"/><Column ss:Width="85"/><Column ss:Width="170"/>
            <Row ss:Height="30">${cellStr('HISTÓRICO DE ORDENS DE SERVIÇO — ' + (c.nome || 'CLIENTE'), 'sBanner', 8)}</Row>
            <Row ss:Height="24">
              ${cellStr('Nº O.S.', 'sTh')}${cellStr('Data', 'sTh')}${cellStr('Serviço', 'sTh')}${cellStr('Equipamento', 'sTh')}
              ${cellStr('Técnico', 'sTh')}${cellStr('Status', 'sTh')}${cellStr('Chegada', 'sTh')}${cellStr('Término', 'sTh')}${cellStr('Nota Fiscal', 'sTh')}
            </Row>
            ${rowsOS}
          </Table>
        </Worksheet>`;

      // ABA 4: PROPOSTAS E NOTAS FISCAIS
      const rowsDocs = [];
      let somaPropostas = 0;
      orcamentos.forEach((o, idx) => {
        const st = idx % 2 === 1 ? 'sCellAlt' : 'sCell';
        const val = Number(o.total || o.valor || 0);
        somaPropostas += val;
        const aprov = o.status === 'aprovado';
        rowsDocs.push(`<Row ss:Height="22">
          ${cellStr(o.id || '—', st)}
          ${cellStr('Proposta Comercial', st)}
          ${cellStr(o.dataEmissao ? formatarDataBR(o.dataEmissao) : '—', st)}
          ${cellStr(aprov ? 'Aprovada' : 'Pendente', aprov ? 'sOk' : 'sWarn')}
          ${cellStr(o.pagamento || 'Pix / Cartão', st)}
          ${cellNum(val, 'sMoney')}
          ${cellStr('https://www.grupoamplix.com.br/?orc=' + encodeURIComponent(o.id || '') + '&pdf=1', st)}
        </Row>`);
      });
      ordens.filter(o => o.nfArquivoNome).forEach((o, idx) => {
        const st = (orcamentos.length + idx) % 2 === 1 ? 'sCellAlt' : 'sCell';
        rowsDocs.push(`<Row ss:Height="22">
          ${cellStr(o.id || '—', st)}
          ${cellStr('Nota Fiscal (NFS-e)', st)}
          ${cellStr(o.nfArquivoEm || (o.dataAgendada ? formatarDataBR(o.dataAgendada) : '—'), st)}
          ${cellStr('Emitida', 'sOk')}
          ${cellStr(o.nfArquivoNome || 'NF', st)}
          ${cellNum(Number(o.valorFinal || o.valor || 0), 'sMoney')}
          ${cellStr('https://www.grupoamplix.com.br/?nf=' + encodeURIComponent(o.id || ''), st)}
        </Row>`);
      });
      const rowsDocsHtml = rowsDocs.length > 0
        ? rowsDocs.join('') + `<Row ss:Height="24">${cellStr('TOTAL DE PROPOSTAS LISTADAS', 'sTotalLbl', 4)}${cellNum(somaPropostas, 'sMoneyBold')}${cellStr('', 'sTotalLbl')}</Row>`
        : `<Row ss:Height="22">${cellStr('Nenhuma proposta ou nota fiscal registrada ainda.', 'sCell', 6)}</Row>`;

      const sheetDocs = `
        <Worksheet ss:Name="Propostas e NFs">
          <Table>
            <Column ss:Width="120"/><Column ss:Width="135"/><Column ss:Width="95"/><Column ss:Width="105"/>
            <Column ss:Width="150"/><Column ss:Width="115"/><Column ss:Width="250"/>
            <Row ss:Height="30">${cellStr('PROPOSTAS COMERCIAIS & NOTAS FISCAIS — ' + (c.nome || 'CLIENTE'), 'sBanner', 6)}</Row>
            <Row ss:Height="24">
              ${cellStr('Código', 'sTh')}${cellStr('Documento', 'sTh')}${cellStr('Data', 'sTh')}${cellStr('Status', 'sTh')}
              ${cellStr('Pagamento / Arquivo', 'sTh')}${cellStr('Valor (R$)', 'sTh')}${cellStr('Link Oficial AMPLIX', 'sTh')}
            </Row>
            ${rowsDocsHtml}
          </Table>
        </Worksheet>`;

      const workbookXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/>
    </Style>
    <Style ss:ID="sBanner">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="13" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#0B1324" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="sSubBanner">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="9.5" ss:Bold="1" ss:Color="#E0F2FE"/>
      <Interior ss:Color="#0284C7" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="sSecTitle">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10.5" ss:Bold="1" ss:Color="#0369A1"/>
      <Interior ss:Color="#E0F2FE" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0284C7"/></Borders>
    </Style>
    <Style ss:ID="sLabel">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#334155"/>
      <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
    <Style ss:ID="sVal">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
    <Style ss:ID="sTh">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#0F1E3A" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#38BDF8"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#1E293B"/>
      </Borders>
    </Style>
    <Style ss:ID="sCell">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/>
      <Interior ss:Color="#FFFFFF" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#F1F5F9"/>
      </Borders>
    </Style>
    <Style ss:ID="sCellAlt">
      <Alignment ss:Horizontal="Left" ss:Vertical="Center" ss:WrapText="1"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/>
      <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
    <Style ss:ID="sNumCenter">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10.5" ss:Bold="1" ss:Color="#0369A1"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
    </Style>
    <Style ss:ID="sMoney">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/>
      <NumberFormat ss:Format="&quot;R$ &quot;#,##0.00"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders>
    </Style>
    <Style ss:ID="sMoneyBold">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10.5" ss:Bold="1" ss:Color="#15803D"/>
      <Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/>
      <NumberFormat ss:Format="&quot;R$ &quot;#,##0.00"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#16A34A"/></Borders>
    </Style>
    <Style ss:ID="sTotalLbl">
      <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0B1324"/>
      <Interior ss:Color="#E0F2FE" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#0284C7"/></Borders>
    </Style>
    <Style ss:ID="sOk">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#15803D"/>
      <Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#86EFAC"/></Borders>
    </Style>
    <Style ss:ID="sInfo">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0369A1"/>
      <Interior ss:Color="#E0F2FE" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#7DD3FC"/></Borders>
    </Style>
    <Style ss:ID="sWarn">
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#B45309"/>
      <Interior ss:Color="#FEF3C7" ss:Pattern="Solid"/>
      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#FCD34D"/></Borders>
    </Style>
  </Styles>
  ${sheetResumo}
  ${sheetLaudos}
  ${sheetOS}
  ${sheetDocs}
</Workbook>`;

      const nomeArquivo = 'AMPLIX_Relatorio_' + String(c.nome || 'Cliente')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32) +
        '_' + obterHojeISO() + '.xls';

      const blob = new Blob([workbookXml], { type: 'application/vnd.ms-excel;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nomeArquivo;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        a.remove();
      }, 1500);
    }

    function renderizarDocsPortalCliente() {
      const container = document.getElementById('pcli-docs-list');
      const statEl = document.getElementById('pcli-stat-docs');
      if (!portalClienteAtual) return;

      const c = portalClienteAtual;
      const nomeNorm = String(c.nome || '').trim().toLowerCase();
      const emailNorm = String(c.email || '').trim().toLowerCase();
      const telNorm = String(c.telefone || '').replace(/\D/g, '');
      const pertence = (obj) => {
        if (!obj) return false;
        const n = String(obj.cliente || obj.nome || '').trim().toLowerCase();
        const em = String(obj.email || '').trim().toLowerCase();
        const t = String(obj.telefone || '').replace(/\D/g, '');
        if (emailNorm && em && em === emailNorm) return true;
        if (telNorm.length >= 8 && t.length >= 8 && t.slice(-8) === telNorm.slice(-8)) return true;
        if (nomeNorm && n && n === nomeNorm) return true;
        return false;
      };

      const cards = [];
      obterListaOS().filter(o => pertence(o) && o.nfArquivoNome).forEach(os => {
        cards.push(`
          <div style="background:#ffffff;border:1px solid #bbf7d0;border-left:4px solid #16a34a;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px;box-shadow:0 3px 10px rgba(15,23,42,0.04);">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:0.72rem;font-weight:800;color:#15803d;text-transform:uppercase;">🧾 Nota Fiscal (NFS-e)</span>
              <span style="font-size:0.72rem;color:#64748b;">${escHtml(os.nfArquivoEm || '')}</span>
            </div>
            <strong style="font-size:0.9rem;color:#0b1324;">${escHtml(os.id)} — ${escHtml(os.tipoServ || 'Serviço AMPLIX')}</strong>
            <div style="font-size:0.76rem;color:#475569;">Arquivo: ${escHtml(os.nfArquivoNome)}</div>
            <a href="https://www.grupoamplix.com.br/?nf=${encodeURIComponent(os.id)}" target="_blank" rel="noopener" class="btn-emitir" style="justify-content:center;text-decoration:none;padding:9px;font-size:0.82rem;background:linear-gradient(135deg,#16a34a,#15803d);">
              ⬇️ Baixar / Visualizar Nota Fiscal
            </a>
          </div>
        `);
      });

      obterListaOrcamentos().filter(pertence).forEach(orc => {
        const aprov = orc.status === 'aprovado';
        cards.push(`
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-left:4px solid ${aprov ? '#0284c7' : '#f59e0b'};border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:8px;box-shadow:0 3px 10px rgba(15,23,42,0.04);">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:0.72rem;font-weight:800;color:${aprov ? '#0369a1' : '#b45309'};text-transform:uppercase;">📋 Proposta Comercial</span>
              <span style="font-size:0.72rem;font-weight:700;color:${aprov ? '#15803d' : '#b45309'};">${aprov ? '✅ Aprovada' : '⏳ Pendente'}</span>
            </div>
            <strong style="font-size:0.9rem;color:#0b1324;">${escHtml(orc.id)} • ${formatarMoedaBR(orc.total || 0)}</strong>
            <div style="font-size:0.76rem;color:#475569;">Emissão: ${orc.dataEmissao ? formatarDataBR(orc.dataEmissao) : '—'} • ${escHtml(orc.pagamento || 'Pix / Cartão')}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <a href="https://www.grupoamplix.com.br/?orc=${encodeURIComponent(orc.id)}&pdf=1" target="_blank" rel="noopener" class="crm-action-btn primary" style="flex:1;justify-content:center;text-decoration:none;padding:8px;font-size:0.78rem;">📄 Baixar PDF</a>
              ${!aprov ? `<a href="https://www.grupoamplix.com.br/?orc=${encodeURIComponent(orc.id)}" target="_blank" rel="noopener" class="crm-action-btn" style="flex:1;justify-content:center;text-decoration:none;padding:8px;font-size:0.78rem;background:#dcfce7;border-color:#16a34a;color:#15803d;font-weight:700;">✍️ Aprovar</a>` : ''}
            </div>
          </div>
        `);
      });

      if (statEl) statEl.textContent = cards.length;
      if (container) {
        container.innerHTML = cards.length > 0
          ? cards.join('')
          : `<div style="grid-column:1/-1;text-align:center;padding:30px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;color:#64748b;font-size:0.86rem;">Nenhuma Nota Fiscal ou Proposta encontrada ainda.</div>`;
      }
    }

    function renderizarLinhaDoTempoPortalCliente() {
      const container = document.getElementById('pcli-timeline-list');
      if (!container || !portalClienteAtual) return;

      const c = portalClienteAtual;
      const nomeNorm = String(c.nome || '').trim().toLowerCase();
      const emailNorm = String(c.email || '').trim().toLowerCase();
      const telNorm = String(c.telefone || '').replace(/\D/g, '');
      const pertence = (obj) => {
        if (!obj) return false;
        const n = String(obj.cliente || obj.nome || '').trim().toLowerCase();
        const em = String(obj.email || '').trim().toLowerCase();
        const t = String(obj.telefone || '').replace(/\D/g, '');
        if (emailNorm && em && em === emailNorm) return true;
        if (telNorm.length >= 8 && t.length >= 8 && t.slice(-8) === telNorm.slice(-8)) return true;
        if (nomeNorm && n && n === nomeNorm) return true;
        return false;
      };

      const eventos = [];

      // 1. Laudos PMOC
      (portalClienteLaudos || []).forEach(l => {
        const dt = l.dataServFmt || l.dataServStr || '—';
        const badge = l._estado === 'ativa' ? '✅ Garantia Ativa' : (l._estado === 'andamento' ? '🔵 Em Atendimento' : '⚠️ Garantia Expirada');
        eventos.push({
          ord: l.dataFimTime || Date.now(),
          icone: '🛡️',
          cor: '#16a34a',
          titulo: `Laudo Técnico ${l.numLaudo || ''} — ${l.tipoServ || 'Climatização'}`,
          data: dt,
          desc: `Equipamento: ${l.marca || 'Ar-Condicionado'} ${l.btu || ''} • Técnico: ${l.tecnico || 'AMPLIX'} • ${badge} (até ${l.dataFimFmt || '—'})`,
          acaoHtml: `<button type="button" class="crm-action-btn primary" style="padding:6px 12px;font-size:0.76rem;" onclick="abrirLaudoDoPortal('${escHtml(l.numLaudo || l.os || '')}')">📄 Ver / Baixar Laudo PDF</button>`
        });
      });

      // 2. Ordens de Serviço + Notas Fiscais
      obterListaOS().filter(pertence).forEach(os => {
        const stTxt = os.status === 'finalizado' ? '🟢 Concluído' : (os.status === 'andamento' ? '🔵 Em Execução' : '🟡 Agendado');
        const nfBtn = os.nfArquivoNome
          ? `<a href="https://www.grupoamplix.com.br/?nf=${encodeURIComponent(os.id)}" target="_blank" rel="noopener" class="crm-action-btn" style="padding:6px 12px;font-size:0.76rem;background:#dcfce7;border-color:#16a34a;color:#15803d;text-decoration:none;font-weight:700;">🧾 Baixar Nota Fiscal</a>`
          : '';
        eventos.push({
          ord: os.dataAgendada ? new Date(os.dataAgendada).getTime() : 0,
          icone: '🔧',
          cor: '#0284c7',
          titulo: `Ordem de Serviço ${os.id} — ${os.tipoServ || 'Atendimento'}`,
          data: os.dataAgendada ? formatarDataBR(os.dataAgendada) : (os.dataCriacao || '—'),
          desc: `Status: ${stTxt} • Técnico: ${os.tecnicoNome || 'Equipe AMPLIX'}${os.checkinHora ? ` • Chegada: ${os.checkinHora}` : ''}${os.checkoutHora ? ` • Término: ${os.checkoutHora}` : ''}`,
          acaoHtml: nfBtn
        });
      });

      // 3. Orçamentos / Propostas
      obterListaOrcamentos().filter(pertence).forEach(orc => {
        const stTxt = orc.status === 'aprovado' ? '✅ Aprovado' : '⏳ Pendente';
        eventos.push({
          ord: orc.dataEmissao ? new Date(orc.dataEmissao).getTime() : 0,
          icone: '📋',
          cor: '#7c3aed',
          titulo: `Proposta Comercial ${orc.id} — ${formatarMoedaBR(orc.total || 0)}`,
          data: orc.dataEmissao ? formatarDataBR(orc.dataEmissao) : '—',
          desc: `Status: ${stTxt} • Pagamento: ${orc.pagamento || 'Pix / Cartão'}`,
          acaoHtml: `<a href="https://www.grupoamplix.com.br/?orc=${encodeURIComponent(orc.id)}&pdf=1" target="_blank" rel="noopener" class="crm-action-btn" style="padding:6px 12px;font-size:0.76rem;text-decoration:none;font-weight:700;">📄 Ver Proposta PDF</a>`
        });
      });

      eventos.sort((a, b) => (b.ord || 0) - (a.ord || 0));

      if (eventos.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:28px;background:#fff;border-radius:12px;border:1px solid #e2e8f0;color:#64748b;font-size:0.86rem;">Nenhum evento registrado na sua linha do tempo ainda.</div>`;
        return;
      }

      container.innerHTML = eventos.map(ev => `
        <div class="pcli-tl-item">
          <div class="pcli-tl-dot" style="background:${ev.cor};box-shadow:0 0 0 2px ${ev.cor};"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <strong style="font-size:0.9rem;color:#0b1324;">${ev.icone} ${escHtml(ev.titulo)}</strong>
            <span style="font-size:0.74rem;font-weight:700;color:#64748b;background:#f1f5f9;padding:3px 9px;border-radius:999px;">📅 ${escHtml(ev.data)}</span>
          </div>
          <div style="font-size:0.82rem;color:#475569;margin-top:6px;line-height:1.45;">${escHtml(ev.desc)}</div>
          ${ev.acaoHtml ? `<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">${ev.acaoHtml}</div>` : ''}
        </div>
      `).join('');
    }

    function filtrarPortalCliente(status, btnEl) {
      filtroPortalClienteAtual = status;
      document.querySelectorAll('#modal-portal-cliente .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      renderizarLaudosPortalCliente();
    }

    function renderizarLaudosPortalCliente() {
      const lista = portalClienteLaudos || [];
      const container = document.getElementById('pcli-laudos-list');
      if (!container) return;

      const cTotal     = lista.length;
      const cAtivas    = lista.filter(l => l._estado === 'ativa').length;
      const cAndamento = lista.filter(l => l._estado === 'andamento').length;
      const cExpiradas = lista.filter(l => l._estado === 'expirada').length;

      const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      setT('pcli-stat-total', cTotal);
      setT('pcli-stat-ativas', cAtivas);
      setT('pcli-stat-andamento', cAndamento);
      setT('pcli-cnt-todos', cTotal);
      setT('pcli-cnt-ativa', cAtivas);
      setT('pcli-cnt-andamento', cAndamento);
      setT('pcli-cnt-expirada', cExpiradas);

      const termo = (document.getElementById('pcli-busca')?.value || '').toLowerCase().trim();
      let exibicao = lista.map((item, origIdx) => ({ ...item, _origIdx: origIdx }));

      if (filtroPortalClienteAtual !== 'todos') {
        exibicao = exibicao.filter(l => l._estado === filtroPortalClienteAtual);
      }

      if (termo) {
        exibicao = exibicao.filter(l =>
          (l.numLaudo && l.numLaudo.toLowerCase().includes(termo)) ||
          (l.os && l.os.toLowerCase().includes(termo)) ||
          (l.marca && l.marca.toLowerCase().includes(termo)) ||
          (l.modelo && l.modelo.toLowerCase().includes(termo)) ||
          (l.btu && l.btu.toLowerCase().includes(termo)) ||
          (l.tipoServ && l.tipoServ.toLowerCase().includes(termo)) ||
          (l.desc && l.desc.toLowerCase().includes(termo))
        );
      }

      if (exibicao.length === 0) {
        container.innerHTML = `
          <div class="crm-empty-state">
            <span>📄</span>
            <div>Nenhum laudo encontrado ${termo ? 'para "' + termo + '"' : 'neste filtro'}.</div>
          </div>
        `;
        return;
      }

      container.innerHTML = exibicao.map(l => {
        let stCls = 'badge-ativo';
        let stLbl = l._dias !== null ? `✓ Garantia Ativa • Restam ${l._dias} dias` : '✓ Garantia Ativa';
        if (l._estado === 'andamento') {
          stCls = 'badge-contrato';
          stLbl = l.status === 'andamento' ? '🔧 Serviço em Andamento' : '📋 O.S. Agendada';
        } else if (l._estado === 'expirada') {
          stCls = 'pub-urgente';
          stLbl = `⚠️ Garantia Expirada (${l.dataFimFmt || '—'})`;
        }

        return `
          <div class="cli-laudo-card st-${l._estado}">
            <div class="cli-laudo-top">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="os-code-badge">${l.numLaudo || l.os}</span>
                ${l.os ? `<span style="font-size:0.75rem;color:#64748b;font-weight:700;">O.S.: ${l.os}</span>` : ''}
                <strong style="color:#0b1324;font-size:0.95rem;">${l.tipoServ || 'Serviço AMPLIX'}</strong>
              </div>
              <span class="crm-funil-badge ${stCls}">${stLbl}</span>
            </div>

            <div class="cli-laudo-grid">
              <div>Equipamento<strong>❄️ ${l.marca || '—'} ${l.modelo && l.modelo !== '—' ? l.modelo : ''} ${l.btu && l.btu !== '—' ? '• ' + l.btu : ''}</strong></div>
              <div>Data do Serviço<strong>📅 ${l.dataServFmt || formatarDataBR(l.dataServ)}</strong></div>
              <div>Validade da Garantia<strong>🛡️ ${l.dataFimFmt || '—'}</strong></div>
            </div>

            <div style="font-size:0.8rem;color:#475569;margin-bottom:10px;line-height:1.45;">
              ${l.desc || 'Serviço técnico realizado pela equipe AMPLIX.'}
            </div>

            <div class="cli-laudo-actions">
              <span style="font-size:0.76rem;color:#64748b;">👷 Técnico responsável: <strong style="color:#0f172a;">${l.tecnico || 'Equipe AMPLIX'}</strong></span>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="crm-action-btn primary" onclick="verLaudoDoPortalCliente(${l._origIdx})">👁️ Ver Certificado</button>
                <button class="crm-action-btn" onclick="baixarPdfLaudoPortalCliente(${l._origIdx})">📄 Baixar / Imprimir PDF</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function verLaudoDoPortalCliente(idx) {
      const l = portalClienteLaudos[idx];
      if (!l) return;
      renderizarCertificadoDigital(l);
    }

    function abrirLaudoDoPortal(codigo) {
      const cod = String(codigo || '').trim().toLowerCase();
      if (!cod) return;
      const idx = (portalClienteLaudos || []).findIndex(l =>
        String(l.numLaudo || '').trim().toLowerCase() === cod ||
        String(l.os || '').trim().toLowerCase() === cod
      );
      if (idx >= 0) {
        verLaudoDoPortalCliente(idx);
        return;
      }
      const l = buscarLaudoBanco(codigo);
      if (l) renderizarCertificadoDigital(l);
    }

    function baixarPdfLaudoPortalCliente(idx) {
      const l = portalClienteLaudos[idx];
      if (!l) return;
      laudoAtual = l;
      if (!laudoAtual.qrUrl) {
        const urlBase = window.location.origin + window.location.pathname;
        laudoAtual.qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=8&data=${encodeURIComponent(urlBase + '?laudo=' + encodeURIComponent(l.numLaudo || l.os))}`;
      }
      imprimirLaudoA4(laudoAtual);
    }

    function buscarLaudoManual() {
      const cod = document.getElementById('input-cod-consulta').value.trim();
      if (!cod) {
        alert('Por favor, digite o código do laudo, número da O.S., ou seu nome/telefone.');
        return;
      }
      const laudo = buscarLaudoBanco(cod);
      if (laudo) {
        fecharModal('modal-consulta');
        renderizarCertificadoDigital(laudo);
        return;
      }
      // Também permite buscar pelo Nome ou Telefone do cliente para abrir TODOS os laudos dele!
      const termo = cod.toLowerCase();
      const dig = cod.replace(/\D/g, '');
      const cli = obterListaCRM().find(c =>
        c.id.toLowerCase() === termo ||
        (c.nome && c.nome.toLowerCase().includes(termo)) ||
        (dig.length >= 6 && (c.telefone || '').replace(/\D/g, '').includes(dig))
      );
      if (cli) {
        fecharModal('modal-consulta');
        abrirPortalDoCliente(cli);
        return;
      }
      alert(`❌ Nenhum laudo ou cliente encontrado com "${cod}". Verifique os dados e tente novamente.`);
    }

    function renderizarCertificadoDigital(laudo) {
      laudoAtual = laudo;
      const isLocCert = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const urlBaseCert = isLocCert ? 'https://www.grupoamplix.com.br/' : (window.location.origin + window.location.pathname);
      laudoAtual.urlConsulta = `${urlBaseCert}?laudo=${encodeURIComponent(laudo.numLaudo || laudo.id || '')}`;
      laudoAtual.qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=8&data=${encodeURIComponent(laudoAtual.urlConsulta)}`;
      if (typeof renderizarBarraPrivacidadeLaudo === 'function') renderizarBarraPrivacidadeLaudo(laudoAtual);

      // Status da garantia e atendimento
      const badge = document.getElementById('view-cert-badge');
      if (laudo.status === 'aberto') {
        badge.className = 'cert-badge';
        badge.style.background = 'rgba(234, 179, 8, 0.15)';
        badge.style.border = '1.5px solid #eab308';
        badge.style.color = '#a16207';
        badge.innerHTML = `🟡 ATENDIMENTO AGENDADO • O.S. ${laudo.os || laudo.id}`;
      } else if (laudo.status === 'andamento') {
        badge.className = 'cert-badge';
        badge.style.background = 'rgba(14,165,233, 0.15)';
        badge.style.border = '1.5px solid #0ea5e9';
        badge.style.color = '#0369a1';
        badge.innerHTML = `🔵 ATENDIMENTO EM EXECUÇÃO NO LOCAL`;
      } else {
        // Finalizado: calcular garantia restante
        const hoje = new Date().getTime();
        const fim = laudo.dataFimTime || new Date(laudo.dataServStr).getTime() + (laudo.garantiaDias * 86400000);
        const diffDias = Math.ceil((fim - hoje) / 86400000);

        if (diffDias > 0) {
          badge.className = 'cert-badge active';
          badge.style.background = '';
          badge.style.border = '';
          badge.style.color = '';
          badge.innerHTML = `✓ Garantia Ativa • Restam ${diffDias} ${diffDias === 1 ? 'dia' : 'dias'}`;
        } else {
          badge.className = 'cert-badge expired';
          badge.style.background = '';
          badge.style.border = '';
          badge.style.color = '';
          badge.innerHTML = `✕ Garantia Expirada • Venceu em ${laudo.dataFimFmt}`;
        }
      }

      // Preencher campos
      document.getElementById('view-num-laudo').textContent = laudo.numLaudo || laudo.id;
      document.getElementById('view-os').textContent = laudo.os || laudo.id;
      document.getElementById('view-data-serv').textContent = laudo.dataServFmt || laudo.dataAgendada || '—';
      document.getElementById('view-data-fim').textContent = laudo.dataFimFmt || 'Ativada pós-conclusão';
      document.getElementById('view-marca').textContent = laudo.marca;
      document.getElementById('view-modelo').textContent = laudo.modelo || '—';
      document.getElementById('view-btu').textContent = laudo.btu || '—';
      document.getElementById('view-tipo-eq').textContent = laudo.tipoEq || 'Split';
      document.getElementById('view-ns-evap').textContent = laudo.nsEvap || '—';
      document.getElementById('view-ns-cond').textContent = laudo.nsCond || '—';
      document.getElementById('view-tipo-serv').textContent = laudo.tipoServ;
      document.getElementById('view-tecnico').textContent = laudo.tecnico || laudo.tecnicoNome;
      document.getElementById('view-crea').textContent = laudo.crea || 'CREA-SP Autorizado';
      document.getElementById('view-cliente').textContent = laudoAbertoModoPublicoLGPD
        ? '🔒 Dados pessoais protegidos (LGPD) — Acesse www.grupoamplix.com.br → Portal do Cliente'
        : laudo.cliente;
      document.getElementById('view-desc').textContent = laudo.desc;

      const obsWrap = document.getElementById('view-obs-wrapper');
      if (laudo.obs && laudo.obs !== '—') {
        obsWrap.style.display = 'block';
        document.getElementById('view-obs').textContent = laudo.obs;
      } else {
        obsWrap.style.display = 'none';
      }

      // Dados PMOC
      const pmocWrap = document.getElementById('view-pmoc-wrapper');
      const pmocGrid = document.getElementById('view-pmoc-grid');
      const temPMOC = (laudo.pmocAmbiente && laudo.pmocAmbiente !== '—') || (laudo.pmocPeriodicidade && laudo.pmocPeriodicidade !== '—') || (laudo.pmocTempIns && laudo.pmocTempIns !== '—') || (laudo.pmocPressao && laudo.pmocPressao !== '—');
      if (pmocWrap && pmocGrid && temPMOC) {
        pmocWrap.style.display = 'block';
        const itensPMOC = [
          ['Ambiente / Setor', laudo.pmocAmbiente],
          ['Área / Ocupantes', [laudo.pmocArea, laudo.pmocOcupantes].filter(v => v && v !== '—').join(' • ')],
          ['Periodicidade PMOC', laudo.pmocPeriodicidade],
          ['Próxima Manutenção', laudo.pmocProxData ? formatarDataBR(laudo.pmocProxData) : '—'],
          ['ART / TRT', laudo.pmocArt],
          ['Temp. Insufl. / Retorno', [laudo.pmocTempIns, laudo.pmocTempRet].filter(v => v && v !== '—').join(' / ')],
          ['Corrente / Pressão', [laudo.pmocCorrente, laudo.pmocPressao].filter(v => v && v !== '—').join(' • ')]
        ].filter(([, v]) => v && v !== '—');
        pmocGrid.innerHTML = itensPMOC.map(([k, v]) => `<div class="cert-item"><label>${k}</label><span>${v}</span></div>`).join('');
      } else if (pmocWrap) {
        pmocWrap.style.display = 'none';
      }

      // Checklist Técnico
      const chkWrap = document.getElementById('view-checklist-wrapper');
      const chkBox  = document.getElementById('view-checklist-items');
      if (chkWrap && chkBox && Array.isArray(laudo.checklist) && laudo.checklist.length > 0) {
        chkWrap.style.display = 'block';
        chkBox.innerHTML = laudo.checklist.map(it => `<div class="view-check-item">✓ ${it}</div>`).join('');
      } else if (chkWrap) {
        chkWrap.style.display = 'none';
      }

      // Fotos do Serviço + Comparador Interativo "Antes × Depois" Arrastável (quando >= 2 fotos)
      const fotWrap = document.getElementById('view-fotos-wrapper');
      const fotGrid = document.getElementById('view-fotos-grid');
      if (fotWrap && fotGrid && Array.isArray(laudo.fotos) && laudo.fotos.length > 0) {
        fotWrap.style.display = 'block';
        let comparadorHtml = '';
        if (laudo.fotos.length >= 2) {
          const fotoAntes  = laudo.fotos[0];
          const fotoDepois = laudo.fotos[laudo.fotos.length - 1];
          comparadorHtml = `
            <div class="ba-card">
              <div class="ba-header">
                <span>✨ Comparador Interativo: <strong>Antes × Depois</strong></span>
                <small>👆 Arraste para o lado</small>
              </div>
              <div class="ba-slider-wrap" id="ba-slider-wrap" style="--ba-pos:50%;">
                <img src="${fotoDepois}" alt="Depois do serviço" class="ba-img ba-after" />
                <img src="${fotoAntes}" alt="Antes do serviço" class="ba-img ba-before" />
                <span class="ba-tag before">ANTES</span>
                <span class="ba-tag after">✨ DEPOIS</span>
                <div class="ba-divider"><div class="ba-knob">◀ ▶</div></div>
                <input type="range" min="0" max="100" value="50" class="ba-range" aria-label="Comparar Antes e Depois" oninput="this.parentElement.style.setProperty('--ba-pos', this.value + '%')" />
              </div>
            </div>
          `;
        }
        fotGrid.innerHTML = comparadorHtml + laudo.fotos.map((src, i) => `<img src="${src}" alt="Foto do serviço ${i + 1}" />`).join('');
      } else if (fotWrap) {
        fotWrap.style.display = 'none';
      }

      // Assinatura Digital do Cliente
      const sigWrap = document.getElementById('view-assinatura-wrapper');
      const sigImg  = document.getElementById('view-assinatura-img');
      if (sigWrap && sigImg && laudo.assinaturaCliente) {
        sigWrap.style.display = 'block';
        sigImg.src = laudo.assinaturaCliente;
      } else if (sigWrap) {
        sigWrap.style.display = 'none';
      }

      if (typeof renderizarGarantiaETimelineMaquina === 'function') renderizarGarantiaETimelineMaquina(laudo);
      if (typeof renderizarBoxAvaliacaoLaudo === 'function') renderizarBoxAvaliacaoLaudo(laudo);
      abrirModal('modal-ver-laudo');
    }

    /* ============================================================
       COMPROVANTE DE GARANTIA & HISTÓRICO DA MÁQUINA EM LINHA DO TEMPO
    ============================================================ */
    function coletarEventosTimelineMaquina(laudo) {
      const eventos = [];
      const cliLower = String(laudo.cliente || '').trim().toLowerCase();
      const marcaLower = String(laudo.marca || '').trim().toLowerCase();
      const movsEst = (typeof obterMovimentosEstoque === 'function') ? obterMovimentosEstoque() : [];

      // 1. Laudos salvos no banco para o mesmo cliente/equipamento
      let laudosObj = {};
      try { laudosObj = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}'); } catch (e) {}
      Object.values(laudosObj).forEach(item => {
        if (!item || !item.cliente) return;
        const mesmoCli = String(item.cliente).trim().toLowerCase() === cliLower;
        const mesmaMaq = !marcaLower || !item.marca || String(item.marca).trim().toLowerCase() === marcaLower;
        if (mesmoCli && mesmaMaq) {
          const refOS = item.os || item.id || '';
          const pecas = movsEst.filter(m => m.osId && refOS && m.osId === refOS);
          eventos.push({
            chave: item.numLaudo || refOS || ('L-' + eventos.length),
            tipo: 'laudo',
            dataOrd: item.dataServISO || item.dataAgendada || '',
            dataLabel: item.dataServFmt || (item.dataAgendada ? formatarDataBR(item.dataAgendada) : 'Registrado'),
            titulo: item.tipoServ || 'Atendimento Técnico & Laudo',
            ref: item.numLaudo || refOS,
            tecnico: item.tecnico || item.tecnicoNome || 'Equipe AMPLIX',
            desc: item.desc || 'Atendimento técnico concluído dentro dos padrões AMPLIX.',
            pecas: pecas.map(p => `${p.qtd} ${p.unidade} ${p.itemNome}`),
            atual: (item.numLaudo && laudo.numLaudo && item.numLaudo === laudo.numLaudo)
          });
        }
      });

      // 2. Ordens de Serviço do mesmo cliente/equipamento que ainda não estejam na lista
      const listaOS = (typeof obterListaOS === 'function') ? obterListaOS() : [];
      listaOS.forEach(os => {
        if (!os || !os.cliente) return;
        const mesmoCli = String(os.cliente).trim().toLowerCase() === cliLower;
        const mesmaMaq = !marcaLower || !os.marca || String(os.marca).trim().toLowerCase() === marcaLower;
        if (mesmoCli && mesmaMaq) {
          const jaTem = eventos.some(ev => ev.ref === os.id || (os.numLaudo && ev.ref === os.numLaudo));
          if (!jaTem) {
            const pecas = movsEst.filter(m => m.osId === os.id);
            const tempoCampo = (os.checkinHora && os.checkoutHora) ? ` • Em campo: ${os.checkinHora}–${os.checkoutHora}` : '';
            eventos.push({
              chave: os.id,
              tipo: 'os',
              dataOrd: os.dataAgendada || '',
              dataLabel: os.dataAgendada ? formatarDataBR(os.dataAgendada) : (os.dataServFmt || 'Agendado'),
              titulo: os.tipoServ || 'Ordem de Serviço',
              ref: os.id,
              tecnico: (os.tecnicoNome || 'Equipe AMPLIX') + tempoCampo,
              desc: os.desc || 'Serviço registrado na agenda técnica AMPLIX.',
              pecas: pecas.map(p => `${p.qtd} ${p.unidade} ${p.itemNome}`),
              status: os.status,
              atual: (os.id && laudo.id && os.id === laudo.id)
            });
          }
        }
      });

      // Garante que o laudo atual sempre esteja na linha do tempo
      if (eventos.length === 0) {
        const refOS = laudo.os || laudo.id || '';
        const pecas = movsEst.filter(m => m.osId && refOS && m.osId === refOS);
        eventos.push({
          chave: laudo.numLaudo || refOS || 'ATUAL',
          tipo: 'laudo',
          dataOrd: laudo.dataServISO || laudo.dataAgendada || obterHojeISO(),
          dataLabel: laudo.dataServFmt || formatarDataBR(obterHojeISO()),
          titulo: laudo.tipoServ || 'Atendimento Técnico AMPLIX',
          ref: laudo.numLaudo || refOS || 'KTK',
          tecnico: laudo.tecnico || laudo.tecnicoNome || 'Equipe AMPLIX',
          desc: laudo.desc || 'Serviço executado com garantia digital AMPLIX.',
          pecas: pecas.map(p => `${p.qtd} ${p.unidade} ${p.itemNome}`),
          atual: true
        });
      }

      eventos.sort((a, b) => String(b.dataOrd || '').localeCompare(String(a.dataOrd || '')));
      return eventos;
    }

    function renderizarGarantiaETimelineMaquina(laudo) {
      const garBox = document.getElementById('view-garantia-card');
      const tlBox  = document.getElementById('view-timeline-maquina');
      if (!laudo) return;

      // 1. Comprovante Visual de Garantia
      if (garBox) {
        const codAuth = laudo.numLaudo || laudo.id || 'KTK-AUTH';
        const dataInicio = laudo.dataServFmt || (laudo.dataAgendada ? formatarDataBR(laudo.dataAgendada) : formatarDataBR(obterHojeISO()));
        const dataFim = laudo.dataFimFmt || '90 dias a partir da conclusão';
        const isAtiva = laudo.status !== 'cancelado';
        const proxPrev = laudo.pmocProxData ? formatarDataBR(laudo.pmocProxData) : formatarDataBR(somarDiasISO(laudo.dataAgendada || obterHojeISO(), 180));

        garBox.innerHTML = `
          <div class="gar-card-head">
            <div>
              <div class="gar-card-kicker">🛡️ COMPROVANTE DIGITAL DE GARANTIA</div>
              <div class="gar-card-title">${isAtiva ? '✅ Garantia Oficial AMPLIX Ativa' : '⚠️ Verificar Vigência'}</div>
            </div>
            <span class="gar-auth-pill">Cód: ${escHtml(codAuth)}</span>
          </div>
          <div class="gar-card-meta">
            <div><span>Equipamento</span><strong>${escHtml(laudo.marca || 'Ar-Condicionado')} ${laudo.modelo && laudo.modelo !== '—' ? escHtml(laudo.modelo) : ''} ${laudo.btu && laudo.btu !== '—' ? '• ' + escHtml(laudo.btu) : ''}</strong></div>
            <div><span>Data do Serviço</span><strong>${escHtml(dataInicio)}</strong></div>
            <div><span>Validade da Garantia</span><strong style="color:#15803d;">${escHtml(dataFim)}</strong></div>
            <div><span>Próx. Preventiva Sugerida</span><strong style="color:#0369a1;">${escHtml(proxPrev)}</strong></div>
          </div>
          <div class="gar-card-foot">
            <span>Cobertura de mão de obra e peças aplicadas conforme laudo técnico.</span>
            <button type="button" class="gar-print-btn" onclick="imprimirComprovanteGarantiaPDF()">🧾 Imprimir Comprovante</button>
          </div>
        `;
      }

      // 2. Linha do Tempo do Histórico da Máquina
      if (tlBox) {
        const eventos = coletarEventosTimelineMaquina(laudo);
        tlBox.style.display = 'block';
        tlBox.innerHTML = `
          <div class="maq-tl-header">
            <div>
              <div class="maq-tl-title">📜 Histórico da Máquina em Linha do Tempo</div>
              <div class="maq-tl-sub">Registro completo de visitas, manutenções, peças aplicadas e laudos desta máquina.</div>
            </div>
            <span class="maq-tl-count">${eventos.length} ${eventos.length === 1 ? 'registro' : 'registros'}</span>
          </div>
          <div class="maq-tl-list">
            ${eventos.map(ev => `
              <div class="maq-tl-item ${ev.atual ? 'is-current' : ''}">
                <div class="maq-tl-dot"></div>
                <div class="maq-tl-content">
                  <div class="maq-tl-row-top">
                    <strong>${escHtml(ev.titulo)}</strong>
                    <span class="maq-tl-date">📅 ${escHtml(ev.dataLabel)}</span>
                  </div>
                  <div class="maq-tl-meta">
                    <span>🔖 ${escHtml(ev.ref)}</span>
                    <span>👷 ${escHtml(ev.tecnico)}</span>
                    ${ev.atual ? '<span class="maq-tl-now">Laudo Atual</span>' : ''}
                  </div>
                  <div class="maq-tl-desc">${escHtml(ev.desc)}</div>
                  ${ev.pecas && ev.pecas.length > 0 ? `
                    <div class="maq-tl-pecas">📦 <strong>Peças / Materiais:</strong> ${escHtml(ev.pecas.join(' • '))}</div>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }
    }

    function imprimirComprovanteGarantiaPDF() {
      const L = laudoVisualizadoAtual;
      if (!L) return;
      const eventos = coletarEventosTimelineMaquina(L);
      const codAuth = L.numLaudo || L.id || 'KTK-AUTH';
      const logoUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'imgamplix/logo-amplix.png';

      const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Comprovante de Garantia &amp; Histórico — ${escHtml(codAuth)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 11px; line-height: 1.5; }
    .hdr { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #0b1324; padding-bottom: 12px; margin-bottom: 16px; }
    .logo { height: 42px; background: #0b1324; padding: 6px 12px; border-radius: 8px; }
    .ttl { font-size: 15px; font-weight: 900; color: #0b1324; }
    .sub { font-size: 10px; color: #475569; }
    .cert-box { border: 2px solid #16a34a; background: #f0fdf4; border-radius: 10px; padding: 14px; margin-bottom: 16px; }
    .cert-ttl { font-size: 13px; font-weight: 900; color: #15803d; margin-bottom: 8px; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; }
    h3 { font-size: 12px; color: #0b1324; border-left: 3.5px solid #0284c7; padding-left: 8px; margin: 14px 0 8px; text-transform: uppercase; }
    .tl-item { border: 1px solid #cbd5e1; border-left: 4px solid #0284c7; border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; page-break-inside: avoid; }
    .tl-top { display: flex; justify-content: space-between; font-weight: 700; color: #0b1324; margin-bottom: 3px; }
    .tl-meta { font-size: 9.5px; color: #475569; margin-bottom: 4px; }
    .pecas { margin-top: 4px; font-size: 9.5px; color: #0369a1; font-weight: 700; }
    .foot { margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 10px; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:12px;">
      <img src="${logoUrl}" alt="AMPLIX" class="logo" />
      <div>
        <div class="ttl">COMPROVANTE DE GARANTIA &amp; HISTÓRICO DA MÁQUINA</div>
        <div class="sub">AMPLIX Climatização &amp; Sistemas HVAC • Autenticação Digital via QR Code</div>
      </div>
    </div>
    <div style="text-align:right;font-size:10px;">
      <strong>Código: ${escHtml(codAuth)}</strong><br/>Emitido em ${new Date().toLocaleDateString('pt-BR')}
    </div>
  </div>

  <div class="cert-box">
    <div class="cert-ttl">✅ GARANTIA OFICIAL AMPLIX VERIFICADA</div>
    <div class="grid2">
      <div><strong>Cliente:</strong> ${escHtml(L.cliente || '—')}</div>
      <div><strong>Equipamento:</strong> ${escHtml(L.marca || 'Ar-Condicionado')} ${L.btu && L.btu !== '—' ? '• ' + escHtml(L.btu) : ''}</div>
      <div><strong>Serviço Coberto:</strong> ${escHtml(L.tipoServ || '—')}</div>
      <div><strong>Técnico Responsável:</strong> ${escHtml(L.tecnico || L.tecnicoNome || 'Equipe AMPLIX')}</div>
      <div><strong>Data do Atendimento:</strong> ${escHtml(L.dataServFmt || '—')}</div>
      <div><strong>Validade da Garantia:</strong> ${escHtml(L.dataFimFmt || 'Conforme laudo técnico')}</div>
    </div>
  </div>

  <h3>Linha do Tempo de Manutenções &amp; Peças (${eventos.length} registros)</h3>
  ${eventos.map(ev => `
    <div class="tl-item">
      <div class="tl-top"><span>${escHtml(ev.titulo)}</span><span>📅 ${escHtml(ev.dataLabel)}</span></div>
      <div class="tl-meta">Ref: ${escHtml(ev.ref)} • Técnico: ${escHtml(ev.tecnico)}</div>
      <div>${escHtml(ev.desc)}</div>
      ${ev.pecas && ev.pecas.length > 0 ? `<div class="pecas">📦 Peças/Materiais aplicados: ${escHtml(ev.pecas.join(' • '))}</div>` : ''}
    </div>
  `).join('')}

  <div class="foot">
    <span>AMPLIX Climatização &amp; Sistemas HVAC — Garantia Digital Autenticada</span>
    <span>Consulte sempre pelo QR Code colado no equipamento</span>
  </div>
  <script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;
      const win = window.open('', '_blank');
      if (!win) { alert('Permita pop-ups para imprimir o comprovante de garantia.'); return; }
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
    }

    /* ============================================================
       AVALIAÇÃO DO ATENDIMENTO (1 A 5 ESTRELAS) VIA QR CODE + RANKING
    ============================================================ */
    let notaEstrelaSelecionada = 5;

    function inicializarBancoAvaliacoes() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_avaliacoes_db')) {
        const seedAval = [
          {
            id: 'AVAL-101',
            laudoNum: 'KTK-2024-892110',
            cliente: 'Nexus Tech Brasil',
            tecnico: 'Ana Ferreira',
            nota: 5,
            comentario: 'Higienização impecável no CPD, equipe super pontual e laudo PMOC entregue na hora!',
            dataHora: new Date().toLocaleDateString('pt-BR')
          },
          {
            id: 'AVAL-102',
            laudoNum: 'OS-2024-101',
            cliente: 'Roberto Mendes',
            tecnico: 'Carlos Oliveira',
            nota: 5,
            comentario: 'Instalação muito limpa, sem sujeira, explicou tudo certinho e deixou o QR Code na máquina.',
            dataHora: new Date().toLocaleDateString('pt-BR')
          }
        ];
        localStorage.setItem('klimatek_avaliacoes_db', JSON.stringify(seedAval));
      }
    }

    function obterAvaliacoes() {
      inicializarBancoAvaliacoes();
      try { return JSON.parse(localStorage.getItem('klimatek_avaliacoes_db') || '[]'); } catch (e) { return []; }
    }

    function salvarAvaliacoes(lista) {
      localStorage.setItem('klimatek_avaliacoes_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_avaliacoes_db', lista);
    }

    function selecionarEstrelaAvaliacao(n) {
      notaEstrelaSelecionada = Number(n);
      const legendas = {
        1: '1/5 — Precisa melhorar muito',
        2: '2/5 — Abaixo do esperado',
        3: '3/5 — Atendimento regular',
        4: '4/5 — Muito bom!',
        5: '5/5 — Excelente atendimento!'
      };
      document.querySelectorAll('#aval-stars-row .aval-star-btn').forEach((btn, i) => {
        btn.classList.toggle('lit', (i + 1) <= notaEstrelaSelecionada);
      });
      const lbl = document.getElementById('aval-nota-label');
      if (lbl) lbl.textContent = legendas[notaEstrelaSelecionada] || '';
    }

    function renderizarBoxAvaliacaoLaudo(laudo) {
      const box = document.getElementById('view-avaliacao-box');
      if (!box || !laudo) return;
      const chaveLaudo = laudo.numLaudo || laudo.id || 'LAUDO';
      const existente = obterAvaliacoes().find(a => a.laudoNum === chaveLaudo);

      if (existente) {
        const estrelas = '★'.repeat(existente.nota) + '☆'.repeat(5 - existente.nota);
        box.innerHTML = `
          <div class="aval-done-card">
            <div style="font-size:0.78rem;font-weight:800;color:#15803d;text-transform:uppercase;letter-spacing:0.05em;">✅ Avaliação Registrada — Obrigado!</div>
            <div class="aval-done-stars">${estrelas} <span>(${existente.nota}/5)</span></div>
            ${existente.comentario ? `<div class="aval-done-comment">"${escHtml(existente.comentario)}"</div>` : ''}
            <div style="font-size:0.72rem;color:#64748b;margin-top:4px;">Técnico avaliado: <strong>${escHtml(existente.tecnico || laudo.tecnico || 'Equipe AMPLIX')}</strong> • ${escHtml(existente.dataHora)}</div>
          </div>
        `;
        return;
      }

      notaEstrelaSelecionada = 5;
      box.innerHTML = `
        <div class="aval-form-card">
          <div class="aval-form-title">⭐ Como foi o atendimento da AMPLIX?</div>
          <div class="aval-form-sub">Avalie o serviço realizado por <strong>${escHtml(laudo.tecnico || laudo.tecnicoNome || 'nossa equipe')}</strong> em 1 toque:</div>
          <div class="aval-stars-row" id="aval-stars-row">
            ${[1,2,3,4,5].map(n => `<button type="button" class="aval-star-btn lit" onclick="selecionarEstrelaAvaliacao(${n})" aria-label="${n} estrelas">★</button>`).join('')}
          </div>
          <div id="aval-nota-label" class="aval-nota-label">5/5 — Excelente atendimento!</div>
          <input type="text" id="aval-comentario-input" class="aval-comment-input" maxlength="220" placeholder="Deixe um elogio ou sugestão (opcional)..." />
          <button type="button" class="btn-emitir" style="width:100%;margin-top:10px;padding:10px;font-size:0.86rem;" onclick="enviarAvaliacaoLaudo()">
            ⭐ Enviar Minha Avaliação
          </button>
        </div>
      `;
    }

    function enviarAvaliacaoLaudo() {
      const laudo = laudoVisualizadoAtual;
      if (!laudo) return;
      const chaveLaudo = laudo.numLaudo || laudo.id || 'LAUDO';
      const comentario = (document.getElementById('aval-comentario-input')?.value || '').trim();

      const lista = obterAvaliacoes();
      const novaAval = {
        id: 'AVAL-' + String(Date.now()).slice(-5),
        laudoNum: chaveLaudo,
        cliente: laudo.cliente || 'Cliente AMPLIX',
        tecnico: laudo.tecnico || laudo.tecnicoNome || 'Equipe AMPLIX',
        nota: notaEstrelaSelecionada || 5,
        comentario,
        dataHora: new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      };
      lista.unshift(novaAval);
      salvarAvaliacoes(lista);
      renderizarBoxAvaliacaoLaudo(laudo);
      if (typeof renderizarAvaliacoesNoDashboard === 'function') renderizarAvaliacoesNoDashboard();
    }

    function renderizarAvaliacoesNoDashboard() {
      const box = document.getElementById('dash-avaliacoes-box');
      const badge = document.getElementById('dash-aval-resumo-badge');
      if (!box) return;
      const lista = obterAvaliacoes();

      if (lista.length === 0) {
        if (badge) badge.textContent = 'Sem avaliações ainda';
        box.innerHTML = `<div style="font-size:0.82rem;color:#64748b;padding:10px 0;">Quando os clientes escanearem o QR Code do laudo e avaliarem o serviço, o ranking da equipe aparecerá aqui automaticamente.</div>`;
        return;
      }

      const mediaGeral = (lista.reduce((s, a) => s + Number(a.nota || 0), 0) / lista.length).toFixed(1);
      if (badge) badge.textContent = `★ ${mediaGeral} / 5.0 (${lista.length} ${lista.length === 1 ? 'avaliação' : 'avaliações'})`;

      // Agrupar ranking por técnico
      const mapaTec = {};
      lista.forEach(a => {
        const nome = a.tecnico || 'Equipe AMPLIX';
        if (!mapaTec[nome]) mapaTec[nome] = { nome, soma: 0, qtd: 0 };
        mapaTec[nome].soma += Number(a.nota || 0);
        mapaTec[nome].qtd += 1;
      });
      const ranking = Object.values(mapaTec)
        .map(t => ({ ...t, media: t.soma / t.qtd }))
        .sort((a, b) => b.media - a.media || b.qtd - a.qtd);

      box.innerHTML = `
        <div class="dash-aval-grid">
          <div class="dash-aval-ranking">
            <div style="font-size:0.75rem;font-weight:800;color:#475569;text-transform:uppercase;margin-bottom:8px;">🏆 Ranking de Satisfação por Técnico</div>
            ${ranking.map((r, idx) => {
              const pct = Math.round((r.media / 5) * 100);
              return `
                <div class="aval-rank-row">
                  <div class="aval-rank-top">
                    <span><strong>#${idx + 1} ${escHtml(r.nome)}</strong> <small style="color:#64748b;">(${r.qtd} ${r.qtd === 1 ? 'avaliação' : 'avaliações'})</small></span>
                    <strong style="color:#b45309;">★ ${r.media.toFixed(1)}</strong>
                  </div>
                  <div class="aval-rank-bar"><div style="width:${pct}%;"></div></div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="dash-aval-recent">
            <div style="font-size:0.75rem;font-weight:800;color:#475569;text-transform:uppercase;margin-bottom:8px;">💬 Últimas Avaliações Recebidas</div>
            ${lista.slice(0, 4).map(a => `
              <div class="aval-recent-item">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <strong>${escHtml(a.cliente)}</strong>
                  <span style="color:#d97706;font-weight:800;">${'★'.repeat(a.nota)}${'☆'.repeat(5 - a.nota)}</span>
                </div>
                ${a.comentario ? `<div style="font-size:0.78rem;color:#334155;margin:3px 0;">"${escHtml(a.comentario)}"</div>` : ''}
                <div style="font-size:0.71rem;color:#64748b;">👷 ${escHtml(a.tecnico)} • Ref: ${escHtml(a.laudoNum)} • ${escHtml(a.dataHora)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // Auto-detectar QR Code lido pelo celular (URL com ?cloud=..., ?cliente=..., ?laudo=..., ?os=... ou ?d=...)
    window.addEventListener('load', async () => {
      inicializarLaudosExemploCliente();
      const urlParams  = new URLSearchParams(window.location.search);
      const cloudParam = urlParams.get('cloud');
      const orcParam   = urlParams.get('orc');
      const orcData    = urlParams.get('od');
      const pdfParam   = urlParams.get('pdf');
      const mpStatus   = urlParams.get('mp_status');
      const mpRef      = urlParams.get('ref');
      const mpOsId     = urlParams.get('os');
      const nfParam    = urlParams.get('nf');
      const portalCliP = urlParams.get('portal_cliente');
      const emailPre   = urlParams.get('email');
      const conviteEqP = urlParams.get('convite_equipe');
      const lojaParam  = urlParams.get('loja');

      // Link especial da Loja AMPLIX (/loja ou ?loja=1): rola direto para a vitrine SOMENTE na primeira abertura (nunca no F5/reload!)
      const navEntryLoja = (performance && performance.getEntriesByType) ? performance.getEntriesByType('navigation')[0] : null;
      const ehReloadLoja = navEntryLoja && navEntryLoja.type === 'reload';
      const ehRotaLoja = !ehReloadLoja && (window.location.pathname === '/loja' || window.location.pathname === '/loja/' || lojaParam === '1');
      if (ehRotaLoja) {
        try { window.history.replaceState({}, document.title, '/'); } catch (e) {}
        setTimeout(() => {
          const secLoja = document.getElementById('loja');
          if (secLoja) secLoja.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
      }

      // Convite único de equipe (Técnico ou Gerente criar a própria senha: ?convite_equipe=inv_...)
      if (conviteEqP) {
        try { window.history.replaceState({}, document.title, window.location.pathname); } catch (e) {}
        setTimeout(() => {
          if (typeof abrirModalConviteEquipePorToken === 'function') {
            abrirModalConviteEquipePorToken(conviteEqP);
          }
        }, 200);
        return;
      }

      // Convite direto para o Portal do Cliente (?portal_cliente=1&email=...)
      if (portalCliP === '1') {
        try { window.history.replaceState({}, document.title, window.location.pathname); } catch (e) {}
        setTimeout(() => {
          abrirConsultaGarantia();
          if (emailPre) {
            const eL = document.getElementById('pcli-login-email');
            const eC = document.getElementById('pcli-cad-email');
            const eR = document.getElementById('pcli-rst-email');
            if (eL) eL.value = emailPre;
            if (eC) eC.value = emailPre;
            if (eR) eR.value = emailPre;
            trocarAbaLoginCliente('cadastro');
          }
        }, 220);
        return;
      }

      // Acesso público direto à Nota Fiscal pelo cliente (?nf=OS-2026-XXX)
      if (nfParam) {
        try {
          const chaveId = String(nfParam).replace(/[^a-zA-Z0-9_-]/g, '_');
          const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
          let pacote = null;
          if (cfg) {
            const res = await fetch(montarUrlEndpointNuvem(cfg, `nf_arquivos/${chaveId}`));
            if (res.ok) pacote = await res.json();
          }
          if (pacote && pacote.dataUrl) {
            const isPdf = (pacote.tipo || '').includes('pdf');
            const isImg = (pacote.tipo || '').startsWith('image/');
            document.open();
            document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>Nota Fiscal AMPLIX — ${nfParam}</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,sans-serif;background:#0f172a;color:#fff;min-height:100vh;display:flex;flex-direction:column}.bar{background:#0b1324;padding:12px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;border-bottom:1px solid #1e293b}.btn{background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px;font-weight:700;font-size:13px}.viewer{flex:1;width:100%;border:none;min-height:85vh;background:#fff}</style></head><body><div class="bar"><div><strong>🧾 Nota Fiscal AMPLIX</strong> • ${nfParam} (${pacote.nome || 'NF'})</div><a class="btn" href="${pacote.dataUrl}" download="${pacote.nome || 'NF-' + nfParam + '.pdf'}">⬇️ Baixar Nota Fiscal</a></div>${isPdf ? `<iframe class="viewer" src="${pacote.dataUrl}"></iframe>` : (isImg ? `<div style="padding:20px;text-align:center;"><img src="${pacote.dataUrl}" style="max-width:100%;border-radius:10px;" /></div>` : `<div style="padding:40px;text-align:center;"><p style="margin-bottom:16px;">Arquivo XML/Fiscal pronto para download:</p><a class="btn" href="${pacote.dataUrl}" download="${pacote.nome || 'NF-' + nfParam + '.xml'}">⬇️ Baixar ${pacote.nome || 'Arquivo NF'}</a></div>`)}</body></html>`);
            document.close();
            return;
          }
        } catch (e) {}
      }

      // Retorno do Checkout Pro do Mercado Pago (?mp_status=approved|pending|failure)
      if (mpStatus) {
        try { window.history.replaceState({}, document.title, window.location.pathname); } catch (e) {}
        if (mpStatus === 'approved') {
          if (typeof marcarPagamentoClienteOS === 'function') {
            await marcarPagamentoClienteOS(mpOsId, mpRef, '💳 Cartão Mercado Pago (Aprovado)');
          }
          alert(`🎉 Pagamento aprovado no Mercado Pago com sucesso!${mpRef ? `\nReferência: ${mpRef}` : ''}\n\nSua Ordem de Serviço já ficou VERDE no painel da AMPLIX! Obrigado pela preferência!`);
        } else if (mpStatus === 'pending') {
          if (typeof marcarPagamentoClienteOS === 'function') {
            await marcarPagamentoClienteOS(mpOsId, mpRef, '⏳ Cartão Mercado Pago (Em análise)');
          }
          alert(`⏳ Seu pagamento no Mercado Pago está em análise/pendente.${mpRef ? `\nReferência: ${mpRef}` : ''}\nAssim que confirmado, nossa equipe será avisada!`);
        }
      }

      // Aprovação Digital ou PDF Oficial de Orçamento pelo Cliente (?orc=ORC-2026-XXX [&pdf=1])
      if (orcParam || orcData) {
        let orcObj = null;
        if (orcParam && typeof buscarOrcamentoNuvem === 'function') {
          orcObj = await buscarOrcamentoNuvem(orcParam);
        }
        if (!orcObj && orcParam) {
          orcObj = obterListaOrcamentos().find(o => o.id === orcParam);
        }
        if (!orcObj && orcData) {
          try { orcObj = JSON.parse(decodeURIComponent(atob(orcData))); } catch (e) {}
        }
        if (orcObj) {
          if (pdfParam === '1') {
            imprimirOrcamentoPDF(orcObj, true);
            return;
          }
          setTimeout(() => abrirTelaAprovacaoOrcamentoCliente(orcObj), 200);
          return;
        }
      }

      // 0. Pareamento automático de celular via link/QR (?cloud=...)
      if (cloudParam) {
        try {
          const cfgObj = JSON.parse(decodeURIComponent(atob(cloudParam)));
          if (cfgObj && cfgObj.url) {
            localStorage.setItem('klimatek_cloud_config', JSON.stringify({
              url: normalizarUrlFirebase(cfgObj.url),
              token: cfgObj.token || ''
            }));
            await sincronizarDaNuvem(false);
            iniciarAutoSyncNuvem();
            // Limpa parâmetro da URL e abre tela de login do técnico
            window.history.replaceState({}, document.title, window.location.pathname);
            alert('☁️ Celular conectado ao Banco na Nuvem AMPLIX com sucesso! Faça login para acessar as O.S. em tempo real.');
            abrirPortalTecnico();
            return;
          }
        } catch (errCloud) {
          console.warn('Erro ao parear nuvem via URL:', errCloud);
        }
      }

      // Se já tiver nuvem configurada, sincroniza antes de abrir qualquer QR Code de cliente/laudo!
      if (obterConfigNuvem()) {
        await sincronizarDaNuvem(false);
        iniciarAutoSyncNuvem();
      } else {
        atualizarIndicadoresNuvem();
      }

      const codCliente = urlParams.get('cliente');
      const appParam   = urlParams.get('app');

      // Se abriu pelo App Exclusivo do Cliente (?app=cliente ou PWA instalado no modo cliente), abre SOMENTE o Portal do Cliente!
      const ehAppCliente = appParam === 'cliente' || (estaEmModoStandalonePWA() && localStorage.getItem('klimatek_pwa_modo') === 'cliente' && appParam !== 'portal');
      if (ehAppCliente && !codCliente && !urlParams.get('laudo') && !urlParams.get('os') && !urlParams.get('d')) {
        document.body.classList.add('pcli-app-mode');
        if (typeof ativarModoPWACliente === 'function') ativarModoPWACliente();
        setTimeout(() => abrirConsultaGarantia(), 180);
        return;
      }

      // Se abriu pelo ícone do App PWA instalado (ou ?app=portal), exige equipe autorizada e abre direto no Portal Técnico!
      if ((appParam === 'portal' || estaEmModoStandalonePWA()) && !codCliente && !urlParams.get('laudo') && !urlParams.get('os') && !urlParams.get('d')) {
        const restaurou = restaurarSessaoPWASeAutorizado();
        if (!restaurou) {
          setTimeout(() => abrirPortalTecnico(), 200);
        }
        return;
      }
      const nomeCliUrl = urlParams.get('cn');
      const payloadCli = urlParams.get('cd');
      const codLaudo   = urlParams.get('laudo');
      const codOS      = urlParams.get('os');
      const payload    = urlParams.get('d');

      // 1. QR Code Exclusivo do Cliente (Portal com TODOS os laudos)
      if (codCliente || payloadCli) {
        let cliLocal = codCliente ? obterListaCRM().find(c => c.id === codCliente) : null;
        let fallbackObj = null;
        if (payloadCli) {
          try {
            fallbackObj = JSON.parse(decodeURIComponent(atob(payloadCli)));
          } catch (e) {}
        }
        if (cliLocal) {
          setTimeout(() => abrirPortalDoCliente(cliLocal, fallbackObj?.laudos || null), 300);
          return;
        } else if (fallbackObj) {
          setTimeout(() => abrirPortalDoCliente(fallbackObj, fallbackObj.laudos || []), 300);
          return;
        } else if (nomeCliUrl) {
          const porNome = obterListaCRM().find(c => c.nome.toLowerCase() === nomeCliUrl.toLowerCase());
          if (porNome) {
            setTimeout(() => abrirPortalDoCliente(porNome), 300);
            return;
          }
        }
      }

      if (payload) {
        try {
          const jsonStr = decodeURIComponent(atob(payload));
          const laudoObj = JSON.parse(jsonStr);
          if (laudoObj && (laudoObj.numLaudo || laudoObj.id)) {
            salvarLaudoNoBanco(laudoObj); // Salva também no dispositivo que abriu
            setTimeout(() => renderizarCertificadoDigital(laudoObj), 300);
            return;
          }
        } catch (err) {
          console.warn('Erro ao decodificar payload da URL:', err);
        }
      }

      if (codLaudo) {
        let laudo = null;
        if (typeof buscarLaudoPublicoNuvem === 'function') {
          laudo = await buscarLaudoPublicoNuvem(codLaudo);
        }
        if (!laudo) {
          laudo = buscarLaudoBanco(codLaudo);
        }
        if (laudo) {
          setTimeout(() => abrirLaudoComVerificacaoPrivacidade(laudo), 250);
          return;
        }
      }

      if (codOS) {
        const todasOS = obterListaOS();
        const osEncontrada = todasOS.find(o => o.id === codOS.trim().toUpperCase());
        if (osEncontrada) {
          setTimeout(() => renderizarCertificadoDigital(osEncontrada), 300);
        }
      }
    });

    /* ============================================================
       MOTOR CINEMATOGRÁFICO SINCRONIZADO COM O SCROLL
    ============================================================ */
    (function initCinemaScroll() {
      const section = document.getElementById('experiencia-cinema');
      if (!section) return;

      const slides = Array.from(section.querySelectorAll('.cinema-slide'));
      const imgs   = slides.map(s => s.querySelector('.cinema-img'));
      const copies = Array.from(section.querySelectorAll('.cinema-copy'));
      const btns   = Array.from(section.querySelectorAll('.cinema-step-btn'));
      const fill   = document.getElementById('cinema-progress-fill');
      const counter = document.getElementById('cinema-counter');
      const heroShowcase = document.querySelector('.hero-showcase');

      let activeIdx = 0;
      let ticking = false;

      function ativarCena(idx) {
        if (idx === activeIdx) return;
        activeIdx = idx;
        slides.forEach((el, i) => el.classList.toggle('active', i === idx));
        copies.forEach((el, i) => el.classList.toggle('active', i === idx));
        btns.forEach((el, i) => el.classList.toggle('active', i === idx));
        if (counter) counter.textContent = `0${idx + 1} / 0${slides.length}`;
      }

      function atualizarCinema() {
        ticking = false;
        const rect = section.getBoundingClientRect();
        const totalScrollavel = Math.max(1, section.offsetHeight - window.innerHeight);
        const progresso = Math.min(1, Math.max(0, -rect.top / totalScrollavel));

        if (fill) fill.style.width = `${(progresso * 100).toFixed(1)}%`;

        // Decide qual das 2 cenas está ativa conforme a rolagem
        const idx = progresso < 0.5 ? 0 : 1;
        ativarCena(idx);

        // Movimento cinematográfico (Ken Burns + parallax suave na imagem ativa)
        const fatiaInicio = idx === 0 ? 0 : 0.5;
        const localProg   = Math.min(1, Math.max(0, (progresso - fatiaInicio) / 0.5));

        const imgAtiva = imgs[idx];
        if (imgAtiva) {
          const sc = 1.03 + localProg * 0.11;
          const tx = (idx === 0 ? -1 : 1) * (localProg * 18);
          const ty = (localProg - 0.5) * -22;
          imgAtiva.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        }

        // Parallax suave no painel direito do Hero no início da página
        if (heroShowcase && window.innerWidth > 980) {
          const sy = Math.min(400, window.scrollY || 0);
          heroShowcase.style.transform = `translate3d(0, ${(sy * 0.06).toFixed(1)}px, 0)`;
        }
      }

      window.addEventListener('scroll', () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(atualizarCinema);
        }
      }, { passive: true });

      window.addEventListener('resize', () => {
        if (heroShowcase && window.innerWidth <= 980) heroShowcase.style.transform = '';
        atualizarCinema();
      }, { passive: true });

      window.irParaCenaCinema = function(targetIdx) {
        const totalScrollavel = Math.max(1, section.offsetHeight - window.innerHeight);
        const alvoProg = targetIdx === 0 ? 0.08 : 0.72;
        const topAbs = section.getBoundingClientRect().top + window.scrollY + (totalScrollavel * alvoProg);
        window.scrollTo({ top: topAbs, behavior: 'smooth' });
      };

      atualizarCinema();
    })();

    /* ============================================================
       BOTÃO FLUTUANTE DE WHATSAPP INTELIGENTE (MENU POR ASSUNTO)
    ============================================================ */
    const AMPLIX_WHATSAPP_OFICIAL = '5511998695746';
    let waAssuntoPendenteCidade = '';

    function alternarMenuWhatsApp(forcarEstado) {
      const menu = document.getElementById('wa-smart-menu');
      if (!menu) return;
      const abrir = typeof forcarEstado === 'boolean' ? forcarEstado : !menu.classList.contains('open');
      menu.classList.toggle('open', abrir);
      voltarMenuWhatsApp();
    }

    function voltarMenuWhatsApp() {
      const stepMenu = document.getElementById('wa-smart-step-menu');
      const stepCid = document.getElementById('wa-smart-step-cidade');
      if (stepMenu) stepMenu.style.display = '';
      if (stepCid) stepCid.style.display = 'none';
    }

    async function carregarListaCidadesWhatsApp() {
      if (Array.isArray(window.amplixCoberturaPublicaCache) && window.amplixCoberturaPublicaCache.length) {
        return window.amplixCoberturaPublicaCache;
      }
      try {
        const res = await fetch('/api/cloud/cobertura-publica');
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && Array.isArray(data.cidades) && data.cidades.length) {
          window.amplixCoberturaPublicaCache = data.cidades;
          return data.cidades;
        }
      } catch (e) {}
      return [];
    }

    async function selecionarCidadeWhatsApp(assunto) {
      waAssuntoPendenteCidade = assunto;
      const stepMenu = document.getElementById('wa-smart-step-menu');
      const stepCid = document.getElementById('wa-smart-step-cidade');
      const topicEl = document.getElementById('wa-smart-topic-lbl');
      const sel = document.getElementById('wa-smart-cidade-sel');
      const prev = document.getElementById('wa-smart-unidade-preview');
      if (topicEl) topicEl.textContent = assunto;
      if (stepMenu) stepMenu.style.display = 'none';
      if (stepCid) stepCid.style.display = 'flex';
      if (sel) sel.innerHTML = '<option value="">⏳ Carregando cidades atendidas...</option>';
      if (prev) prev.innerHTML = '🏢 Carregando cobertura da rede AMPLIX...';

      const cidades = await carregarListaCidadesWhatsApp();
      const ordenadas = [...cidades].sort((a, b) => String(a.cidade || '').localeCompare(String(b.cidade || ''), 'pt-BR'));
      if (sel) {
        const esc = (s) => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
        sel.innerHTML =
          '<option value="">Selecione sua cidade...</option>' +
          ordenadas.map((item, idx) => `<option value="${idx}">${esc(item.cidade)}</option>`).join('') +
          '<option value="__CENTRAL__">Outra cidade (Falar com a Central AMPLIX)</option>';
        sel.dataset.listaJson = JSON.stringify(ordenadas);
      }
      atualizarDestinoCidadeWhatsApp();
    }

    function atualizarDestinoCidadeWhatsApp() {
      const sel = document.getElementById('wa-smart-cidade-sel');
      const prev = document.getElementById('wa-smart-unidade-preview');
      if (!sel || !prev) return;
      const val = sel.value;
      if (!val) {
        prev.innerHTML = '🏢 Selecione sua cidade acima para conectar com a unidade responsável.';
        return;
      }
      if (val === '__CENTRAL__') {
        prev.innerHTML = '🏢 <strong>Central AMPLIX:</strong> sua solicitação será atendida diretamente pela nossa Central.';
        return;
      }
      try {
        const lista = JSON.parse(sel.dataset.listaJson || '[]');
        const item = lista[Number(val)];
        if (item) {
          prev.innerHTML = `🏢 Unidade responsável: <strong>${escHtml(item.unidade)}</strong> (${escHtml(item.cidade)})`;
        }
      } catch (e) {}
    }

    function confirmarCidadeWhatsApp(forcarCentral = false) {
      const assunto = waAssuntoPendenteCidade || 'Atendimento AMPLIX';
      const sel = document.getElementById('wa-smart-cidade-sel');
      let numero = AMPLIX_WHATSAPP_OFICIAL;
      let cidadeTexto = '';
      let unidadeTexto = 'Central AMPLIX';

      if (!forcarCentral && sel && sel.value && sel.value !== '__CENTRAL__') {
        try {
          const lista = JSON.parse(sel.dataset.listaJson || '[]');
          const item = lista[Number(sel.value)];
          if (item) {
            numero = String(item.whatsapp || AMPLIX_WHATSAPP_OFICIAL).replace(/\D/g, '') || AMPLIX_WHATSAPP_OFICIAL;
            cidadeTexto = item.cidade || '';
            unidadeTexto = item.unidade || 'AMPLIX';
          }
        } catch (e) {}
      }

      try { if (typeof gtag === 'function') gtag('event', 'clique_whatsapp', { assunto, cidade: cidadeTexto || 'Central', unidade: unidadeTexto }); } catch (e) {}
      const msg = cidadeTexto
        ? `Olá *${unidadeTexto}*! ❄️\nVim pelo site AMPLIX, estou em *${cidadeTexto}* e gostaria de falar sobre: *${assunto}*.\nPode me atender por aqui?`
        : `Olá *Central AMPLIX Climatização*! ❄️\nVim pelo site e gostaria de falar sobre: *${assunto}*.\nPode me atender por aqui?`;
      const url = `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
      alternarMenuWhatsApp(false);
      window.open(url, '_blank', 'noopener');
    }

    function abrirWhatsAppAssunto(assunto) {
      try { if (typeof gtag === 'function') gtag('event', 'clique_whatsapp', { assunto, unidade: 'Central AMPLIX' }); } catch (e) {}
      const msg = `Olá *AMPLIX Climatização*! ❄️\nVim pelo site e gostaria de falar sobre: *${assunto}*.\nPode me atender por aqui?`;
      const url = `https://wa.me/${AMPLIX_WHATSAPP_OFICIAL}?text=${encodeURIComponent(msg)}`;
      alternarMenuWhatsApp(false);
      window.open(url, '_blank', 'noopener');
    }

    document.addEventListener('click', (ev) => {
      const wrap = document.getElementById('wa-smart-widget');
      const menu = document.getElementById('wa-smart-menu');
      if (wrap && menu && menu.classList.contains('open') && !wrap.contains(ev.target)) {
        menu.classList.remove('open');
      }
    });

    /* ============================================================
       BLINDAGEM DE SEGURANÇA: LOG DE AUDITORIA & AUTO-BLOQUEIO 30 MIN
    ============================================================ */
    const INATIVIDADE_LIMITE_MS = 30 * 60 * 1000; // 30 minutos
    let timerInatividadePortal = null;

    function obterLogAuditoria() {
      try { return JSON.parse(localStorage.getItem('klimatek_auditoria_db') || '[]'); } catch (e) { return []; }
    }

    function registrarAuditoria(acao, detalhe, usuarioOverride = null) {
      try {
        const lista = obterLogAuditoria();
        const user = usuarioOverride || (tecnicoLogado ? `${tecnicoLogado.nome} (${tecnicoLogado.usuario})` : 'Sistema / Visitante');
        lista.unshift({
          id: 'AUD-' + String(Date.now()).slice(-6),
          dataHora: new Date().toLocaleString('pt-BR'),
          usuario: user,
          acao: String(acao || 'EVENTO'),
          detalhe: String(detalhe || '')
        });
        const cortada = lista.slice(0, 200);
        localStorage.setItem('klimatek_auditoria_db', JSON.stringify(cortada));
        if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_auditoria_db', cortada);
      } catch (e) {}
    }

    function renderizarLogAuditoria() {
      const box = document.getElementById('audit-log-container');
      if (!box) return;
      const lista = obterLogAuditoria();
      if (lista.length === 0) {
        box.innerHTML = `<div class="os-empty-state"><span>🛡️</span>Nenhum evento de auditoria registrado ainda.</div>`;
        return;
      }
      box.innerHTML = lista.slice(0, 60).map(ev => {
        const cor = ev.acao.includes('FALHA') || ev.acao.includes('BLOQUEIO') || ev.acao.includes('EXCLUIR') ? '#dc2626'
                  : ev.acao.includes('LOGIN') ? '#16a34a' : '#0284c7';
        return `
          <div class="audit-row">
            <span class="audit-badge" style="background:${cor}18;color:${cor};border-color:${cor}44;">${escHtml(ev.acao)}</span>
            <div class="audit-info">
              <strong>${escHtml(ev.usuario)}</strong> — ${escHtml(ev.detalhe)}
            </div>
            <span class="audit-time">${escHtml(ev.dataHora)}</span>
          </div>
        `;
      }).join('');
    }

    function exportarAuditoriaCSV() {
      const lista = obterLogAuditoria();
      if (lista.length === 0) { alert('Não há registros de auditoria para exportar.'); return; }
      const linhas = [['ID', 'Data/Hora', 'Usuario', 'Acao', 'Detalhe']];
      lista.forEach(ev => linhas.push([ev.id, ev.dataHora, ev.usuario, ev.acao, ev.detalhe]));
      const csv = '\uFEFF' + linhas.map(r => r.map(c => `"${String(c || '').replace(/"/g, '""')}"`).join(';')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `AMPLIX_Auditoria_${obterHojeISO()}.csv`;
      a.click();
    }

    function resetarTimerInatividade() {
      if (!tecnicoLogado) return;
      if (timerInatividadePortal) clearTimeout(timerInatividadePortal);
      timerInatividadePortal = setTimeout(() => {
        if (!tecnicoLogado) return;
        registrarAuditoria('AUTO_BLOQUEIO_INATIVIDADE', 'Sessão encerrada automaticamente após 30 minutos sem atividade.');
        if (typeof fazerLogout === 'function') fazerLogout();
        alert('🔒 Sessão encerrada automaticamente por inatividade (30 minutos) para proteger os dados da AMPLIX. Faça login novamente para continuar.');
      }, INATIVIDADE_LIMITE_MS);
    }

    function iniciarMonitorInatividade() {
      resetarTimerInatividade();
    }

    ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'].forEach(evt => {
      window.addEventListener(evt, () => {
        if (tecnicoLogado) resetarTimerInatividade();
      }, { passive: true });
    });
