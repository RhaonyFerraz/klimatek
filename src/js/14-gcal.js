    /* ============================================================
       INTEGRAÇÃO GOOGLE AGENDA (GOOGLE CALENDAR) NA ABA AGENDA
    ============================================================ */

    let gcalConfigCache = null;
    let gcalAppsScriptCache = '';

    async function inicializarGoogleAgendaNaAba(forcar = false) {
      const box = document.getElementById('gcal-agenda-wrap');
      if (!box) return;
      if (!tecnicoLogado) {
        box.style.display = 'none';
        return;
      }
      box.style.display = 'block';
      const tituloEl = box.querySelector('strong');
      if (tituloEl) {
        tituloEl.textContent = tecnicoLogado.cargo === 'gerente'
          ? 'Google Agenda da Unidade'
          : `Google Agenda — ${tecnicoLogado.nome || 'Técnico'}`;
      }
      try {
        const res = await fetch('/api/gcal/config', { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          gcalConfigCache = data.config || {};
          gcalAppsScriptCache = data.appsScriptCode || '';
          const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
          setV('gcal-cfg-url', gcalConfigCache.bridgeUrl);
          setV('gcal-cfg-calid', gcalConfigCache.calendarId || 'primary');
          const st = document.getElementById('gcal-status-pill');
          const conectado = Boolean(gcalConfigCache.bridgeUrl && gcalConfigCache.hasSecret);
          if (st) {
            st.innerHTML = conectado
              ? '<span class="corp-dot online"></span>Conectado'
              : '<span class="corp-dot"></span>Não conectado';
            st.style.background = conectado ? '#f0fdf4' : '#f1f5f9';
            st.style.color = conectado ? '#15803d' : '#475569';
          }
          if (conectado && (forcar || !document.getElementById('gcal-eventos-lista')?.dataset?.loaded)) {
            await carregarEventosGoogleAgenda();
          }
        }
      } catch (e) {}
    }

    function alternarPainelConfigGCal() {
      const el = document.getElementById('gcal-config-panel');
      if (!el) return;
      el.style.display = el.style.display === 'none' ? 'block' : 'none';
    }

    function alternarPainelNovoEventoGCal() {
      const el = document.getElementById('gcal-novo-evento-panel');
      if (!el) return;
      const abrir = el.style.display === 'none';
      el.style.display = abrir ? 'block' : 'none';
      if (abrir) {
        const dt = document.getElementById('gcal-ev-data');
        if (dt && !dt.value) dt.value = obterHojeISO();
      }
    }

    async function carregarEventosGoogleAgenda() {
      const listEl = document.getElementById('gcal-eventos-lista');
      if (!listEl) return;
      listEl.innerHTML = '<div style="padding:14px;color:#64748b;font-size:0.8rem;">⏳ Buscando próximos compromissos no Google Agenda...</div>';
      try {
        const res = await fetch('/api/gcal/listar?dias=14', { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (data.notConfigured) {
          listEl.innerHTML = '<div style="padding:12px;color:#64748b;font-size:0.8rem;">Clique em <strong>⚙️ Conectar Google Agenda</strong> acima para ver e sincronizar seus compromissos em tempo real.</div>';
          return;
        }
        if (!res.ok || !data.ok) {
          listEl.innerHTML = `<div style="padding:12px;color:#b91c1c;font-size:0.8rem;font-weight:700;">⚠️ ${escHtml(data.error || 'Erro ao carregar eventos.')}</div>`;
          return;
        }
        listEl.dataset.loaded = '1';
        const items = Array.isArray(data.items) ? data.items : [];
        if (!items.length) {
          listEl.innerHTML = '<div style="padding:14px;color:#64748b;font-size:0.8rem;">📅 Nenhum compromisso encontrado nos próximos 14 dias no Google Agenda.</div>';
          return;
        }
        listEl.innerHTML = `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;">
            ${items.map(ev => {
              const ini = new Date(ev.start);
              const dtStr = ev.allDay
                ? ini.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' (Dia inteiro)'
                : ini.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
              return `
                <div style="background:#ffffff;border:1px solid #e2e8f0;border-left:3px solid #0284c7;border-radius:10px;padding:9px 11px;">
                  <div style="font-size:0.7rem;font-weight:800;color:#0284c7;">📅 ${escHtml(dtStr)}</div>
                  <div style="font-size:0.82rem;font-weight:800;color:#0b1324;margin-top:2px;">${escHtml(ev.title)}</div>
                  ${ev.location ? `<div style="font-size:0.72rem;color:#64748b;margin-top:2px;">📍 ${escHtml(ev.location)}</div>` : ''}
                </div>`;
            }).join('')}
          </div>`;
      } catch (err) {
        listEl.innerHTML = '<div style="padding:12px;color:#b91c1c;font-size:0.8rem;">⚠️ Erro de rede ao consultar Google Agenda.</div>';
      }
    }

    async function sincronizarOSComGoogleAgenda(btn) {
      if (!gcalConfigCache?.bridgeUrl || !gcalConfigCache?.hasSecret) {
        alternarPainelConfigGCal();
        alert('Conecte primeiro o Google Agenda da unidade clicando em "⚙️ Conectar Google Agenda".');
        return;
      }
      const isGer = tecnicoLogado && tecnicoLogado.cargo === 'gerente';
      const osLista = (typeof obterListaOS === 'function' ? obterListaOS() : [])
        .filter(o => o && !o.arquivada && o.status !== 'finalizado' && o.dataAgendada && (isGer || o.tecnicoId === tecnicoLogado?.usuario));
      if (!osLista.length) {
        alert(isGer
          ? 'Não há O.S. abertas ou em andamento com data agendada para sincronizar.'
          : 'Você não tem O.S. agendadas em aberto ou em andamento para sincronizar agora.');
        return;
      }
      const eventos = osLista.map(o => {
        const hr = (o.horaAgendada && /^\d{2}:\d{2}/.test(o.horaAgendada)) ? o.horaAgendada.slice(0, 5) : '09:00';
        const startDate = new Date(`${o.dataAgendada}T${hr}:00-03:00`);
        const endDate = new Date(startDate.getTime() + 2 * 3600000);
        return {
          osId: o.id,
          title: `❄️ ${o.id} — ${o.cliente || 'Cliente'} (${o.tipoServ || 'HVAC'})`,
          start: startDate.toISOString(),
          end: endDate.toISOString(),
          location: o.endereco || '',
          description: `Cliente: ${o.cliente || ''}${isGer && o.telefone ? `\nTelefone: ${o.telefone}` : ''}\nServiço: ${o.tipoServ || ''}\nTécnico: ${o.tecnicoNome || 'A definir'}\nDescrição: ${o.desc || ''}`
        };
      });

      const origTxt = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Sincronizando...'; }
      try {
        const res = await fetch('/api/gcal/sincronizar-os', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ eventos })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao sincronizar O.S.');
        alert(`✅ Google Agenda sincronizado!\n• Novos eventos criados: ${data.criados || 0}\n• Eventos atualizados: ${data.atualizados || 0}`);
        await carregarEventosGoogleAgenda();
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao sincronizar com Google Agenda.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = origTxt || '🔄 Sincronizar O.S. no Google Agenda'; }
      }
    }

    async function criarEventoGoogleAgendaAmplix(e) {
      if (e) e.preventDefault();
      const title = (document.getElementById('gcal-ev-titulo')?.value || '').trim();
      const dataStr = document.getElementById('gcal-ev-data')?.value || '';
      const horaStr = document.getElementById('gcal-ev-hora')?.value || '09:00';
      const local = (document.getElementById('gcal-ev-local')?.value || '').trim();
      const desc = (document.getElementById('gcal-ev-desc')?.value || '').trim();
      if (!title || !dataStr) { alert('Informe título e data.'); return; }

      const ini = new Date(`${dataStr}T${horaStr}:00-03:00`);
      const fim = new Date(ini.getTime() + 60 * 60000);

      // Se ainda não tiver conector Apps Script, abre direto o link oficial do Google Calendar já preenchido!
      if (!gcalConfigCache?.bridgeUrl || !gcalConfigCache?.hasSecret) {
        const fmtG = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
        const urlCal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${fmtG(ini)}/${fmtG(fim)}&location=${encodeURIComponent(local)}&details=${encodeURIComponent(desc)}`;
        window.open(urlCal, '_blank', 'noopener');
        return;
      }

      const btn = document.getElementById('btn-gcal-criar-ev');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }
      try {
        const res = await fetch('/api/gcal/evento', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ title, start: ini.toISOString(), end: fim.toISOString(), location: local, description: desc })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao criar evento.');
        document.getElementById('gcal-ev-titulo').value = '';
        document.getElementById('gcal-ev-local').value = '';
        document.getElementById('gcal-ev-desc').value = '';
        alternarPainelNovoEventoGCal();
        alert('✅ Compromisso criado no Google Agenda com sucesso!');
        await carregarEventosGoogleAgenda();
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao criar evento.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar no Google Agenda'; }
      }
    }

    async function salvarConfigGCalAmplix(e) {
      if (e) e.preventDefault();
      const btn = document.getElementById('btn-gcal-salvar-cfg');
      const bridgeUrl = (document.getElementById('gcal-cfg-url')?.value || '').trim();
      const bridgeSecret = (document.getElementById('gcal-cfg-secret')?.value || '').trim();
      const calendarId = (document.getElementById('gcal-cfg-calid')?.value || 'primary').trim();
      if (!bridgeUrl) { alert('Cole a URL do conector Apps Script (termina em /exec).'); return; }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }
      try {
        const res = await fetch('/api/gcal/config', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ bridgeUrl, bridgeSecret, calendarId })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao salvar.');
        const sec = document.getElementById('gcal-cfg-secret');
        if (sec) sec.value = '';
        document.getElementById('gcal-config-panel').style.display = 'none';
        alert('✅ Google Agenda conectado com sucesso!');
        await inicializarGoogleAgendaNaAba(true);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao salvar configuração.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar e Conectar Google Agenda'; }
      }
    }

    function copiarCodigoConectorGCalAmplix(btn) {
      if (!gcalAppsScriptCache) {
        alert('Reabra a aba Agenda para carregar o código.');
        return;
      }
      navigator.clipboard.writeText(gcalAppsScriptCache).then(() => {
        if (btn) {
          const orig = btn.textContent;
          btn.textContent = '✅ Código copiado! Cole em script.google.com';
          setTimeout(() => { btn.textContent = orig; }, 2600);
        }
      }).catch(() => {
        prompt('Copie o código abaixo:', gcalAppsScriptCache);
      });
    }
