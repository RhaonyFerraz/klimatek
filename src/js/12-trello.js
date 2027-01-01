    /* ============================================================
       MÓDULO TRELLO INTEGRADO — API OFICIAL GRATUITA POR UNIDADE
    ============================================================ */

    let trelloBoardsCache = [];
    let trelloQuadroCache = null;
    let trelloCardArrastadoId = '';

    const TRELLO_LABEL_CORES = {
      green: '#16a34a', yellow: '#eab308', orange: '#f97316', red: '#dc2626',
      purple: '#9333ea', blue: '#0284c7', sky: '#0ea5e9', lime: '#65a30d',
      pink: '#ec4899', black: '#1e293b'
    };

    async function inicializarModuloTrelloAmplix(forcar = false) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      try {
        const res = await fetch('/api/trello/config', { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && data.config) {
          if (!data.config.hasCredentials) {
            mostrarPainelTrello('config');
            return;
          }
        }
      } catch (e) {}

      if (forcar || !trelloQuadroCache) {
        mostrarPainelTrello('board');
        await carregarBoardsEQuadroTrello();
      }
    }

    function mostrarPainelTrello(modo) {
      const pBoard = document.getElementById('trello-view-board');
      const pCfg = document.getElementById('trello-view-config');
      if (pBoard) pBoard.style.display = modo === 'board' ? 'block' : 'none';
      if (pCfg) pCfg.style.display = modo === 'config' ? 'block' : 'none';
    }

    async function carregarBoardsEQuadroTrello(boardIdForcado = '') {
      const sel = document.getElementById('trello-board-select');
      const wrap = document.getElementById('trello-columns-wrap');
      if (wrap) wrap.innerHTML = '<div style="padding:36px 16px;text-align:center;color:#64748b;">⏳ Sincronizando quadro ao vivo com o Trello...</div>';
      try {
        const resB = await fetch('/api/trello/boards', { headers: obterHeadersNuvem(false) });
        const dataB = await resB.json().catch(() => ({}));
        if (dataB.notConfigured) {
          mostrarPainelTrello('config');
          return;
        }
        if (!resB.ok || !dataB.ok) {
          if (wrap) wrap.innerHTML = `<div style="padding:20px;color:#b91c1c;font-weight:700;">⚠️ ${escHtml(dataB.error || 'Erro ao carregar quadros do Trello.')}</div>`;
          return;
        }
        trelloBoardsCache = Array.isArray(dataB.boards) ? dataB.boards : [];
        const alvoId = boardIdForcado || dataB.selectedBoardId || (trelloBoardsCache[0]?.id || '');
        if (sel) {
          sel.innerHTML = trelloBoardsCache.length
            ? trelloBoardsCache.map(b => `<option value="${escHtml(b.id)}" ${b.id === alvoId ? 'selected' : ''}>📋 ${escHtml(b.name)}</option>`).join('')
            : '<option value="">Nenhum quadro aberto no Trello</option>';
        }
        if (!alvoId) {
          if (wrap) wrap.innerHTML = '<div style="padding:32px;text-align:center;color:#64748b;">Crie pelo menos 1 quadro no seu Trello e clique em 🔄 Atualizar.</div>';
          return;
        }
        await carregarQuadroTrelloPorId(alvoId);
      } catch (err) {
        if (wrap) wrap.innerHTML = '<div style="padding:20px;color:#b91c1c;">⚠️ Erro de rede ao conectar ao Trello.</div>';
      }
    }

    async function carregarQuadroTrelloPorId(boardId) {
      const wrap = document.getElementById('trello-columns-wrap');
      const linkExt = document.getElementById('trello-open-external');
      if (wrap) wrap.innerHTML = '<div style="padding:36px 16px;text-align:center;color:#64748b;">⏳ Carregando listas e cartões...</div>';
      try {
        const res = await fetch(`/api/trello/quadro?boardId=${encodeURIComponent(boardId)}`, {
          headers: obterHeadersNuvem(false)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          if (wrap) wrap.innerHTML = `<div style="padding:20px;color:#b91c1c;font-weight:700;">⚠️ ${escHtml(data.error || 'Erro ao carregar quadro.')}</div>`;
          return;
        }
        trelloQuadroCache = data;
        if (linkExt && data.board?.url) {
          linkExt.href = data.board.url;
          linkExt.style.display = 'inline-flex';
        }
        renderizarQuadroTrello();
      } catch (err) {
        if (wrap) wrap.innerHTML = '<div style="padding:20px;color:#b91c1c;">⚠️ Erro ao carregar quadro do Trello.</div>';
      }
    }

    function renderizarQuadroTrello() {
      const wrap = document.getElementById('trello-columns-wrap');
      if (!wrap || !trelloQuadroCache) return;
      const lists = Array.isArray(trelloQuadroCache.lists) ? trelloQuadroCache.lists : [];
      const cards = Array.isArray(trelloQuadroCache.cards) ? trelloQuadroCache.cards : [];
      const templates = cards.filter(c => c && c.isTemplate);

      if (!lists.length) {
        wrap.innerHTML = `
          <div style="width:100%;background:#fff;border:1px dashed #cbd5e1;border-radius:14px;padding:34px 20px;text-align:center;">
            <div style="font-size:1.8rem;margin-bottom:6px;">📋</div>
            <strong style="color:#0b1324;display:block;margin-bottom:6px;">Este quadro ainda não tem colunas!</strong>
            <p style="font-size:0.82rem;color:#64748b;margin-bottom:14px;">Clique abaixo para criar automaticamente as colunas padrão estilo Trello:</p>
            <button type="button" class="btn-emitir" onclick="criarColunasPadraoTrello()">✨ Criar "Para Fazer • Fazendo • Feito"</button>
          </div>`;
        return;
      }

      wrap.innerHTML = lists.map((list, lIdx) => {
        const cardsDaLista = cards.filter(c => c && c.idList === list.id);
        const prevListId = lIdx > 0 ? lists[lIdx - 1].id : '';
        const nextListId = lIdx < lists.length - 1 ? lists[lIdx + 1].id : '';

        const cardsHtml = cardsDaLista.map(card => {
          const labelsHtml = Array.isArray(card.labels) && card.labels.length
            ? `<div class="tr-labels">${card.labels.map(lb => {
                const bg = TRELLO_LABEL_CORES[lb.color] || '#0284c7';
                return `<span class="tr-label" style="background:${bg};">${escHtml(lb.name || '')}</span>`;
              }).join('')}</div>`
            : '';
          let dueHtml = '';
          if (card.due) {
            const dt = new Date(card.due);
            const atrasado = !card.dueComplete && dt.getTime() < Date.now();
            const dtFmt = dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
            const cls = card.dueComplete ? 'done' : (atrasado ? 'late' : '');
            dueHtml = `<span class="tr-meta-chip ${cls}">⏰ ${dtFmt}</span>`;
          }
          const chkTotal = Number(card.badges?.checkItems || 0);
          const chkDone = Number(card.badges?.checkItemsChecked || 0);
          const chkHtml = chkTotal > 0 ? `<span class="tr-meta-chip ${chkDone === chkTotal ? 'done' : ''}">☑️ ${chkDone}/${chkTotal}</span>` : '';
          const tplBadge = card.isTemplate ? `<span class="tr-meta-chip" style="background:#ede9fe;color:#6d28d9;">📑 Template</span>` : '';

          return `
            <div class="tr-card" draggable="true" ondragstart="trelloCardArrastadoId='${escHtml(card.id)}'" ondragend="trelloCardArrastadoId=''">
              ${labelsHtml}
              <div class="tr-card-title">${escHtml(card.name)}</div>
              ${card.desc ? `<div class="tr-card-desc">${escHtml(String(card.desc).slice(0, 110))}${card.desc.length > 110 ? '…' : ''}</div>` : ''}
              <div class="tr-card-meta">${tplBadge}${dueHtml}${chkHtml}</div>
              <div class="tr-card-actions">
                <div style="display:flex;gap:4px;">
                  ${prevListId ? `<button type="button" class="tr-mini-btn" title="Mover para coluna anterior" onclick="moverCartaoTrello('${escHtml(card.id)}','${escHtml(prevListId)}')">←</button>` : ''}
                  ${nextListId ? `<button type="button" class="tr-mini-btn" title="Mover para próxima coluna" onclick="moverCartaoTrello('${escHtml(card.id)}','${escHtml(nextListId)}')">→</button>` : ''}
                </div>
                <div style="display:flex;gap:4px;">
                  ${card.shortUrl ? `<a class="tr-mini-btn" href="${escHtml(card.shortUrl)}" target="_blank" rel="noopener" title="Abrir este cartão no Trello">↗️</a>` : ''}
                  <button type="button" class="tr-mini-btn del" title="Arquivar cartão no Trello" onclick="arquivarCartaoTrello('${escHtml(card.id)}')">📦</button>
                </div>
              </div>
            </div>`;
        }).join('');

        const tplSelectHtml = templates.length
          ? `<select id="tr-tpl-${escHtml(list.id)}" class="tr-add-inp" style="margin-bottom:6px;font-size:0.74rem;">
               <option value="">Cartão em branco (ou escolha um Template)</option>
               ${templates.map(t => `<option value="${escHtml(t.id)}">📑 Usar Template: ${escHtml(t.name)}</option>`).join('')}
             </select>`
          : '';

        return `
          <div class="tr-col" ondragover="event.preventDefault();this.classList.add('drag-over');" ondragleave="this.classList.remove('drag-over');" ondrop="event.preventDefault();this.classList.remove('drag-over');if(trelloCardArrastadoId){moverCartaoTrello(trelloCardArrastadoId,'${escHtml(list.id)}');}">
            <div class="tr-col-head">
              <span>${escHtml(list.name)}</span>
              <span class="tr-col-count">${cardsDaLista.length}</span>
            </div>
            <div class="tr-col-cards">${cardsHtml || '<div style="font-size:0.75rem;color:#94a3b8;text-align:center;padding:12px 6px;">Arraste um cartão para cá</div>'}</div>
            <div class="tr-col-add">
              ${tplSelectHtml}
              <input type="text" id="tr-new-${escHtml(list.id)}" class="tr-add-inp" placeholder="+ Novo cartão nesta coluna..." onkeydown="if(event.key==='Enter'){event.preventDefault();criarCartaoTrelloNaLista('${escHtml(list.id)}');}" />
              <button type="button" class="tr-add-btn" onclick="criarCartaoTrelloNaLista('${escHtml(list.id)}')">＋ Adicionar</button>
            </div>
          </div>`;
      }).join('');
    }

    async function criarCartaoTrelloNaLista(listId) {
      const inp = document.getElementById('tr-new-' + listId);
      const tplSel = document.getElementById('tr-tpl-' + listId);
      const name = (inp?.value || '').trim();
      const idCardSource = (tplSel?.value || '').trim();
      if (!name) { inp?.focus(); return; }
      try {
        const res = await fetch('/api/trello/cartao', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ idList: listId, name, idCardSource })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao criar cartão.');
        if (inp) inp.value = '';
        if (trelloQuadroCache?.board?.id) await carregarQuadroTrelloPorId(trelloQuadroCache.board.id);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao criar cartão no Trello.'));
      }
    }

    async function moverCartaoTrello(cardId, targetListId) {
      try {
        const res = await fetch('/api/trello/mover', {
          method: 'PUT',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ cardId, idList: targetListId })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao mover cartão.');
        if (trelloQuadroCache?.board?.id) await carregarQuadroTrelloPorId(trelloQuadroCache.board.id);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao mover cartão.'));
      }
    }

    async function arquivarCartaoTrello(cardId) {
      if (!confirm('Arquivar este cartão no Trello?')) return;
      try {
        const res = await fetch(`/api/trello/cartao?id=${encodeURIComponent(cardId)}`, {
          method: 'DELETE',
          headers: obterHeadersNuvem(false)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao arquivar.');
        if (trelloQuadroCache?.board?.id) await carregarQuadroTrelloPorId(trelloQuadroCache.board.id);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao arquivar cartão.'));
      }
    }

    async function criarColunasPadraoTrello() {
      const boardId = trelloQuadroCache?.board?.id || document.getElementById('trello-board-select')?.value || '';
      if (!boardId) { alert('Selecione um quadro do Trello primeiro.'); return; }
      try {
        const res = await fetch('/api/trello/lista', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ boardId, nomes: ['📌 Para Fazer', '⚡ Fazendo', '✅ Feito'] })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Erro ao criar colunas.');
        await carregarQuadroTrelloPorId(boardId);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao criar colunas no Trello.'));
      }
    }

    async function salvarConfigTrelloAmplix(e) {
      if (e) e.preventDefault();
      const btn = document.getElementById('btn-salvar-trello-cfg');
      const apiKey = (document.getElementById('trello-cfg-key')?.value || '').trim();
      const token = (document.getElementById('trello-cfg-token')?.value || '').trim();
      if (!apiKey || !token) {
        alert('Preencha a API Key e o Token do Trello.');
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Conectando...'; }
      try {
        const res = await fetch('/api/trello/config', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ apiKey, token })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao conectar ao Trello.');
        document.getElementById('trello-cfg-key').value = '';
        document.getElementById('trello-cfg-token').value = '';
        alert(`✅ Trello conectado com sucesso! (${(data.boards || []).length} quadro(s) encontrado(s))`);
        mostrarPainelTrello('board');
        await carregarBoardsEQuadroTrello(data.selectedBoardId || '');
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao conectar Trello.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '💾 Conectar Trello Oficial'; }
      }
    }
