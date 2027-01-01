    /* ============================================================
       MÓDULO GOOGLE DRIVE AMPLIX — KIT FRANQUEADO + DRIVE DA UNIDADE
    ============================================================ */

    let gdriveConfigCache = null;
    let gdriveAppsScriptCache = '';
    let gdriveModoAtual = 'unidade'; // 'unidade' | 'kit' | 'config'
    let gdrivePastaAtualId = '';
    let gdriveBreadcrumbs = [];

    function formatarTamanhoArquivoDrive(bytes) {
      const n = Number(bytes || 0);
      if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
      if (n >= 1024) return Math.round(n / 1024) + ' KB';
      return n + ' B';
    }

    function iconeMimeDrive(mime) {
      const m = String(mime || '').toLowerCase();
      if (m.includes('pdf')) return '📕';
      if (m.includes('image')) return '🖼️';
      if (m.includes('spreadsheet') || m.includes('excel') || m.includes('csv')) return '📊';
      if (m.includes('presentation') || m.includes('powerpoint')) return '📽️';
      if (m.includes('document') || m.includes('word')) return '📘';
      if (m.includes('video')) return '🎬';
      return '📄';
    }

    async function inicializarModuloGDriveAmplix(forcar = false) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      try {
        const res = await fetch('/api/gdrive/config', { headers: obterHeadersNuvem(false) });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          gdriveConfigCache = data.config || {};
          gdriveAppsScriptCache = data.appsScriptCode || '';
          const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
          setV('gdrive-cfg-folder', gdriveConfigCache.folderUrl);
          setV('gdrive-cfg-bridge', gdriveConfigCache.bridgeUrl);
          setV('gdrive-cfg-kit-url', gdriveConfigCache.kitFolderUrl);
          setV('gdrive-cfg-kit-titulo', gdriveConfigCache.kitTitulo || 'Kit Oficial do Franqueado AMPLIX');
          const kitWrap = document.getElementById('gdrive-cfg-kit-matriz-wrap');
          if (kitWrap) kitWrap.style.display = data.isMatriz ? 'block' : 'none';
          const stSec = document.getElementById('gdrive-cfg-secret-st');
          if (stSec) stSec.textContent = gdriveConfigCache.hasSecret ? '🔒 Chave já salva na nuvem (deixe em branco para manter)' : 'Opcional — só precisa se quiser upload direto pelo ERP';

          if (!gdriveConfigCache.folderId && !gdriveConfigCache.bridgeUrl && !gdriveConfigCache.kitFolderId) {
            trocarModoGDriveAmplix('config');
            return;
          }
          if (forcar || !document.getElementById('gdrive-content-area')?.dataset?.loaded) {
            const modoIni = (gdriveConfigCache.folderId || gdriveConfigCache.bridgeUrl) ? 'unidade' : 'kit';
            trocarModoGDriveAmplix(modoIni);
          }
        }
      } catch (e) {}
    }

    function trocarModoGDriveAmplix(modo, btn) {
      gdriveModoAtual = modo;
      document.querySelectorAll('.gdrive-tab-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      else {
        const autoBtn = document.getElementById('gdrive-btn-' + modo);
        if (autoBtn) autoBtn.classList.add('active');
      }
      const pContent = document.getElementById('gdrive-view-content');
      const pConfig = document.getElementById('gdrive-view-config');
      if (pContent) pContent.style.display = modo === 'config' ? 'none' : 'block';
      if (pConfig) pConfig.style.display = modo === 'config' ? 'block' : 'none';

      if (modo === 'unidade') {
        gdrivePastaAtualId = gdriveConfigCache?.folderId || '';
        gdriveBreadcrumbs = [];
        renderizarAreaGDriveUnidade();
      } else if (modo === 'kit') {
        renderizarAreaGDriveKit();
      }
    }

    function renderizarAreaGDriveKit() {
      const area = document.getElementById('gdrive-content-area');
      const bar = document.getElementById('gdrive-actions-bar');
      if (bar) bar.style.display = 'none';
      if (!area) return;
      area.dataset.loaded = '1';
      const kitId = gdriveConfigCache?.kitFolderId || '';
      const kitUrl = gdriveConfigCache?.kitFolderUrl || (kitId ? `https://drive.google.com/drive/folders/${kitId}` : '');
      const kitTitulo = gdriveConfigCache?.kitTitulo || 'Kit Oficial do Franqueado AMPLIX';
      if (!kitId) {
        area.innerHTML = `
          <div style="padding:36px 20px;text-align:center;color:#64748b;">
            <div style="font-size:2rem;margin-bottom:8px;">📚</div>
            <strong style="color:#0b1324;display:block;margin-bottom:6px;">Pasta "Kit Oficial do Franqueado" ainda não vinculada</strong>
            <span style="font-size:0.82rem;">A Diretoria da Matriz pode colar o link da pasta compartilhada do Google Drive em <strong>⚙️ Configurar Drive</strong> para liberar manuais, artes e treinamentos para todas as filiais!</span>
          </div>`;
        return;
      }
      area.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <strong style="color:#0b1324;font-size:0.95rem;">📚 ${escHtml(kitTitulo)}</strong>
          <a href="${escHtml(kitUrl)}" target="_blank" rel="noopener" class="crm-action-btn primary" style="text-decoration:none;">↗️ Abrir Pasta no Google Drive</a>
        </div>
        <iframe src="https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(kitId)}#grid" title="${escHtml(kitTitulo)}" style="width:100%;height:560px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;" loading="lazy"></iframe>`;
    }

    async function renderizarAreaGDriveUnidade() {
      const area = document.getElementById('gdrive-content-area');
      const bar = document.getElementById('gdrive-actions-bar');
      if (!area) return;
      area.dataset.loaded = '1';

      const temBridge = Boolean(gdriveConfigCache?.bridgeUrl && gdriveConfigCache?.hasSecret);
      const fid = gdrivePastaAtualId || gdriveConfigCache?.folderId || '';
      const furl = gdriveConfigCache?.folderUrl || (fid ? `https://drive.google.com/drive/folders/${fid}` : '');

      if (temBridge) {
        if (bar) bar.style.display = 'flex';
        await carregarArquivosViaBridgeDrive(fid);
        return;
      }

      if (bar) bar.style.display = 'none';
      if (!fid) {
        area.innerHTML = `
          <div style="padding:36px 20px;text-align:center;color:#64748b;">
            <div style="font-size:2rem;margin-bottom:8px;">📁</div>
            <strong style="color:#0b1324;display:block;margin-bottom:6px;">Google Drive da unidade ainda não conectado</strong>
            <p style="font-size:0.82rem;margin-bottom:14px;">Cole o link da pasta do Google Drive desta unidade em <strong>⚙️ Configurar Drive</strong> para acessar todos os arquivos por aqui.</p>
            <button type="button" class="btn-emitir" onclick="trocarModoGDriveAmplix('config')">⚙️ Configurar Google Drive</button>
          </div>`;
        return;
      }

      area.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <span style="font-size:0.82rem;color:#475569;">📁 <strong>Pasta da Unidade</strong> • Para subir arquivos direto pelo ERP, opcionalmente conecte o Apps Script em <em>⚙️ Configurar Drive</em>.</span>
          <a href="${escHtml(furl)}" target="_blank" rel="noopener" class="crm-action-btn primary" style="text-decoration:none;">↗️ Abrir / Enviar no Google Drive</a>
        </div>
        <iframe src="https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(fid)}#grid" title="Google Drive da Unidade" style="width:100%;height:560px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;" loading="lazy"></iframe>`;
    }

    async function carregarArquivosViaBridgeDrive(folderId = gdrivePastaAtualId) {
      const area = document.getElementById('gdrive-content-area');
      if (!area) return;
      const q = (document.getElementById('gdrive-search-inp')?.value || '').trim();
      area.innerHTML = '<div style="padding:32px;text-align:center;color:#64748b;">⏳ Carregando pastas e arquivos do Google Drive...</div>';
      try {
        const res = await fetch(`/api/gdrive/listar?folderId=${encodeURIComponent(folderId || '')}&q=${encodeURIComponent(q)}`, {
          headers: obterHeadersNuvem(false)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          area.innerHTML = `<div style="padding:20px;color:#b91c1c;font-weight:700;">⚠️ ${escHtml(data.error || 'Erro ao listar arquivos do Google Drive.')}</div>`;
          return;
        }
        gdrivePastaAtualId = data.folder?.id || folderId || '';
        const crumbHtml = `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.82rem;font-weight:700;color:#0b1324;">
              <button type="button" class="crm-action-btn" style="padding:4px 9px;font-size:0.74rem;" onclick="gdriveBreadcrumbs=[];gdrivePastaAtualId=gdriveConfigCache?.folderId||'';carregarArquivosViaBridgeDrive(gdrivePastaAtualId);">🏠 Raiz</button>
              ${gdriveBreadcrumbs.map((b, i) => `<span>/</span><button type="button" class="crm-action-btn" style="padding:4px 9px;font-size:0.74rem;" onclick="gdriveBreadcrumbs=gdriveBreadcrumbs.slice(0,${i + 1});gdrivePastaAtualId='${escHtml(b.id)}';carregarArquivosViaBridgeDrive('${escHtml(b.id)}');">${escHtml(b.name)}</button>`).join('')}
              ${data.folder?.name ? `<span style="color:#64748b;font-weight:600;margin-left:4px;">(${escHtml(data.folder.name)})</span>` : ''}
            </div>
            ${data.folder?.url ? `<a href="${escHtml(data.folder.url)}" target="_blank" rel="noopener" class="crm-action-btn" style="text-decoration:none;font-size:0.74rem;">↗️ Abrir no Drive</a>` : ''}
          </div>`;

        const folders = Array.isArray(data.folders) ? data.folders : [];
        const files = Array.isArray(data.files) ? data.files : [];

        const foldersHtml = folders.map(f => `
          <div class="gd-item gd-folder" onclick="gdriveBreadcrumbs.push({id:'${escHtml(f.id)}',name:'${escHtml(f.name).replace(/'/g, "\\'")}'});carregarArquivosViaBridgeDrive('${escHtml(f.id)}');">
            <span class="gd-ico">📁</span>
            <div class="gd-info">
              <div class="gd-name">${escHtml(f.name)}</div>
              <div class="gd-meta">Pasta • Clique para abrir</div>
            </div>
          </div>`).join('');

        const filesHtml = files.map(a => `
          <div class="gd-item">
            <span class="gd-ico">${iconeMimeDrive(a.mime)}</span>
            <div class="gd-info">
              <div class="gd-name">${escHtml(a.name)}</div>
              <div class="gd-meta">${formatarTamanhoArquivoDrive(a.size)} • ${a.updated ? new Date(a.updated).toLocaleDateString('pt-BR') : ''}</div>
            </div>
            <div style="display:flex;gap:4px;">
              <a href="${escHtml(a.url)}" target="_blank" rel="noopener" class="crm-action-btn" style="padding:4px 8px;font-size:0.72rem;text-decoration:none;" title="Visualizar">👁️</a>
              <a href="${escHtml(a.downloadUrl || a.url)}" target="_blank" rel="noopener" class="crm-action-btn primary" style="padding:4px 8px;font-size:0.72rem;text-decoration:none;" title="Baixar">⬇️</a>
            </div>
          </div>`).join('');

        area.innerHTML = crumbHtml + (
          (folders.length || files.length)
            ? `<div class="gd-grid">${foldersHtml}${filesHtml}</div>`
            : '<div style="padding:36px;text-align:center;color:#94a3b8;font-size:0.84rem;">📭 Pasta vazia. Use os botões acima para criar uma pasta ou enviar um arquivo.</div>'
        );
      } catch (err) {
        area.innerHTML = '<div style="padding:20px;color:#b91c1c;">⚠️ Erro de rede ao consultar o Google Drive.</div>';
      }
    }

    async function criarPastaGDriveAmplix() {
      const nome = prompt('Nome da nova pasta no Google Drive:');
      if (!nome || !nome.trim()) return;
      try {
        const res = await fetch('/api/gdrive/pasta', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ name: nome.trim(), folderId: gdrivePastaAtualId })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao criar pasta.');
        carregarArquivosViaBridgeDrive(gdrivePastaAtualId);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao criar pasta.'));
      }
    }

    function acionarUploadGDriveAmplix() {
      const inp = document.getElementById('gdrive-file-upload-inp');
      if (inp) { inp.value = ''; inp.click(); }
    }

    async function enviarArquivoParaGDriveAmplix(inp) {
      const file = inp?.files?.[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) {
        alert('⚠️ Arquivo acima de 8 MB. Para arquivos maiores, clique em "↗️ Abrir no Drive" para subir direto pelo Google Drive.');
        return;
      }
      const btn = document.getElementById('btn-gdrive-upload');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Enviando...'; }
      try {
        const base64 = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || '').split(',')[1] || '');
          r.onerror = reject;
          r.readAsDataURL(file);
        });
        const res = await fetch('/api/gdrive/upload', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify({ name: file.name, mime: file.type || 'application/octet-stream', base64, folderId: gdrivePastaAtualId })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha no upload.');
        alert(`✅ Arquivo "${file.name}" enviado para o Google Drive com sucesso!`);
        carregarArquivosViaBridgeDrive(gdrivePastaAtualId);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao enviar arquivo.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '⬆️ Enviar Arquivo'; }
      }
    }

    async function salvarConfigGDriveAmplix(e) {
      if (e) e.preventDefault();
      const btn = document.getElementById('btn-salvar-gdrive-cfg');
      const payload = {
        folderUrl: (document.getElementById('gdrive-cfg-folder')?.value || '').trim(),
        bridgeUrl: (document.getElementById('gdrive-cfg-bridge')?.value || '').trim(),
        bridgeSecret: (document.getElementById('gdrive-cfg-secret')?.value || '').trim()
      };
      const kitWrap = document.getElementById('gdrive-cfg-kit-matriz-wrap');
      if (kitWrap && kitWrap.style.display !== 'none') {
        payload.kitFolderUrl = (document.getElementById('gdrive-cfg-kit-url')?.value || '').trim();
        payload.kitTitulo = (document.getElementById('gdrive-cfg-kit-titulo')?.value || 'Kit Oficial do Franqueado AMPLIX').trim();
      }
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }
      try {
        const res = await fetch('/api/gdrive/config', {
          method: 'POST',
          headers: obterHeadersNuvem(true),
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Falha ao salvar.');
        const sec = document.getElementById('gdrive-cfg-secret');
        if (sec) sec.value = '';
        alert('✅ Configuração do Google Drive salva com sucesso!');
        await inicializarModuloGDriveAmplix(true);
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Erro ao salvar configuração.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '💾 Salvar Configuração do Drive'; }
      }
    }

    function copiarCodigoConectorDriveAmplix(btn) {
      if (!gdriveAppsScriptCache) {
        alert('Reabra a aba Drive para carregar o código.');
        return;
      }
      navigator.clipboard.writeText(gdriveAppsScriptCache).then(() => {
        if (btn) {
          const orig = btn.textContent;
          btn.textContent = '✅ Código copiado! Cole em script.google.com';
          setTimeout(() => { btn.textContent = orig; }, 2600);
        }
      }).catch(() => {
        prompt('Copie o código abaixo:', gdriveAppsScriptCache);
      });
    }
