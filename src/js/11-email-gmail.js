    /* ============================================================
       MÓDULO E-MAIL AMPLIX — GMAIL INTEGRADO + ASSINATURA OFICIAL
       Isolado fisicamente por unidade (Matriz / cada Filial)
    ============================================================ */

    let emailPastaAtual = 'inbox';
    let emailThreadAberta = null;
    let emailConfigCache = null;
    let emailAppsScriptCache = '';

    function formatarDataEmailCurta(iso) {
      if (!iso) return '';
      try {
        const d = new Date(iso);
        const hoje = new Date();
        const mesmoDia = d.getDate() === hoje.getDate() && d.getMonth() === hoje.getMonth() && d.getFullYear() === hoje.getFullYear();
        return mesmoDia
          ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
          : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      } catch (e) { return ''; }
    }

    function extrairNomeRemetenteEmail(fromStr) {
      const s = String(fromStr || '').trim();
      const m = s.match(/^"?([^"<]+)"?\s*</);
      return m ? m[1].trim() : s;
    }

    function atualizarPreviewAssinaturaEmail() {
      const box = document.getElementById('mail-sig-preview');
      if (!box) return;
      const nome = document.getElementById('mail-cfg-nome')?.value.trim() || emailConfigCache?.nomeRemetente || 'AMPLIX Climatização';
      const cargo = document.getElementById('mail-cfg-cargo')?.value.trim() || emailConfigCache?.cargoAssinatura || 'Atendimento & Engenharia HVAC';
      const unid = document.getElementById('mail-cfg-unidade')?.value.trim() || emailConfigCache?.unidadeAssinatura || 'AMPLIX Climatização & Sistemas HVAC';
      const tel = document.getElementById('mail-cfg-tel')?.value.trim() || emailConfigCache?.telefoneAssinatura || '(11) 99869-5746';
      const alias = document.getElementById('mail-cfg-alias')?.value.trim() || emailConfigCache?.aliasEmail || 'contato@grupoamplix.com.br';
      const site = document.getElementById('mail-cfg-site')?.value.trim() || emailConfigCache?.siteAssinatura || 'www.grupoamplix.com.br';

      box.innerHTML = `
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 14px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">
          <div style="background:#000000;padding:8px 14px;border-radius:9px;display:inline-flex;align-items:center;">
            <img src="imgamplix/logo-amplix.png" alt="AMPLIX" style="height:28px;width:auto;display:block;" />
          </div>
          <div style="border-left:3px solid #0ea5e9;padding-left:12px;line-height:1.4;">
            <div style="font-size:0.88rem;font-weight:800;color:#0b1324;">${escHtml(nome)}</div>
            <div style="font-size:0.75rem;font-weight:700;color:#0284c7;">${escHtml(cargo)}</div>
            <div style="font-size:0.72rem;color:#475569;">${escHtml(unid)}</div>
            <div style="font-size:0.72rem;color:#334155;margin-top:3px;">📱 <strong>${escHtml(tel)}</strong> • ✉️ ${escHtml(alias)} • 🌐 ${escHtml(site)}</div>
          </div>
        </div>`;
    }

    function popularClientesNoComposeEmail() {
      const sel = document.getElementById('mail-compose-crm-pick');
      if (!sel || typeof obterListaCRM !== 'function') return;
      const comEmail = obterListaCRM().filter(c => c && c.email && c.email.includes('@'));
      sel.innerHTML = '<option value="">👥 Selecionar e-mail de um cliente do CRM...</option>' +
        comEmail.map(c => `<option value="${escHtml(c.email)}">${escHtml(c.nome)} — ${escHtml(c.email)}</option>`).join('');
    }

    async function inicializarModuloEmailAmplix(forcarRecarregar = false) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      popularClientesNoComposeEmail();
      try {
        const res = await fetch('/api/email/config', { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          emailConfigCache = data.config || {};
          emailAppsScriptCache = data.appsScriptCode || '';
          const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
          const uPdf = typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : null;
          setV('mail-cfg-url', emailConfigCache.bridgeUrl);
          setV('mail-cfg-alias', emailConfigCache.aliasEmail || (uPdf?.emailAtendimento || ''));
          setV('mail-cfg-nome', emailConfigCache.nomeRemetente || tecnicoLogado.nome || 'AMPLIX Climatização');
          setV('mail-cfg-cargo', emailConfigCache.cargoAssinatura || 'Atendimento & Engenharia HVAC');
          setV('mail-cfg-unidade', emailConfigCache.unidadeAssinatura || (uPdf?.nome || 'AMPLIX Climatização'));
          setV('mail-cfg-tel', emailConfigCache.telefoneAssinatura || (uPdf?.whatsappAtendimento || '(11) 99869-5746'));
          setV('mail-cfg-site', emailConfigCache.siteAssinatura || 'www.grupoamplix.com.br');
          const chkAss = document.getElementById('mail-cfg-ass-ativa');
          if (chkAss) chkAss.checked = emailConfigCache.assinaturaAtiva !== false;
          const stSecret = document.getElementById('mail-cfg-secret-status');
          if (stSecret) stSecret.textContent = emailConfigCache.hasSecret ? '🔒 Chave já salva na nuvem (deixe em branco para manter)' : 'Cole aqui a mesma AMPLIX_SECRET que colocou no script';
          atualizarPreviewAssinaturaEmail();

          if (!emailConfigCache.bridgeUrl || !emailConfigCache.hasSecret) {
            mostrarPainelEmail('config');
            return;
          }
        }
      } catch (e) {}

      if (forcarRecarregar || !document.getElementById('mail-list-items')?.dataset?.loaded) {
        mostrarPainelEmail('inbox');
        await carregarListaEmailsAmplix(emailPastaAtual);
      }
    }

    function mostrarPainelEmail(modo) {
      const pInbox = document.getElementById('mail-view-split');
      const pCompose = document.getElementById('mail-view-compose');
      const pConfig = document.getElementById('mail-view-config');
      if (pInbox) pInbox.style.display = modo === 'inbox' ? 'grid' : 'none';
      if (pCompose) pCompose.style.display = modo === 'compose' ? 'block' : 'none';
      if (pConfig) pConfig.style.display = modo === 'config' ? 'block' : 'none';
      if (modo === 'compose') {
        popularClientesNoComposeEmail();
        atualizarPreviewAssinaturaEmail();
      }
    }

    function trocarPastaEmailAmplix(pasta, btn) {
      emailPastaAtual = pasta;
      document.querySelectorAll('.mail-folder-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      mostrarPainelEmail('inbox');
      carregarListaEmailsAmplix(pasta);
    }

    async function carregarListaEmailsAmplix(pasta = emailPastaAtual) {
      const listEl = document.getElementById('mail-list-items');
      if (!listEl) return;
      const q = (document.getElementById('mail-search-input')?.value || '').trim();
      listEl.innerHTML = '<div style="padding:28px 14px;text-align:center;color:#64748b;font-size:0.84rem;">⏳ Carregando e-mails do Gmail...</div>';
      try {
        const res = await fetch(`/api/email/listar?pasta=${encodeURIComponent(pasta)}&q=${encodeURIComponent(q)}`, {
          headers: obterHeadersNuvem(false)
        });
        const data = await res.json().catch(() => ({}));
        if (data.notConfigured) {
          mostrarPainelEmail('config');
          return;
        }
        if (!res.ok || !data.ok) {
          listEl.innerHTML = `<div style="padding:20px;color:#b91c1c;font-size:0.82rem;font-weight:700;">⚠️ ${escHtml(data.error || 'Erro ao carregar caixa de entrada.')}</div>`;
          return;
        }
        listEl.dataset.loaded = '1';
        const badge = document.getElementById('badge-email-nao-lidos');
        if (badge) badge.textContent = String(data.unreadTotal || 0);
        const contaLbl = document.getElementById('mail-conta-conectada-lbl');
        if (contaLbl) {
          const aliasTxt = emailConfigCache?.aliasEmail ? ` • Enviando como <strong>${escHtml(emailConfigCache.aliasEmail)}</strong>` : '';
          contaLbl.innerHTML = `🟢 Conectado: <strong>${escHtml(data.account || 'Gmail')}</strong>${aliasTxt}`;
        }

        const items = Array.isArray(data.items) ? data.items : [];
        if (!items.length) {
          listEl.innerHTML = '<div style="padding:36px 14px;text-align:center;color:#94a3b8;font-size:0.84rem;">📭 Nenhum e-mail encontrado nesta pasta.</div>';
          return;
        }
        listEl.innerHTML = items.map(it => `
          <div class="mail-item ${it.unread ? 'unread' : ''} ${emailThreadAberta && emailThreadAberta.id === it.id ? 'active' : ''}" onclick="abrirThreadEmailAmplix('${escHtml(it.id)}', this)">
            <div class="mail-item-top">
              <span class="mail-item-from">${it.unread ? '<span class="mail-unread-dot"></span>' : ''}${escHtml(extrairNomeRemetenteEmail(pasta === 'sent' ? it.to : it.from))}</span>
              <span class="mail-item-date">${escHtml(formatarDataEmailCurta(it.date))}</span>
            </div>
            <div class="mail-item-subj">${escHtml(it.subject)}${it.count > 1 ? ` <span class="mail-count-pill">${it.count}</span>` : ''}</div>
            <div class="mail-item-snip">${escHtml(it.snippet || '')}</div>
          </div>
        `).join('');
      } catch (err) {
        listEl.innerHTML = `<div style="padding:20px;color:#b91c1c;font-size:0.82rem;">⚠️ Falha de rede ao buscar e-mails.</div>`;
      }
    }

    async function abrirThreadEmailAmplix(threadId, el) {
      document.querySelectorAll('.mail-item').forEach(x => x.classList.remove('active'));
      if (el) {
        el.classList.add('active');
        el.classList.remove('unread');
      }
      const reader = document.getElementById('mail-reader-pane');
      if (!reader) return;
      reader.innerHTML = '<div style="padding:36px;text-align:center;color:#64748b;">⏳ Abrindo conversa...</div>';
      try {
        const res = await fetch(`/api/email/thread?id=${encodeURIComponent(threadId)}`, {
          headers: obterHeadersNuvem(false)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok || !data.thread) {
          reader.innerHTML = `<div style="padding:24px;color:#b91c1c;font-weight:700;">⚠️ ${escHtml(data.error || 'Não foi possível abrir o e-mail.')}</div>`;
          return;
        }
        emailThreadAberta = data.thread;
        const badge = document.getElementById('badge-email-nao-lidos');
        if (badge && typeof data.unreadTotal === 'number') badge.textContent = String(data.unreadTotal);

        const msgsHtml = (data.thread.messages || []).map(m => {
          const dt = m.date ? new Date(m.date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
          const anexos = Array.isArray(m.attachments) && m.attachments.length
            ? `<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">${m.attachments.map(a => `<span style="font-size:0.72rem;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;padding:3px 8px;border-radius:6px;">📎 ${escHtml(a.name)}</span>`).join('')}</div>`
            : '';
          return `
            <div class="mail-msg-card">
              <div class="mail-msg-head">
                <div><strong>${escHtml(m.from)}</strong><div style="font-size:0.72rem;color:#64748b;">Para: ${escHtml(m.to)}</div></div>
                <span style="font-size:0.73rem;color:#64748b;white-space:nowrap;">${escHtml(dt)}</span>
              </div>
              <div class="mail-msg-body">${escHtml(m.bodyText || '').replace(/\r?\n/g, '<br>')}</div>
              ${anexos}
            </div>`;
        }).join('');

        reader.innerHTML = `
          <div class="mail-reader-head">
            <h3>${escHtml(data.thread.subject)}</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="crm-action-btn" onclick="acaoThreadEmailAmplix('${escHtml(data.thread.id)}', 'markUnread')">📩 Marcar não lido</button>
              <button type="button" class="crm-action-btn danger" onclick="acaoThreadEmailAmplix('${escHtml(data.thread.id)}', 'trash')">🗑️ Lixeira</button>
            </div>
          </div>
          <div class="mail-msgs-stack">${msgsHtml}</div>
          <div class="mail-reply-box">
            <label for="mail-reply-text" style="display:block;font-size:0.76rem;font-weight:800;color:#0369a1;margin-bottom:6px;">↩️ Responder nesta conversa (a assinatura oficial AMPLIX vai automaticamente no rodapé):</label>
            <textarea id="mail-reply-text" rows="4" placeholder="Digite sua resposta aqui..."></textarea>
            <div style="display:flex;justify-content:flex-end;margin-top:8px;">
              <button type="button" id="btn-enviar-reply-email" class="btn-emitir" style="padding:9px 18px;font-size:0.84rem;" onclick="enviarRespostaEmailAmplix('${escHtml(data.thread.id)}')">
                📤 Enviar Resposta
              </button>
            </div>
          </div>`;
      } catch (err) {
        reader.innerHTML = '<div style="padding:24px;color:#b91c1c;">⚠️ Erro de rede ao abrir conversa.</div>';
      }
    }

    async function enviarRespostaEmailAmplix(threadId) {
      const inp = document.getElementById('mail-reply-text');
      const btn = document.getElementById('btn-enviar-reply-email');
      const bodyText = (inp?.value || '').trim();
      if (!bodyText) { alert('Escreva a resposta antes de enviar.'); return; }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Enviando...'; }
      try {
        const res = await fetch('/api/email/enviar', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ threadId, bodyText })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao enviar resposta.');
        if (inp) inp.value = '';
        alert('✅ Resposta enviada com sucesso (com assinatura AMPLIX)!');
        abrirThreadEmailAmplix(threadId);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao enviar resposta.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '📤 Enviar Resposta'; }
      }
    }

    async function enviarNovoEmailAmplix(e) {
      if (e) e.preventDefault();
      const to = (document.getElementById('mail-compose-to')?.value || '').trim();
      const subject = (document.getElementById('mail-compose-subject')?.value || '').trim();
      const bodyText = (document.getElementById('mail-compose-body')?.value || '').trim();
      const btn = document.getElementById('btn-mail-compose-send');
      if (!to || !subject || !bodyText) {
        alert('Preencha Para, Assunto e Mensagem.');
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Enviando...'; }
      try {
        const res = await fetch('/api/email/enviar', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ to, subject, bodyText })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao enviar e-mail.');
        document.getElementById('mail-compose-to').value = '';
        document.getElementById('mail-compose-subject').value = '';
        document.getElementById('mail-compose-body').value = '';
        alert('✅ E-mail enviado com sucesso (com assinatura oficial AMPLIX no rodapé)!');
        mostrarPainelEmail('inbox');
        carregarListaEmailsAmplix('sent');
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao enviar e-mail.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '📤 Enviar E-mail'; }
      }
    }

    async function acaoThreadEmailAmplix(threadId, action) {
      if (action === 'trash' && !confirm('Mover esta conversa para a Lixeira do Gmail?')) return;
      try {
        const res = await fetch('/api/email/acao', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ id: threadId, action })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha na ação.');
        if (action === 'trash') {
          emailThreadAberta = null;
          const reader = document.getElementById('mail-reader-pane');
          if (reader) reader.innerHTML = '<div style="padding:48px 20px;text-align:center;color:#94a3b8;">Selecione um e-mail na lista ao lado para ler e responder.</div>';
        }
        carregarListaEmailsAmplix(emailPastaAtual);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao executar ação.'));
      }
    }

    async function salvarConfigEmailAmplix(e) {
      if (e) e.preventDefault();
      const btn = document.getElementById('btn-salvar-cfg-email');
      const payload = {
        bridgeUrl: (document.getElementById('mail-cfg-url')?.value || '').trim(),
        bridgeSecret: (document.getElementById('mail-cfg-secret')?.value || '').trim(),
        aliasEmail: (document.getElementById('mail-cfg-alias')?.value || '').trim(),
        nomeRemetente: (document.getElementById('mail-cfg-nome')?.value || '').trim(),
        cargoAssinatura: (document.getElementById('mail-cfg-cargo')?.value || '').trim(),
        unidadeAssinatura: (document.getElementById('mail-cfg-unidade')?.value || '').trim(),
        telefoneAssinatura: (document.getElementById('mail-cfg-tel')?.value || '').trim(),
        siteAssinatura: (document.getElementById('mail-cfg-site')?.value || '').trim(),
        assinaturaAtiva: !!document.getElementById('mail-cfg-ass-ativa')?.checked
      };
      if (!payload.bridgeUrl) {
        alert('Cole a URL do conector Google Apps Script (termina em /exec).');
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }
      try {
        const res = await fetch('/api/email/config', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao salvar configuração.');
        const secInp = document.getElementById('mail-cfg-secret');
        if (secInp) secInp.value = '';
        alert('✅ Configuração de E-mail salva com sucesso para esta unidade!');
        await inicializarModuloEmailAmplix(true);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao salvar configuração.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar e Conectar Gmail'; }
      }
    }

    function copiarCodigoConectorGmailAmplix(btn) {
      if (!emailAppsScriptCache) {
        alert('Abra novamente a aba E-mail para carregar o código.');
        return;
      }
      navigator.clipboard.writeText(emailAppsScriptCache).then(() => {
        if (btn) {
          const orig = btn.textContent;
          btn.textContent = '✅ Código copiado! Cole em script.google.com';
          setTimeout(() => { btn.textContent = orig; }, 2600);
        }
      }).catch(() => {
        prompt('Copie o código abaixo:', emailAppsScriptCache);
      });
    }
