    /* ============================================================
       MÓDULO WHATSAPP AMPLIX — EVOLUTION API v2 (1 QR POR UNIDADE)
    ============================================================ */

    let wppConfigCache = null;
    let wppChatAtivo = null;
    let wppQrTimer = null;

    function pararTimerQrWpp() {
      if (wppQrTimer) { clearInterval(wppQrTimer); wppQrTimer = null; }
    }

    async function inicializarModuloWhatsAppEvo(forcar = false) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      pararTimerQrWpp();
      popularClientesNoComposeWpp();
      try {
        const res = await fetch('/api/wpp/config', { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          wppConfigCache = data;
          const btnSrv = document.getElementById('wpp-btn-config-srv');
          if (btnSrv) btnSrv.style.display = data.isMatriz ? 'inline-flex' : 'none';
          const instLbl = document.getElementById('wpp-instance-lbl');
          if (instLbl) instLbl.textContent = `Instância da unidade: ${data.instanceName}`;
          const srvInp = document.getElementById('wpp-cfg-url');
          if (srvInp && data.serverUrl) srvInp.value = data.serverUrl;

          if (!data.serverConfigured) {
            mostrarPainelWpp(data.isMatriz ? 'config' : 'qr');
            if (!data.isMatriz) {
              const qrBox = document.getElementById('wpp-qr-stage');
              if (qrBox) qrBox.innerHTML = '<div style="padding:28px;text-align:center;color:#64748b;">⏳ A Central AMPLIX ainda está ativando o servidor WhatsApp na VPS. Assim que ativar, basta escanear o QR Code aqui!</div>';
            }
            return;
          }

          await verificarStatusWppEvo(forcar);
        }
      } catch (e) {}
    }

    function mostrarPainelWpp(modo) {
      if (modo !== 'qr') pararTimerQrWpp();
      const pChat = document.getElementById('wpp-view-chat');
      const pQr = document.getElementById('wpp-view-qr');
      const pNovo = document.getElementById('wpp-view-novo');
      const pCfg = document.getElementById('wpp-view-config');
      if (pChat) pChat.style.display = modo === 'chat' ? 'grid' : 'none';
      if (pQr) pQr.style.display = modo === 'qr' ? 'block' : 'none';
      if (pNovo) pNovo.style.display = modo === 'novo' ? 'block' : 'none';
      if (pCfg) pCfg.style.display = modo === 'config' ? 'block' : 'none';
      if (modo === 'novo') popularClientesNoComposeWpp();
    }

    async function verificarStatusWppEvo(carregarChats = true) {
      const pill = document.getElementById('wpp-status-pill');
      const badge = document.getElementById('badge-wpp-status');
      try {
        const res = await fetch('/api/wpp/status', { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        const aberto = data.ok && data.state === 'open';
        if (pill) {
          pill.innerHTML = aberto
            ? '<span class="corp-dot online"></span>WhatsApp Conectado'
            : '<span class="corp-dot warn"></span>Aguardando QR Code';
          pill.style.background = aberto ? '#f0fdf4' : '#fffbeb';
          pill.style.color = aberto ? '#15803d' : '#92400e';
          pill.style.borderColor = aberto ? '#bbf7d0' : '#fde68a';
        }
        if (badge) {
          badge.textContent = aberto ? 'ON' : 'QR';
        }
        if (aberto) {
          pararTimerQrWpp();
          mostrarPainelWpp('chat');
          if (carregarChats) await carregarConversasWppEvo();
        } else {
          mostrarPainelWpp('qr');
        }
      } catch (e) {}
    }

    async function gerarQrCodeWppEvo() {
      const stage = document.getElementById('wpp-qr-stage');
      if (stage) stage.innerHTML = '<div style="padding:30px;text-align:center;color:#0369a1;font-weight:700;">⏳ Gerando QR Code exclusivo desta unidade na Evolution API...</div>';
      try {
        const res = await fetch('/api/wpp/conectar', { method: 'POST', headers: obterHeadersNuvem(true), body: '{}' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          if (stage) stage.innerHTML = `<div style="padding:20px;color:#b91c1c;font-weight:700;">⚠️ ${escHtml(data.error || 'Erro ao gerar QR Code.')}</div>`;
          return;
        }
        if (data.state === 'open' && !data.qrcode) {
          await verificarStatusWppEvo(true);
          return;
        }
        const imgSrc = String(data.qrcode || '').startsWith('data:') ? data.qrcode : `data:image/png;base64,${data.qrcode}`;
        if (stage) {
          stage.innerHTML = `
            <div style="text-align:center;padding:12px;">
              <img src="${imgSrc}" alt="QR Code WhatsApp AMPLIX" style="width:260px;height:260px;border-radius:14px;border:6px solid #0b1324;background:#fff;box-shadow:0 10px 28px rgba(15,23,42,0.16);" />
              <div style="margin-top:10px;font-size:0.82rem;color:#334155;">
                Abra o <strong>WhatsApp</strong> no celular da unidade → <strong>Aparelhos conectados → Conectar aparelho</strong> e aponte para o QR Code acima.
              </div>
              <div style="font-size:0.74rem;color:#0284c7;font-weight:700;margin-top:4px;">🔄 Verificando conexão automaticamente...</div>
            </div>`;
        }
        pararTimerQrWpp();
        wppQrTimer = setInterval(async () => {
          const rSt = await fetch('/api/wpp/status', { headers: obterHeadersNuvem(false) }).then(r => r.json()).catch(() => ({}));
          if (rSt.ok && rSt.state === 'open') {
            pararTimerQrWpp();
            await verificarStatusWppEvo(true);
          }
        }, 4000);
      } catch (err) {
        if (stage) stage.innerHTML = '<div style="padding:20px;color:#b91c1c;">⚠️ Erro de rede ao conectar na Evolution API.</div>';
      }
    }

    async function desconectarWppEvo() {
      if (!confirm('Desconectar o WhatsApp desta unidade?')) return;
      await fetch('/api/wpp/desconectar', { method: 'POST', headers: obterHeadersNuvem(true), body: '{}' }).catch(() => {});
      await verificarStatusWppEvo(false);
    }

    async function carregarConversasWppEvo() {
      const listEl = document.getElementById('wpp-chats-list');
      if (!listEl) return;
      listEl.innerHTML = '<div style="padding:24px;text-align:center;color:#64748b;font-size:0.82rem;">⏳ Carregando conversas...</div>';
      try {
        const res = await fetch('/api/wpp/conversas', { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          listEl.innerHTML = `<div style="padding:18px;color:#b91c1c;font-size:0.8rem;">⚠️ ${escHtml(data.error || 'Erro ao buscar conversas.')}</div>`;
          return;
        }
        const chats = Array.isArray(data.chats) ? data.chats : [];
        if (!chats.length) {
          listEl.innerHTML = '<div style="padding:28px 14px;text-align:center;color:#94a3b8;font-size:0.82rem;">💬 Nenhuma conversa carregada ainda. Clique em <strong>✉️ Nova Mensagem</strong> para iniciar!</div>';
          return;
        }
        listEl.innerHTML = chats.map(c => `
          <div class="mail-item ${wppChatAtivo && wppChatAtivo.jid === c.jid ? 'active' : ''}" onclick="abrirChatWppEvo('${escHtml(c.jid)}', '${escHtml(c.name).replace(/'/g, "\\'")}', '${escHtml(c.number)}', this)">
            <div class="mail-item-top">
              <span class="mail-item-from">👤 ${escHtml(c.name)}</span>
              ${c.unreadCount > 0 ? `<span class="tab-badge-count" style="background:#16a34a;color:#fff;">${c.unreadCount}</span>` : ''}
            </div>
            <div class="mail-item-snip">+${escHtml(c.number)}</div>
          </div>`).join('');
      } catch (e) {
        listEl.innerHTML = '<div style="padding:18px;color:#b91c1c;font-size:0.8rem;">⚠️ Erro de rede ao carregar conversas.</div>';
      }
    }

    async function abrirChatWppEvo(jid, nome, numero, el) {
      wppChatAtivo = { jid, nome, numero };
      document.querySelectorAll('#wpp-chats-list .mail-item').forEach(x => x.classList.remove('active'));
      if (el) el.classList.add('active');
      const pane = document.getElementById('wpp-messages-pane');
      if (!pane) return;
      pane.innerHTML = '<div style="padding:36px;text-align:center;color:#64748b;">⏳ Carregando mensagens...</div>';
      try {
        const res = await fetch(`/api/wpp/mensagens?jid=${encodeURIComponent(jid)}`, { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          pane.innerHTML = `<div style="padding:20px;color:#b91c1c;">⚠️ ${escHtml(data.error || 'Erro ao carregar mensagens.')}</div>`;
          return;
        }
        const msgs = Array.isArray(data.messages) ? data.messages : [];
        const bubbles = msgs.length
          ? msgs.map(m => `
              <div class="wpp-bubble ${m.fromMe ? 'me' : 'them'}">
                <div>${escHtml(m.text).replace(/\r?\n/g, '<br>')}</div>
                ${m.ts ? `<div class="wpp-bubble-ts">${new Date(m.ts * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>` : ''}
              </div>`).join('')
          : '<div style="padding:24px;text-align:center;color:#94a3b8;font-size:0.82rem;">Sem mensagens de texto recentes nesta conversa.</div>';

        pane.innerHTML = `
          <div class="mail-reader-head" style="margin-bottom:10px;">
            <div>
              <h3 style="margin:0;">💬 ${escHtml(nome)}</h3>
              <span style="font-size:0.74rem;color:#64748b;">+${escHtml(numero)}</span>
            </div>
            <button type="button" class="crm-action-btn" onclick="abrirChatWppEvo('${escHtml(jid)}','${escHtml(nome).replace(/'/g, "\\'")}','${escHtml(numero)}')">🔄 Atualizar</button>
          </div>
          <div id="wpp-bubbles-scroll" class="wpp-bubbles-box">${bubbles}</div>
          <form onsubmit="enviarMensagemChatAtivoWpp(event)" style="display:flex;gap:8px;margin-top:10px;">
            <input type="text" id="wpp-chat-input" class="mail-inp" placeholder="Digite uma mensagem e aperte Enter..." required />
            <button type="submit" id="btn-wpp-chat-send" class="btn-emitir" style="padding:9px 16px;background:linear-gradient(135deg,#16a34a,#15803d);white-space:nowrap;">📤 Enviar</button>
          </form>`;
        const sc = document.getElementById('wpp-bubbles-scroll');
        if (sc) sc.scrollTop = sc.scrollHeight;
      } catch (e) {
        pane.innerHTML = '<div style="padding:20px;color:#b91c1c;">⚠️ Erro de rede ao abrir conversa.</div>';
      }
    }

    async function enviarMensagemChatAtivoWpp(e) {
      if (e) e.preventDefault();
      if (!wppChatAtivo) return;
      const inp = document.getElementById('wpp-chat-input');
      const btn = document.getElementById('btn-wpp-chat-send');
      const text = (inp?.value || '').trim();
      if (!text) return;
      if (btn) { btn.disabled = true; btn.textContent = '⏳'; }
      try {
        const res = await fetch('/api/wpp/enviar', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ number: wppChatAtivo.number, text })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao enviar.');
        if (inp) inp.value = '';
        await abrirChatWppEvo(wppChatAtivo.jid, wppChatAtivo.nome, wppChatAtivo.numero);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao enviar mensagem no WhatsApp.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '📤 Enviar'; }
      }
    }

    function popularClientesNoComposeWpp() {
      const sel = document.getElementById('wpp-novo-crm-pick');
      if (!sel || typeof obterListaCRM !== 'function') return;
      const comTel = obterListaCRM().filter(c => c && c.telefone);
      sel.innerHTML = '<option value="">👥 Escolher cliente do CRM...</option>' +
        comTel.map(c => `<option value="${escHtml(c.telefone)}">${escHtml(c.nome)} — ${escHtml(c.telefone)}</option>`).join('');
    }

    async function enviarNovaMensagemWppEvo(e) {
      if (e) e.preventDefault();
      const number = (document.getElementById('wpp-novo-num')?.value || '').trim();
      const text = (document.getElementById('wpp-novo-msg')?.value || '').trim();
      const btn = document.getElementById('btn-wpp-novo-send');
      if (!number || !text) { alert('Preencha o número e a mensagem.'); return; }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Enviando...'; }
      try {
        const res = await fetch('/api/wpp/enviar', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ number, text })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao enviar.');
        document.getElementById('wpp-novo-msg').value = '';
        alert('✅ Mensagem enviada direto pelo WhatsApp da unidade!');
        mostrarPainelWpp('chat');
        await carregarConversasWppEvo();
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao enviar mensagem.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '📤 Enviar Agora no WhatsApp'; }
      }
    }

    async function salvarConfigServidorEvo(e) {
      if (e) e.preventDefault();
      const btn = document.getElementById('btn-wpp-salvar-srv');
      const serverUrl = (document.getElementById('wpp-cfg-url')?.value || '').trim();
      const apiKey = (document.getElementById('wpp-cfg-key')?.value || '').trim();
      if (!serverUrl) { alert('Informe a URL da Evolution API na VPS.'); return; }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }
      try {
        const res = await fetch('/api/wpp/config', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ serverUrl, apiKey })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao salvar.');
        document.getElementById('wpp-cfg-key').value = '';
        alert('✅ Servidor Evolution API configurado para toda a rede AMPLIX! Agora clique em "Gerar QR Code" para conectar o WhatsApp.');
        await inicializarModuloWhatsAppEvo(true);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao salvar servidor.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar Servidor Evolution API'; }
      }
    }

    function copiarComandoDockerEvo(btn) {
      const cmd = `mkdir -p ~/evolution-api && cd ~/evolution-api && cat <<'EOF' > docker-compose.yml
version: '3.8'
services:
  evolution-api:
    image: atendai/evolution-api:v2.1.1
    container_name: amplix_evolution
    restart: always
    ports:
      - "8085:8080"
    environment:
      - SERVER_URL=https://wpp.grupoamplix.com.br
      - AUTHENTICATION_API_KEY=AMPLIX_EVO_2027_SEGREDO
      - DATABASE_ENABLED=false
      - CACHE_LOCAL_ENABLED=true
    volumes:
      - evolution_instances:/evolution/instances
volumes:
  evolution_instances:
EOF
docker compose up -d`;
      navigator.clipboard.writeText(cmd).then(() => {
        if (btn) {
          const orig = btn.textContent;
          btn.textContent = '✅ Comando copiado! Cole no terminal SSH da VPS Hostinger';
          setTimeout(() => { btn.textContent = orig; }, 3000);
        }
      });
    }
