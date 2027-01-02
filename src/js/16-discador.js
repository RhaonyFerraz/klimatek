    /* ============================================================
       MÓDULO DISCADOR CORPORATIVO AMPLIX (R$ 0/mês)
       Celular direto / Windows Phone Link + Cronômetro + Registro no CRM
    ============================================================ */

    let discTimerInterval = null;
    let discSegundos = 0;
    let discClienteVinculadoId = '';
    let discClienteVinculadoNome = '';

    function formatarTelefoneDiscador(raw) {
      let d = String(raw || '').replace(/\D/g, '');
      if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
      d = d.slice(0, 11);
      if (d.length > 10) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
      if (d.length > 6) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
      if (d.length > 2) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
      return d;
    }

    function obterHistoricoLigacoes() {
      try { return JSON.parse(localStorage.getItem('klimatek_ligacoes_db') || '[]'); } catch (e) { return []; }
    }

    function salvarHistoricoLigacoes(lista) {
      const corta = Array.isArray(lista) ? lista.slice(0, 80) : [];
      localStorage.setItem('klimatek_ligacoes_db', JSON.stringify(corta));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_ligacoes_db', corta);
    }

    function abrirDiscadorAmplix(telefone = '', nomeCliente = '', clienteId = '') {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      fecharMenuPortalMobile();
      pararCronometroDiscador();
      discSegundos = 0;
      discClienteVinculadoId = clienteId || '';
      discClienteVinculadoNome = nomeCliente || '';

      const inpNum = document.getElementById('disc-numero');
      const inpBusca = document.getElementById('disc-crm-busca');
      const inpObs = document.getElementById('disc-obs');
      const badgeCli = document.getElementById('disc-cliente-pill');
      const crono = document.getElementById('disc-cronometro');
      if (inpNum) inpNum.value = telefone ? formatarTelefoneDiscador(telefone) : '';
      if (inpBusca) inpBusca.value = '';
      if (inpObs) inpObs.value = '';
      if (crono) crono.textContent = '00:00';
      if (badgeCli) {
        badgeCli.style.display = nomeCliente ? 'inline-flex' : 'none';
        badgeCli.textContent = nomeCliente ? `Cliente: ${nomeCliente}` : '';
      }
      renderizarSugestoesCrmDiscador('');
      renderizarHistoricoLigacoesDiscador();
      abrirModal('modal-discador-amplix');
    }

    function digitarTeclaDiscador(tecla) {
      const inp = document.getElementById('disc-numero');
      if (!inp) return;
      if (tecla === 'BACK') {
        const d = inp.value.replace(/\D/g, '').slice(0, -1);
        inp.value = formatarTelefoneDiscador(d);
        return;
      }
      const d = (inp.value.replace(/\D/g, '') + String(tecla)).slice(0, 11);
      inp.value = formatarTelefoneDiscador(d);
    }

    function renderizarSugestoesCrmDiscador(termo) {
      const box = document.getElementById('disc-crm-resultados');
      if (!box || typeof obterListaCRM !== 'function') return;
      const q = String(termo || '').trim().toLowerCase();
      const todos = obterListaCRM().filter(c => c && c.telefone);
      const filtrados = q
        ? todos.filter(c => String(c.nome || '').toLowerCase().includes(q) || String(c.telefone || '').includes(q)).slice(0, 5)
        : todos.slice(0, 4);
      if (!filtrados.length) {
        box.innerHTML = '';
        return;
      }
      box.innerHTML = filtrados.map(c => `
        <button type="button" class="disc-crm-chip" onclick="selecionarClienteDiscador('${escHtml(c.id)}','${escHtml(c.nome).replace(/'/g, "\\'")}','${escHtml(c.telefone)}')">
          <span><strong>${escHtml(c.nome)}</strong></span>
          <span style="color:#64748b;">${escHtml(c.telefone)}</span>
        </button>`).join('');
    }

    function selecionarClienteDiscador(id, nome, tel) {
      discClienteVinculadoId = id;
      discClienteVinculadoNome = nome;
      const inpNum = document.getElementById('disc-numero');
      const badgeCli = document.getElementById('disc-cliente-pill');
      if (inpNum) inpNum.value = formatarTelefoneDiscador(tel);
      if (badgeCli) {
        badgeCli.style.display = 'inline-flex';
        badgeCli.textContent = `Cliente: ${nome}`;
      }
    }

    function iniciarCronometroDiscador() {
      pararCronometroDiscador();
      discSegundos = 0;
      const crono = document.getElementById('disc-cronometro');
      const atualizar = () => {
        const m = String(Math.floor(discSegundos / 60)).padStart(2, '0');
        const s = String(discSegundos % 60).padStart(2, '0');
        if (crono) crono.textContent = `${m}:${s}`;
      };
      atualizar();
      discTimerInterval = setInterval(() => {
        discSegundos++;
        atualizar();
      }, 1000);
    }

    function pararCronometroDiscador() {
      if (discTimerInterval) { clearInterval(discTimerInterval); discTimerInterval = null; }
    }

    function dispararLigacaoDiscador() {
      const inpNum = document.getElementById('disc-numero');
      const raw = (inpNum?.value || '').replace(/\D/g, '');
      if (raw.length < 8) {
        alert('Digite ou selecione um número de telefone válido com DDD.');
        inpNum?.focus();
        return;
      }
      const numFinal = raw.startsWith('55') ? raw : (raw.length >= 10 ? '55' + raw : raw);
      iniciarCronometroDiscador();
      // Aciona o discador nativo (no celular liga pelo chip; no Windows abre Phone Link / Vincular ao Celular)
      const a = document.createElement('a');
      a.href = `tel:+${numFinal}`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 200);
    }

    function registrarLigacaoNoCRM() {
      const numFmt = (document.getElementById('disc-numero')?.value || '').trim();
      const dig = numFmt.replace(/\D/g, '');
      if (dig.length < 8) {
        alert('Informe o número discado antes de salvar o registro.');
        return;
      }
      pararCronometroDiscador();
      const resultado = document.getElementById('disc-resultado')?.value || 'Atendeu';
      const obs = (document.getElementById('disc-obs')?.value || '').trim();
      const durStr = document.getElementById('disc-cronometro')?.textContent || '00:00';
      const dataHora = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

      // Tenta vincular ao cliente no CRM se ainda não estiver vinculado
      let cliId = discClienteVinculadoId;
      let cliNome = discClienteVinculadoNome;
      if (typeof obterListaCRM === 'function') {
        const crm = obterListaCRM();
        let alvo = cliId ? crm.find(c => c.id === cliId) : crm.find(c => String(c.telefone || '').replace(/\D/g, '').endsWith(dig.slice(-8)));
        if (alvo) {
          cliId = alvo.id;
          cliNome = alvo.nome;
          const nota = `[Ligação ${dataHora} • ${durStr} • ${resultado}]${obs ? ' ' + obs : ''}`;
          alvo.obs = alvo.obs ? `${alvo.obs}\n${nota}` : nota;
          salvarListaCRM(crm);
          if (typeof renderizarCRM === 'function' && document.getElementById('tab-content-crm')?.classList.contains('active')) {
            renderizarCRM();
          }
        }
      }

      const hist = obterHistoricoLigacoes();
      hist.unshift({
        id: 'CALL-' + Date.now(),
        numero: numFmt,
        clienteId: cliId || '',
        clienteNome: cliNome || 'Contato avulso',
        resultado,
        obs,
        duracao: durStr,
        dataHora,
        operador: tecnicoLogado?.nome || 'Gerência'
      });
      salvarHistoricoLigacoes(hist);

      document.getElementById('disc-obs').value = '';
      document.getElementById('disc-cronometro').textContent = '00:00';
      discSegundos = 0;
      renderizarHistoricoLigacoesDiscador();
      alert(cliNome ? `✅ Ligação registrada no histórico e na ficha de ${cliNome} no CRM!` : '✅ Ligação registrada no histórico da unidade!');
    }

    function renderizarHistoricoLigacoesDiscador() {
      const box = document.getElementById('disc-historico-lista');
      if (!box) return;
      const hist = obterHistoricoLigacoes().slice(0, 8);
      if (!hist.length) {
        box.innerHTML = '<div style="font-size:0.76rem;color:#94a3b8;text-align:center;padding:12px;">Nenhuma ligação registrada ainda nesta unidade.</div>';
        return;
      }
      box.innerHTML = hist.map(h => `
        <div class="disc-hist-row">
          <div style="min-width:0;flex:1;">
            <div style="font-size:0.8rem;font-weight:700;color:#0b1324;">${escHtml(h.clienteNome)} <span style="font-weight:600;color:#64748b;">• ${escHtml(h.numero)}</span></div>
            <div style="font-size:0.71rem;color:#475569;">${escHtml(h.dataHora)} • ${escHtml(h.duracao)} • <strong>${escHtml(h.resultado)}</strong>${h.obs ? ' — ' + escHtml(h.obs) : ''}</div>
          </div>
          <button type="button" class="crm-action-btn" style="padding:4px 9px;font-size:0.72rem;" onclick="selecionarClienteDiscador('${escHtml(h.clienteId)}','${escHtml(h.clienteNome).replace(/'/g, "\\'")}','${escHtml(h.numero)}');dispararLigacaoDiscador();">
            Rediscar
          </button>
        </div>`).join('');
    }
