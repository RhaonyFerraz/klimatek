    /* ============================================================
       MÓDULO GESTÃO DE TÉCNICOS + EXPORTAÇÃO EXCEL & BACKUP JSON
    ============================================================ */
    function abrirDiretoBackupExcel() {
      trocarAbaPortal('equipe');
      trocarSubAbaEquipe('backup', document.getElementById('subtab-btn-backup'));
    }

    function trocarSubAbaEquipe(sub, btnEl) {
      document.querySelectorAll('#tab-content-equipe .fin-subtab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('#tab-content-equipe .fin-panel').forEach(p => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      const panel = document.getElementById('eq-panel-' + sub);
      if (panel) panel.classList.add('active');
      if (sub === 'backup') atualizarResumoBackup();
      if (sub === 'nuvem') {
        atualizarIndicadoresNuvem();
        if (typeof atualizarStatusServidorFotos === 'function') atualizarStatusServidorFotos();
        if (typeof atualizarPainelVPSHostinger === 'function') atualizarPainelVPSHostinger();
      }
      if (sub === 'auditoria') renderizarLogAuditoria();
    }

    function renderizarEquipeEBackup() {
      const tecnicos = obterListaTecnicos();
      const todasOS  = obterListaOS();
      const container = document.getElementById('eq-tecnicos-list');
      const countEl   = document.getElementById('count-sub-tec');
      if (countEl) countEl.textContent = tecnicos.length;

      if (container) {
        container.innerHTML = tecnicos.map(t => {
          const isGerente = t.cargo === 'gerente';
          const isRhaony  = t.usuario === 'rhaony';
          const ativo     = t.ativo !== false;
          const osCount   = todasOS.filter(o => o.tecnicoId === t.usuario).length;
          const iniciais  = (t.nome || 'KT').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();

          return `
            <div class="eq-card ${ativo ? '' : 'inativo'}">
              <div class="eq-card-top">
                <div style="display:flex;align-items:center;gap:12px;">
                  <div class="eq-avatar ${isGerente ? 'gerente' : ''}">${iniciais}</div>
                  <div>
                    <div style="font-weight:800;color:#0b1324;font-size:0.96rem;">${t.nome}</div>
                    <div style="font-size:0.78rem;color:#64748b;">${t.titulo || (isGerente ? 'Gerente' : 'Técnico')}</div>
                  </div>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
                  <span class="crm-funil-badge ${isGerente ? 'badge-orcamento' : 'badge-contrato'}">${isGerente ? '👑 Gerente' : '👷 Técnico'}</span>
                  <span class="crm-funil-badge ${ativo ? 'badge-ativo' : 'pub-urgente'}" style="font-size:0.65rem;">${ativo ? '🟢 Ativo' : '🔴 Inativo'}</span>
                </div>
              </div>

              <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:0.78rem;color:#475569;display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                <div>👤 Login: <strong style="color:#0f172a;">${t.usuario}</strong></div>
                <div>📋 O.S.: <strong style="color:#0284c7;">${osCount} vinculadas</strong></div>
                <div>📞 Tel: <strong style="color:#0f172a;">${t.telefone || '—'}</strong></div>
                <div>🏅 CREA: <strong style="color:#0f172a;">${t.crea || '—'}</strong></div>
                <div style="grid-column:1/-1;padding-top:4px;border-top:1px dashed #e2e8f0;font-size:0.73rem;">
                  ${(!t.precisaTrocarSenha && typeof ehHashSenhaForte === 'function' && ehHashSenhaForte(t.senhaHash))
                    ? '<span style="color:#15803d;font-weight:700;">🔐 Senha protegida (PBKDF2 + salt único • invisível)</span>'
                    : '<span style="color:#b45309;font-weight:700;">⚠️ Redefinição obrigatória de senha no próximo login</span>'}
                </div>
              </div>

              <div style="display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;">
                <button class="crm-action-btn" style="background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;border-color:transparent;font-weight:800;" onclick="gerarLinkConviteEquipe('${t.usuario}', this)" title="Gerar link único (24h) para a pessoa criar a própria senha">🔗 Link de Senha</button>
                <button class="crm-action-btn primary" onclick="abrirModalFormTecnico('${t.usuario}')">✏️ Editar</button>
                ${!isRhaony ? `
                  <button class="crm-action-btn" onclick="alternarAtivoTecnico('${t.usuario}')">${ativo ? '⏸ Desativar' : '▶ Reativar'}</button>
                  <button class="crm-action-btn danger" onclick="excluirTecnico('${t.usuario}')">🗑️</button>
                ` : '<span style="font-size:0.72rem;color:#64748b;font-weight:600;padding:0 6px;">Conta Principal</span>'}
              </div>
            </div>
          `;
        }).join('');
      }

      atualizarResumoBackup();
    }

    function abrirModalFormTecnico(usuarioOrig) {
      const form = document.getElementById('form-tecnico');
      if (form) form.reset();

      const uInput = document.getElementById('tec-usuario');
      const sInput = document.getElementById('tec-senha');
      if (usuarioOrig) {
        const t = obterListaTecnicos().find(item => item.usuario === usuarioOrig);
        if (t) {
          document.getElementById('tec-orig-usuario').value = t.usuario;
          document.getElementById('modal-tec-titulo').textContent = `Editar Técnico — ${t.nome}`;
          document.getElementById('tec-nome').value = t.nome || '';
          document.getElementById('tec-titulo').value = t.titulo || '';
          uInput.value = t.usuario;
          uInput.readOnly = (t.usuario === 'rhaony');
          if (sInput) { sInput.value = ''; sInput.required = false; sInput.placeholder = 'Deixe em branco para manter (nova senha exige troca no login)'; }
          document.getElementById('tec-cargo').value = t.cargo || 'tecnico';
          document.getElementById('tec-crea').value = t.crea || '';
          document.getElementById('tec-telefone').value = t.telefone || '';
        }
      } else {
        document.getElementById('tec-orig-usuario').value = '';
        document.getElementById('modal-tec-titulo').textContent = 'Cadastrar Novo Membro da Equipe';
        uInput.readOnly = false;
        if (sInput) { sInput.value = ''; sInput.required = false; sInput.placeholder = 'Opcional — ou deixe vazio para enviar Link de Senha'; }
        document.getElementById('tec-cargo').value = 'tecnico';
      }

      abrirModal('modal-form-tecnico');
    }

    async function salvarTecnico(e) {
      e.preventDefault();
      const orig     = document.getElementById('tec-orig-usuario').value.trim();
      const nome     = sanitizarTexto(document.getElementById('tec-nome').value, 80);
      const titulo   = sanitizarTexto(document.getElementById('tec-titulo').value, 80);
      const usuario  = document.getElementById('tec-usuario').value.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
      const senha    = document.getElementById('tec-senha').value.trim();
      const cargo    = document.getElementById('tec-cargo').value;
      const crea     = sanitizarTexto(document.getElementById('tec-crea').value, 60);
      const telefone = sanitizarTexto(document.getElementById('tec-telefone').value, 30);

      if (!nome || !usuario) {
        alert('Preencha Nome e Usuário de Login.');
        return;
      }
      if (senha && senha.length < 8) {
        alert('Por segurança, a senha deve ter no mínimo 8 caracteres (ou deixe em branco para enviar o Link de Senha).');
        return;
      }

      const lista = obterListaTecnicos();
      const novoHash = senha ? await gerarHashSenhaForte(senha) : null;
      let criadoSemSenha = false;

      if (orig) {
        const idx = lista.findIndex(t => t.usuario === orig);
        if (idx !== -1) {
          if (orig !== usuario && lista.some(t => t.usuario === usuario)) {
            alert('Já existe outro membro com esse usuário de login.');
            return;
          }
          const ehProprioUsuario = tecnicoLogado && tecnicoLogado.usuario === orig;
          const atualizado = {
            ...lista[idx],
            nome, titulo,
            usuario: orig === 'rhaony' ? 'rhaony' : usuario,
            senhaHash: novoHash || lista[idx].senhaHash,
            precisaTrocarSenha: novoHash ? (!ehProprioUsuario) : Boolean(lista[idx].precisaTrocarSenha),
            cargo: orig === 'rhaony' ? 'gerente' : cargo,
            crea, telefone
          };
          delete atualizado.senha;
          lista[idx] = atualizado;
        }
      } else {
        if (lista.some(t => t.usuario === usuario)) {
          alert(`O usuário "${usuario}" já está em uso. Escolha outro login.`);
          return;
        }
        criadoSemSenha = !novoHash;
        lista.push({ usuario, senhaHash: novoHash || '', precisaTrocarSenha: true, nome, cargo, titulo, crea, telefone, ativo: true });
      }

      salvarListaTecnicos(lista);
      fecharModal('modal-form-tecnico');
      renderizarEquipeEBackup();
      if (criadoSemSenha) {
        setTimeout(() => gerarLinkConviteEquipe(usuario), 400);
      }
    }

    async function gerarLinkConviteEquipe(usuarioAlvo, btnEl) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode gerar links de criação de senha.');
        return;
      }
      const origTxt = btnEl ? btnEl.textContent : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳ Gerando...'; }
      try {
        const tok = typeof obterTokenAuthERP === 'function' ? obterTokenAuthERP() : '';
        const res = await fetch('/api/cloud/auth/gerar-convite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tok },
          body: JSON.stringify({ usuario: usuarioAlvo })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok || !data.link) {
          if (res.status === 401 || res.status === 403) {
            alert('🔒 Sua sessão de segurança expirou neste aparelho.\n\nToque em "Sair" e faça login novamente (agora a sessão dura 7 dias!) para gerar o Link de Senha.');
          } else {
            alert('❌ Não foi possível gerar o link: ' + (data.error || 'verifique sua conexão e tente novamente.'));
          }
          return;
        }
        const papelTxt = data.cargo === 'gerente' ? 'Gerente' : 'Técnico';
        const msgWpp =
          `Olá ${data.nome}! 🔐\n\n` +
          `Seu acesso como *${papelTxt}* no sistema *AMPLIX* está pronto!\n` +
          `• Usuário de login: *${data.usuario}*\n\n` +
          `Clique no link exclusivo abaixo (válido por 24h, uso único) para criar a sua senha pessoal e entrar:\n` +
          `${data.link}\n\n` +
          `Por segurança, somente você terá acesso à sua senha.`;

        if (typeof registrarAuditoria === 'function') {
          registrarAuditoria('CONVITE_SENHA_GERADO', `Link único (24h) gerado para ${data.nome} (${data.usuario} • ${papelTxt})`);
        }

        const telDig = String(data.telefone || '').replace(/\D/g, '');
        const urlWpp = telDig.length >= 10
          ? `https://wa.me/${telDig.startsWith('55') ? telDig : '55' + telDig}?text=${encodeURIComponent(msgWpp)}`
          : `https://wa.me/?text=${encodeURIComponent(msgWpp)}`;

        const titEl = document.getElementById('conv-pronto-titulo');
        const subEl = document.getElementById('conv-pronto-sub');
        const inpLink = document.getElementById('conv-pronto-link-inp');
        const rawMsg = document.getElementById('conv-pronto-msg-raw');
        const btnWpp = document.getElementById('conv-pronto-btn-wpp');
        if (titEl) titEl.textContent = `Link de Senha — ${data.nome} (${papelTxt})`;
        if (subEl) subEl.textContent = `Login: ${data.usuario} • Validade de 24h (uso único). Toque abaixo para enviar no WhatsApp ou copiar:`;
        if (inpLink) inpLink.value = data.link;
        if (rawMsg) rawMsg.value = msgWpp;
        if (btnWpp) btnWpp.href = urlWpp;
        abrirModal('modal-link-convite-pronto');
      } catch (err) {
        alert('❌ Erro de conexão ao gerar link de convite.');
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = origTxt; }
      }
    }

    function copiarMensagemConviteModal(btnEl) {
      const texto = document.getElementById('conv-pronto-msg-raw')?.value || document.getElementById('conv-pronto-link-inp')?.value || '';
      if (!texto) return;
      const confirmar = () => {
        if (btnEl) {
          const orig = btnEl.dataset.origText || btnEl.textContent.trim();
          btnEl.dataset.origText = orig;
          btnEl.textContent = '✅ Mensagem + Link Copiados!';
          setTimeout(() => { btnEl.textContent = orig; }, 2200);
        }
      };
      const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = texto;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        ta.remove();
        confirmar();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(confirmar).catch(fallback);
      } else {
        fallback();
      }
    }

    async function abrirModalConviteEquipePorToken(tokenRaw) {
      const sub = document.getElementById('conv-eq-sub');
      const card = document.getElementById('conv-eq-info-card');
      const frm = document.getElementById('form-ativar-convite-equipe');
      const fatal = document.getElementById('conv-eq-erro-fatal');
      const err = document.getElementById('conv-eq-erro');
      if (card) card.style.display = 'none';
      if (frm) frm.style.display = 'none';
      if (fatal) fatal.style.display = 'none';
      if (err) err.style.display = 'none';
      if (sub) sub.textContent = '⏳ Validando seu link de convite seguro...';
      abrirModal('modal-ativar-convite-equipe');

      try {
        const res = await fetch('/api/cloud/auth/validar-convite?token=' + encodeURIComponent(tokenRaw));
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          if (sub) sub.textContent = 'Não foi possível validar este link.';
          if (fatal) { fatal.textContent = '❌ ' + (data.error || 'Link inválido ou expirado.'); fatal.style.display = 'block'; }
          return;
        }
        document.getElementById('conv-eq-token').value = tokenRaw;
        document.getElementById('conv-eq-nome').textContent = data.nome || data.usuario;
        document.getElementById('conv-eq-login').textContent = data.usuario;
        document.getElementById('conv-eq-cargo').textContent = data.cargo === 'gerente' ? '👑 Gerente' : '🔧 Técnico';
        if (sub) sub.textContent = 'Crie sua senha pessoal abaixo. Ela é criptografada com PBKDF2 + salt único e ninguém poderá visualizá-la.';
        if (card) card.style.display = 'block';
        if (frm) frm.style.display = 'block';
        setTimeout(() => document.getElementById('conv-eq-senha1')?.focus(), 180);
      } catch (e) {
        if (fatal) { fatal.textContent = '❌ Sem conexão com o servidor. Recarregue a página.'; fatal.style.display = 'block'; }
      }
    }

    async function ativarConviteEquipeForm(e) {
      if (e) e.preventDefault();
      const token = (document.getElementById('conv-eq-token')?.value || '').trim();
      const s1 = (document.getElementById('conv-eq-senha1')?.value || '').trim();
      const s2 = (document.getElementById('conv-eq-senha2')?.value || '').trim();
      const err = document.getElementById('conv-eq-erro');
      const btn = document.getElementById('btn-conv-eq-salvar');
      const showErr = (m) => { if (err) { err.textContent = m; err.style.display = 'block'; } };
      if (err) err.style.display = 'none';

      if (s1.length < 8) { showErr('A senha deve ter no mínimo 8 caracteres.'); return; }
      if (!/[A-Za-z]/.test(s1) || !/\d/.test(s1)) { showErr('Use letras e números na senha.'); return; }
      if (s1 !== s2) { showErr('As duas senhas digitadas não conferem.'); return; }

      if (btn) { btn.disabled = true; btn.textContent = '🔐 Criando acesso...'; }
      try {
        const res = await fetch('/api/cloud/auth/ativar-convite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, novaSenha: s1 })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok || !data.usuario) {
          showErr(data.error || 'Falha ao ativar seu acesso.');
          return;
        }
        if (data.token && typeof salvarTokenAuthERP === 'function') salvarTokenAuthERP(data.token);
        fecharModal('modal-ativar-convite-equipe');
        alert(`✅ Senha criada com sucesso, ${data.usuario.nome}! Entrando no seu Portal AMPLIX...`);
        completarSessaoAutenticada(data.usuario);
        if (typeof sincronizarDaNuvem === 'function') sincronizarDaNuvem(false);
      } catch (errA) {
        showErr('Sem conexão com o servidor. Tente novamente.');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '✨ Criar Senha e Entrar no Portal'; }
      }
    }

    function alternarAtivoTecnico(usuario) {
      if (usuario === 'rhaony') return;
      const lista = obterListaTecnicos();
      const idx = lista.findIndex(t => t.usuario === usuario);
      if (idx === -1) return;
      lista[idx].ativo = (lista[idx].ativo === false) ? true : false;
      salvarListaTecnicos(lista);
      renderizarEquipeEBackup();
    }

    function excluirTecnico(usuario) {
      if (usuario === 'rhaony') {
        alert('A conta principal do Gerente Geral Rhaony não pode ser removida.');
        return;
      }
      if (!confirm(`Tem certeza que deseja remover o acesso do usuário "${usuario}"?`)) return;
      const nova = obterListaTecnicos().filter(t => t.usuario !== usuario);
      salvarListaTecnicos(nova);
      renderizarEquipeEBackup();
    }

    /* ================= EXPORTAÇÃO EXCEL (CSV UTF-8) ================= */
    function escaparCelulaCSV(val) {
      const s = String(val ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""');
      return `"${s}"`;
    }

    function baixarArquivoCSV(nomeArquivo, cabecalhos, linhas) {
      const conteudo = '\uFEFF' + [
        cabecalhos.map(escaparCelulaCSV).join(';'),
        ...linhas.map(row => row.map(escaparCelulaCSV).join(';'))
      ].join('\r\n');

      const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = nomeArquivo;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function exportarExcelCRM() {
      const lista = obterListaCRM();
      const headers = ['ID', 'Nome / Empresa', 'Tipo', 'Telefone', 'E-mail', 'Endereço', 'Estágio Funil', 'Equipamento / Interesse', 'Valor Potencial', 'Etiqueta Publicidade (dias)', 'Próxima Publicidade', 'Última Publicidade', 'Origem', 'Data Cadastro', 'O.S. Vinculadas', 'Observações'];
      const rows = lista.map(c => [
        c.id, c.nome, c.tipoPessoa || 'PF', c.telefone, c.email, c.endereco,
        c.statusFunil, c.aparelhos, c.valorPotencial, c.pubCiclo || 0,
        formatarDataBR(c.pubProximaData), formatarDataBR(c.pubUltimaData),
        c.origem, formatarDataBR(c.dataCadastro),
        (c.osHistorico || []).join(', '), c.obs
      ]);
      baixarArquivoCSV(`AMPLIX_CRM_Clientes_${obterHojeISO()}.csv`, headers, rows);
    }

    function exportarExcelOS() {
      const lista = obterListaOS();
      const headers = ['Código O.S.', 'Nº Laudo', 'Cliente', 'CPF/CNPJ', 'Telefone', 'Endereço', 'Marca', 'Modelo', 'BTU', 'Tipo Serviço', 'Técnico', 'Prioridade', 'Data Agendada', 'Status', 'Descrição'];
      const rows = lista.map(o => [
        o.id, o.numLaudo || o.laudoNum || '', o.cliente, o.cpf, o.telefone, o.endereco,
        o.marca, o.modelo, o.btu, o.tipoServ, o.tecnicoNome, o.prioridade,
        formatarDataBR(o.dataAgendada), o.status, o.desc
      ]);
      baixarArquivoCSV(`AMPLIX_Ordens_Servico_${obterHojeISO()}.csv`, headers, rows);
    }

    function exportarExcelFinanceiro() {
      const lista = obterListaFinanceiro();
      const headers = ['ID', 'Tipo', 'Status', 'Descrição', 'Cliente / Fornecedor', 'Valor (R$)', 'Forma de Pagamento', 'Data'];
      const rows = lista.map(f => [
        f.id, f.tipo === 'receita' ? 'Receita' : 'Despesa',
        f.status === 'pago' ? 'Pago / Recebido' : 'Pendente',
        f.desc, f.cliente, Number(f.valor || 0).toFixed(2).replace('.', ','),
        f.forma, formatarDataBR(f.data)
      ]);
      baixarArquivoCSV(`AMPLIX_Financeiro_${obterHojeISO()}.csv`, headers, rows);
    }

    function exportarExcelLaudos() {
      inicializarLaudosExemploCliente();
      const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
      const unicos = new Map();
      Object.values(db).forEach(l => {
        if (l && l.numLaudo) unicos.set(l.numLaudo, l);
      });
      const headers = ['Nº Laudo', 'O.S.', 'Cliente', 'Telefone', 'Marca', 'Modelo', 'BTU', 'Serviço', 'Data Serviço', 'Validade Garantia', 'Técnico', 'Status'];
      const rows = Array.from(unicos.values()).map(l => [
        l.numLaudo, l.os, l.cliente, l.telefone, l.marca, l.modelo, l.btu,
        l.tipoServ, l.dataServFmt || formatarDataBR(l.dataServ), l.dataFimFmt, l.tecnico, l.status || 'finalizado'
      ]);
      baixarArquivoCSV(`AMPLIX_Laudos_Garantia_${obterHojeISO()}.csv`, headers, rows);
    }

    /* ================= BACKUP & RESTAURAÇÃO COMPLETA (.JSON) ================= */
    function atualizarResumoBackup() {
      const el = document.getElementById('backup-resumo-dados');
      if (!el) return;
      const nOS   = obterListaOS().length;
      const nCRM  = obterListaCRM().length;
      const nOrc  = obterListaOrcamentos().length;
      const nFin  = obterListaFinanceiro().length;
      const nTec  = obterListaTecnicos().length;
      const dbL   = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
      const nLau  = new Set(Object.values(dbL).map(l => l.numLaudo).filter(Boolean)).size;
      el.innerHTML = `Banco atual: <strong>${nCRM} clientes</strong> • <strong>${nOS} O.S.</strong> • <strong>${nLau} laudos</strong> • <strong>${nOrc} orçamentos</strong> • <strong>${nFin} lançamentos</strong> • <strong>${nTec} técnicos</strong>.`;
    }

    function baixarBackupCompletoJSON() {
      const backup = {
        sistema: 'AMPLIX Climatização',
        versao: '2.0',
        dataBackup: new Date().toISOString(),
        dados: {
          klimatek_os_db:         obterListaOS(),
          klimatek_crm_db:        obterListaCRM(),
          klimatek_laudos_db:     JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}'),
          klimatek_orcamentos_db: obterListaOrcamentos(),
          klimatek_fin_db:        obterListaFinanceiro(),
          klimatek_tecnicos_db:   obterListaTecnicos()
        }
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `AMPLIX_Backup_Completo_${obterHojeISO()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function restaurarBackupJSON(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(ev) {
        try {
          const parsed = JSON.parse(ev.target.result);
          const dados = parsed.dados || parsed;
          if (!dados || (!dados.klimatek_os_db && !dados.klimatek_crm_db)) {
            alert('❌ Arquivo inválido. Selecione um arquivo de backup (.json) gerado pela AMPLIX.');
            return;
          }
          if (!confirm('⚠️ Restaurar este backup substituirá os dados atuais do navegador pelos dados do arquivo. Deseja continuar?')) {
            return;
          }
          ['klimatek_os_db','klimatek_crm_db','klimatek_laudos_db','klimatek_orcamentos_db','klimatek_fin_db','klimatek_tecnicos_db'].forEach(k => {
            if (typeof dados[k] !== 'undefined') {
              localStorage.setItem(k, JSON.stringify(dados[k]));
            }
          });
          sincronizarSelectsTecnicos();
          renderizarQuadroOS();
          renderizarCRM();
          renderizarModuloFinanceiro();
          renderizarEquipeEBackup();
          alert('✅ Backup restaurado com sucesso! Todos os dados foram carregados.');
        } catch (err) {
          alert('❌ Erro ao ler arquivo de backup: ' + err.message);
        } finally {
          event.target.value = '';
        }
      };
      reader.readAsText(file);
    }

    function limparDadosDemonstracao() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('Apenas o Gerente Geral Rhaony pode ativar o Modo Produção.');
        return;
      }
      if (!confirm('🚀 ATIVAR MODO PRODUÇÃO?\n\nIsso vai limpar todas as O.S., clientes, orçamentos, laudos e lançamentos financeiros de teste.\n\nSua equipe técnica (Rhaony) e a configuração da Nuvem serão mantidas.\n\nDeseja continuar?')) {
        return;
      }
      localStorage.setItem('klimatek_modo_producao', 'true');
      localStorage.setItem('klimatek_os_db', '[]');
      localStorage.setItem('klimatek_crm_db', '[]');
      localStorage.setItem('klimatek_laudos_db', '{}');
      localStorage.setItem('klimatek_orcamentos_db', '[]');
      localStorage.setItem('klimatek_fin_db', '[]');
      localStorage.setItem('klimatek_contratos_pmoc_db', '[]');
      localStorage.setItem('klimatek_estoque_db', '[]');
      localStorage.setItem('klimatek_estoque_mov_db', '[]');
      localStorage.setItem('klimatek_avaliacoes_db', '[]');

      if (typeof enviarTudoParaNuvem === 'function' && obterConfigNuvem()) {
        enviarTudoParaNuvem(true);
      }

      renderizarQuadroOS();
      renderizarCRM();
      renderizarModuloFinanceiro();
      renderizarDashboardGerencial();
      renderizarEquipeEBackup();
      alert('✅ Modo Produção ativado! O sistema foi zerado e está pronto para cadastrar seus clientes reais.');
    }

    /* ============================================================
       BANCO DE DADOS NA NUVEM — FIREBASE REALTIME SYNC (MULTI-CELULAR)
    ============================================================ */
    const CLOUD_KEYS = [
      'klimatek_os_db',
      'klimatek_crm_db',
      'klimatek_laudos_db',
      'klimatek_laudos_visita_db',
      'klimatek_orcamentos_db',
      'klimatek_fin_db',
      'klimatek_tecnicos_db',
      'klimatek_emergencias_db',
      'klimatek_contratos_pmoc_db',
      'klimatek_estoque_db',
      'klimatek_estoque_mov_db',
      'klimatek_avaliacoes_db',
      'klimatek_auditoria_db',
      'klimatek_pagamentos_cfg',
      'klimatek_push_avisos_db'
    ];
    let cloudSyncInterval = null;
    let cloudUltimaSinc = '';
    let cloudIgnorarPush = false;

    const DEFAULT_CLOUD_CONFIG = {
      url: '/api/cloud/db',
      token: ''
    };

    function obterConfigNuvem() {
      if (localStorage.getItem('klimatek_cloud_desconectado') === 'true') return null;
      return DEFAULT_CLOUD_CONFIG;
    }

    function obterHeadersNuvem(comJson = false) {
      const h = {};
      if (comJson) h['Content-Type'] = 'application/json';
      const tok = typeof obterTokenAuthERP === 'function' ? obterTokenAuthERP() : '';
      if (tok) h['Authorization'] = 'Bearer ' + tok;
      if (typeof unidadeInspecionadaMatriz !== 'undefined' && unidadeInspecionadaMatriz && unidadeInspecionadaMatriz.id) {
        h['X-Amplix-Unidade'] = unidadeInspecionadaMatriz.id;
      }
      return h;
    }

    function limparCacheLocalUnidade() {
      try {
        const objKeys = new Set(['klimatek_laudos_db', 'klimatek_pagamentos_cfg']);
        CLOUD_KEYS.forEach(k => localStorage.setItem(k, objKeys.has(k) ? '{}' : '[]'));
        localStorage.setItem('klimatek_demo_escalacao_v1', 'true');
      } catch (e) {}
    }

    /* ============================================================
       GESTÃO DE FILIAIS & FRANQUIAS AMPLIX (EXCLUSIVO MATRIZ)
    ============================================================ */
    let holdingResumoCache = null;
    let holdingMetricaCrescimento = 'faturamento';
    let holdingPeriodoMeses = 6;
    let holdingMetricaComparativo = 'faturamento';

    function trocarMetricaCrescimentoHolding(metrica, btn) {
      holdingMetricaCrescimento = metrica;
      document.querySelectorAll('#hold-growth-metric-pills .hold-pill').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarGraficoCrescimentoHolding();
    }

    function trocarPeriodoCrescimentoHolding(qtd, btn) {
      holdingPeriodoMeses = qtd === 12 ? 12 : 6;
      document.querySelectorAll('#hold-growth-period-pills .hold-pill').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarGestaoFiliais();
    }

    function trocarMetricaComparativoHolding(metrica, btn) {
      holdingMetricaComparativo = metrica;
      document.querySelectorAll('#hold-comp-metric-pills .hold-pill').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarGraficoComparativoFiliais();
    }

    function formatarMoedaCompactaHolding(v) {
      const n = Number(v) || 0;
      if (Math.abs(n) >= 1000000) return 'R$ ' + (n / 1000000).toFixed(1).replace('.', ',') + 'M';
      if (Math.abs(n) >= 1000) return 'R$ ' + (n / 1000).toFixed(1).replace('.', ',') + 'k';
      return 'R$ ' + Math.round(n).toLocaleString('pt-BR');
    }

    function renderizarGraficoCrescimentoHolding() {
      const box = document.getElementById('hold-chart-crescimento');
      const badge = document.getElementById('hold-growth-badge');
      const sub = document.getElementById('hold-growth-sub');
      if (!box || !holdingResumoCache) return;

      const serie = Array.isArray(holdingResumoCache.serieMensal) ? holdingResumoCache.serieMensal : [];
      if (!serie.length) {
        box.innerHTML = '<div style="padding:36px 12px;text-align:center;color:#94a3b8;font-size:0.8rem;">Sem dados históricos suficientes.</div>';
        return;
      }

      const cfgMap = {
        faturamento: { key: 'faturamento', cor: '#0284c7', grad1: 'rgba(2,132,199,0.26)', grad2: 'rgba(2,132,199,0.01)', isMoney: true, titulo: 'Faturamento mensal da rede' },
        royalties: { key: 'royalties', cor: '#7c3aed', grad1: 'rgba(124,58,237,0.26)', grad2: 'rgba(124,58,237,0.01)', isMoney: true, titulo: 'Royalties consolidados da rede' },
        osFinalizadas: { key: 'osFinalizadas', cor: '#16a34a', grad1: 'rgba(22,163,74,0.24)', grad2: 'rgba(22,163,74,0.01)', isMoney: false, titulo: 'O.S. finalizadas por mês na rede' }
      };
      const cfg = cfgMap[holdingMetricaCrescimento] || cfgMap.faturamento;
      const vals = serie.map(s => Number(s[cfg.key]) || 0);
      const atual = vals[vals.length - 1] || 0;
      const anterior = vals.length >= 2 ? vals[vals.length - 2] : 0;
      const deltaPct = anterior > 0 ? +(((atual - anterior) / anterior) * 100).toFixed(1) : (atual > 0 ? 100 : 0);

      if (sub) sub.textContent = `${cfg.titulo} • Últimos ${serie.length} meses`;
      if (badge) {
        badge.className = 'hold-delta-badge ' + (deltaPct > 0 ? 'up' : (deltaPct < 0 ? 'down' : ''));
        badge.textContent = deltaPct > 0 ? `▲ +${deltaPct}% vs mês ant.` : (deltaPct < 0 ? `▼ ${deltaPct}% vs mês ant.` : '• Estável vs mês ant.');
      }

      const W = 540;
      const H = 228;
      const padL = 56;
      const padR = 20;
      const padT = 26;
      const padB = 34;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const maxVal = Math.max(...vals, cfg.isMoney ? 100 : 4);
      const niceMax = maxVal * 1.18;

      const pts = serie.map((s, idx) => {
        const x = serie.length === 1 ? padL + plotW / 2 : padL + (idx / (serie.length - 1)) * plotW;
        const v = vals[idx];
        const y = padT + plotH - (v / niceMax) * plotH;
        return { x, y, v, label: s.label, mes: s.mes, isLast: idx === serie.length - 1 };
      });

      const gridLines = [0, 0.33, 0.66, 1].map(frac => {
        const y = padT + plotH - frac * plotH;
        const val = niceMax * frac;
        const lbl = cfg.isMoney ? formatarMoedaCompactaHolding(val) : String(Math.round(val));
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="${frac === 0 ? '' : '3 3'}" />
          <text x="${padL - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="#64748b" font-weight="600">${lbl}</text>`;
      }).join('');

      const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

      const barW = Math.min(26, Math.max(12, Math.floor((plotW / Math.max(serie.length, 1)) * 0.42)));
      const barsSvg = pts.map(p => {
        const h = Math.max(2, (padT + plotH) - p.y);
        return `<rect x="${(p.x - barW / 2).toFixed(1)}" y="${p.y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="5" fill="${cfg.cor}" opacity="${p.isLast ? '0.24' : '0.10'}" />`;
      }).join('');

      const pointsSvg = pts.map(p => {
        const valStr = cfg.isMoney
          ? (p.v > 0 ? formatarMoedaCompactaHolding(p.v) : 'R$ 0')
          : `${p.v}`;
        const fullStr = cfg.isMoney
          ? p.v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
          : `${p.v} O.S. finalizadas`;
        return `
          <g>
            <title>${p.label}: ${fullStr}</title>
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.isLast ? '6' : '4.2'}" fill="#ffffff" stroke="${cfg.cor}" stroke-width="${p.isLast ? '3' : '2.2'}" />
            <text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" font-size="${p.isLast ? '10.5' : '9.5'}" font-weight="800" fill="${p.isLast ? '#0b1324' : '#475569'}">${valStr}</text>
            <text x="${p.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" font-weight="${p.isLast ? '800' : '600'}" fill="${p.isLast ? '#0284c7' : '#64748b'}">${p.label}</text>
          </g>`;
      }).join('');

      const gradId = 'holdGrad_' + cfg.key;
      box.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cfg.titulo}">
          <defs>
            <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${cfg.cor}" stop-opacity="0.24" />
              <stop offset="100%" stop-color="${cfg.cor}" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          ${gridLines}
          ${barsSvg}
          <path d="${areaPath}" fill="url(#${gradId})" />
          <path d="${linePath}" fill="none" stroke="${cfg.cor}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
          ${pointsSvg}
        </svg>`;
    }

    function renderizarGraficoComparativoFiliais() {
      const box = document.getElementById('hold-chart-comparativo');
      const sub = document.getElementById('hold-comp-sub');
      if (!box || !holdingResumoCache) return;

      const unidades = Array.isArray(holdingResumoCache.unidades) ? holdingResumoCache.unidades : [];
      if (!unidades.length) {
        box.innerHTML = '<div style="padding:36px 12px;text-align:center;color:#94a3b8;font-size:0.8rem;">Cadastre filiais para comparar o desempenho lado a lado.</div>';
        return;
      }

      const paleta = ['#0284c7', '#7c3aed', '#16a34a', '#ea580c', '#0891b2', '#db2777', '#4f46e5', '#0d9488'];
      const extrair = (u) => {
        const m = u.metricas || {};
        if (holdingMetricaComparativo === 'royalties') return { val: Number(m.royaltyTotal) || 0, isMoney: true, subLbl: `${u.royaltyPercent ?? 5}% roy.` };
        if (holdingMetricaComparativo === 'os') return { val: Number(m.osTotal) || 0, isMoney: false, subLbl: `${m.osFinalizadas || 0} OK / ${m.osAtivas || 0} atv.` };
        if (holdingMetricaComparativo === 'clientes') return { val: Number(m.clientes) || 0, isMoney: false, subLbl: `${m.equipe || 0} eq. • ${m.contratosPMOC || 0} PMOC` };
        return { val: Number(m.faturamentoMes) || 0, isMoney: true, subLbl: `${m.osFinalizadasMes || 0} O.S. mês` };
      };

      const itens = unidades.map((u, idx) => {
        const ex = extrair(u);
        return { u, ...ex, cor: paleta[idx % paleta.length] };
      }).sort((a, b) => b.val - a.val);

      const somaTotal = itens.reduce((s, x) => s + x.val, 0);
      const maxVal = Math.max(...itens.map(x => x.val), 1);

      const tituloMap = {
        faturamento: 'Faturamento mensal por filial',
        royalties: 'Royalties gerados por filial',
        os: 'Volume total de O.S. por filial',
        clientes: 'Base de clientes cadastrados por filial'
      };
      if (sub) sub.textContent = `${tituloMap[holdingMetricaComparativo] || ''} • ${itens.length} unidade(s)`;

      box.innerHTML = `
        <div class="hold-col-chart">
          ${itens.map((item, i) => {
            const pctAltura = item.val > 0 ? Math.max(8, Math.round((item.val / maxVal) * 100)) : 4;
            const sharePct = somaTotal > 0 ? ((item.val / somaTotal) * 100).toFixed(0) : '0';
            const valFmt = item.isMoney
              ? formatarMoedaCompactaHolding(item.val)
              : `${item.val}`;
            const nomeCurto = String(item.u.nome || '').replace(/^AMPLIX\s+/i, '') || item.u.nome;
            return `
              <div class="hold-col-item" title="${escHtml(item.u.nome)} (${escHtml(item.u.cidade)}): ${item.isMoney ? item.val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : item.val}">
                <div class="hold-col-val">${valFmt}</div>
                <div class="hold-col-track">
                  <div class="hold-col-fill" style="height:${pctAltura}%;background:linear-gradient(180deg,${item.cor},${item.cor}cc);"></div>
                </div>
                <div class="hold-col-name">#${i + 1} ${escHtml(nomeCurto)}</div>
                <div class="hold-col-meta">${sharePct}% rede • ${item.subLbl}</div>
              </div>`;
          }).join('')}
        </div>`;
    }

    function renderizarTabelaComparativaFiliais() {
      const card = document.getElementById('hold-ranking-card');
      const wrap = document.getElementById('hold-ranking-table-wrap');
      if (!card || !wrap || !holdingResumoCache) return;

      const unidades = Array.isArray(holdingResumoCache.unidades) ? holdingResumoCache.unidades : [];
      if (!unidades.length) {
        card.style.display = 'none';
        return;
      }
      card.style.display = 'block';
      const fmtR = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      const fatRede = Number(holdingResumoCache.totais?.faturamentoMes) || 0;

      const ordenadas = [...unidades].sort((a, b) => (Number(b.metricas?.faturamentoMes) || 0) - (Number(a.metricas?.faturamentoMes) || 0));

      wrap.innerHTML = `
        <table class="hold-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Filial</th>
              <th>Cidade</th>
              <th>O.S. Ativas</th>
              <th>O.S. Final.</th>
              <th>Clientes</th>
              <th>PMOC</th>
              <th>Faturamento Mês</th>
              <th>Cresc. Mês</th>
              <th>% Rede</th>
              <th>Royalties</th>
            </tr>
          </thead>
          <tbody>
            ${ordenadas.map((u, idx) => {
              const m = u.metricas || {};
              const fat = Number(m.faturamentoMes) || 0;
              const share = fatRede > 0 ? ((fat / fatRede) * 100).toFixed(1) : '0.0';
              const delta = Number(m.variacaoMesPct) || 0;
              const deltaCls = delta > 0 ? 'up' : (delta < 0 ? 'down' : '');
              const deltaTxt = delta > 0 ? `▲ +${delta}%` : (delta < 0 ? `▼ ${delta}%` : '• 0%');
              const rkCls = idx === 0 ? 'top1' : (idx === 1 ? 'top2' : (idx === 2 ? 'top3' : ''));
              return `
                <tr>
                  <td><span class="hold-rank-pill ${rkCls}">${idx + 1}</span></td>
                  <td><strong>${escHtml(u.nome)}</strong></td>
                  <td style="color:#475569;">${escHtml(u.cidade)}</td>
                  <td><strong style="color:#d97706;">${m.osAtivas || 0}</strong></td>
                  <td><strong style="color:#15803d;">${m.osFinalizadas || 0}</strong></td>
                  <td>${m.clientes || 0}</td>
                  <td>${m.contratosPMOC || 0}</td>
                  <td><strong style="color:#166534;">${fmtR(fat)}</strong></td>
                  <td><span class="hold-delta-badge ${deltaCls}">${deltaTxt}</span></td>
                  <td><strong>${share}%</strong></td>
                  <td><strong style="color:#6d28d9;">${fmtR(m.royaltyTotal || 0)}</strong> <span style="font-size:0.7rem;color:#64748b;">(${u.royaltyPercent ?? 5}%)</span></td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>`;
    }

    async function renderizarGestaoFiliais() {
      const box = document.getElementById('lista-filiais-amplix');
      if (!box) return;
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente' || tecnicoLogado.isMatriz === false) {
        box.innerHTML = '<div style="grid-column:1/-1;padding:24px;text-align:center;color:#dc2626;font-weight:700;">🔒 Acesso exclusivo da Diretoria da Matriz AMPLIX.</div>';
        return;
      }
      const mesInp = document.getElementById('fil-holding-mes');
      if (mesInp && !mesInp.value) mesInp.value = new Date().toISOString().slice(0, 7);
      const mesSel = mesInp?.value || new Date().toISOString().slice(0, 7);

      box.innerHTML = '<div style="grid-column:1/-1;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:22px;text-align:center;color:#64748b;">⏳ Consolidando indicadores, gráficos e royalties da rede AMPLIX...</div>';
      try {
        const res = await fetch(`/api/cloud/unidades/resumo?mes=${encodeURIComponent(mesSel)}&meses=${holdingPeriodoMeses}`, { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao carregar painel consolidado.');

        holdingResumoCache = data;

        const fmtR = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        const tot = data.totais || {};
        const setT = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setT('hold-kpi-filiais', `${tot.filiaisAtivas || 0} / ${tot.filiaisTotal || 0}`);
        setT('hold-kpi-equipe', `${tot.equipe || 0} usuário(s) na rede`);
        setT('hold-kpi-os', `${tot.osAtivas || 0} ativa(s)`);
        setT('hold-kpi-cli', `${tot.osFinalizadas || 0} finalizadas • ${tot.clientes || 0} clientes`);
        setT('hold-kpi-fat', fmtR(tot.faturamentoMes || 0));
        setT('hold-kpi-mes-lbl', `Competência: ${mesSel.split('-').reverse().join('/')}`);
        setT('hold-kpi-royalties', fmtR(tot.royaltiesMes || 0));

        renderizarGraficoCrescimentoHolding();
        renderizarGraficoComparativoFiliais();
        renderizarTabelaComparativaFiliais();

        const lista = Array.isArray(data.unidades) ? data.unidades : [];
        if (!lista.length) {
          box.innerHTML = `
            <div style="grid-column:1/-1;background:#fff;border:1px dashed #cbd5e1;border-radius:16px;padding:34px 20px;text-align:center;color:#64748b;">
              <div style="font-size:1.7rem;margin-bottom:6px;">🏢</div>
              <strong style="color:#0f172a;display:block;margin-bottom:4px;">Nenhuma filial cadastrada ainda</strong>
              <span style="font-size:0.82rem;">Preencha o formulário acima para criar a 1ª Filial AMPLIX com banco de dados 100% isolado!</span>
            </div>`;
          return;
        }
        box.innerHTML = lista.map(u => {
          const ehMatriz = Boolean(u.isMatriz || u.id === 'matriz');
          const ativa = u.ativa !== false;
          const m = u.metricas || {};
          const criadaBR = u.criadaEm ? new Date(u.criadaEm).toLocaleDateString('pt-BR') : '—';
          const royPct = Number(u.royaltyPercent ?? 5);
          const taxaFix = Number(u.taxaSistema ?? 0);
          return `
            <div class="lv-card" style="${ehMatriz ? 'border:1.5px solid #0284c7;box-shadow:0 4px 18px rgba(2,132,199,0.10);' : ''}">
              <div class="lv-card-top">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="lv-badge-id" style="${ehMatriz ? 'background:#0b1324;color:#38bdf8;' : ''}">${ehMatriz ? '👑 MATRIZ • matriz' : '🏢 ' + escHtml(u.id)}</span>
                  <span class="lv-badge-st ${ativa ? 'orcado' : 'aguardando'}" style="${ativa ? '' : 'background:#fee2e2;color:#b91c1c;'}">${ehMatriz ? '🟢 Unidade Matriz' : (ativa ? '🟢 Ativa' : '🔴 Suspensa')}</span>
                </div>
                <span style="font-size:0.74rem;color:#64748b;font-weight:700;">📅 ${criadaBR}</span>
              </div>
              <div>
                <div style="font-size:1rem;font-weight:800;color:#0b1324;">${escHtml(u.nome)}</div>
                <div style="font-size:0.78rem;color:#475569;">📍 ${escHtml(u.cidade)} • 👤 ${escHtml(u.responsavel)}${u.telefone ? ' • 📱 ' + escHtml(u.telefone) : ''}</div>
              </div>

              <!-- MINI-DASHBOARD HOLDING AO VIVO DA UNIDADE -->
              <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:4px 0;">
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;">
                  <div style="font-size:0.68rem;font-weight:700;color:#64748b;text-transform:uppercase;">O.S. (Ativas / Final.)</div>
                  <div style="font-size:0.95rem;font-weight:800;color:#0b1324;">${m.osAtivas || 0} ativas <span style="color:#16a34a;font-size:0.8rem;">• ${m.osFinalizadas || 0} OK</span></div>
                </div>
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;">
                  <div style="font-size:0.68rem;font-weight:700;color:#64748b;text-transform:uppercase;">Clientes &amp; Equipe</div>
                  <div style="font-size:0.95rem;font-weight:800;color:#0b1324;">${m.clientes || 0} clientes <span style="color:#0284c7;font-size:0.8rem;">• ${m.equipe || 0} eq.</span></div>
                </div>
                <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:9px 11px;">
                  <div style="font-size:0.68rem;font-weight:700;color:#15803d;text-transform:uppercase;">Faturamento (${mesSel.split('-').reverse().join('/')})</div>
                  <div style="font-size:0.95rem;font-weight:800;color:#166534;">${fmtR(m.faturamentoMes || 0)}</div>
                </div>
                <div style="background:#faf5ff;border:1px solid #e9d5ff;border-radius:10px;padding:9px 11px;">
                  <div style="font-size:0.68rem;font-weight:700;color:#7c3aed;text-transform:uppercase;">Royalties (${royPct}%${taxaFix > 0 ? ' + ' + fmtR(taxaFix) : ''})</div>
                  <div style="font-size:0.95rem;font-weight:800;color:#6d28d9;">${fmtR(m.royaltyTotal || 0)}</div>
                </div>
              </div>

              <!-- TERRITÓRIO / CIDADES COBERTAS PELA UNIDADE -->
              <div class="fil-cidades-box">
                <div class="fil-cidades-head">
                  <span>🗺️ Cidades Cobertas por esta ${ehMatriz ? 'Matriz' : 'Filial'}</span>
                  <span style="color:#0284c7;">${(Array.isArray(u.cidadesCobertura) ? u.cidadesCobertura : []).length} cidade(s)</span>
                </div>
                <div class="fil-cidades-chips">
                  ${(Array.isArray(u.cidadesCobertura) && u.cidadesCobertura.length)
                    ? u.cidadesCobertura.map((cid, cIdx) => `
                        <span class="fil-cidade-chip">
                          📍 ${escHtml(cid)}
                          <button type="button" class="fil-cidade-rm" title="Remover cidade" onclick="removerCidadeFilialAmplix('${escHtml(u.id)}', ${cIdx})">×</button>
                        </span>`).join('')
                    : `<span style="font-size:0.74rem;color:#64748b;">Nenhuma cidade adicionada ainda. Adicione abaixo as cidades atendidas por esta unidade.</span>`
                  }
                </div>
                <div class="fil-cidades-add-row">
                  <select id="fil-add-uf-${escHtml(u.id)}" aria-label="Estado (UF)" onchange="atualizarSelectCidadesFilialIBGE('${escHtml(u.id)}', this.value)">
                    ${ESTADOS_BR_AMPLIX.map(est => `<option value="${est.uf}" ${detectarUFFilialAmplix(u.cidade) === est.uf ? 'selected' : ''}>${est.uf}</option>`).join('')}
                  </select>
                  <select id="fil-add-cid-${escHtml(u.id)}" aria-label="Selecionar Cidade">
                    <option value="">Carregando cidades...</option>
                  </select>
                  <button type="button" class="fil-cidades-add-btn" onclick="adicionarCidadesFilialAmplix('${escHtml(u.id)}')">＋ Adicionar</button>
                </div>
              </div>

              <!-- DADOS FISCAIS & ATENDIMENTO (CABEÇALHO DOS PDFs DE ORÇAMENTOS E LAUDOS) -->
              <div class="fil-cidades-box" style="background:#f0fdf4;border-color:#bbf7d0;">
                <div class="fil-cidades-head" style="color:#166534;">
                  <span>🧾 Cabeçalho dos PDFs (CNPJ, Endereço &amp; Atendimento)</span>
                  <span style="color:#15803d;font-weight:700;">${(u.cnpj && (u.whatsappAtendimento || u.emailAtendimento)) ? '✅ Completo' : '⚠️ Preencher'}</span>
                </div>
                <div class="fil-sac-grid">
                  <input type="text" id="fil-sac-razao-${escHtml(u.id)}" value="${escHtml(u.razaoSocial || u.nome || '')}" placeholder="🏢 Razão Social (para PDFs)" />
                  <input type="text" id="fil-sac-cnpj-${escHtml(u.id)}" value="${escHtml(u.cnpj || '')}" placeholder="🧾 CNPJ: 00.000.000/0001-00" />
                  <input type="text" class="fil-sac-full" id="fil-sac-end-${escHtml(u.id)}" value="${escHtml(u.endereco || '')}" placeholder="📍 Endereço completo da unidade (aparece nos Orçamentos e Laudos)" />
                  <div class="fil-sac-footer-row">
                    <input type="tel" id="fil-sac-wpp-${escHtml(u.id)}" value="${escHtml(u.whatsappAtendimento || '')}" placeholder="💬 WhatsApp: (19) 99999-9999" onkeydown="if(event.key==='Enter'){event.preventDefault();salvarAtendimentoFilialAmplix('${escHtml(u.id)}');}" />
                    <input type="email" id="fil-sac-email-${escHtml(u.id)}" value="${escHtml(u.emailAtendimento || '')}" placeholder="📧 E-mail: atendimento@filial.com.br" onkeydown="if(event.key==='Enter'){event.preventDefault();salvarAtendimentoFilialAmplix('${escHtml(u.id)}');}" />
                    <button type="button" id="fil-sac-btn-${escHtml(u.id)}" class="fil-sac-save-btn" onclick="salvarAtendimentoFilialAmplix('${escHtml(u.id)}')">💾 Salvar</button>
                  </div>
                </div>
              </div>

              <div class="lv-card-meta">
                <span class="lv-meta-chip">🔑 Login Gerente: <strong>${escHtml(u.usuarioGerente)}</strong></span>
                <span class="lv-meta-chip">📋 PMOC: <strong>${m.contratosPMOC || 0}</strong></span>
              </div>
              <div class="lv-card-actions">
                ${ehMatriz
                  ? `<button type="button" class="lv-act-btn orc" onclick="trocarAbaPortal('os')">🏠 Painel da Matriz</button>
                     <button type="button" class="lv-act-btn" onclick="configurarRoyaltyFilialAmplix('matriz', '${escHtml(u.nome).replace(/'/g, "\\'")}', ${royPct}, ${taxaFix})">⚙️ % Royalty</button>`
                  : `<button type="button" class="lv-act-btn orc" onclick="entrarNaFilialModoMatriz('${escHtml(u.id)}', '${escHtml(u.nome).replace(/'/g, "\\'")}')">👁️ Entrar na Filial</button>
                     <button type="button" class="lv-act-btn" onclick="configurarRoyaltyFilialAmplix('${escHtml(u.id)}', '${escHtml(u.nome).replace(/'/g, "\\'")}', ${royPct}, ${taxaFix})">⚙️ % Royalty</button>
                     <button type="button" class="lv-act-btn wa" onclick="gerarLinkSenhaFilialAmplix('${escHtml(u.id)}', '${escHtml(u.usuarioGerente)}', '${escHtml(u.responsavel).replace(/'/g, "\\'")}', '${escHtml(u.telefone || '')}', '${escHtml(u.nome).replace(/'/g, "\\'")}')">🔗 Link de Senha</button>
                     <button type="button" class="lv-act-btn ${ativa ? 'del' : ''}" onclick="alternarStatusFilialAmplix('${escHtml(u.id)}', ${!ativa})">${ativa ? '⏸️ Suspender' : '▶️ Reativar'}</button>`
                }
              </div>
            </div>`;
        }).join('');
        lista.forEach(u => {
          atualizarSelectCidadesFilialIBGE(u.id, detectarUFFilialAmplix(u.cidade));
        });
      } catch (err) {
        box.innerHTML = `<div style="grid-column:1/-1;background:#fef2f2;border:1px solid #fecaca;border-radius:14px;padding:18px;color:#b91c1c;font-weight:700;">⚠️ ${escHtml(err.message)}</div>`;
      }
    }

    async function salvarAtendimentoFilialAmplix(uid) {
      const razaoInp = document.getElementById('fil-sac-razao-' + uid);
      const cnpjInp = document.getElementById('fil-sac-cnpj-' + uid);
      const endInp = document.getElementById('fil-sac-end-' + uid);
      const wppInp = document.getElementById('fil-sac-wpp-' + uid);
      const emailInp = document.getElementById('fil-sac-email-' + uid);
      const btn = document.getElementById('fil-sac-btn-' + uid);
      const razaoSocial = (razaoInp?.value || '').trim();
      const cnpj = (cnpjInp?.value || '').trim();
      const endereco = (endInp?.value || '').trim();
      const whatsappAtendimento = (wppInp?.value || '').trim();
      const emailAtendimento = (emailInp?.value || '').trim();
      if (btn) { btn.disabled = true; btn.textContent = '⏳...'; }
      try {
        const res = await fetch('/api/cloud/unidades', {
          method: 'PATCH',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ id: uid, razaoSocial, cnpj, endereco, whatsappAtendimento, emailAtendimento })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao salvar dados da unidade.');
        if (typeof carregarPerfilUnidadeAtivaAmplix === 'function') carregarPerfilUnidadeAtivaAmplix();
        if (btn) btn.textContent = '✅ Salvo!';
        setTimeout(() => renderizarGestaoFiliais(), 450);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao salvar dados da unidade.'));
        if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar'; }
      }
    }

    const ESTADOS_BR_AMPLIX = [
      { uf: 'AC', nome: 'Acre' }, { uf: 'AL', nome: 'Alagoas' }, { uf: 'AP', nome: 'Amapá' },
      { uf: 'AM', nome: 'Amazonas' }, { uf: 'BA', nome: 'Bahia' }, { uf: 'CE', nome: 'Ceará' },
      { uf: 'DF', nome: 'Distrito Federal' }, { uf: 'ES', nome: 'Espírito Santo' }, { uf: 'GO', nome: 'Goiás' },
      { uf: 'MA', nome: 'Maranhão' }, { uf: 'MT', nome: 'Mato Grosso' }, { uf: 'MS', nome: 'Mato Grosso do Sul' },
      { uf: 'MG', nome: 'Minas Gerais' }, { uf: 'PA', nome: 'Pará' }, { uf: 'PB', nome: 'Paraíba' },
      { uf: 'PR', nome: 'Paraná' }, { uf: 'PE', nome: 'Pernambuco' }, { uf: 'PI', nome: 'Piauí' },
      { uf: 'RJ', nome: 'Rio de Janeiro' }, { uf: 'RN', nome: 'Rio Grande do Norte' }, { uf: 'RS', nome: 'Rio Grande do Sul' },
      { uf: 'RO', nome: 'Rondônia' }, { uf: 'RR', nome: 'Roraima' }, { uf: 'SC', nome: 'Santa Catarina' },
      { uf: 'SP', nome: 'São Paulo' }, { uf: 'SE', nome: 'Sergipe' }, { uf: 'TO', nome: 'Tocantins' }
    ];
    const ibgeCidadesCacheAmplix = {};

    function detectarUFFilialAmplix(cidadeStr) {
      const s = String(cidadeStr || '').toUpperCase();
      const m = s.match(/(?:[-/,\s]|^)(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\s*$/);
      return m ? m[1] : 'SP';
    }

    async function carregarCidadesIBGEPorUF(uf) {
      const sigla = String(uf || 'SP').toUpperCase();
      if (Array.isArray(ibgeCidadesCacheAmplix[sigla]) && ibgeCidadesCacheAmplix[sigla].length) {
        return ibgeCidadesCacheAmplix[sigla];
      }
      const cacheKey = 'amplix_ibge_cidades_v1_' + sigla;
      try {
        const salvo = JSON.parse(localStorage.getItem(cacheKey) || 'null');
        if (Array.isArray(salvo) && salvo.length) {
          ibgeCidadesCacheAmplix[sigla] = salvo;
          return salvo;
        }
      } catch (e) {}
      const res = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${encodeURIComponent(sigla)}/municipios?orderBy=nome`);
      if (!res.ok) throw new Error('Falha ao consultar lista de cidades IBGE.');
      const dados = await res.json();
      const nomes = (Array.isArray(dados) ? dados : [])
        .map(m => String(m?.nome || '').trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, 'pt-BR'));
      ibgeCidadesCacheAmplix[sigla] = nomes;
      try { localStorage.setItem(cacheKey, JSON.stringify(nomes)); } catch (e) {}
      return nomes;
    }

    async function atualizarSelectCidadesFilialIBGE(uid, uf) {
      const sel = document.getElementById('fil-add-cid-' + uid);
      if (!sel) return;
      const sigla = String(uf || 'SP').toUpperCase();
      sel.disabled = true;
      sel.innerHTML = `<option value="">⏳ Carregando cidades de ${sigla}...</option>`;
      try {
        const cidades = await carregarCidadesIBGEPorUF(sigla);
        const unidades = Array.isArray(holdingResumoCache?.unidades) ? holdingResumoCache.unidades : [];
        const alvo = unidades.find(u => u.id === uid);
        const jaTem = new Set((Array.isArray(alvo?.cidadesCobertura) ? alvo.cidadesCobertura : []).map(c => String(c).trim().toLowerCase()));
        sel.innerHTML = `<option value="">Selecione a cidade (${cidades.length} em ${sigla})...</option>` +
          cidades.map(nome => {
            const label = `${nome} - ${sigla}`;
            const tem = jaTem.has(label.toLowerCase());
            return `<option value="${escHtml(label)}" ${tem ? 'disabled' : ''}>${escHtml(nome)}${tem ? ' ✓ (já adicionada)' : ''}</option>`;
          }).join('');
      } catch (err) {
        sel.innerHTML = `<option value="">⚠️ Erro ao carregar cidades (${sigla})</option>`;
      } finally {
        sel.disabled = false;
      }
    }

    async function adicionarCidadesFilialAmplix(uid) {
      const selCid = document.getElementById('fil-add-cid-' + uid);
      const selUf = document.getElementById('fil-add-uf-' + uid);
      const escolhida = (selCid?.value || '').trim();
      if (!escolhida) {
        if (selCid) selCid.focus();
        return;
      }
      const novas = [escolhida];

      const unidades = Array.isArray(holdingResumoCache?.unidades) ? holdingResumoCache.unidades : [];
      const alvo = unidades.find(u => u.id === uid);
      const atuais = Array.isArray(alvo?.cidadesCobertura) ? [...alvo.cidadesCobertura] : [];

      // Alerta gentil se a cidade já estiver cadastrada em outra unidade ativa
      const conflitos = [];
      novas.forEach(nc => {
        const nk = nc.toLowerCase();
        unidades.forEach(ou => {
          if (ou.id === uid || ou.ativa === false) return;
          const listaOu = Array.isArray(ou.cidadesCobertura) ? ou.cidadesCobertura : [];
          if (listaOu.some(c => String(c).trim().toLowerCase() === nk)) {
            conflitos.push(`${nc} (já coberta por ${ou.nome})`);
          }
        });
      });
      if (conflitos.length) {
        const prosseguir = confirm(`⚠️ Atenção de Território:\n\nEsta cidade já consta em outra unidade ativa:\n• ${conflitos.join('\n• ')}\n\nDeseja adicionar mesmo assim?`);
        if (!prosseguir) return;
      }

      const seen = new Set(atuais.map(c => String(c).trim().toLowerCase()));
      novas.forEach(nc => {
        const k = nc.toLowerCase();
        if (!seen.has(k)) { seen.add(k); atuais.push(nc); }
      });

      const ufAtual = selUf?.value || detectarUFFilialAmplix(alvo?.cidade);
      try {
        if (selCid) selCid.disabled = true;
        const res = await fetch('/api/cloud/unidades', {
          method: 'PATCH',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ id: uid, cidadesCobertura: atuais })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao salvar cidade.');
        await renderizarGestaoFiliais();
        const novoUf = document.getElementById('fil-add-uf-' + uid);
        if (novoUf && ufAtual) {
          novoUf.value = ufAtual;
          atualizarSelectCidadesFilialIBGE(uid, ufAtual);
        }
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao adicionar cidade.'));
      } finally {
        if (selCid) selCid.disabled = false;
      }
    }

    async function removerCidadeFilialAmplix(uid, idxRemover) {
      const unidades = Array.isArray(holdingResumoCache?.unidades) ? holdingResumoCache.unidades : [];
      const alvo = unidades.find(u => u.id === uid);
      const atuais = Array.isArray(alvo?.cidadesCobertura) ? [...alvo.cidadesCobertura] : [];
      if (idxRemover < 0 || idxRemover >= atuais.length) return;
      atuais.splice(idxRemover, 1);
      try {
        const res = await fetch('/api/cloud/unidades', {
          method: 'PATCH',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ id: uid, cidadesCobertura: atuais })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao remover cidade.');
        await renderizarGestaoFiliais();
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao remover cidade.'));
      }
    }

    async function configurarRoyaltyFilialAmplix(uid, nome, atualPct, atualTaxa) {
      const novoPctStr = prompt(`Percentual de Royalties (%) sobre o faturamento mensal de ${nome}:`, String(atualPct ?? 5));
      if (novoPctStr === null) return;
      const novaTaxaStr = prompt(`Taxa fixa mensal de sistema/tecnologia (R$) de ${nome} (digite 0 se não houver):`, String(atualTaxa ?? 0));
      if (novaTaxaStr === null) return;
      const royaltyPercent = Math.max(0, Math.min(100, parseFloat(String(novoPctStr).replace(',', '.')) || 0));
      const taxaSistema = Math.max(0, parseFloat(String(novaTaxaStr).replace(',', '.')) || 0);
      try {
        const res = await fetch('/api/cloud/unidades', {
          method: 'PATCH',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ id: uid, royaltyPercent, taxaSistema })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao salvar royalties.');
        await renderizarGestaoFiliais();
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao atualizar royalties.'));
      }
    }

    function abrirModalLinkConviteFilial(link, nome, usuario, telefone, nomeFilial) {
      const msg = [
        `🏢 *BEM-VINDO À REDE AMPLIX — ${nomeFilial}*`,
        ``,
        `Olá *${nome}*! O sistema exclusivo e isolado da sua unidade *${nomeFilial}* já está no ar! 🚀`,
        ``,
        `🔑 *Seu Login de Gerente:* ${usuario}`,
        `🔗 *Clique abaixo para criar sua senha pessoal (link único válido por 24h):*`,
        link,
        ``,
        `Após criar sua senha, você já entra direto no seu ERP AMPLIX (100% isolado para a sua filial) e pode cadastrar seus técnicos, clientes, O.S., laudos e orçamentos!`
      ].join('\n');
      const fone = String(telefone || '').replace(/\D/g, '');
      const foneFull = fone.length >= 10 && !fone.startsWith('55') ? '55' + fone : fone;
      const inp = document.getElementById('conv-pronto-link-inp');
      const raw = document.getElementById('conv-pronto-msg-raw');
      const tit = document.getElementById('conv-pronto-titulo');
      const sub = document.getElementById('conv-pronto-sub');
      const btnWpp = document.getElementById('conv-pronto-btn-wpp');
      if (inp) inp.value = link;
      if (raw) raw.value = msg;
      if (tit) tit.textContent = `Acesso Prontinho — ${nomeFilial}`;
      if (sub) sub.textContent = `Envie este link pelo WhatsApp para ${nome} (login: ${usuario}) criar a própria senha e acessar o sistema isolado da filial.`;
      if (btnWpp) btnWpp.href = foneFull ? `https://wa.me/${foneFull}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      abrirModal('modal-link-convite-pronto');
    }

    async function criarNovaFilialAmplix(e) {
      if (e) e.preventDefault();
      const nome = (document.getElementById('fil-nome')?.value || '').trim();
      const cidade = (document.getElementById('fil-cidade')?.value || '').trim();
      const responsavel = (document.getElementById('fil-resp')?.value || '').trim();
      const usuarioGerente = (document.getElementById('fil-usuario')?.value || '').trim().toLowerCase();
      const telefone = (document.getElementById('fil-tel')?.value || '').trim();
      const whatsappAtendimento = (document.getElementById('fil-wpp-atend')?.value || '').trim() || telefone;
      const emailAtendimento = (document.getElementById('fil-email-atend')?.value || '').trim();
      const cnpj = (document.getElementById('fil-cnpj')?.value || '').trim();
      const endereco = (document.getElementById('fil-endereco')?.value || '').trim() || cidade;
      const royaltyPercent = Number(document.getElementById('fil-royalty')?.value ?? 5);
      const cidadesRaw = (document.getElementById('fil-cidades-cobertura')?.value || '').trim();
      const cidadesCobertura = cidadesRaw
        ? cidadesRaw.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
        : (cidade ? [cidade] : []);
      const btn = document.getElementById('btn-criar-filial-submit');
      if (!nome || !cidade || !responsavel || !usuarioGerente) {
        alert('Preencha Nome da Filial, Cidade/UF, Responsável e Login do Gerente.');
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Criando banco isolado...'; }
      try {
        const res = await fetch('/api/cloud/unidades', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ nome, razaoSocial: nome, cnpj, endereco, cidade, responsavel, usuarioGerente, telefone, whatsappAtendimento, emailAtendimento, royaltyPercent, cidadesCobertura })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao criar filial.');
        document.getElementById('form-nova-filial-amplix')?.reset();
        await renderizarGestaoFiliais();
        if (data.linkConvite) {
          abrirModalLinkConviteFilial(data.linkConvite, responsavel, usuarioGerente, telefone, nome);
        } else {
          alert(`✅ Filial ${nome} criada com banco 100% isolado!`);
        }
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao criar filial.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🏢 Criar Filial + Link de Senha'; }
      }
    }

    async function gerarLinkSenhaFilialAmplix(uid, usuario, nome, telefone, nomeFilial) {
      try {
        const res = await fetch('/api/cloud/auth/gerar-convite', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ usuario, unidadeId: uid })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao gerar link.');
        abrirModalLinkConviteFilial(data.link, nome, usuario, telefone, nomeFilial);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao gerar link de senha.'));
      }
    }

    async function alternarStatusFilialAmplix(uid, ativar) {
      const unidades = Array.isArray(holdingResumoCache?.unidades) ? holdingResumoCache.unidades : [];
      const alvo = unidades.find(u => u.id === uid);
      const nomeExib = alvo?.nome || uid;

      if (!ativar) {
        const uidInp = document.getElementById('susp-fil-uid');
        const nomeEl = document.getElementById('susp-fil-nome');
        const senhaInp = document.getElementById('susp-fil-senha');
        const erroEl = document.getElementById('susp-fil-erro');
        if (uidInp) uidInp.value = uid;
        if (nomeEl) nomeEl.textContent = nomeExib;
        if (senhaInp) senhaInp.value = '';
        if (erroEl) { erroEl.style.display = 'none'; erroEl.textContent = ''; }
        abrirModal('modal-suspender-filial');
        if (typeof inicializarBotoesOlhoSenha === 'function') inicializarBotoesOlhoSenha();
        setTimeout(() => { if (senhaInp) senhaInp.focus(); }, 120);
        return;
      }

      if (!confirm(`Deseja REATIVAR a filial "${nomeExib}"?\n\nTodos os dados anteriores (O.S., clientes, equipe, laudos e financeiro) serão restaurados imediatamente.`)) return;
      try {
        const res = await fetch('/api/cloud/unidades', {
          method: 'PATCH',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ id: uid, ativa: true })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao reativar filial.');
        await renderizarGestaoFiliais();
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao reativar filial.'));
      }
    }

    async function confirmarSuspensaoFilialAmplix(e) {
      if (e) e.preventDefault();
      const uid = (document.getElementById('susp-fil-uid')?.value || '').trim();
      const senhaGerente = document.getElementById('susp-fil-senha')?.value || '';
      const erroEl = document.getElementById('susp-fil-erro');
      const btn = document.getElementById('btn-confirmar-susp-fil');
      if (!uid || !senhaGerente) {
        if (erroEl) { erroEl.textContent = 'Digite sua senha de Gerente para confirmar.'; erroEl.style.display = 'block'; }
        return;
      }
      if (erroEl) { erroEl.style.display = 'none'; erroEl.textContent = ''; }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Verificando senha...'; }
      try {
        const res = await fetch('/api/cloud/unidades', {
          method: 'PATCH',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ id: uid, ativa: false, senhaGerente })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Senha incorreta ou falha ao suspender.');
        fecharModal('modal-suspender-filial');
        await renderizarGestaoFiliais();
      } catch (err) {
        if (erroEl) {
          erroEl.textContent = '⚠️ ' + (err.message || 'Erro ao suspender filial.');
          erroEl.style.display = 'block';
        }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '⏸️ Confirmar Suspensão'; }
      }
    }

    async function entrarNaFilialModoMatriz(uid, nome) {
      if (!tecnicoLogado || tecnicoLogado.isMatriz === false) return;
      unidadeInspecionadaMatriz = { id: uid, nome };
      limparCacheLocalUnidade();
      localStorage.setItem('amplix_ultima_unidade_local', uid);
      const banner = document.getElementById('banner-inspecao-filial');
      const bNome = document.getElementById('banner-inspecao-nome');
      if (banner) banner.style.display = 'flex';
      if (bNome) bNome.textContent = nome;
      if (typeof carregarPerfilUnidadeAtivaAmplix === 'function') await carregarPerfilUnidadeAtivaAmplix();
      await puxarTudoDaNuvem(true);
      trocarAbaPortal('os');
      renderizarQuadroOS();
      if (typeof atualizarBadgeLaudosVisita === 'function') atualizarBadgeLaudosVisita();
    }

    async function voltarParaMatrizModoInspecao() {
      unidadeInspecionadaMatriz = null;
      limparCacheLocalUnidade();
      localStorage.setItem('amplix_ultima_unidade_local', 'matriz');
      const banner = document.getElementById('banner-inspecao-filial');
      if (banner) banner.style.display = 'none';
      if (typeof carregarPerfilUnidadeAtivaAmplix === 'function') await carregarPerfilUnidadeAtivaAmplix();
      await puxarTudoDaNuvem(true);
      trocarAbaPortal('filiais');
    }

    function normalizarUrlFirebase(rawUrl) {
      let u = String(rawUrl || '').trim().replace(/\/+$/, '');
      if (u && !u.startsWith('/') && !/^https?:\/\//i.test(u)) u = 'https://' + u;
      return u;
    }

    function montarUrlEndpointNuvem(cfg, caminho) {
      const limpo = String(caminho || '').replace(/^\/+|\/+$/g, '');
      // Roteia SEMPRE pelo gateway autenticado /api/cloud/db (RBAC no Worker, sem expor Firebase ao cliente)
      if (!cfg || !cfg.url || cfg.url.startsWith('/api/cloud/db') || cfg.url.includes('firebaseio.com')) {
        return `/api/cloud/db${limpo ? '/' + limpo : ''}`;
      }
      const base = normalizarUrlFirebase(cfg.url);
      const auth = cfg.token ? `?auth=${encodeURIComponent(cfg.token)}` : '';
      return `${base}/klimatek_cloud${limpo ? '/' + limpo : ''}.json${auth}`;
    }

    function atualizarIndicadoresNuvem(estado = null) {
      const cfg = obterConfigNuvem();
      const pill = document.getElementById('btn-status-nuvem');
      const banner = document.getElementById('cloud-status-banner');
      const titulo = document.getElementById('cloud-status-titulo');
      const desc = document.getElementById('cloud-status-desc');
      const last = document.getElementById('cloud-last-sync');
      const pairBox = document.getElementById('cloud-pair-box');
      const urlInput = document.getElementById('cloud-db-url');
      const tokInput = document.getElementById('cloud-db-token');

      if (cfg && urlInput && !urlInput.value) urlInput.value = cfg.url;
      if (cfg && tokInput && !tokInput.value && cfg.token) tokInput.value = cfg.token;

      if (!cfg) {
        if (pill) { pill.className = 'cloud-pill'; pill.textContent = '💾 Modo Local'; }
        if (banner) banner.classList.remove('online');
        if (titulo) titulo.textContent = '💾 Modo Local (Apenas este dispositivo)';
        if (desc) desc.textContent = 'Conecte um banco Firebase Realtime Database gratuito para sincronizar O.S., CRM, Laudos e Financeiro em tempo real entre PC e vários celulares.';
        if (last) last.textContent = 'Não conectado';
        if (pairBox) pairBox.classList.remove('show');
        return;
      }

      if (estado === 'syncing') {
        if (pill) { pill.className = 'cloud-pill syncing'; pill.textContent = '🔄 Sincronizando...'; }
        return;
      }

      if (pill) { pill.className = 'cloud-pill online'; pill.textContent = '☁️ Nuvem Online'; }
      if (banner) banner.classList.add('online');
      if (titulo) titulo.textContent = '☁️ Conectado à Nuvem em Tempo Real';
      if (desc) desc.textContent = `Banco ativo: ${cfg.url} — Todas as alterações são sincronizadas automaticamente entre PC e celulares.`;
      if (last) last.textContent = cloudUltimaSinc ? `Última sinc.: ${cloudUltimaSinc}` : 'Conectado';

      if (pairBox && typeof tecnicoLogado !== 'undefined' && tecnicoLogado) {
        pairBox.classList.add('show');
        const linkPair = gerarLinkPareamentoNuvem(cfg);
        const qrImg = document.getElementById('cloud-pair-qr');
        if (qrImg && !qrImg.dataset.loaded) {
          qrImg.dataset.loaded = '1';
          qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=6&data=${encodeURIComponent(linkPair)}`;
        }
      }
    }

    function abrirDiretoNuvem() {
      if (!tecnicoLogado) return;
      if (tecnicoLogado.cargo !== 'gerente') {
        const cfg = obterConfigNuvem();
        alert(cfg
          ? `☁️ Nuvem AMPLIX Online!\nSincronizando automaticamente com: ${cfg.url}`
          : '💾 Sistema rodando em Modo Local. Peça ao Gerente Rhaony o link de pareamento da nuvem.');
        return;
      }
      trocarAbaPortal('equipe');
      trocarSubAbaEquipe('nuvem', document.getElementById('subtab-btn-nuvem'));
      atualizarIndicadoresNuvem();
    }

    function gerarLinkPareamentoNuvem(cfg) {
      const urlBase = window.location.origin + window.location.pathname;
      const payload = btoa(encodeURIComponent(JSON.stringify({ url: cfg.url, token: cfg.token || '' })));
      return `${urlBase}?cloud=${encodeURIComponent(payload)}`;
    }

    function copiarLinkPareamentoNuvem() {
      const cfg = obterConfigNuvem();
      if (!cfg) return;
      const link = gerarLinkPareamentoNuvem(cfg);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(link).then(() => alert('✅ Link de conexão copiado! Envie para o celular dos técnicos.'));
      } else {
        prompt('Copie o link de pareamento para os celulares:', link);
      }
    }

    function enviarLinkPareamentoWhatsApp() {
      const cfg = obterConfigNuvem();
      if (!cfg) return;
      const link = gerarLinkPareamentoNuvem(cfg);
      const msg = `👷 *AMPLIX — Acesso ao Sistema na Nuvem*\n\nAbra este link no celular para conectar automaticamente ao nosso banco de dados em tempo real (O.S., CRM e Laudos):\n\n🔗 ${link}\n\nDepois é só entrar no *Portal Técnico* com seu login e senha!`;
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
    }

    /* ============================================================
       PAINEL AO VIVO DA VPS HOSTINGER 100 GB NVMe (/api/vps/*)
    ============================================================ */
    async function atualizarPainelVPSHostinger() {
      const badge = document.getElementById('vps-live-badge');
      const elCol = document.getElementById('vps-stat-colecoes');
      const elFot = document.getElementById('vps-stat-fotos');
      const elAut = document.getElementById('vps-stat-auth');
      if (badge) badge.textContent = '⏳ Verificando...';

      try {
        const res = await fetch('/api/vps/status', { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && data && data.vpsOnline) {
          if (badge) {
            badge.textContent = '🟢 ONLINE • HTTPS Seguro';
            badge.style.background = 'rgba(34,197,94,0.2)';
            badge.style.borderColor = '#4ade80';
            badge.style.color = '#bbf7d0';
          }
          if (elCol) elCol.textContent = `${data.health?.colecoesNoBanco ?? 0} coleções`;
          if (elFot) elFot.textContent = `${data.health?.fotosArmazenadas ?? 0} fotos`;
          if (elAut) elAut.textContent = data.configured ? '🔐 Chave Criptografada OK' : '⚠️ Chave não configurada';
        } else {
          if (badge) {
            badge.textContent = '🔴 VPS Offline';
            badge.style.background = 'rgba(239,68,68,0.2)';
            badge.style.borderColor = '#f87171';
            badge.style.color = '#fecaca';
          }
          if (elAut) elAut.textContent = 'Sem resposta da Hostinger';
        }
      } catch (e) {
        if (badge) badge.textContent = '⚠️ Erro de conexão';
      }
    }

    async function sincronizarTudoParaHostingerVPS(btnEl) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const orig = btnEl ? btnEl.textContent : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳ Enviando p/ Hostinger...'; }
      try {
        const pacote = {
          klimatek_os_db:         obterListaOS(),
          klimatek_crm_db:        obterListaCRM(),
          klimatek_laudos_db:     JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}'),
          klimatek_orcamentos_db: obterListaOrcamentos(),
          klimatek_financeiro_db: obterListaFinanceiro(),
          klimatek_estoque_db:    typeof obterListaEstoque === 'function' ? obterListaEstoque() : [],
          klimatek_contratos_db:  typeof obterListaContratos === 'function' ? obterListaContratos() : [],
          klimatek_tecnicos_db:   obterListaTecnicos(),
          klimatek_emergencias_db: typeof obterEmergencias === 'function' ? obterEmergencias() : [],
          klimatek_avaliacoes_db:  typeof obterAvaliacoes === 'function' ? obterAvaliacoes() : [],
          klimatek_auditoria_db:   JSON.parse(localStorage.getItem('klimatek_auditoria_db') || '[]'),
          _ultimaAtualizacao:     new Date().toISOString()
        };
        const res = await fetch('/api/vps/db', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pacote)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        await atualizarPainelVPSHostinger();
        alert('✅ Todos os dados da AMPLIX foram sincronizados com sucesso para os 100 GB NVMe da sua VPS Hostinger!');
      } catch (err) {
        alert('❌ Falha ao sincronizar com a Hostinger: ' + err.message);
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig; }
      }
    }

    async function restaurarDaHostingerVPS(btnEl) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      if (!confirm('📥 Deseja puxar todos os dados salvos na VPS Hostinger para este dispositivo agora?')) return;
      const orig = btnEl ? btnEl.textContent : '';
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳ Restaurando...'; }
      try {
        const res = await fetch('/api/vps/db', { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const dados = await res.json();
        if (!dados || typeof dados !== 'object') {
          alert('O banco na Hostinger ainda está vazio.');
          return;
        }
        cloudIgnorarPush = true;
        ['klimatek_os_db','klimatek_crm_db','klimatek_laudos_db','klimatek_orcamentos_db','klimatek_financeiro_db','klimatek_estoque_db','klimatek_contratos_db','klimatek_tecnicos_db','klimatek_emergencias_db','klimatek_avaliacoes_db','klimatek_auditoria_db'].forEach(k => {
          if (dados[k] !== undefined && dados[k] !== null) {
            localStorage.setItem(k, JSON.stringify(dados[k]));
          }
        });
        cloudIgnorarPush = false;
        renderizarQuadroOS();
        renderizarCRM();
        renderizarModuloFinanceiro();
        if (typeof renderizarDashboardGerencial === 'function') renderizarDashboardGerencial();
        alert('✅ Dados restaurados da VPS Hostinger com sucesso!');
      } catch (err) {
        alert('❌ Falha ao restaurar da Hostinger: ' + err.message);
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig; }
      }
    }

    const cloudUltimaEscritaMs = {};
    const cloudFilaEnvio = {};
    let cloudEnviosAtivos = 0;
    let cloudAviso401Exibido = false;

    async function enviarChaveNuvem(chave, dados) {
      if (cloudIgnorarPush) return;
      const cfg = obterConfigNuvem();
      if (!cfg) return;
      const tok = typeof obterTokenAuthERP === 'function' ? obterTokenAuthERP() : '';
      if (!tok) return;

      cloudUltimaEscritaMs[chave] = Date.now();
      const anterior = cloudFilaEnvio[chave] || Promise.resolve();

      const tarefa = anterior.then(async () => {
        cloudEnviosAtivos++;
        const url = montarUrlEndpointNuvem(cfg, chave);
        const bodyStr = JSON.stringify(dados);
        try {
          atualizarIndicadoresNuvem('syncing');
          let ok = false;
          let ultimoStatus = 0;
          for (let tentativa = 0; tentativa < 3; tentativa++) {
            try {
              const res = await fetch(url, {
                method: 'PUT',
                headers: obterHeadersNuvem(true),
                body: bodyStr
              });
              ultimoStatus = res.status;
              if (res.ok) {
                ok = true;
                cloudUltimaEscritaMs[chave] = Date.now();
                cloudUltimaSinc = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                break;
              }
              if (res.status === 401 || res.status === 403) {
                if (res.status === 401 && !cloudAviso401Exibido && typeof tecnicoLogado !== 'undefined' && tecnicoLogado) {
                  cloudAviso401Exibido = true;
                  alert('⚠️ Sua sessão expirou e este registro ainda não foi enviado para a Gerência.\n\nFaça login novamente para sincronizar em tempo real.');
                }
                break;
              }
            } catch (errNet) {
              console.warn(`Tentativa ${tentativa + 1} falhou ao enviar ${chave}:`, errNet);
            }
            if (tentativa < 2) {
              await new Promise(r => setTimeout(r, 1500 * (tentativa + 1)));
            }
          }
          if (!ok && ultimoStatus !== 401 && ultimoStatus !== 403) {
            console.warn(`Não foi possível enviar ${chave} para a nuvem (HTTP ${ultimoStatus || 'rede'}).`);
          }
          // Espelha automaticamente toda coleção nos 100 GB NVMe da VPS Hostinger
          if (/^[a-zA-Z0-9_-]+$/.test(String(chave || ''))) {
            fetch(`/api/vps/db/${encodeURIComponent(chave)}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: bodyStr
            }).catch(() => {});
          }
        } catch (err) {
          console.warn('Falha ao enviar para nuvem (salvo localmente):', err);
        } finally {
          cloudEnviosAtivos = Math.max(0, cloudEnviosAtivos - 1);
          atualizarIndicadoresNuvem();
        }
      });

      cloudFilaEnvio[chave] = tarefa.catch(() => {});
      return cloudFilaEnvio[chave];
    }

    async function enviarTudoParaNuvem(silencioso = false) {
      const cfg = obterConfigNuvem();
      if (!cfg) {
        if (!silencioso) alert('Conecte primeiro a URL do banco na nuvem.');
        return;
      }
      try {
        atualizarIndicadoresNuvem('syncing');
        const pacote = {
          klimatek_os_db:         obterListaOS(),
          klimatek_crm_db:        obterListaCRM(),
          klimatek_laudos_db:     JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}'),
          klimatek_orcamentos_db: obterListaOrcamentos(),
          klimatek_fin_db:        obterListaFinanceiro(),
          klimatek_tecnicos_db:   obterListaTecnicos(),
          klimatek_emergencias_db:obterEmergencias(),
          _atualizadoEm:          new Date().toISOString()
        };
        const res = await fetch(montarUrlEndpointNuvem(cfg, ''), {
          method: 'PUT',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify(pacote)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        cloudUltimaSinc = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        atualizarIndicadoresNuvem();
        if (!silencioso) alert('☁️ Todos os dados (O.S., CRM, Laudos, Orçamentos, Financeiro e Equipe) foram enviados para a nuvem com sucesso!');
      } catch (err) {
        atualizarIndicadoresNuvem();
        if (!silencioso) alert('❌ Erro ao enviar dados para a nuvem: ' + err.message + '\nVerifique a URL e as permissões do Firebase.');
      }
    }

    async function sincronizarDaNuvem(mostrarAlerta = false) {
      const cfg = obterConfigNuvem();
      if (!cfg) return false;
      const tok = typeof obterTokenAuthERP === 'function' ? obterTokenAuthERP() : '';
      if (!tok) return false;
      try {
        atualizarIndicadoresNuvem('syncing');
        const res = await fetch(montarUrlEndpointNuvem(cfg, ''), { headers: obterHeadersNuvem(false) });
        if (res.status === 401 || res.status === 403) {
          atualizarIndicadoresNuvem();
          return false;
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const dados = await res.json();

        if (!dados) {
          // Banco na nuvem ainda vazio — faz upload inicial automático dos dados locais
          await enviarTudoParaNuvem(true);
          if (mostrarAlerta) alert('☁️ Banco conectado! Seus dados atuais foram enviados como carga inicial.');
          return true;
        }

        cloudIgnorarPush = true;
        let mudou = false;
        const agoraSync = Date.now();
        CLOUD_KEYS.forEach(k => {
          if (typeof dados[k] !== 'undefined' && dados[k] !== null) {
            // Não sobrescreve localmente uma coleção que acabou de ser salva neste dispositivo (evita apagar check-in/GPS em trânsito)
            const ultEscrita = cloudUltimaEscritaMs[k] || 0;
            if (cloudEnviosAtivos > 0 || (agoraSync - ultEscrita) < 6000) {
              return;
            }
            const novoStr = JSON.stringify(dados[k]);
            if (localStorage.getItem(k) !== novoStr) {
              localStorage.setItem(k, novoStr);
              mudou = true;
            }
          }
        });
        cloudIgnorarPush = false;

        cloudUltimaSinc = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        atualizarIndicadoresNuvem();

        if (mudou) {
          sincronizarSelectsTecnicos();
          if (tecnicoLogado) {
            renderizarQuadroOS();
            if (document.getElementById('tab-content-crm')?.classList.contains('active')) renderizarCRM();
            if (document.getElementById('tab-content-financeiro')?.classList.contains('active')) renderizarModuloFinanceiro();
            if (document.getElementById('tab-content-dashboard')?.classList.contains('active')) renderizarDashboardGerencial();
            if (typeof atualizarBadgeLaudosVisita === 'function') atualizarBadgeLaudosVisita();
            if (document.getElementById('tab-content-laudo-visita')?.classList.contains('active') && typeof renderizarModuloLaudoVisita === 'function') renderizarModuloLaudoVisita();
            if (document.getElementById('tab-content-equipe')?.classList.contains('active')) renderizarEquipeEBackup();
            if (typeof verificarEmergenciasGerente === 'function') verificarEmergenciasGerente();
            if (typeof verificarEventosTempoRealGerente === 'function') verificarEventosTempoRealGerente(false);
            if (typeof verificarNovasOSTecnico === 'function') verificarNovasOSTecnico(false);
            if (typeof verificarMensagensTecnicoPush === 'function') verificarMensagensTecnicoPush(false);
            if (typeof verificarAvisosPushTecnico === 'function') verificarAvisosPushTecnico();
            if (document.getElementById('tab-content-escalacao')?.classList.contains('active')) renderizarEscalacaoTecnicos();
            if (document.getElementById('tab-content-contratos')?.classList.contains('active')) renderizarContratosPMOC();
            if (document.getElementById('tab-content-estoque')?.classList.contains('active')) renderizarModuloEstoque();
          } else {
            if (typeof verificarAvisosPushCliente === 'function') verificarAvisosPushCliente();
          }
        }
        if (mostrarAlerta) alert('✅ Dados sincronizados da nuvem com sucesso!');
        return true;
      } catch (err) {
        cloudIgnorarPush = false;
        atualizarIndicadoresNuvem();
        if (mostrarAlerta) alert('❌ Não foi possível conectar ao banco na nuvem: ' + err.message);
        return false;
      }
    }

    function iniciarAutoSyncNuvem() {
      if (cloudSyncInterval) clearInterval(cloudSyncInterval);
      const cfg = obterConfigNuvem();
      if (!cfg) return;
      atualizarIndicadoresNuvem();
      // Sincroniza automaticamente a cada 10 segundos para manter vários celulares atualizados em tempo real
      cloudSyncInterval = setInterval(() => {
        if (document.visibilityState === 'visible') {
          sincronizarDaNuvem(false);
        }
      }, 10000);
    }

    async function conectarBancoNuvem() {
      const urlRaw = document.getElementById('cloud-db-url')?.value || '';
      const token  = (document.getElementById('cloud-db-token')?.value || '').trim();
      const url    = normalizarUrlFirebase(urlRaw);

      if (!url || !url.includes('firebaseio.com') && !url.includes('firebasedatabase.app')) {
        if (!confirm('A URL informada não parece ser um Firebase Realtime Database padrão (.firebaseio.com ou .firebasedatabase.app). Deseja testar mesmo assim?')) {
          return;
        }
      }

      const cfgTeste = { url, token };
      try {
        atualizarIndicadoresNuvem('syncing');
        const res = await fetch(montarUrlEndpointNuvem(cfgTeste, ''));
        if (!res.ok) throw new Error('HTTP ' + res.status + ' — Verifique se o Realtime Database está em modo de teste ou se o token está correto.');

        localStorage.removeItem('klimatek_cloud_desconectado');
        localStorage.setItem('klimatek_cloud_config', JSON.stringify(cfgTeste));
        const remoto = await res.json();
        if (!remoto) {
          await enviarTudoParaNuvem(true);
        } else {
          await sincronizarDaNuvem(false);
        }
        iniciarAutoSyncNuvem();
        atualizarIndicadoresNuvem();
        alert('🎉 Banco de Dados na Nuvem CONECTADO! Agora use o QR Code abaixo para conectar o celular dos técnicos em 1 clique.');
      } catch (err) {
        atualizarIndicadoresNuvem();
        alert('❌ Falha ao testar conexão: ' + err.message);
      }
    }

    function desconectarBancoNuvem() {
      if (!confirm('Deseja desconectar este dispositivo do banco na nuvem? (Os dados já baixados continuam salvos localmente.)')) return;
      localStorage.setItem('klimatek_cloud_desconectado', 'true');
      localStorage.removeItem('klimatek_cloud_config');
      if (cloudSyncInterval) { clearInterval(cloudSyncInterval); cloudSyncInterval = null; }
      const u = document.getElementById('cloud-db-url');
      const t = document.getElementById('cloud-db-token');
      if (u) u.value = '';
      if (t) t.value = '';
      atualizarIndicadoresNuvem();
    }

    /* ============================================================
       PWA EXCLUSIVO — APENAS TÉCNICOS E GERENTE AUTENTICADOS
    ============================================================ */
    let deferredInstallPrompt = null;
    let deferredInstallPromptCliente = null;

    function estaEmModoStandalonePWA() {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    }

    function atualizarVisibilidadeBotoesPWA(mostrar) {
      const btn = document.getElementById('btn-instalar-pwa');
      const btnMob = document.getElementById('btn-instalar-pwa-mobile');
      const val = (mostrar && !estaEmModoStandalonePWA()) ? 'inline-flex' : 'none';
      if (btn) btn.style.display = val;
      if (btnMob) btnMob.style.display = (mostrar && !estaEmModoStandalonePWA()) ? 'flex' : 'none';
    }

    // Intercepta o prompt de instalação do navegador: separa App Equipe (ERP) vs App Exclusivo do Cliente!
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      if (tecnicoLogado && (tecnicoLogado.cargo === 'gerente' || tecnicoLogado.cargo === 'tecnico')) {
        deferredInstallPrompt = e;
        atualizarVisibilidadeBotoesPWA(true);
      } else if ((typeof portalClienteAtual !== 'undefined' && portalClienteAtual) || localStorage.getItem('klimatek_cliente_sessao') || localStorage.getItem('klimatek_pwa_modo') === 'cliente') {
        deferredInstallPromptCliente = e;
        if (typeof atualizarBotaoAppClientePWA === 'function') atualizarBotaoAppClientePWA();
      } else {
        deferredInstallPrompt = null;
      }
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      deferredInstallPromptCliente = null;
      atualizarVisibilidadeBotoesPWA(false);
      if (typeof atualizarBotaoAppClientePWA === 'function') atualizarBotaoAppClientePWA();
    });

    function ativarModoPWAAutorizado(usuarioObj) {
      if (!usuarioObj || (usuarioObj.cargo !== 'gerente' && usuarioObj.cargo !== 'tecnico')) return;

      // Salva sessão autorizada com expiração automática de 7 dias (sem armazenar senha nem hash!)
      try {
        localStorage.setItem('klimatek_pwa_modo', 'portal');
        localStorage.setItem('klimatek_sessao_pwa', JSON.stringify({
          usuario: usuarioObj.usuario,
          nome: usuarioObj.nome || usuarioObj.usuario,
          cargo: usuarioObj.cargo,
          titulo: usuarioObj.titulo || (usuarioObj.cargo === 'gerente' ? 'Gerente Geral' : 'Técnico'),
          crea: usuarioObj.crea || '',
          telefone: usuarioObj.telefone || '',
          expiraEm: Date.now() + (7 * 24 * 60 * 60 * 1000)
        }));
      } catch (e) {}

      // Injeta/atualiza o manifest PWA dinamicamente SOMENTE para equipe autorizada
      let link = document.getElementById('klimatek-pwa-manifest');
      if (!link) {
        link = document.createElement('link');
        link.id = 'klimatek-pwa-manifest';
        link.rel = 'manifest';
        document.head.appendChild(link);
      }
      link.href = 'site.webmanifest';

      // Registra o Service Worker (suporte offline em campo)
      if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('Service Worker não registrado:', err);
        });
      }

      // Exibe os botões "📲 Instalar App" (topo + gaveta mobile) dentro do Portal (se ainda não estiver instalado)
      atualizarVisibilidadeBotoesPWA(true);
    }

    function desativarModoPWA() {
      try { localStorage.removeItem('klimatek_sessao_pwa'); } catch (e) {}
      const link = document.getElementById('klimatek-pwa-manifest');
      if (link) link.remove();
      deferredInstallPrompt = null;
      atualizarVisibilidadeBotoesPWA(false);
    }

    async function instalarAppPWA() {
      if (!tecnicoLogado || (tecnicoLogado.cargo !== 'gerente' && tecnicoLogado.cargo !== 'tecnico')) {
        alert('🔒 O aplicativo PWA é exclusivo para Técnicos e Gerente autenticados.');
        return;
      }
      if (estaEmModoStandalonePWA()) {
        alert('✅ O aplicativo Amplix Pro já está instalado neste aparelho!');
        return;
      }
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          deferredInstallPrompt = null;
          atualizarVisibilidadeBotoesPWA(false);
        }
      } else {
        abrirModal('modal-guia-pwa');
      }
    }

    function restaurarSessaoPWASeAutorizado() {
      try {
        const raw = localStorage.getItem('klimatek_sessao_pwa');
        const tok = typeof obterTokenAuthERP === 'function' ? obterTokenAuthERP() : '';
        if (!raw || !tok) return false;
        const sess = JSON.parse(raw);
        if (!sess || !sess.usuario || (sess.expiraEm && Date.now() > sess.expiraEm)) {
          localStorage.removeItem('klimatek_sessao_pwa');
          return false;
        }
        const tecLista = obterListaTecnicos().find(t => t && t.usuario === sess.usuario && t.ativo !== false);
        const tecObj = tecLista || {
          usuario: sess.usuario,
          nome: sess.nome || sess.usuario,
          cargo: sess.cargo || 'tecnico',
          titulo: sess.titulo || 'Técnico',
          crea: sess.crea || '',
          telefone: sess.telefone || '',
          ativo: true
        };
        completarSessaoAutenticada(tecObj);
        if (typeof sincronizarDaNuvem === 'function') sincronizarDaNuvem(false);
        return true;
      } catch (e) {
        return false;
      }
    }

    function copiarRegrasSegurancaFirebase() {
      const regras = JSON.stringify({
        rules: {
          klimatek_cloud: {
            klimatek_laudos_db: { ".read": true, ".write": "auth != null" },
            klimatek_emergencias_db: { ".read": "auth != null", ".write": true },
            ".read": "auth != null",
            ".write": "auth != null"
          }
        }
      }, null, 2);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(regras).then(() => {
          alert('✅ Regras de Segurança do Firebase copiadas! Cole em Realtime Database → Regras no console do Firebase.');
        });
      } else {
        prompt('Copie as Regras de Segurança do Firebase:', regras);
      }
    }

    /* ============================================================
       DASHBOARD GERENCIAL COM GRÁFICOS SVG & BARRAS (EXCLUSIVO RHAONY)
    ============================================================ */
    /* ============================================================
       RADAR DE RETORNO 6 MESES / 1 ANO (FATURAMENTO RECORRENTE)
    ============================================================ */
    let filtroRadarRetornoAtual = 'radar';

    function parseDataQualquerBR(str) {
      if (!str) return null;
      const s = String(str).trim();
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
        const d = new Date(s.slice(0, 10) + 'T12:00:00');
        return isNaN(d.getTime()) ? null : d;
      }
      const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
      if (m) {
        const d = new Date(`${m[3]}-${m[2]}-${m[1]}T12:00:00`);
        return isNaN(d.getTime()) ? null : d;
      }
      const d = new Date(s);
      return isNaN(d.getTime()) ? null : d;
    }

    function coletarClientesRadarRetorno() {
      const hoje = new Date();
      const mapa = new Map();

      const registrar = (nome, tel, email, dataObj, serv, eq, crmId) => {
        if (!nome || !dataObj) return;
        const chave = nome.trim().toLowerCase();
        const ts = dataObj.getTime();
        const prev = mapa.get(chave);
        if (!prev || ts > prev.ts) {
          mapa.set(chave, {
            crmId: crmId || (prev && prev.crmId) || '',
            nome: nome.trim(),
            telefone: tel || (prev && prev.telefone) || '',
            email: email || (prev && prev.email) || '',
            ts,
            dataFmt: dataObj.toLocaleDateString('pt-BR'),
            servico: serv || (prev && prev.servico) || 'Higienização / Manutenção',
            equipamento: eq || (prev && prev.equipamento) || 'Ar-Condicionado'
          });
        } else if (prev) {
          if (!prev.crmId && crmId) prev.crmId = crmId;
          if (!prev.telefone && tel) prev.telefone = tel;
          if (!prev.email && email) prev.email = email;
        }
      };

      const crmList = obterListaCRM();
      const crmPorNome = {};
      crmList.forEach(c => {
        if (c && c.nome) crmPorNome[c.nome.trim().toLowerCase()] = c;
      });

      // 1. Laudos PMOC
      try {
        const dbL = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        Object.values(dbL).forEach(l => {
          if (!l || !l.cliente) return;
          const dt = parseDataQualquerBR(l.dataServStr || l.dataServFmt);
          const crm = crmPorNome[l.cliente.trim().toLowerCase()];
          registrar(l.cliente, l.telefone || crm?.telefone, l.email || crm?.email, dt, l.tipoServ, `${l.marca || ''} ${l.btu || ''}`.trim(), crm?.id);
        });
      } catch (e) {}

      // 2. Ordens de Serviço
      obterListaOS().forEach(os => {
        if (!os || !os.cliente) return;
        const dt = parseDataQualquerBR(os.dataAgendada || os.dataCriacao);
        const crm = crmPorNome[os.cliente.trim().toLowerCase()];
        registrar(os.cliente, os.telefone || crm?.telefone, os.email || crm?.email, dt, os.tipoServ, `${os.marca || ''} ${os.btu || ''}`.trim(), crm?.id);
      });

      // 3. Clientes do CRM sem O.S./Laudo (usa dataCadastro)
      crmList.forEach(c => {
        if (!c || !c.nome) return;
        const dt = parseDataQualquerBR(c.dataCadastro);
        if (dt && !mapa.has(c.nome.trim().toLowerCase())) {
          registrar(c.nome, c.telefone, c.email, dt, c.aparelhos || 'Manutenção Preventiva', c.aparelhos || 'Ar-Condicionado', c.id);
        }
      });

      const lembretesMap = JSON.parse(localStorage.getItem('klimatek_radar_lembretes') || '{}');
      return Array.from(mapa.values()).map(item => {
        const dias = Math.max(0, Math.floor((hoje.getTime() - item.ts) / 86400000));
        const faixa = dias >= 365 ? 'ano' : (dias >= 180 ? 'seis_meses' : (dias >= 150 ? 'breve' : 'em_dia'));
        return {
          ...item,
          dias,
          faixa,
          lembreteEm: lembretesMap[item.nome.toLowerCase()] || ''
        };
      }).sort((a, b) => b.dias - a.dias);
    }

    function filtrarRadarRetorno(faixa) {
      filtroRadarRetornoAtual = faixa;
      renderizarRadarRetornoNoDashboard();
    }

    function enviarLembreteRetornoWhatsApp(nome, tel, serv, eq, dias) {
      if (!usuarioPodeEnviarWhatsAppCliente()) return;
      const tempoTxt = dias >= 365
        ? `mais de 1 ano (${dias} dias)`
        : (dias >= 180 ? `cerca de ${Math.round(dias / 30)} meses (${dias} dias)` : `${dias} dias`);

      const msg =
        `Olá ${nome}! Tudo bem?\n\n` +
        `Aqui é da *AMPLIX Climatização*.\n` +
        `Nosso sistema registrou que já faz *${tempoTxt}* desde o último atendimento do seu equipamento (*${eq || 'Ar-Condicionado'}* — ${serv || 'Manutenção'}).\n\n` +
        `Para manter o ar puro, evitar proliferação de fungos/bactérias e economizar até 30% na conta de energia, recomendamos a *higienização preventiva a cada 6 meses*!\n\n` +
        `Gostaria de agendar uma revisão ou receber um orçamento especial de retorno?`;

      const mapaL = JSON.parse(localStorage.getItem('klimatek_radar_lembretes') || '{}');
      mapaL[String(nome || '').trim().toLowerCase()] = new Date().toLocaleDateString('pt-BR');
      localStorage.setItem('klimatek_radar_lembretes', JSON.stringify(mapaL));
      renderizarRadarRetornoNoDashboard();
      abrirWhatsAppOficialCliente(tel, msg, `Radar Retorno (${nome} • ${dias}d)`);
    }

    function renderizarRadarRetornoNoDashboard() {
      const box = document.getElementById('dash-radar-retorno-box');
      if (!box) return;

      const todos = coletarClientesRadarRetorno();
      const cAno   = todos.filter(x => x.faixa === 'ano').length;
      const c6m    = todos.filter(x => x.faixa === 'seis_meses').length;
      const cBreve = todos.filter(x => x.faixa === 'breve').length;
      const cRadar = cAno + c6m + cBreve;
      const potencial = cRadar * 250;

      let exib = todos;
      if (filtroRadarRetornoAtual === 'radar') exib = todos.filter(x => x.faixa !== 'em_dia');
      else if (filtroRadarRetornoAtual === 'ano') exib = todos.filter(x => x.faixa === 'ano');
      else if (filtroRadarRetornoAtual === 'seis_meses') exib = todos.filter(x => x.faixa === 'seis_meses');
      else if (filtroRadarRetornoAtual === 'breve') exib = todos.filter(x => x.faixa === 'breve');

      const pill = (id, label, ativo) =>
        `<button type="button" class="os-filter-btn${ativo ? ' active' : ''}" onclick="filtrarRadarRetorno('${id}')" style="font-size:0.72rem;padding:4px 10px;">${label}</button>`;

      const linhas = exib.slice(0, 12).map(x => {
        const badgeStyle = x.faixa === 'ano'
          ? 'background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;'
          : (x.faixa === 'seis_meses'
            ? 'background:#ffedd5;color:#c2410c;border:1px solid #fdba74;'
            : (x.faixa === 'breve'
              ? 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;'
              : 'background:#dcfce7;color:#15803d;border:1px solid #86efac;'));
        const badgeTxt = x.faixa === 'ano'
          ? `🔴 1 Ano+ (${x.dias}d)`
          : (x.faixa === 'seis_meses'
            ? `🟠 6 Meses (${x.dias}d)`
            : (x.faixa === 'breve'
              ? `🟡 Quase 6m (${x.dias}d)`
              : `🟢 Em dia (${x.dias}d • faltam ${Math.max(0, 180 - x.dias)}d p/ 6m)`));

        return `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:9px 12px;border-radius:10px;background:#ffffff;border:1px solid #e2e8f0;">
            <div style="min-width:210px;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:0.84rem;color:#0b1324;">👤 ${escHtml(x.nome)}</strong>
                <span style="font-size:0.68rem;font-weight:800;padding:2px 7px;border-radius:6px;${badgeStyle}">${badgeTxt}</span>
                ${x.lembreteEm ? `<span style="font-size:0.66rem;color:#0284c7;font-weight:700;">✓ Avisado em ${escHtml(x.lembreteEm)}</span>` : ''}
              </div>
              <div style="font-size:0.74rem;color:#64748b;margin-top:2px;">
                Último serviço: <strong>${escHtml(x.dataFmt)}</strong> • ${escHtml(x.servico)} (${escHtml(x.equipamento || 'Ar-Condicionado')})
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn-os-mini btn-os-wa" onclick="enviarLembreteRetornoWhatsApp('${escHtml(x.nome).replace(/'/g, '')}','${escHtml(x.telefone)}','${escHtml(x.servico).replace(/'/g, '')}','${escHtml(x.equipamento).replace(/'/g, '')}',${x.dias})">
                💬 Enviar Lembrete
              </button>
              ${x.crmId ? `<button type="button" class="btn-os-mini" style="background:#eff6ff;border:1px solid #93c5fd;color:#1d4ed8;" onclick="criarOrcamentoParaClienteCRM('${escHtml(x.crmId)}')">📝 Orçamento</button>` : ''}
            </div>
          </div>
        `;
      }).join('');

      box.innerHTML = `
        <div style="background:linear-gradient(135deg,#fffbeb 0%,#f0f9ff 100%);border:1.5px solid #bae6fd;border-radius:14px;padding:14px 16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
            <div>
              <div style="font-family:var(--font-heading);font-size:0.9rem;font-weight:800;color:#0b1324;">🔁 Radar de Retorno — Manutenção 6 Meses / 1 Ano</div>
              <div style="font-size:0.76rem;color:#475569;">
                ${cRadar > 0 ? `<strong>${cRadar} cliente(s)</strong> no ponto de retorno • Receita recorrente estimada: <strong style="color:#15803d;">${formatarMoedaBR(potencial)}</strong>` : `Todos os ${todos.length} clientes estão em dia! Clique em "Todos" para ver a contagem regressiva de 6 meses.`}
              </div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${pill('radar', `🔥 No Radar (${cRadar})`, filtroRadarRetornoAtual === 'radar')}
              ${pill('ano', `🔴 1 Ano+ (${cAno})`, filtroRadarRetornoAtual === 'ano')}
              ${pill('seis_meses', `🟠 6 Meses (${c6m})`, filtroRadarRetornoAtual === 'seis_meses')}
              ${pill('breve', `🟡 Quase 6m (${cBreve})`, filtroRadarRetornoAtual === 'breve')}
              ${pill('todos', `📋 Todos (${todos.length})`, filtroRadarRetornoAtual === 'todos')}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:7px;">
            ${linhas || `<div style="padding:14px;text-align:center;background:#ffffff;border-radius:10px;border:1px dashed #cbd5e1;font-size:0.8rem;color:#64748b;">Nenhum cliente nesta faixa no momento. Clique em <strong>📋 Todos (${todos.length})</strong> para ver quantos dias faltam para cada cliente completar 6 meses!</div>`}
          </div>
        </div>
      `;
    }

    function renderizarDashboardGerencial() {
      if (typeof renderizarEmergenciasNoDashboard === 'function') renderizarEmergenciasNoDashboard();
      if (typeof renderizarRadarRetornoNoDashboard === 'function') renderizarRadarRetornoNoDashboard();
      if (typeof renderizarAvaliacoesNoDashboard === 'function') renderizarAvaliacoesNoDashboard();
      const osList  = obterListaOS();
      const crmList = obterListaCRM();
      const orcList = obterListaOrcamentos();
      const finList = obterListaFinanceiro();
      const tecList = obterListaTecnicos();

      // 1. Cálculos Financeiros
      const recPaga  = finList.filter(f => f.tipo === 'receita' && f.status === 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const recPend  = finList.filter(f => f.tipo === 'receita' && f.status === 'pendente').reduce((s, f) => s + Number(f.valor || 0), 0);
      const despesas = finList.filter(f => f.tipo === 'despesa').reduce((s, f) => s + Number(f.valor || 0), 0);
      const lucro    = recPaga - despesas;

      // 2. Cálculos O.S.
      const osTotal = osList.length;
      const osFin   = osList.filter(o => o.status === 'finalizado').length;
      const osTaxa  = osTotal > 0 ? Math.round((osFin / osTotal) * 100) : 0;

      // 3. Cálculos Orçamentos
      const orcTotal = orcList.length;
      const orcAprov = orcList.filter(o => o.status === 'aprovado').length;
      const orcTaxa  = orcTotal > 0 ? Math.round((orcAprov / orcTotal) * 100) : 0;

      // 4. Radar Publicidade 7 dias
      const pub7d = crmList.filter(c => c.pubCiclo && c.pubProximaData && calcularDiffDiasHoje(c.pubProximaData) <= 7).length;

      const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      setT('dash-kpi-receita', formatarMoedaBR(recPaga));
      setT('dash-kpi-lucro', `Lucro líquido: ${formatarMoedaBR(lucro)}`);
      setT('dash-kpi-os-taxa', `${osTaxa}%`);
      setT('dash-kpi-os-det', `${osFin} de ${osTotal} O.S. finalizadas`);
      setT('dash-kpi-orc-taxa', `${orcTaxa}%`);
      setT('dash-kpi-orc-det', `${orcAprov} aprovados de ${orcTotal}`);
      setT('dash-kpi-pub-7d', pub7d);
      setT('dash-kpi-crm-tot', `${crmList.length} contatos no CRM`);

      // GRÁFICO 1: Financeiro (Barras comparativas)
      const finBox = document.getElementById('dash-chart-financeiro');
      if (finBox) {
        const maxFin = Math.max(recPaga, recPend, despesas, Math.max(0, lucro), 1);
        const linhasFin = [
          { lbl: '🟢 Recebido em Caixa', val: recPaga, cor: 'linear-gradient(90deg,#16a34a,#22c55e)' },
          { lbl: '🟡 A Receber (Pendente)', val: recPend, cor: 'linear-gradient(90deg,#eab308,#f59e0b)' },
          { lbl: '🔴 Despesas & Materiais', val: despesas, cor: 'linear-gradient(90deg,#dc2626,#ef4444)' },
          { lbl: '🔵 Saldo / Lucro Líquido', val: Math.max(0, lucro), rawVal: lucro, cor: 'linear-gradient(90deg,#0284c7,#2563eb)' }
        ];
        finBox.innerHTML = linhasFin.map(it => {
          const pct = Math.max(4, Math.round((it.val / maxFin) * 100));
          const txtVal = formatarMoedaBR(typeof it.rawVal !== 'undefined' ? it.rawVal : it.val);
          return `
            <div class="dash-bar-item">
              <div class="dash-bar-meta">
                <span>${it.lbl}</span>
                <strong style="color:#0b1324;">${txtVal}</strong>
              </div>
              <div class="dash-bar-track">
                <div class="dash-bar-fill" style="width:${pct}%;background:${it.cor};"></div>
              </div>
            </div>
          `;
        }).join('');
      }

      // GRÁFICO 2: Funil CRM (SVG Donut Chart)
      const donutBox = document.getElementById('dash-chart-crm-donut');
      if (donutBox) {
        const segs = [
          { lbl: 'Leads / Prospects', qtd: crmList.filter(c => c.statusFunil === 'lead').length,      cor: '#a855f7' },
          { lbl: 'Em Orçamento',      qtd: crmList.filter(c => c.statusFunil === 'orcamento').length, cor: '#eab308' },
          { lbl: 'Clientes Ativos',   qtd: crmList.filter(c => c.statusFunil === 'ativo').length,     cor: '#22c55e' },
          { lbl: 'Contratos PMOC',    qtd: crmList.filter(c => c.statusFunil === 'contrato').length,  cor: '#0ea5e9' }
        ];
        const tot = crmList.length || 1;
        const r = 52;
        const circ = 2 * Math.PI * r;
        let offset = 0;
        const circles = segs.map(s => {
          const len = (s.qtd / tot) * circ;
          const el = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${s.cor}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 70 70)" />`;
          offset += len;
          return el;
        }).join('');

        donutBox.innerHTML = `
          <svg width="140" height="140" viewBox="0 0 140 140" style="flex-shrink:0;">
            <circle cx="70" cy="70" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="20" />
            ${circles}
            <text x="70" y="66" text-anchor="middle" style="font-family:Orbitron,sans-serif;font-size:20px;font-weight:900;fill:#0b1324;">${crmList.length}</text>
            <text x="70" y="83" text-anchor="middle" style="font-family:Inter,sans-serif;font-size:9px;font-weight:700;fill:#64748b;text-transform:uppercase;">Contatos</text>
          </svg>
          <div class="dash-donut-legend">
            ${segs.map(s => `
              <div class="dash-legend-row">
                <span><span class="dash-legend-dot" style="background:${s.cor};"></span>${s.lbl}</span>
                <strong>${s.qtd} (${Math.round((s.qtd / tot) * 100)}%)</strong>
              </div>
            `).join('')}
          </div>
        `;
      }

      // GRÁFICO 3: Produtividade por Técnico (Barras empilhadas)
      const tecBox = document.getElementById('dash-chart-tecnicos');
      if (tecBox) {
        const statsTec = tecList.map(t => {
          const minhas = osList.filter(o => o.tecnicoId === t.usuario);
          return {
            nome: t.nome,
            total: minhas.length,
            aberto: minhas.filter(o => o.status === 'aberto').length,
            andamento: minhas.filter(o => o.status === 'andamento').length,
            finalizado: minhas.filter(o => o.status === 'finalizado').length
          };
        }).filter(t => t.total > 0 || t.nome === 'Rhaony');

        const maxTec = Math.max(...statsTec.map(t => t.total), 1);
        tecBox.innerHTML = statsTec.map(t => {
          const wFin = Math.round((t.finalizado / maxTec) * 100);
          const wAnd = Math.round((t.andamento / maxTec) * 100);
          const wAbe = Math.round((t.aberto / maxTec) * 100);
          return `
            <div class="dash-bar-item">
              <div class="dash-bar-meta">
                <span>👷 ${t.nome}</span>
                <span style="font-size:0.72rem;color:#64748b;">
                  <strong style="color:#15803d;">${t.finalizado} ✓</strong> •
                  <strong style="color:#0284c7;">${t.andamento} 🔧</strong> •
                  <strong style="color:#a16207;">${t.aberto} ⏳</strong>
                </span>
              </div>
              <div class="dash-bar-track">
                ${wFin > 0 ? `<div style="width:${wFin}%;background:#22c55e;height:100%;"></div>` : ''}
                ${wAnd > 0 ? `<div style="width:${wAnd}%;background:#0ea5e9;height:100%;"></div>` : ''}
                ${wAbe > 0 ? `<div style="width:${wAbe}%;background:#eab308;height:100%;"></div>` : ''}
              </div>
            </div>
          `;
        }).join('');
      }

      // GRÁFICO 4: Serviços Mais Solicitados
      const srvBox = document.getElementById('dash-chart-servicos');
      if (srvBox) {
        const contagem = {};
        osList.forEach(o => {
          const k = o.tipoServ || 'Outros';
          contagem[k] = (contagem[k] || 0) + 1;
        });
        const ordenado = Object.entries(contagem).sort((a, b) => b[1] - a[1]).slice(0, 5);
        const maxSrv = ordenado[0] ? ordenado[0][1] : 1;
        const cores = ['#0284c7', '#2563eb', '#7c3aed', '#0d9488', '#ea580c'];

        srvBox.innerHTML = ordenado.length === 0
          ? '<div style="font-size:0.82rem;color:#64748b;text-align:center;padding:18px;">Nenhuma O.S. cadastrada ainda.</div>'
          : ordenado.map(([nome, qtd], idx) => {
              const pct = Math.max(8, Math.round((qtd / maxSrv) * 100));
              const share = osTotal > 0 ? Math.round((qtd / osTotal) * 100) : 0;
              return `
                <div class="dash-bar-item">
                  <div class="dash-bar-meta">
                    <span>${nome}</span>
                    <strong style="color:#0b1324;">${qtd} (${share}%)</strong>
                  </div>
                  <div class="dash-bar-track">
                    <div class="dash-bar-fill" style="width:${pct}%;background:${cores[idx % cores.length]};"></div>
                  </div>
                </div>
              `;
            }).join('');
      }
    }

    function imprimirRelatorioGerencial() {
      const osList  = obterListaOS();
      const crmList = obterListaCRM();
      const orcList = obterListaOrcamentos();
      const finList = obterListaFinanceiro();
      const tecList = obterListaTecnicos();

      const recPaga  = finList.filter(f => f.tipo === 'receita' && f.status === 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const recPend  = finList.filter(f => f.tipo === 'receita' && f.status === 'pendente').reduce((s, f) => s + Number(f.valor || 0), 0);
      const despesas = finList.filter(f => f.tipo === 'despesa').reduce((s, f) => s + Number(f.valor || 0), 0);
      const lucro    = recPaga - despesas;

      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;
      const faviconAbsUrl = new URL('imgamplix/favicon-amplix-192.png', window.location.href).href;

      const linhasTec = tecList.map(t => {
        const m = osList.filter(o => o.tecnicoId === t.usuario);
        return `<tr><td><strong>${t.nome}</strong></td><td>${t.titulo}</td><td style="text-align:center;">${m.filter(o => o.status === 'aberto').length}</td><td style="text-align:center;">${m.filter(o => o.status === 'andamento').length}</td><td style="text-align:center;color:#15803d;font-weight:700;">${m.filter(o => o.status === 'finalizado').length}</td><td style="text-align:center;font-weight:800;">${m.length}</td></tr>`;
      }).join('');

      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Relatório Gerencial AMPLIX — ${formatarDataBR(obterHojeISO())}</title>
<link rel="icon" type="image/svg+xml" href="${faviconAbsUrl}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Orbitron:wght@700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',sans-serif;background:#fff;color:#0f172a;font-size:12.5px;line-height:1.5}
  .page{max-width:820px;margin:0 auto;padding:28px 34px}
  .hdr{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #0284c7;padding-bottom:14px;margin-bottom:20px}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px}
  .kpi{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;text-align:center}
  .kpi span{display:block;font-size:9.5px;text-transform:uppercase;color:#64748b;font-weight:700}
  .kpi strong{font-family:'Orbitron',sans-serif;font-size:15px;color:#0b1324}
  h3{font-family:'Orbitron',sans-serif;font-size:12px;color:#0284c7;text-transform:uppercase;letter-spacing:0.06em;margin:18px 0 8px}
  table{width:100%;border-collapse:collapse;margin-bottom:16px}
  th{background:#0b1324;color:#fff;padding:8px;font-size:10px;text-transform:uppercase;text-align:left}
  td{padding:8px;border-bottom:1px solid #e2e8f0}
  @media print{body{background:#fff}-webkit-print-color-adjust:exact;print-color-adjust:exact}
</style>
</head>
<body>
<div class="page">
  <div class="hdr">
    <img src="${logoAbsUrl}" alt="AMPLIX" style="height:44px;width:auto;" />
    <div style="text-align:right;">
      <div style="font-family:'Orbitron',sans-serif;font-size:14px;font-weight:900;color:#0284c7;">RELATÓRIO GERENCIAL</div>
      <div style="font-size:11px;color:#64748b;">Emitido em ${formatarDataBR(obterHojeISO())} • Gerência: Rhaony</div>
    </div>
  </div>
  <div class="kpis">
    <div class="kpi"><span>Recebido</span><strong style="color:#15803d;">${formatarMoedaBR(recPaga)}</strong></div>
    <div class="kpi"><span>A Receber</span><strong style="color:#a16207;">${formatarMoedaBR(recPend)}</strong></div>
    <div class="kpi"><span>Despesas</span><strong style="color:#dc2626;">${formatarMoedaBR(despesas)}</strong></div>
    <div class="kpi"><span>Lucro Líquido</span><strong style="color:#0284c7;">${formatarMoedaBR(lucro)}</strong></div>
  </div>
  <h3>Produtividade da Equipe Técnica</h3>
  <table>
    <thead><tr><th>Técnico</th><th>Cargo</th><th style="text-align:center;">Abertas</th><th style="text-align:center;">Andam.</th><th style="text-align:center;">Finaliz.</th><th style="text-align:center;">Total</th></tr></thead>
    <tbody>${linhasTec}</tbody>
  </table>
  <h3>Resumo Comercial (CRM & Orçamentos)</h3>
  <p>Total de contatos no CRM: <strong>${crmList.length}</strong> (Leads: ${crmList.filter(c=>c.statusFunil==='lead').length} • Orçamentos: ${crmList.filter(c=>c.statusFunil==='orcamento').length} • Ativos: ${crmList.filter(c=>c.statusFunil==='ativo').length} • Contratos PMOC: ${crmList.filter(c=>c.statusFunil==='contrato').length}).</p>
  <p style="margin-top:6px;">Propostas comerciais emitidas: <strong>${orcList.length}</strong> (Aprovadas: <strong>${orcList.filter(o=>o.status==='aprovado').length}</strong> • Em aberto: <strong>${orcList.filter(o=>o.status==='aberto').length}</strong>).</p>
</div>
<script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;
      const win = window.open('', '_blank', 'width=900,height=740');
      if (!win) { alert('Permita pop-ups para imprimir o relatório gerencial.'); return; }
      win.document.open(); win.document.write(html); win.document.close();
    }

    /* ============================================================
       AGENDA / CALENDÁRIO VISUAL DOS TÉCNICOS (SEMANA & DIA)
    ============================================================ */
    let agendaModoAtual = 'semana';
    let agendaDataRefISO = '';

    function obterHoraOS(os, idxFallback = 0) {
      if (os && os.horaAgendada) return os.horaAgendada;
      const padroes = ['09:00', '11:00', '14:00', '16:00', '10:30', '15:00'];
      return padroes[idxFallback % padroes.length];
    }

    function trocarModoAgenda(modo, btnEl) {
      agendaModoAtual = modo;
      document.querySelectorAll('#tab-content-agenda .fin-subtab-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      renderizarAgendaTecnicos();
    }

    function irAgendaHoje() {
      agendaDataRefISO = obterHojeISO();
      renderizarAgendaTecnicos();
    }

    function navegarAgenda(direcao) {
      if (!agendaDataRefISO) agendaDataRefISO = obterHojeISO();
      const passo = agendaModoAtual === 'semana' ? 7 : 1;
      agendaDataRefISO = somarDiasISO(agendaDataRefISO, direcao * passo);
      renderizarAgendaTecnicos();
    }

    function reagendarOSRapido(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        trocarAbaPortal('os');
        return;
      }
      const lista = obterListaOS();
      const idx = lista.findIndex(o => o.id === osId);
      if (idx === -1) return;
      const os = lista[idx];

      const novaData = prompt(`📅 Reagendar O.S. #${os.id} (${os.cliente})\n\nNova data (AAAA-MM-DD):`, os.dataAgendada || obterHojeISO());
      if (!novaData || !/^\d{4}-\d{2}-\d{2}$/.test(novaData.trim())) return;

      const novaHora = prompt(`🕐 Novo horário (HH:MM):`, os.horaAgendada || '09:00');
      if (!novaHora || !/^\d{2}:\d{2}$/.test(novaHora.trim())) return;

      lista[idx].dataAgendada = novaData.trim();
      lista[idx].horaAgendada = novaHora.trim();
      salvarListaOS(lista);
      renderizarAgendaTecnicos();
      renderizarQuadroOS();
    }

    function renderizarAgendaTecnicos() {
      if (!tecnicoLogado) return;
      if (!agendaDataRefISO) agendaDataRefISO = obterHojeISO();

      const isGerente = tecnicoLogado.cargo === 'gerente';
      const boxFlt = document.getElementById('box-agenda-filtro-tecnico');
      if (boxFlt) boxFlt.style.display = isGerente ? 'flex' : 'none';

      const selTec = document.getElementById('agenda-filtro-tecnico');
      const filtroTec = isGerente ? (selTec?.value || 'todos') : tecnicoLogado.usuario;

      const todasOS = obterListaOS().map((o, i) => ({ ...o, horaAgendada: obterHoraOS(o, i) }));
      const osFiltradas = todasOS.filter(o => filtroTec === 'todos' ? true : o.tecnicoId === filtroTec);

      const container = document.getElementById('agenda-visual-container');
      const labelEl   = document.getElementById('agenda-period-label');
      if (!container) return;

      const hojeISO = obterHojeISO();
      const diasSemanaNome = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

      if (agendaModoAtual === 'semana') {
        const dias = [];
        for (let i = 0; i < 7; i++) {
          dias.push(somarDiasISO(agendaDataRefISO, i));
        }
        if (labelEl) labelEl.textContent = `${formatarDataBR(dias[0])} — ${formatarDataBR(dias[6])}`;

        container.innerHTML = `<div class="agenda-week-grid">${dias.map(dISO => {
          const dt = new Date(dISO + 'T12:00:00');
          const dNome = diasSemanaNome[dt.getDay()];
          const dNum  = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
          const isToday = dISO === hojeISO;

          const doDia = osFiltradas
            .filter(o => o.dataAgendada === dISO)
            .sort((a, b) => String(a.horaAgendada).localeCompare(String(b.horaAgendada)));

          const eventosHtml = doDia.length === 0
            ? `<div style="font-size:0.72rem;color:#94a3b8;text-align:center;padding:18px 4px;">Livre</div>`
            : doDia.map(o => `
                <div class="agenda-event-pill st-${o.status}" title="${isGerente ? 'Clique para reagendar data/horário' : o.desc}" onclick="reagendarOSRapido('${o.id}')">
                  <div class="agenda-ev-time">
                    <span>🕐 ${o.horaAgendada}</span>
                    <span>${o.status === 'finalizado' ? '✅' : o.status === 'andamento' ? '🔧' : '⏳'}</span>
                  </div>
                  <div class="agenda-ev-cli">${o.cliente}</div>
                  <div class="agenda-ev-sub">❄️ ${o.marca || ''} ${o.btu || ''} • ${o.tipoServ || ''}</div>
                  <div class="agenda-ev-sub" style="color:#0284c7;font-weight:700;">👷 ${o.tecnicoNome || o.tecnicoId}</div>
                </div>
              `).join('');

          return `
            <div class="agenda-day-col ${isToday ? 'is-today' : ''}">
              <div class="agenda-day-hdr">
                <div class="agenda-day-name">${dNome} ${isToday ? '• HOJE' : ''}</div>
                <div class="agenda-day-num">${dNum}</div>
              </div>
              ${eventosHtml}
            </div>
          `;
        }).join('')}</div>`;
      } else {
        // VISÃO DO DIA POR TÉCNICO (Colunas separadas por técnico para organizar rotas)
        const dISO = agendaDataRefISO;
        const dt = new Date(dISO + 'T12:00:00');
        if (labelEl) labelEl.textContent = `${diasSemanaNome[dt.getDay()]}, ${formatarDataBR(dISO)} ${dISO === hojeISO ? '(HOJE)' : ''}`;

        let tecnicosExibir = obterListaTecnicos().filter(t => t.ativo !== false);
        if (!isGerente) {
          tecnicosExibir = tecnicosExibir.filter(t => t.usuario === tecnicoLogado.usuario);
        } else if (filtroTec !== 'todos') {
          tecnicosExibir = tecnicosExibir.filter(t => t.usuario === filtroTec);
        }

        container.innerHTML = `<div class="agenda-tech-grid">${tecnicosExibir.map(tec => {
          const minhas = todasOS
            .filter(o => o.tecnicoId === tec.usuario && o.dataAgendada === dISO)
            .sort((a, b) => String(a.horaAgendada).localeCompare(String(b.horaAgendada)));

          const cards = minhas.length === 0
            ? `<div style="font-size:0.8rem;color:#94a3b8;text-align:center;padding:22px 10px;background:#f8fafc;border-radius:8px;border:1px dashed #cbd5e1;">Sem atendimentos agendados para este dia</div>`
            : minhas.map(o => {
                const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.endereco || '')}`;
                const tel = (o.telefone || '').replace(/\D/g, '');
                const waUrl = tel.length >= 10 ? `https://wa.me/55${tel}` : '#';
                return `
                  <div class="agenda-event-pill st-${o.status}" style="padding:10px 12px;gap:5px;">
                    <div class="agenda-ev-time">
                      <span style="font-size:0.82rem;">🕐 ${o.horaAgendada} • ${o.id}</span>
                      <span>${o.status === 'finalizado' ? '✅ Concluída' : o.status === 'andamento' ? '🔧 Em Andam.' : '⏳ Aberta'}</span>
                    </div>
                    <div class="agenda-ev-cli" style="font-size:0.9rem;">${o.cliente}</div>
                    <div class="agenda-ev-sub">❄️ ${o.marca || ''} ${o.btu || ''} — ${o.tipoServ || ''}</div>
                    <div class="agenda-ev-sub">📍 ${o.endereco || 'Endereço não informado'}</div>
                    <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap;">
                      <a href="${mapUrl}" target="_blank" class="crm-action-btn" style="padding:4px 8px;font-size:0.72rem;min-height:auto;">🗺️ Rota</a>
                      ${tel.length >= 10 ? `<a href="${waUrl}" target="_blank" class="crm-wa-btn" style="margin-left:0;">💬 WhatsApp</a>` : ''}
                      ${isGerente ? `<button class="crm-action-btn" style="padding:4px 8px;font-size:0.72rem;min-height:auto;" onclick="reagendarOSRapido('${o.id}')">📅 Reagendar</button>` : ''}
                    </div>
                  </div>
                `;
              }).join('');

          return `
            <div class="agenda-tech-col">
              <div class="agenda-tech-hdr">
                <div>
                  <div style="font-weight:800;color:#0b1324;font-size:0.95rem;">${tec.cargo === 'gerente' ? '👑' : '👷'} ${tec.nome}</div>
                  <div style="font-size:0.74rem;color:#64748b;">${tec.titulo || 'Técnico'}</div>
                </div>
                <span class="tab-badge-count">${minhas.length} O.S.</span>
              </div>
              ${cards}
            </div>
          `;
        }).join('')}</div>`;
      }
    }
