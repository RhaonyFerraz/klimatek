    /* ============ SEMPRE VOLTAR AO TOPO AO ATUALIZAR O SITE ============ */
    (function () {
      try {
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        const navEntry = (performance && performance.getEntriesByType) ? performance.getEntriesByType('navigation')[0] : null;
        const ehReload = navEntry && navEntry.type === 'reload';
        const ehRotaLoja = !ehReload && (window.location.pathname === '/loja' || window.location.pathname === '/loja/' || new URLSearchParams(window.location.search).get('loja') === '1');
        const ehRotaLocacao = !ehReload && (window.location.pathname === '/locacao' || window.location.pathname === '/locacao/' || new URLSearchParams(window.location.search).get('locacao') === '1');
        const ehRotaFranquias = !ehReload && (window.location.pathname === '/franquias' || window.location.pathname === '/franquias/' || new URLSearchParams(window.location.search).get('franquias') === '1');
        const ehRotaCursos = !ehReload && (window.location.pathname === '/cursos' || window.location.pathname === '/cursos/' || new URLSearchParams(window.location.search).get('cursos') === '1');
        if (!ehRotaLoja && !ehRotaLocacao && !ehRotaFranquias && !ehRotaCursos) {
          if (window.location.hash || (ehReload && ['/loja', '/loja/', '/locacao', '/locacao/', '/franquias', '/franquias/', '/cursos', '/cursos/'].includes(window.location.pathname))) {
            history.replaceState(null, document.title, '/');
          }
          window.scrollTo(0, 0);
          window.addEventListener('load', () => {
            window.scrollTo(0, 0);
            requestAnimationFrame(() => window.scrollTo(0, 0));
            setTimeout(() => window.scrollTo(0, 0), 80);
          });
        } else if (ehRotaLocacao) {
          window.addEventListener('load', () => {
            setTimeout(() => document.getElementById('locacao')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 180);
          });
        } else if (ehRotaFranquias) {
          window.addEventListener('load', () => {
            setTimeout(() => document.getElementById('franquias')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 180);
          });
        } else if (ehRotaCursos) {
          window.addEventListener('load', () => {
            setTimeout(() => document.getElementById('cursos')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 180);
          });
        }
        window.addEventListener('beforeunload', () => {
          try { window.scrollTo(0, 0); } catch (e) {}
        });
      } catch (e) {}
    })();

    /* ============ PARTICLE / SNOW CANVAS ============ */
    (function () {
      const canvas = document.getElementById('hero-canvas');
      const ctx = canvas.getContext('2d');
      let W, H, particles = [];
      const COUNT = 90;

      function resize() {
        W = canvas.width  = canvas.offsetWidth;
        H = canvas.height = canvas.offsetHeight;
      }

      class Particle {
        constructor() { this.reset(true); }
        reset(initial = false) {
          this.x    = Math.random() * W;
          this.y    = initial ? Math.random() * H : -10;
          this.r    = Math.random() * 2.5 + 0.5;
          this.vy   = Math.random() * 0.5 + 0.2;
          this.vx   = (Math.random() - 0.5) * 0.3;
          this.alpha= Math.random() * 0.5 + 0.1;
          this.twinkle = Math.random() * Math.PI * 2;
        }
        update() {
          this.twinkle += 0.03;
          this.y += this.vy;
          this.x += this.vx;
          if (this.y > H + 10) this.reset();
        }
        draw() {
          ctx.save();
          ctx.globalAlpha = this.alpha * (0.7 + 0.3 * Math.sin(this.twinkle));
          ctx.fillStyle = '#38bdf8';
          ctx.shadowBlur = 6;
          ctx.shadowColor = '#0ea5e9';
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      function init() {
        resize();
        particles = Array.from({ length: COUNT }, () => new Particle());
        window.addEventListener('resize', resize);
      }

      function loop() {
        ctx.clearRect(0, 0, W, H);
        particles.forEach(p => { p.update(); p.draw(); });
        requestAnimationFrame(loop);
      }

      init();
      loop();
    })();

    /* ============ INTERSECTION OBSERVER (reveal) ============ */
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => observer.observe(el));

    /* ============ COUNTER ANIMATION ============ */
    function animateCounter(el, target, suffix = '') {
      const duration = 2000;
      const start = performance.now();
      function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 4);
        el.textContent = Math.round(ease * target) + suffix;
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const el = e.target;
          const target = parseInt(el.dataset.target, 10);
          const suffix = el.id === 'stat1' ? '+' : el.id === 'stat3' ? '%' : '';
          animateCounter(el, target, suffix);
          counterObserver.unobserve(el);
        }
      });
    }, { threshold: 0.5 });

    ['stat1', 'stat2', 'stat3'].forEach(id => {
      const el = document.getElementById(id);
      if (el) counterObserver.observe(el);
    });

    /* ============ TELEMETRIA DEMO AO VIVO (SEÇÃO PMOC IOT) ============ */
    (function () {
      const sec = document.getElementById('monitoramento-pmoc');
      const elV = document.getElementById('pmoc-live-v');
      const elA = document.getElementById('pmoc-live-a');
      const elDt = document.getElementById('pmoc-live-dt');
      const elTemps = document.getElementById('pmoc-live-temps');
      if (!sec || !elV || !elA || !elDt || !elTemps) return;

      let timer = null;
      function atualizarTelemetriaDemo() {
        const v = (219.6 + Math.random() * 1.8).toFixed(1);
        const a = (6.4 + Math.random() * 0.9).toFixed(1);
        const ret = +(23.1 + Math.random() * 0.7).toFixed(1);
        const ins = +(11.4 + Math.random() * 0.7).toFixed(1);
        const dt = (ret - ins).toFixed(1);
        elV.innerHTML = `${v} <small>V</small>`;
        elA.innerHTML = `${a} <small>A</small>`;
        elDt.innerHTML = `${dt} <small>°C</small>`;
        elTemps.textContent = `Retorno ${ret.toFixed(1)}°C • Insufl. ${ins.toFixed(1)}°C`;
      }

      const iotObs = new IntersectionObserver((entries) => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            if (!timer) timer = setInterval(atualizarTelemetriaDemo, 2800);
          } else if (timer) {
            clearInterval(timer);
            timer = null;
          }
        });
      }, { threshold: 0.15 });
      iotObs.observe(sec);
    })();

    function compartilharLinkLocacao(btn) {
      const link = 'https://www.grupoamplix.com.br/locacao';
      const okFeedback = () => {
        if (!btn) return;
        const orig = btn.textContent;
        btn.textContent = '✅ Link Copiado!';
        setTimeout(() => { btn.textContent = orig; }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(okFeedback).catch(() => prompt('Copie o link de Locação AMPLIX:', link));
      } else {
        prompt('Copie o link de Locação AMPLIX:', link);
      }
    }

    function selecionarRegiaoFranquia(regiao, btn) {
      document.querySelectorAll('.frq-region-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      const sel = document.getElementById('frq-regiao');
      if (sel) sel.value = regiao;
      document.getElementById('frq-cidade')?.focus();
    }

    function compartilharLinkFranquias(btn) {
      const link = 'https://www.grupoamplix.com.br/franquias';
      const okFeedback = () => {
        if (!btn) return;
        const orig = btn.textContent;
        btn.textContent = '✅ Link de Franquias Copiado!';
        setTimeout(() => { btn.textContent = orig; }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(okFeedback).catch(() => prompt('Copie o link de Franquias AMPLIX:', link));
      } else {
        prompt('Copie o link de Franquias AMPLIX:', link);
      }
    }

    function enviarCandidaturaFranquia(e) {
      if (e) e.preventDefault();
      const nome = (document.getElementById('frq-nome')?.value || '').trim();
      const tel = (document.getElementById('frq-tel')?.value || '').trim();
      const cidade = (document.getElementById('frq-cidade')?.value || '').trim();
      const regiao = (document.getElementById('frq-regiao')?.value || 'Brasil').trim();
      const perfil = (document.getElementById('frq-perfil')?.value || '').trim();
      if (!nome || !tel || !cidade) {
        alert('Preencha Nome, WhatsApp e Cidade/Estado pretendido.');
        return;
      }
      const msg = [
        `🌎 *CANDIDATURA DE FRANQUIA AMPLIX — EXPANSÃO BRASIL*`,
        `━━━━━━━━━━━━━━━━━━━━━━`,
        `*Nome:* ${nome}`,
        `*WhatsApp:* ${tel}`,
        `*Cidade / UF:* ${cidade}`,
        `*Região:* ${regiao}`,
        `*Perfil:* ${perfil}`,
        ``,
        `Olá! Tenho interesse em levar uma *Franquia AMPLIX* para minha cidade e gostaria de receber a apresentação oficial e verificar disponibilidade territorial.`
      ].join('\n');
      window.open(`https://wa.me/5511998695746?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    function selecionarTrilhaCurso(trilha) {
      const sel = document.getElementById('cur-trilha');
      if (sel) sel.value = trilha;
      document.getElementById('form-cursos-amplix')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => document.getElementById('cur-nome')?.focus(), 350);
    }

    function compartilharLinkCursos(btn) {
      const link = 'https://www.grupoamplix.com.br/cursos';
      const okFeedback = () => {
        if (!btn) return;
        const orig = btn.textContent;
        btn.textContent = '✅ Link dos Cursos Copiado!';
        setTimeout(() => { btn.textContent = orig; }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(okFeedback).catch(() => prompt('Copie o link dos Cursos AMPLIX Academy:', link));
      } else {
        prompt('Copie o link dos Cursos AMPLIX Academy:', link);
      }
    }

    function enviarInscricaoCurso(e) {
      if (e) e.preventDefault();
      const nome = (document.getElementById('cur-nome')?.value || '').trim();
      const tel = (document.getElementById('cur-tel')?.value || '').trim();
      const trilha = (document.getElementById('cur-trilha')?.value || 'Cursos AMPLIX Academy').trim();
      if (!nome || !tel) {
        alert('Preencha seu Nome e WhatsApp para receber a grade e datas das próximas turmas.');
        return;
      }
      const msg = [
        `🎓 *INTERESSE EM CURSO — AMPLIX ACADEMY*`,
        `━━━━━━━━━━━━━━━━━━━━━━`,
        `*Nome:* ${nome}`,
        `*WhatsApp:* ${tel}`,
        `*Trilha Escolhida:* ${trilha}`,
        ``,
        `Olá! Gostaria de receber a grade completa, próximas datas e condições de matrícula dos cursos de climatização da *AMPLIX Academy*.`
      ].join('\n');
      window.open(`https://wa.me/5511998695746?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    /* ============ BOTÃO DE OLHO (REVELAR/OCULTAR) EM TODOS OS CAMPOS DE SENHA ============ */
    (function inicializarBotoesOlhoSenha() {
      const svgAbrir = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
      const svgFechar = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

      function aplicarNosInputs() {
        document.querySelectorAll('input[type="password"]').forEach(inp => {
          if (inp.dataset.pwdEyeInit === '1') return;
          inp.dataset.pwdEyeInit = '1';
          const wrap = document.createElement('div');
          wrap.className = 'pwd-eye-wrap';
          inp.parentNode.insertBefore(wrap, inp);
          wrap.appendChild(inp);

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pwd-eye-btn';
          btn.setAttribute('aria-label', 'Mostrar ou ocultar senha');
          btn.setAttribute('title', 'Mostrar senha');
          btn.innerHTML = svgAbrir;
          btn.addEventListener('click', function () {
            const mostrando = inp.type === 'text';
            inp.type = mostrando ? 'password' : 'text';
            btn.innerHTML = mostrando ? svgAbrir : svgFechar;
            btn.classList.toggle('ativo', !mostrando);
            btn.setAttribute('title', mostrando ? 'Mostrar senha' : 'Ocultar senha');
            inp.focus();
          });
          wrap.appendChild(btn);
        });
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', aplicarNosInputs);
      } else {
        aplicarNosInputs();
      }
      setTimeout(aplicarNosInputs, 400);
    })();

    /* ============ NAV: STICKY SCROLL STYLE ============ */
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        navbar.style.background = 'rgba(11, 19, 36, 0.76)';
        navbar.style.boxShadow  = '0 8px 28px rgba(11, 19, 36, 0.28)';
      } else {
        navbar.style.background = 'rgba(11, 19, 36, 0.68)';
        navbar.style.boxShadow  = '';
      }
    });

    /* ============ HAMBURGER MENU ============ */
    const hamburger  = document.getElementById('hamburger');
    const navMobile  = document.getElementById('nav-mobile');
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      navMobile.classList.toggle('open');
    });

    // Close mobile menu on link click
    navMobile.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        navMobile.classList.remove('open');
      });
    });

    /* ============ SMOOTH SCROLL FOR NAV LINKS ============ */
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
          e.preventDefault();
          const offset = document.querySelector('.nav').offsetHeight + 16;
          const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      });
    });

    /* ============ CONTACT FORM (ROTEADO AUTOMATICAMENTE AO CRM DA FILIAL OU CENTRAL) ============ */
    document.getElementById('contact-form').addEventListener('submit', async function(e) {
      e.preventDefault();
      const nome = sanitizarTexto(document.getElementById('nome').value, 100);
      const email = sanitizarTexto(document.getElementById('email').value, 120);
      const telefone = sanitizarTexto(document.getElementById('telefone').value, 30);
      const cidade = sanitizarTexto(document.getElementById('contato-cidade') ? document.getElementById('contato-cidade').value : '', 100);
      const servico = sanitizarTexto(document.getElementById('servico') ? document.getElementById('servico').value : '', 80);
      const mensagem = sanitizarTexto(document.getElementById('mensagem') ? document.getElementById('mensagem').value : '', 500);

      if (!nome || !email || !telefone || !cidade) {
        alert('Por favor, preencha os campos obrigatórios: Nome, Telefone, E-mail e Sua Cidade.');
        return;
      }

      const btnSub = this.querySelector('button[type="submit"]');
      const txtOrig = btnSub ? btnSub.innerHTML : '';
      if (btnSub) { btnSub.disabled = true; btnSub.textContent = '⏳ Direcionando para a unidade AMPLIX...'; }

      let unidadeDestino = 'Central AMPLIX';
      let whatsappDestino = '5511998695746';

      try {
        const res = await fetch('/api/cloud/leads-publico', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nome,
            telefone,
            email,
            cidade,
            servico,
            mensagem,
            origem: 'Formulário do Site',
            aparelhos: servico || 'Interesse via Site'
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          unidadeDestino = data.unidadeDestino || unidadeDestino;
          whatsappDestino = data.whatsappDestino || whatsappDestino;
        }
      } catch (errLead) {
        console.warn('Erro ao enviar lead público para nuvem:', errLead);
      } finally {
        if (btnSub) { btnSub.disabled = false; btnSub.innerHTML = txtOrig; }
      }

      const cidLabel = cidade === '__CENTRAL__' ? 'Outra cidade' : cidade;
      const sucUnid = document.getElementById('contato-suc-unidade');
      const sucWa = document.getElementById('contato-suc-wa-link');
      if (sucUnid) sucUnid.textContent = unidadeDestino;
      if (sucWa) {
        const msgWa = `Olá *${unidadeDestino}*! ❄️\nAcabei de enviar uma solicitação pelo site AMPLIX:\n• Nome: ${nome}\n• Cidade: ${cidLabel}\n• Serviço: ${servico || 'Orçamento'}\n${mensagem ? '• Detalhes: ' + mensagem : ''}`;
        sucWa.href = `https://wa.me/${whatsappDestino}?text=${encodeURIComponent(msgWa)}`;
      }

      this.style.display = 'none';
      document.getElementById('form-success').classList.add('show');
    });

    /* ============ PHONE MASK ============ */
    document.getElementById('telefone').addEventListener('input', function () {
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

    /* ============================================================
       SISTEMA OPERACIONAL AMPLIX — GESTÃO DE O.S. & TÉCNICOS
    ============================================================ */

    /* ============================================================
       SEGURANÇA REAL: HASH SHA-256, ANTI-XSS & BLOQUEIO FORÇA BRUTA
    ============================================================ */
    const AUTH_SALT = 'KLIMATEK-PRO-2026::';
    const LOGIN_MAX_TENTATIVAS = 5;
    const LOGIN_BLOQUEIO_MS    = 120000; // 2 minutos

    function escHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function sanitizarTexto(str, maxLen = 400) {
      return String(str ?? '')
        .replace(/<[^>]*>/g, '')
        .replace(/javascript:/gi, '')
        .trim()
        .slice(0, maxLen);
    }

    // Fallback SHA-256 puro em JS (para funcionar mesmo fora de HTTPS/localhost)
    function sha256Sync(ascii) {
      const rightRotate = (v, a) => (v >>> a) | (v << (32 - a));
      const maxWord = Math.pow(2, 32);
      let result = '';
      const words = [], asciiBitLength = ascii.length * 8;
      const hash = [], k = [];
      let primeCounter = 0, isComposite = {};
      for (let cand = 2; primeCounter < 64; cand++) {
        if (!isComposite[cand]) {
          for (let i = 0; i < 313; i += cand) isComposite[i] = cand;
          hash[primeCounter] = (Math.pow(cand, 0.5) * maxWord) | 0;
          k[primeCounter++]  = (Math.pow(cand, 1 / 3) * maxWord) | 0;
        }
      }
      ascii += '\x80';
      while ((ascii.length % 64) - 56) ascii += '\x00';
      for (let i = 0; i < ascii.length; i++) {
        const j = ascii.charCodeAt(i);
        words[i >> 2] |= j << ((3 - i) % 4) * 8;
      }
      words[words.length] = ((asciiBitLength / maxWord) | 0);
      words[words.length] = (asciiBitLength);
      for (let j = 0; j < words.length;) {
        const w = words.slice(j, j += 16);
        const oldHash = hash.slice(0);
        for (let i = 0; i < 64; i++) {
          const w15 = w[i - 15], w2 = w[i - 2];
          const a = hash[0], e = hash[4];
          const temp1 = hash[7]
            + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
            + ((e & hash[5]) ^ ((~e) & hash[6]))
            + k[i]
            + (w[i] = (i < 16) ? w[i] : (
                w[i - 16]
                + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
                + w[i - 7]
                + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
              ) | 0);
          const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
            + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
          hash.unshift((temp1 + temp2) | 0);
          hash[4] = (hash[4] + temp1) | 0;
          hash.pop();
        }
        for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
      }
      for (let i = 0; i < 8; i++) {
        for (let j = 3; j + 1; j--) {
          const b = (hash[i] >> (j * 8)) & 255;
          result += ((b < 16) ? 0 : '') + b.toString(16);
        }
      }
      return result;
    }

    async function gerarHashSenhaLegado(senhaPlana) {
      const texto = AUTH_SALT + String(senhaPlana || '');
      try {
        if (window.crypto && window.crypto.subtle) {
          const bytes = new TextEncoder().encode(texto);
          const buf = await window.crypto.subtle.digest('SHA-256', bytes);
          return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
      } catch (e) {}
      return sha256Sync(unescape(encodeURIComponent(texto)));
    }

    function bytesParaHex(bytes) {
      return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    function hexParaBytes(hex) {
      const limpo = String(hex || '').trim();
      const out = new Uint8Array(limpo.length / 2);
      for (let i = 0; i < out.length; i++) out[i] = parseInt(limpo.slice(i * 2, i * 2 + 2), 16);
      return out;
    }

    function compararConstante(a, b) {
      const sa = String(a || '');
      const sb = String(b || '');
      if (sa.length !== sb.length || sa.length === 0) return false;
      let diff = 0;
      for (let i = 0; i < sa.length; i++) diff |= (sa.charCodeAt(i) ^ sb.charCodeAt(i));
      return diff === 0;
    }

    function ehHashSenhaForte(hashArmazenado) {
      return String(hashArmazenado || '').startsWith('pbkdf2_sha256$');
    }

    // Hash forte PBKDF2-HMAC-SHA256 (100.000 iterações — compatível 100% com Cloudflare Workers Web Crypto) com salt aleatório único de 128 bits
    async function gerarHashSenhaForte(senhaPlana) {
      const senhaStr = String(senhaPlana || '');
      const iteracoes = 100000;
      const saltBytes = new Uint8Array(16);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(saltBytes);
      } else {
        for (let i = 0; i < saltBytes.length; i++) saltBytes[i] = Math.floor(Math.random() * 256);
      }
      const saltHex = bytesParaHex(saltBytes);
      if (window.crypto && window.crypto.subtle) {
        const keyMat = await window.crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(senhaStr),
          { name: 'PBKDF2' },
          false,
          ['deriveBits']
        );
        const bits = await window.crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: saltBytes, iterations: iteracoes, hash: 'SHA-256' },
          keyMat,
          256
        );
        return `pbkdf2_sha256$${iteracoes}$${saltHex}$${bytesParaHex(new Uint8Array(bits))}`;
      }
      // Fallback seguro caso Web Crypto não esteja disponível (ex: file://)
      let acc = sha256Sync(unescape(encodeURIComponent(saltHex + ':' + senhaStr)));
      for (let i = 0; i < 4000; i++) acc = sha256Sync(acc + ':' + saltHex);
      return `pbkdf2_sha256$4000$${saltHex}$${acc}`;
    }

    async function gerarHashSenha(senhaPlana) {
      return gerarHashSenhaForte(senhaPlana);
    }

    async function verificarSenhaHash(senhaPlana, hashArmazenado) {
      const stored = String(hashArmazenado || '').trim();
      if (!stored) return false;
      if (stored.startsWith('pbkdf2_sha256$')) {
        const partes = stored.split('$');
        if (partes.length !== 4) return false;
        const iter = parseInt(partes[1], 10) || 100000;
        const saltHex = partes[2];
        const expectedHex = partes[3];
        if (window.crypto && window.crypto.subtle && iter > 4000) {
          const keyMat = await window.crypto.subtle.importKey(
            'raw',
            new TextEncoder().encode(String(senhaPlana || '')),
            { name: 'PBKDF2' },
            false,
            ['deriveBits']
          );
          const bits = await window.crypto.subtle.deriveBits(
            { name: 'PBKDF2', salt: hexParaBytes(saltHex), iterations: iter, hash: 'SHA-256' },
            keyMat,
            256
          );
          return compararConstante(bytesParaHex(new Uint8Array(bits)), expectedHex);
        }
        let acc = sha256Sync(unescape(encodeURIComponent(saltHex + ':' + String(senhaPlana || ''))));
        for (let i = 0; i < iter; i++) acc = sha256Sync(acc + ':' + saltHex);
        return compararConstante(acc, expectedHex);
      }
      // Compatibilidade transitória com hash legado SHA-256 (somente para autenticar e forçar troca imediata)
      const legado = await gerarHashSenhaLegado(senhaPlana);
      return compararConstante(legado, stored);
    }

    /* ============================================================
       PADRONIZAÇÃO DO WHATSAPP OFICIAL AMPLIX (+55 11 99869-5746)
       Somente a Gerência (+55 11 99869-5746) envia WhatsApp direto ao cliente.
       Técnicos acionam exclusivamente a Central AMPLIX (+55 11 99869-5746).
    ============================================================ */
    const AMPLIX_WA_NUM_OFICIAL = '5511998695746';
    const AMPLIX_WA_FORMATADO   = '+55 11 99869-5746';
    const AMPLIX_WA_CONTADOR    = '5511994500277';

    function usuarioPodeEnviarWhatsAppCliente() {
      return !!(typeof tecnicoLogado !== 'undefined' && tecnicoLogado && tecnicoLogado.cargo === 'gerente');
    }

    function normalizarTelWhatsAppBR(tel) {
      let d = String(tel || '').replace(/\D/g, '');
      if (d.length < 10) return '';
      if (!d.startsWith('55')) d = '55' + d;
      return d;
    }

    function padronizarMensagemWhatsApp(msg) {
      const txt = String(msg || '').trim();
      if (!txt) return '';
      if (txt.includes('99869-5746')) return txt;
      return `${txt}\n\n—\n*AMPLIX Climatização & Sistemas HVAC*\n📲 Canal Oficial: ${AMPLIX_WA_FORMATADO}\n🌐 https://www.grupoamplix.com.br`;
    }

    function montarUrlWhatsAppPadrao(telDestino, msg, opcoes = {}) {
      const somenteCentral = !!opcoes.somenteCentral || !usuarioPodeEnviarWhatsAppCliente();
      if (somenteCentral) {
        const nomeTec = (typeof tecnicoLogado !== 'undefined' && tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : 'Equipe AMPLIX';
        const textoCentral = opcoes.mensagemCentral
          ? String(opcoes.mensagemCentral)
          : `Olá Central AMPLIX (${AMPLIX_WA_FORMATADO})! ❄️\nSolicitação enviada por *${nomeTec}* para encaminhamento oficial ao cliente:\n\n${msg}`;
        return `https://wa.me/${AMPLIX_WA_NUM_OFICIAL}?text=${encodeURIComponent(textoCentral)}`;
      }
      const telNorm = normalizarTelWhatsAppBR(telDestino);
      const msgPadrao = padronizarMensagemWhatsApp(msg);
      return telNorm
        ? `https://wa.me/${telNorm}?text=${encodeURIComponent(msgPadrao)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(msgPadrao)}`;
    }

    function abrirWhatsAppOficialCliente(telDestino, msg, contexto = '') {
      if (!usuarioPodeEnviarWhatsAppCliente()) {
        alert(`🔒 Canal Oficial AMPLIX\n\nO envio de WhatsApp para clientes é exclusivo do número oficial ${AMPLIX_WA_FORMATADO} (Gerência).\n\nVamos abrir a conversa com a Central AMPLIX para você encaminhar esta mensagem.`);
        const urlCentral = montarUrlWhatsAppPadrao(AMPLIX_WA_NUM_OFICIAL, msg, { somenteCentral: true });
        window.open(urlCentral, '_blank', 'noopener');
        return;
      }
      if (typeof registrarAuditoria === 'function' && contexto) {
        registrarAuditoria('WHATSAPP_OFICIAL', `${contexto} (via ${AMPLIX_WA_FORMATADO})`);
      }
      const url = montarUrlWhatsAppPadrao(telDestino, msg);
      window.open(url, '_blank', 'noopener');
    }

    // ZERO credenciais ou hashes fixos no front-end — autenticação 100% no servidor (/api/cloud/auth/login)
    const TECNICOS_PADRAO = [];

    function obterTokenAuthERP() {
      try { return sessionStorage.getItem('klimatek_auth_token') || localStorage.getItem('klimatek_auth_token') || ''; } catch (e) { return ''; }
    }
    function salvarTokenAuthERP(tok) {
      try {
        if (tok) {
          sessionStorage.setItem('klimatek_auth_token', tok);
          localStorage.setItem('klimatek_auth_token', tok);
        }
      } catch (e) {}
    }
    function limparTokenAuthERP() {
      try {
        sessionStorage.removeItem('klimatek_auth_token');
        localStorage.removeItem('klimatek_auth_token');
      } catch (e) {}
    }

    function obterListaTecnicos() {
      if (!localStorage.getItem('klimatek_tecnicos_db')) {
        localStorage.setItem('klimatek_tecnicos_db', JSON.stringify(TECNICOS_PADRAO));
      }
      try {
        const lista = JSON.parse(localStorage.getItem('klimatek_tecnicos_db') || '[]');
        if (!Array.isArray(lista) || lista.length === 0) return TECNICOS_PADRAO;
        // Migração automática de segurança: converte senhas legadas em texto puro para SHA-256
        let migrou = false;
        lista.forEach(t => {
          if (t.senha && !t.senhaHash) {
            t.senhaHash = sha256Sync(unescape(encodeURIComponent(AUTH_SALT + t.senha)));
            delete t.senha;
            migrou = true;
          } else if (t.senha) {
            delete t.senha;
            migrou = true;
          }
        });
        if (migrou) localStorage.setItem('klimatek_tecnicos_db', JSON.stringify(lista));
        // Blindagem: remove conta genérica 'admin' de teste caso ainda exista no localStorage antigo
        const semAdmin = lista.filter(t => String(t.usuario || '').toLowerCase() !== 'admin');
        if (semAdmin.length !== lista.length) {
          localStorage.setItem('klimatek_tecnicos_db', JSON.stringify(semAdmin));
          return semAdmin;
        }
        return lista;
      } catch (e) {
        return TECNICOS_PADRAO;
      }
    }

    function salvarListaTecnicos(lista) {
      localStorage.setItem('klimatek_tecnicos_db', JSON.stringify(lista));
      sincronizarSelectsTecnicos();
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_tecnicos_db', lista);
    }

    function sincronizarSelectsTecnicos() {
      const lista = obterListaTecnicos();
      const ativos = lista.filter(t => t.ativo !== false);

      const selCad = document.getElementById('cad-tecnico');
      if (selCad) {
        const valAtual = selCad.value;
        selCad.innerHTML = ativos.map(t =>
          `<option value="${t.usuario}">${t.nome} (${t.cargo === 'gerente' ? t.titulo : 'Técnico'})</option>`
        ).join('');
        if (valAtual && ativos.some(t => t.usuario === valAtual)) selCad.value = valAtual;
      }

      const selFlt = document.getElementById('os-filtro-tecnico');
      if (selFlt) {
        const valFlt = selFlt.value || 'todos';
        selFlt.innerHTML = '<option value="todos">Todos os Técnicos</option>' +
          lista.map(t => `<option value="${t.usuario}">${t.nome}</option>`).join('');
        selFlt.value = valFlt;
      }

      const selAg = document.getElementById('agenda-filtro-tecnico');
      if (selAg) {
        const valAg = selAg.value || 'todos';
        selAg.innerHTML = '<option value="todos">Todos os Técnicos</option>' +
          lista.map(t => `<option value="${t.usuario}">${t.nome}</option>`).join('');
        selAg.value = valAg;
      }
    }

    let tecnicoLogado = null;
    let filtroStatusOSAtual = 'todos';
    let modoCampoOSAtivo = false;

    function alternarModoCampoOS() {
      modoCampoOSAtivo = false;
      renderizarQuadroOS();
    }

    // Banco de O.S. inicial
    function inicializarBancoOS() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_os_db')) {
        const hojeFmt = new Date().toISOString().split('T')[0];
        const dadosIniciais = [
          {
            id: 'OS-2024-101',
            cliente: 'Roberto Mendes',
            cpf: '123.456.789-00',
            telefone: '(11) 98765-4321',
            email: 'roberto.mendes@email.com',
            endereco: 'Rua Oscar Freire, 1200, Apto 82 - Cerqueira César, São Paulo - SP',
            marca: 'Daikin',
            modelo: 'FTKM35',
            btu: '12.000 BTU',
            tipoEq: 'Split Hi-Wall',
            tipoServ: 'Instalação de Ar Condicionado',
            desc: 'Instalação completa de Split Daikin Inverter novo na suíte principal. Tubulação de cobre embutida pronta.',
            tecnicoId: 'tecnico1',
            tecnicoNome: 'Carlos Oliveira',
            prioridade: 'normal',
            dataAgendada: hojeFmt,
            status: 'aberto',
            dataCriacao: new Date().toLocaleString('pt-BR')
          },
          {
            id: 'OS-2024-102',
            cliente: 'Dra. Camila Prado',
            cpf: '234.567.890-11',
            telefone: '(11) 99123-8877',
            email: 'camila.prado@clinica.com.br',
            endereco: 'Av. Brigadeiro Faria Lima, 3500, Sala 1402 - Itaim Bibi, São Paulo - SP',
            marca: 'LG',
            modelo: 'Dual Inverter Voice',
            btu: '24.000 BTU',
            tipoEq: 'Cassete',
            tipoServ: 'Manutenção Corretiva / Reparo',
            desc: 'Equipamento do consultório médico não está gelando e apresenta gotejamento na bandeja de condensado.',
            tecnicoId: 'rhaony',
            tecnicoNome: 'Rhaony (Gerente Geral)',
            prioridade: 'alta',
            dataAgendada: hojeFmt,
            status: 'andamento',
            dataCriacao: new Date().toLocaleString('pt-BR')
          },
          {
            id: 'OS-2024-103',
            cliente: 'Nexus Tech Brasil',
            cpf: '12.345.678/0001-90',
            telefone: '(11) 97654-1122',
            email: 'facilities@nexustech.com',
            endereco: 'Av. Paulista, 1000, 10º Andar - Bela Vista, São Paulo - SP',
            marca: 'Midea',
            modelo: 'V6 VRF System',
            btu: '60.000 BTU',
            tipoEq: 'Central (VRF/VRV)',
            tipoServ: 'Higienização e Limpeza',
            desc: 'Higienização completa dos dutos e serpentinas do CPD e sala de servidores com aplicação de bactericida.',
            tecnicoId: 'tecnico2',
            tecnicoNome: 'Ana Ferreira',
            prioridade: 'urgente',
            dataAgendada: hojeFmt,
            status: 'finalizado',
            laudoNum: 'KTK-2024-892110',
            dataCriacao: new Date().toLocaleString('pt-BR')
          },
          {
            id: 'OS-2024-104',
            cliente: 'Marcos Vinicius Silva',
            cpf: '345.678.901-22',
            telefone: '(11) 98234-9900',
            email: 'marcos.v@gmail.com',
            endereco: 'Rua dos Pinheiros, 450, Casa 2 - Pinheiros, São Paulo - SP',
            marca: 'Fujitsu',
            modelo: 'Airstage Inverter',
            btu: '18.000 BTU',
            tipoEq: 'Split Hi-Wall',
            tipoServ: 'Recarga de Gás Refrigerante',
            desc: 'Ar parou de refrigerar repentinamente após queda de energia. Possível micro vazamento na porca flange.',
            tecnicoId: 'rhaony',
            tecnicoNome: 'Rhaony (Gerente Geral)',
            prioridade: 'urgente',
            dataAgendada: hojeFmt,
            status: 'aberto',
            dataCriacao: new Date().toLocaleString('pt-BR')
          }
        ];
        localStorage.setItem('klimatek_os_db', JSON.stringify(dadosIniciais));
      }

      // Garante exemplos reais na Escalação (Hoje + Próximos dias) para visualização imediata em modo demonstração
      if (!localStorage.getItem('klimatek_demo_escalacao_v1')) {
        try {
          const listaAtual = JSON.parse(localStorage.getItem('klimatek_os_db') || '[]');
          const hojeISO = obterHojeISO();
          const amanhaISO = somarDiasISO(hojeISO, 1);
          const depoisAmanhaISO = somarDiasISO(hojeISO, 2);
          const demosEsc = [
            {
              id: 'OS-2026-801',
              cliente: 'Fernanda Costa (Residencial Jardins)',
              cpf: '321.654.987-00',
              telefone: '(11) 98812-3456',
              email: 'fernanda.costa@email.com',
              endereco: 'Alameda Lorena, 1420, Apto 114 - Jardins, São Paulo - SP',
              marca: 'Daikin',
              modelo: 'EcoSwing Smart R-32',
              btu: '18.000 BTU',
              tipoEq: 'Split Hi-Wall',
              tipoServ: 'Instalação de Ar Condicionado',
              desc: 'Instalação completa de Split Inverter 18.000 BTU na sala de estar com infraestrutura pronta, teste de vácuo e estanqueidade.',
              tecnicoId: 'tecnico1',
              tecnicoNome: 'Carlos Oliveira',
              prioridade: 'alta',
              dataAgendada: hojeISO,
              horaAgendada: '10:30',
              status: 'aberto',
              dataCriacao: new Date().toLocaleString('pt-BR')
            },
            {
              id: 'OS-2026-802',
              cliente: 'Clínica Vida & Saúde',
              cpf: '45.678.912/0001-34',
              telefone: '(11) 97455-2211',
              email: 'adm@clinicavidaesaude.com.br',
              endereco: 'Av. Paulista, 1842, Conj. 95 - Bela Vista, São Paulo - SP',
              marca: 'LG',
              modelo: 'Cassete 4 Vias Inverter',
              btu: '36.000 BTU',
              tipoEq: 'Cassete',
              tipoServ: 'Sistemas HVAC (Climatização, Ventilação e Exaustão)',
              desc: 'Manutenção preventiva PMOC mensal com limpeza química das serpentinas, conferência da renovação de ar e emissão de laudo ANVISA.',
              tecnicoId: 'tecnico2',
              tecnicoNome: 'Ana Ferreira',
              prioridade: 'normal',
              dataAgendada: amanhaISO,
              horaAgendada: '09:00',
              status: 'aberto',
              dataCriacao: new Date().toLocaleString('pt-BR')
            },
            {
              id: 'OS-2026-803',
              cliente: 'Paulista Corporate Tower',
              cpf: '22.333.444/0001-55',
              telefone: '(11) 96321-7788',
              email: 'manutencao@paulistacorporate.com.br',
              endereco: 'Av. Brigadeiro Faria Lima, 2277, 8º Andar - Jardim Paulistano, São Paulo - SP',
              marca: 'Midea',
              modelo: 'VRF V8 Series',
              btu: '48.000 BTU',
              tipoEq: 'Central (VRF/VRV)',
              tipoServ: 'Manutenção Corretiva / Reparo',
              desc: 'Diagnóstico de erro de comunicação na evaporadora da sala de reuniões e balanceamento de pressão do sistema VRF.',
              tecnicoId: 'tecnico1',
              tecnicoNome: 'Carlos Oliveira',
              prioridade: 'urgente',
              dataAgendada: depoisAmanhaISO,
              horaAgendada: '14:00',
              status: 'aberto',
              dataCriacao: new Date().toLocaleString('pt-BR')
            }
          ];
          demosEsc.forEach(d => {
            if (!listaAtual.some(o => o.id === d.id)) listaAtual.unshift(d);
          });
          localStorage.setItem('klimatek_os_db', JSON.stringify(listaAtual));
          localStorage.setItem('klimatek_demo_escalacao_v1', 'true');
        } catch (e) {}
      }
    }

    function obterListaOS() {
      inicializarBancoOS();
      try {
        return JSON.parse(localStorage.getItem('klimatek_os_db') || '[]');
      } catch (e) {
        return [];
      }
    }

    function salvarListaOS(lista) {
      localStorage.setItem('klimatek_os_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_os_db', lista);
    }

    function alternarMenuPortalMobile() {
      const drw = document.getElementById('portal-sidebar-drawer');
      const bg  = document.getElementById('portal-drawer-backdrop');
      if (!drw) return;
      const abrir = !drw.classList.contains('drawer-open');
      drw.classList.toggle('drawer-open', abrir);
      if (bg) bg.classList.toggle('open', abrir);
    }

    function fecharMenuPortalMobile() {
      document.getElementById('portal-sidebar-drawer')?.classList.remove('drawer-open');
      document.getElementById('portal-drawer-backdrop')?.classList.remove('open');
    }

    let laudoOSVinculadaAtual = '';
    let laudoEmRevisaoCentralNum = '';

    /* ================= NAVEGAÇÃO DE ABAS ================= */
    function trocarAbaPortal(aba) {
      if (aba === 'crm' && (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente')) {
        alert('🔒 O módulo CRM & Clientes é exclusivo da Gerência. Para cadastrar um novo cliente ou possível cliente, use o botão "Indicar Novo Cliente".');
        return;
      }
      if (aba === 'laudo' && (!tecnicoLogado || (tecnicoLogado.cargo !== 'gerente' && !laudoOSVinculadaAtual))) {
        alert('🔒 Para preencher o Laudo, abra a O.S. que você está executando em andamento e clique em "Preencher Laudo da O.S.".');
        return;
      }
      if (aba !== 'laudo') {
        laudoOSVinculadaAtual = '';
        laudoEmRevisaoCentralNum = '';
        const tabLaudoEl = document.getElementById('tab-content-laudo');
        if (tabLaudoEl) {
          tabLaudoEl.classList.remove('modo-tecnico', 'modo-os-vinculada');
        }
      }
      if (aba === 'bot-tecnico' && (!tecnicoLogado || tecnicoLogado.cargo === 'gerente')) {
        alert('🔒 O Assistente IA de Campo é exclusivo para os Técnicos.');
        return;
      }
      if (aba === 'bot-gerencia' && (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente')) {
        alert('🔒 A IA Executiva 360° é exclusiva da Gerência.');
        return;
      }
      if (aba === 'arquivo-os' && (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente')) {
        alert('🔒 O Arquivo OS é exclusivo da Gerência.');
        return;
      }
      if (aba === 'email' && (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente')) {
        alert('🔒 O módulo de E-mail da unidade é exclusivo da Gerência.');
        return;
      }
      if (aba === 'trello' && (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente')) {
        alert('🔒 O quadro Trello da unidade é exclusivo da Gerência.');
        return;
      }
      if (aba === 'gdrive' && (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente')) {
        alert('🔒 O Google Drive da unidade é exclusivo da Gerência.');
        return;
      }
      if (aba === 'whatsapp' && (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente')) {
        alert('🔒 O WhatsApp integrado da unidade é exclusivo da Gerência.');
        return;
      }
      if (aba === 'filiais' && (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente' || tecnicoLogado.isMatriz === false)) {
        alert('🔒 A Gestão de Filiais é exclusiva da Diretoria da Matriz AMPLIX.');
        return;
      }
      fecharMenuPortalMobile();
      const nomesAbas = {
        'os': 'Ordens de Serviço',
        'nova-os': 'Nova O.S.',
        'escalacao': 'Escalação',
        'agenda': 'Agenda',
        'laudo': 'Laudo PMOC',
        'laudo-visita': 'Laudo de Visita',
        'bot-tecnico': 'Assistente IA',
        'crm': 'CRM & Clientes',
        'email': 'E-mail AMPLIX',
        'trello': 'Trello Kanban',
        'gdrive': 'Google Drive',
        'whatsapp': 'WhatsApp Ao Vivo',
        'contratos': 'Contratos PMOC',
        'estoque': 'Estoque',
        'financeiro': 'Financeiro & Orç.',
        'dashboard': 'Dashboard',
        'bot-gerencia': 'IA Gerencial 360°',
        'arquivo-os': 'Arquivo OS',
        'filiais': 'Filiais AMPLIX',
        'equipe': 'Equipe & Nuvem'
      };
      const titMob = document.getElementById('portal-mobile-aba-atual');
      if (titMob) titMob.textContent = nomesAbas[aba] || 'AMPLIX ERP';
      document.querySelectorAll('.portal-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.portal-tab-content').forEach(c => c.classList.remove('active'));

      const btn = document.getElementById('tab-btn-' + aba);
      const content = document.getElementById('tab-content-' + aba);
      if (btn) btn.classList.add('active');
      if (content) content.classList.add('active');

      if (aba === 'os') {
        renderizarQuadroOS();
      } else if (aba === 'escalacao') {
        renderizarEscalacaoTecnicos();
      } else if (aba === 'crm') {
        renderizarCRM();
      } else if (aba === 'email') {
        if (typeof inicializarModuloEmailAmplix === 'function') inicializarModuloEmailAmplix();
      } else if (aba === 'trello') {
        if (typeof inicializarModuloTrelloAmplix === 'function') inicializarModuloTrelloAmplix();
      } else if (aba === 'gdrive') {
        if (typeof inicializarModuloGDriveAmplix === 'function') inicializarModuloGDriveAmplix();
      } else if (aba === 'whatsapp') {
        if (typeof inicializarModuloWhatsAppEvo === 'function') inicializarModuloWhatsAppEvo();
      } else if (aba === 'contratos') {
        renderizarContratosPMOC();
      } else if (aba === 'estoque') {
        renderizarModuloEstoque();
      } else if (aba === 'financeiro') {
        renderizarModuloFinanceiro();
      } else if (aba === 'equipe') {
        renderizarEquipeEBackup();
      } else if (aba === 'dashboard') {
        renderizarDashboardGerencial();
      } else if (aba === 'agenda') {
        renderizarAgendaTecnicos();
        if (typeof inicializarGoogleAgendaNaAba === 'function') inicializarGoogleAgendaNaAba();
      } else if (aba === 'laudo') {
        if (typeof atualizarProxDataPMOC === 'function' && !document.getElementById('l-pmoc-prox')?.value) atualizarProxDataPMOC();
        setTimeout(inicializarCanvasAssinatura, 80);
      } else if (aba === 'laudo-visita') {
        if (typeof renderizarModuloLaudoVisita === 'function') renderizarModuloLaudoVisita();
      } else if (aba === 'bot-tecnico') {
        if (typeof inicializarBotTecnico === 'function') inicializarBotTecnico();
      } else if (aba === 'bot-gerencia') {
        if (typeof inicializarBotGerencia === 'function') inicializarBotGerencia();
      } else if (aba === 'arquivo-os') {
        if (typeof renderizarArquivoOS === 'function') renderizarArquivoOS();
      } else if (aba === 'filiais') {
        if (typeof renderizarGestaoFiliais === 'function') renderizarGestaoFiliais();
      }
    }

    /* ================= GESTÃO DE MODAIS ================= */
    function abrirZoomSelo(src, titulo, desc) {
      const img = document.getElementById('zoom-selo-img');
      const tit = document.getElementById('zoom-selo-titulo');
      const dsc = document.getElementById('zoom-selo-desc');
      if (img) img.src = src;
      if (tit) tit.textContent = titulo || 'Selo INTUIX 2026';
      if (dsc) dsc.textContent = desc || '';
      abrirModal('modal-zoom-selo');
    }

    function fecharTodosModais() {
      document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
      document.getElementById('portal-sidebar-drawer')?.classList.remove('open');
      document.getElementById('portal-drawer-backdrop')?.classList.remove('open');
      document.getElementById('hamburger')?.classList.remove('open');
      document.getElementById('nav-mobile')?.classList.remove('open');
      document.body.style.overflow = '';
    }

    function abrirModal(id) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    }

    function fecharModal(id) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('active');
      }
      // Ao fechar o Portal ERP ou o Portal do Cliente, fecha sub-janelas empilhadas
      // (Se um Gerente estiver dentro do ERP inspecionando o Portal do Cliente, fecha só o Portal do Cliente e mantém o ERP aberto!)
      const erpAbertoPorBaixo = id === 'modal-portal-cliente' && document.getElementById('modal-portal')?.classList.contains('active');
      if (id === 'modal-portal' || (id === 'modal-portal-cliente' && !erpAbertoPorBaixo)) {
        fecharTodosModais();
        if (!document.body.classList.contains('pcli-app-mode') && window.location.search) {
          try {
            const p = new URLSearchParams(window.location.search);
            if (p.has('orc') || p.has('laudo') || p.has('cliente') || p.has('os') || p.has('d') || p.has('portal_cliente')) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
          } catch (e) {}
        }
      } else {
        const aindaAberto = document.querySelector('.modal-overlay.active');
        if (!aindaAberto) document.body.style.overflow = '';
      }
      if (id === 'modal-aprovar-orcamento-cliente' && window.location.search.includes('orc=')) {
        try { window.history.replaceState({}, document.title, window.location.pathname); } catch (e) {}
      }
    }

    // Evita bug de bfcache (botão Voltar do navegador/celular ressuscitando a última janela aberta na página inicial)
    window.addEventListener('pageshow', function(e) {
      const isStandalone = typeof estaEmModoStandalonePWA === 'function' && estaEmModoStandalonePWA();
      if (e.persisted && !isStandalone && !document.body.classList.contains('pcli-app-mode')) {
        fecharTodosModais();
      }
    });

    // Se voltar para uma âncora da página inicial (#hero, #servicos, etc.), limpa qualquer janela solta
    window.addEventListener('hashchange', function() {
      const h = (window.location.hash || '').toLowerCase();
      const homeAnchors = ['', '#', '#hero', '#servicos', '#servico-hvac', '#calculadora', '#loja', '#porque', '#certificacoes', '#contato'];
      if (homeAnchors.includes(h) && !document.body.classList.contains('pcli-app-mode')) {
        fecharTodosModais();
      }
    });

    // Fechar modais ao clicar no overlay escuro (exceto redefinição obrigatória de senha)
    document.addEventListener('click', function(e) {
      if (e.target && e.target.classList.contains('modal-overlay')) {
        if (e.target.id === 'modal-troca-senha-obrigatoria') return;
        fecharModal(e.target.id);
      }
    });

    // Fechar com a tecla ESC (exceto redefinição obrigatória de senha)
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => {
          if (m.id === 'modal-troca-senha-obrigatoria') return;
          fecharModal(m.id);
        });
      }
    });

    /* ================= LOGIN & ACESSO ================= */
    function configurarModalLoginVisual(modoFilial = false) {
      const box = document.getElementById('modal-login');
      if (!box) return;
      const tag = box.querySelector('.modal-tag');
      const title = document.getElementById('login-title');
      const sub = box.querySelector('.modal-subtitle');
      const inpUser = document.getElementById('login-user');
      if (modoFilial) {
        if (tag) tag.textContent = '🏢 Acesso Exclusivo • Rede de Filiais';
        if (title) title.textContent = 'Portal da Filial AMPLIX';
        if (sub) sub.textContent = 'Digite o login e senha da sua filial para acessar o sistema 100% isolado da sua unidade.';
        if (inpUser) inpUser.placeholder = 'login.filial';
      } else {
        if (tag) tag.textContent = '🔧 Acesso Restrito';
        if (title) title.textContent = 'Portal do Técnico';
        if (sub) sub.textContent = 'Faça login com suas credenciais da equipe AMPLIX.';
        if (inpUser) inpUser.placeholder = 'seu.usuario';
      }
    }

    function abrirPortalTecnico(e) {
      if (e) e.preventDefault();
      document.getElementById('hamburger').classList.remove('open');
      document.getElementById('nav-mobile').classList.remove('open');

      if (tecnicoLogado) {
        abrirModal('modal-portal');
        renderizarQuadroOS();
      } else {
        configurarModalLoginVisual(false);
        abrirModal('modal-login');
        setTimeout(() => document.getElementById('login-user').focus(), 300);
      }
    }

    function abrirPortalFilial(e) {
      if (e) e.preventDefault();
      document.getElementById('hamburger').classList.remove('open');
      document.getElementById('nav-mobile').classList.remove('open');

      if (tecnicoLogado && tecnicoLogado.isMatriz === false) {
        abrirModal('modal-portal');
        renderizarQuadroOS();
      } else {
        configurarModalLoginVisual(true);
        abrirModal('modal-login');
        setTimeout(() => document.getElementById('login-user').focus(), 300);
      }
    }

    function obterEstadoBloqueioLogin() {
      try { return JSON.parse(localStorage.getItem('klimatek_login_lock') || '{"tentativas":0,"bloqueadoAte":0}'); }
      catch (e) { return { tentativas: 0, bloqueadoAte: 0 }; }
    }

    let unidadeInspecionadaMatriz = null;

    function obterUnidadeAtivaERP() {
      if (unidadeInspecionadaMatriz && unidadeInspecionadaMatriz.id) return unidadeInspecionadaMatriz.id;
      return (tecnicoLogado && tecnicoLogado.unidadeId) ? tecnicoLogado.unidadeId : 'matriz';
    }

    function completarSessaoAutenticada(encontrado) {
      unidadeInspecionadaMatriz = null;
      const bannerInsp = document.getElementById('banner-inspecao-filial');
      if (bannerInsp) bannerInsp.style.display = 'none';

      const uidLogin = encontrado.unidadeId || 'matriz';
      const isMatrizUser = (encontrado.isMatriz !== false) && uidLogin === 'matriz';
      encontrado.unidadeId = uidLogin;
      encontrado.unidadeNome = encontrado.unidadeNome || (isMatrizUser ? 'AMPLIX Matriz' : uidLogin);
      encontrado.isMatriz = isMatrizUser;

      // ISOLAMENTO TOTAL NO NAVEGADOR: se trocou de unidade (ex: Matriz ↔ Filial), limpa cache local antes de sincronizar!
      const ultimaUnidadeLocal = localStorage.getItem('amplix_ultima_unidade_local') || 'matriz';
      if (ultimaUnidadeLocal !== uidLogin && typeof limparCacheLocalUnidade === 'function') {
        limparCacheLocalUnidade();
      }
      localStorage.setItem('amplix_ultima_unidade_local', uidLogin);
      if (typeof carregarPerfilUnidadeAtivaAmplix === 'function') carregarPerfilUnidadeAtivaAmplix();

      tecnicoLogado = encontrado;
      const erro = document.getElementById('login-error');
      if (erro) erro.classList.remove('show');
      const inpP = document.getElementById('login-pass');
      const inpU = document.getElementById('login-user');
      if (inpP) inpP.value = '';
      if (inpU) inpU.value = '';

      const isGerente = (encontrado.cargo === 'gerente');
      const badge = document.getElementById('tech-badge');
      const sufixoUnidade = isMatrizUser ? 'Matriz' : encontrado.unidadeNome;
      if (isGerente) {
        badge.textContent = `${isMatrizUser ? '👑' : '🏢'} ${encontrado.nome} • ${sufixoUnidade}`;
        badge.style.background = 'rgba(234, 179, 8, 0.15)';
        badge.style.borderColor = '#eab308';
        badge.style.color = '#a16207';
        document.getElementById('tab-btn-nova-os').style.display = 'inline-flex';
        const btnLaudoG = document.getElementById('tab-btn-laudo');
        if (btnLaudoG) btnLaudoG.style.display = 'inline-flex';
        document.getElementById('tab-btn-crm').style.display = 'inline-flex';
        const btnEmailG = document.getElementById('tab-btn-email');
        if (btnEmailG) btnEmailG.style.display = 'inline-flex';
        const btnTrelloG = document.getElementById('tab-btn-trello');
        if (btnTrelloG) btnTrelloG.style.display = 'inline-flex';
        const btnDriveG = document.getElementById('tab-btn-gdrive');
        if (btnDriveG) btnDriveG.style.display = 'inline-flex';
        const btnSrG = document.getElementById('tab-btn-suporte-remoto');
        if (btnSrG) btnSrG.style.display = 'inline-flex';
        const btnPipG = document.getElementById('tab-btn-pipeline-externo');
        if (btnPipG) btnPipG.style.display = 'inline-flex';
        const btnWppG = document.getElementById('tab-btn-whatsapp');
        if (btnWppG) btnWppG.style.display = 'inline-flex';
        const btnTelG = document.getElementById('tab-btn-telefone');
        if (btnTelG) btnTelG.style.display = 'inline-flex';
        document.getElementById('tab-btn-indicar-cliente').style.display = 'none';
        const btnBotTecG = document.getElementById('tab-btn-bot-tecnico');
        if (btnBotTecG) btnBotTecG.style.display = 'none';
        document.getElementById('tab-btn-contratos').style.display = 'inline-flex';
        document.getElementById('tab-btn-estoque').style.display = 'inline-flex';
        document.getElementById('tab-btn-financeiro').style.display = 'inline-flex';
        document.getElementById('tab-btn-dashboard').style.display = 'inline-flex';
        const btnBotGerG = document.getElementById('tab-btn-bot-gerencia');
        if (btnBotGerG) btnBotGerG.style.display = 'inline-flex';
        const btnPushGerG = document.getElementById('tab-btn-enviar-push');
        if (btnPushGerG) btnPushGerG.style.display = 'inline-flex';
        const btnArqOsG = document.getElementById('tab-btn-arquivo-os');
        if (btnArqOsG) btnArqOsG.style.display = 'inline-flex';
        const btnPCliGerG = document.getElementById('tab-btn-portal-cliente-gerente');
        if (btnPCliGerG) btnPCliGerG.style.display = 'inline-flex';
        const btnFiliaisG = document.getElementById('tab-btn-filiais');
        if (btnFiliaisG) btnFiliaisG.style.display = isMatrizUser ? 'inline-flex' : 'none';
        document.getElementById('tab-btn-equipe').style.display = 'inline-flex';
        const lblDir = document.getElementById('sidebar-lbl-diretoria');
        if (lblDir) lblDir.style.display = '';
        const btnAtalhoBkp = document.getElementById('btn-atalho-backup');
        if (btnAtalhoBkp) btnAtalhoBkp.style.display = 'inline-flex';
        const btnCopiarLinkG = document.getElementById('btn-copiar-link-gerente');
        if (btnCopiarLinkG) btnCopiarLinkG.style.display = 'inline-flex';
        const btnMobCopiarLinkG = document.getElementById('btn-mobile-copiar-link');
        if (btnMobCopiarLinkG) btnMobCopiarLinkG.style.display = '';
        const btnStatusNuvemG = document.getElementById('btn-status-nuvem');
        if (btnStatusNuvemG) btnStatusNuvemG.style.display = '';
        const btnMobNuvemG = document.getElementById('btn-mobile-nuvem');
        if (btnMobNuvemG) btnMobNuvemG.style.display = '';
        const btnMobBkpG = document.getElementById('btn-mobile-backup');
        if (btnMobBkpG) btnMobBkpG.style.display = '';
        document.getElementById('box-filtro-tecnico-gerente').style.display = 'flex';
      } else {
        badge.textContent = `🔧 ${encontrado.nome} • ${sufixoUnidade}`;
        badge.style.background = 'var(--cyan-dim)';
        badge.style.borderColor = 'var(--glass-border)';
        badge.style.color = 'var(--cyan)';
        document.getElementById('tab-btn-nova-os').style.display = 'none';
        const btnLaudoT = document.getElementById('tab-btn-laudo');
        if (btnLaudoT) btnLaudoT.style.display = 'none';
        document.getElementById('tab-btn-crm').style.display = 'none';
        const btnEmailT = document.getElementById('tab-btn-email');
        if (btnEmailT) btnEmailT.style.display = 'none';
        const btnTrelloT = document.getElementById('tab-btn-trello');
        if (btnTrelloT) btnTrelloT.style.display = 'none';
        const btnDriveT = document.getElementById('tab-btn-gdrive');
        if (btnDriveT) btnDriveT.style.display = 'none';
        const btnSrT = document.getElementById('tab-btn-suporte-remoto');
        if (btnSrT) btnSrT.style.display = 'none';
        const btnPipT = document.getElementById('tab-btn-pipeline-externo');
        if (btnPipT) btnPipT.style.display = 'none';
        const btnWppT = document.getElementById('tab-btn-whatsapp');
        if (btnWppT) btnWppT.style.display = 'none';
        const btnTelT = document.getElementById('tab-btn-telefone');
        if (btnTelT) btnTelT.style.display = 'none';
        document.getElementById('tab-btn-indicar-cliente').style.display = 'inline-flex';
        const btnBotTecT = document.getElementById('tab-btn-bot-tecnico');
        if (btnBotTecT) btnBotTecT.style.display = 'inline-flex';
        if (typeof resetarEstadoBotTecnico === 'function') resetarEstadoBotTecnico();
        document.getElementById('tab-btn-contratos').style.display = 'none';
        document.getElementById('tab-btn-estoque').style.display = 'none';
        document.getElementById('tab-btn-financeiro').style.display = 'none';
        document.getElementById('tab-btn-dashboard').style.display = 'none';
        const btnBotGerT = document.getElementById('tab-btn-bot-gerencia');
        if (btnBotGerT) btnBotGerT.style.display = 'none';
        const btnPushGerT = document.getElementById('tab-btn-enviar-push');
        if (btnPushGerT) btnPushGerT.style.display = 'none';
        const btnArqOsT = document.getElementById('tab-btn-arquivo-os');
        if (btnArqOsT) btnArqOsT.style.display = 'none';
        const btnPCliGerT = document.getElementById('tab-btn-portal-cliente-gerente');
        if (btnPCliGerT) btnPCliGerT.style.display = 'none';
        const btnFiliaisT = document.getElementById('tab-btn-filiais');
        if (btnFiliaisT) btnFiliaisT.style.display = 'none';
        document.getElementById('tab-btn-equipe').style.display = 'none';
        const lblDir = document.getElementById('sidebar-lbl-diretoria');
        if (lblDir) lblDir.style.display = 'none';
        const btnAtalhoBkp = document.getElementById('btn-atalho-backup');
        if (btnAtalhoBkp) btnAtalhoBkp.style.display = 'none';
        const btnCopiarLinkT = document.getElementById('btn-copiar-link-gerente');
        if (btnCopiarLinkT) btnCopiarLinkT.style.display = 'none';
        const btnMobCopiarLinkT = document.getElementById('btn-mobile-copiar-link');
        if (btnMobCopiarLinkT) btnMobCopiarLinkT.style.display = 'none';
        const btnStatusNuvemT = document.getElementById('btn-status-nuvem');
        if (btnStatusNuvemT) btnStatusNuvemT.style.display = 'none';
        const btnMobNuvemT = document.getElementById('btn-mobile-nuvem');
        if (btnMobNuvemT) btnMobNuvemT.style.display = 'none';
        const btnMobBkpT = document.getElementById('btn-mobile-backup');
        if (btnMobBkpT) btnMobBkpT.style.display = 'none';
        document.getElementById('box-filtro-tecnico-gerente').style.display = 'none';
      }
      sincronizarSelectsTecnicos();

      const lTec = document.getElementById('l-tecnico');
      if (lTec) lTec.value = encontrado.nome;

      if (typeof ativarModoPWAAutorizado === 'function') ativarModoPWAAutorizado(encontrado);
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
      modoCampoOSAtivo = false;
      if (typeof atualizarEstadoBotaoPush === 'function') atualizarEstadoBotaoPush();
      if (isGerente) {
        setTimeout(() => {
          if (typeof verificarEmergenciasGerente === 'function') verificarEmergenciasGerente();
          if (typeof verificarEventosTempoRealGerente === 'function') verificarEventosTempoRealGerente(true);
        }, 400);
      } else {
        setTimeout(() => {
          if (typeof verificarNovasOSTecnico === 'function') verificarNovasOSTecnico(true);
          if (typeof verificarMensagensTecnicoPush === 'function') verificarMensagensTecnicoPush(true);
          if (typeof verificarAvisosPushTecnico === 'function') verificarAvisosPushTecnico();
        }, 300);
      }

      fecharModal('modal-login');
      if (typeof registrarAuditoria === 'function') registrarAuditoria('LOGIN_OK', `Acesso ao portal (${encontrado.cargo})`);
      if (typeof iniciarMonitorInatividade === 'function') iniciarMonitorInatividade();
      trocarAbaPortal('os');
      renderizarQuadroOS();
      if (typeof atualizarBadgeLaudosVisita === 'function') atualizarBadgeLaudosVisita();
      if (typeof puxarTudoDaNuvem === 'function') {
        setTimeout(() => puxarTudoDaNuvem(true), 120);
      }
      setTimeout(() => abrirModal('modal-portal'), 100);
    }

    async function fazerLogin() {
      const usuario = document.getElementById('login-user').value.trim().toLowerCase();
      const senha   = document.getElementById('login-pass').value.trim();
      const erro    = document.getElementById('login-error');

      // Verifica bloqueio por força bruta
      const lock = obterEstadoBloqueioLogin();
      const agora = Date.now();
      if (lock.bloqueadoAte && agora < lock.bloqueadoAte) {
        const seg = Math.ceil((lock.bloqueadoAte - agora) / 1000);
        erro.textContent = `🔒 Muitas tentativas incorretas. Aguarde ${seg}s para tentar novamente.`;
        erro.classList.add('show');
        return;
      }

      let encontrado = null;
      let precisaTrocarServer = false;
      try {
        const resAuth = await fetch('/api/cloud/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario, senha })
        });
        const dataAuth = await resAuth.json().catch(() => ({}));
        if (resAuth.ok && dataAuth.ok && dataAuth.usuario && dataAuth.token) {
          salvarTokenAuthERP(dataAuth.token);
          encontrado = dataAuth.usuario;
          precisaTrocarServer = Boolean(dataAuth.precisaTrocarSenha);
        }
      } catch (errNet) {
        erro.textContent = '⚠️ Sem conexão com o servidor de autenticação. Tente novamente.';
        erro.classList.add('show');
        return;
      }

      if (encontrado) {
        localStorage.removeItem('klimatek_login_lock');
        erro.textContent = 'Usuário ou senha incorretos. Tente novamente.';
        if (precisaTrocarServer || encontrado.precisaTrocarSenha) {
          abrirModalTrocaSenhaObrigatoria(encontrado, senha);
          return;
        }
        completarSessaoAutenticada(encontrado);
        if (typeof sincronizarDaNuvem === 'function') sincronizarDaNuvem(false);
      } else {
        const novasTentativas = (lock.tentativas || 0) + 1;
        if (novasTentativas >= LOGIN_MAX_TENTATIVAS) {
          localStorage.setItem('klimatek_login_lock', JSON.stringify({ tentativas: 0, bloqueadoAte: agora + LOGIN_BLOQUEIO_MS }));
          erro.textContent = `🔒 5 tentativas inválidas. Login bloqueado por 2 minutos por segurança.`;
        } else {
          localStorage.setItem('klimatek_login_lock', JSON.stringify({ tentativas: novasTentativas, bloqueadoAte: 0 }));
          erro.textContent = `Usuário ou senha incorretos (${novasTentativas}/${LOGIN_MAX_TENTATIVAS}).`;
        }
        erro.classList.add('show');
        document.getElementById('login-pass').value = '';
        document.getElementById('login-pass').focus();
        const box = document.querySelector('#modal-login .modal-box');
        if (box) {
          box.style.animation = 'none';
          setTimeout(() => { box.style.animation = ''; }, 10);
        }
      }
    }

    let usuarioPendenteTrocaSenha = null;
    let senhaAnteriorPendenteTroca = '';

    function abrirModalTrocaSenhaObrigatoria(usuarioObj, senhaAtualDigitada) {
      usuarioPendenteTrocaSenha = usuarioObj;
      senhaAnteriorPendenteTroca = String(senhaAtualDigitada || '');
      fecharModal('modal-login');
      const nomeEl = document.getElementById('troca-obg-usuario-nome');
      if (nomeEl) nomeEl.textContent = `${usuarioObj.nome || usuarioObj.usuario} (${usuarioObj.usuario})`;
      const s1 = document.getElementById('troca-obg-senha1');
      const s2 = document.getElementById('troca-obg-senha2');
      const err = document.getElementById('troca-obg-erro');
      if (s1) s1.value = '';
      if (s2) s2.value = '';
      if (err) { err.textContent = ''; err.style.display = 'none'; }
      abrirModal('modal-troca-senha-obrigatoria');
      setTimeout(() => s1?.focus(), 180);
    }

    function cancelarTrocaSenhaObrigatoria() {
      usuarioPendenteTrocaSenha = null;
      senhaAnteriorPendenteTroca = '';
      if (typeof desativarModoPWA === 'function') desativarModoPWA();
      fecharTodosModais();
    }

    async function salvarNovaSenhaObrigatoria(e) {
      if (e) e.preventDefault();
      if (!usuarioPendenteTrocaSenha) return;
      const s1 = (document.getElementById('troca-obg-senha1')?.value || '').trim();
      const s2 = (document.getElementById('troca-obg-senha2')?.value || '').trim();
      const err = document.getElementById('troca-obg-erro');
      const btn = document.getElementById('btn-troca-obg-salvar');
      const mostrarErro = (msg) => { if (err) { err.textContent = msg; err.style.display = 'block'; } };
      if (err) err.style.display = 'none';

      if (s1.length < 8) {
        mostrarErro('A nova senha deve ter no mínimo 8 caracteres.');
        return;
      }
      if (!/[A-Za-z]/.test(s1) || !/\d/.test(s1)) {
        mostrarErro('Use letras e números na nova senha para maior segurança.');
        return;
      }
      if (s1 !== s2) {
        mostrarErro('As duas senhas digitadas não conferem.');
        return;
      }
      if (senhaAnteriorPendenteTroca && s1 === senhaAnteriorPendenteTroca) {
        mostrarErro('A nova senha precisa ser diferente da senha anterior.');
        return;
      }
      if (await verificarSenhaHash(s1, usuarioPendenteTrocaSenha.senhaHash)) {
        mostrarErro('A nova senha precisa ser diferente da senha atual.');
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = '🔐 Criptografando...'; }
      try {
        const tok = obterTokenAuthERP();
        const resRedef = await fetch('/api/cloud/auth/redefinir', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tok },
          body: JSON.stringify({ novaSenha: s1 })
        });
        const dataRedef = await resRedef.json().catch(() => ({}));
        if (!resRedef.ok || !dataRedef.ok) {
          mostrarErro(dataRedef.error || 'Falha ao redefinir a senha no servidor.');
          return;
        }
        if (dataRedef.token) salvarTokenAuthERP(dataRedef.token);
        const atualizado = dataRedef.usuario || { ...usuarioPendenteTrocaSenha, precisaTrocarSenha: false };
        if (typeof registrarAuditoria === 'function') {
          registrarAuditoria('SENHA_REDEFINIDA_SEGURANCA', `Usuário ${atualizado.usuario} migrou para hash PBKDF2 com salt único`);
        }
        usuarioPendenteTrocaSenha = null;
        senhaAnteriorPendenteTroca = '';
        fecharModal('modal-troca-senha-obrigatoria');
        completarSessaoAutenticada(atualizado);
        if (typeof sincronizarDaNuvem === 'function') sincronizarDaNuvem(false);
      } catch (errR) {
        mostrarErro('Sem conexão com o servidor. Tente novamente.');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🔐 Salvar Nova Senha e Entrar'; }
      }
    }

    function compartilharLinkLojaEquipe(btnEl) {
      const texto =
        '❄️ *Loja Oficial AMPLIX — Ar-Condicionado Inverter*\n\n' +
        'Confira nosso catálogo completo com modelos Split Inverter, Piso Teto, Cassete e Multi Split (com opção de instalação profissional e garantia digital QR Code):\n\n' +
        '🛒 https://www.grupoamplix.com.br/loja';
      const confirmar = () => {
        if (btnEl) {
          const orig = btnEl.dataset.origText || btnEl.textContent.trim();
          btnEl.dataset.origText = orig;
          btnEl.textContent = '✅ Copiado!';
          setTimeout(() => { btnEl.textContent = orig; }, 2000);
        } else {
          alert('✅ Link da Loja AMPLIX copiado! Agora é só colar no WhatsApp.');
        }
      };
      const copiarFallback = () => {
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
        navigator.clipboard.writeText(texto).then(confirmar).catch(copiarFallback);
      } else {
        copiarFallback();
      }
    }

    function copiarLinkSiteGerente(btnEl) {
      const texto = 'AMPLIX — Instalação, Manutenção de Ar-Condicionado e Sistemas HVAC https://share.google/kO78zVQq44XgBDV4i';
      const confirmar = () => {
        if (btnEl) {
          const orig = btnEl.dataset.origText || btnEl.textContent.trim();
          btnEl.dataset.origText = orig;
          btnEl.textContent = '✅ Copiado!';
          setTimeout(() => { btnEl.textContent = orig; }, 2000);
        } else {
          alert('✅ Link AMPLIX copiado! Agora é só colar no WhatsApp.');
        }
      };
      const copiarFallback = () => {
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
        navigator.clipboard.writeText(texto).then(confirmar).catch(copiarFallback);
      } else {
        copiarFallback();
      }
    }

    function abrirModalSuporteRemotoAmplix() {
      fecharMenuPortalMobile();
      const inpCod = document.getElementById('sr-codigo-12');
      const inpMot = document.getElementById('sr-motivo');
      if (inpCod) inpCod.value = '';
      if (inpMot) inpMot.value = '';
      abrirModal('modal-suporte-remoto');
    }

    function mascararCodigoGoogleRemote(inp) {
      if (!inp) return;
      const d = String(inp.value || '').replace(/\D/g, '').slice(0, 12);
      inp.value = d.replace(/(\d{4})(?=\d)/g, '$1 ');
    }

    function enviarCodigoSuporteRemotoWhatsApp() {
      const cod = (document.getElementById('sr-codigo-12')?.value || '').trim();
      const dig = cod.replace(/\D/g, '');
      if (dig.length < 12) {
        alert('Digite ou cole o código completo de 12 dígitos gerado no Google Remote Support.');
        document.getElementById('sr-codigo-12')?.focus();
        return;
      }
      const motivo = (document.getElementById('sr-motivo')?.value || '').trim();
      const unid = (tecnicoLogado && tecnicoLogado.unidadeNome) ? tecnicoLogado.unidadeNome : 'Unidade AMPLIX';
      const usr = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : 'Gerente';
      const msg =
        `🎧 *PEDIDO DE SUPORTE REMOTO — REDE AMPLIX*\n\n` +
        `🏢 *Unidade:* ${unid}\n` +
        `👤 *Responsável:* ${usr}\n` +
        `🔑 *Código Google Remote:* *${cod}*\n` +
        (motivo ? `📝 *Motivo:* ${motivo}\n` : '') +
        `\n🖥️ Acesse https://remotedesktop.google.com/support para conectar na minha tela!`;
      window.open(`https://wa.me/5511998695746?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    let perfilUnidadeAtivaAmplix = null;

    function obterCabecalhoUnidadePDF() {
      const padrao = {
        id: 'matriz',
        isMatriz: true,
        nome: 'AMPLIX Climatização',
        razaoSocial: 'Rhaony Moura Ferraz',
        cnpj: '26.265.129/0001-15',
        endereco: 'São João da Boa Vista - SP',
        cidade: 'São João da Boa Vista - SP',
        responsavel: 'Rhaony Moura Ferraz',
        whatsappAtendimento: '(11) 99869-5746',
        emailAtendimento: 'contato@grupoamplix.com.br'
      };
      let p = perfilUnidadeAtivaAmplix;
      if (!p) {
        try { p = JSON.parse(localStorage.getItem('amplix_unidade_perfil_ativo') || 'null'); } catch (e) {}
      }
      if (!p || typeof p !== 'object') return padrao;
      const nome = (p.nome || padrao.nome).trim();
      const razaoSocial = (p.razaoSocial || nome || padrao.razaoSocial).trim();
      const cnpj = (p.cnpj || (p.isMatriz ? padrao.cnpj : '')).trim();
      const endereco = (p.endereco || p.cidade || (p.isMatriz ? padrao.endereco : '')).trim();
      const cidade = (p.cidade || (p.isMatriz ? padrao.cidade : '')).trim();
      const responsavel = (p.responsavel || (p.isMatriz ? padrao.responsavel : '')).trim();
      const whatsapp = (p.whatsappAtendimento || (p.isMatriz ? padrao.whatsappAtendimento : '')).trim() || padrao.whatsappAtendimento;
      const email = (p.emailAtendimento || (p.isMatriz ? padrao.emailAtendimento : '')).trim() || padrao.emailAtendimento;
      return { ...p, nome, razaoSocial, cnpj, endereco, cidade, responsavel, whatsappAtendimento: whatsapp, emailAtendimento: email };
    }

    async function carregarPerfilUnidadeAtivaAmplix() {
      try {
        if (typeof obterHeadersNuvem !== 'function') return null;
        const headers = obterHeadersNuvem(false);
        if (!headers.Authorization) return null;
        const res = await fetch('/api/cloud/unidade-perfil', { headers });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && data.perfil) {
          perfilUnidadeAtivaAmplix = data.perfil;
          try { localStorage.setItem('amplix_unidade_perfil_ativo', JSON.stringify(data.perfil)); } catch (e) {}
          return data.perfil;
        }
      } catch (e) {}
      return null;
    }

    function fazerLogout() {
      tecnicoLogado = null;
      perfilUnidadeAtivaAmplix = null;
      try { localStorage.removeItem('amplix_unidade_perfil_ativo'); } catch (e) {}
      limparTokenAuthERP();
      if (typeof resetarEstadoBotTecnico === 'function') resetarEstadoBotTecnico();
      if (typeof resetarEstadoBotGerencia === 'function') resetarEstadoBotGerencia();
      if (typeof desativarModoPWA === 'function') desativarModoPWA();
      fecharTodosModais();
    }

    // Sincroniza automaticamente as cidades atendidas no rodapé público com a rede AMPLIX (Matriz + Filiais ativas)
    (function sincronizarCidadesRodapeAmplix() {
      const render = async () => {
        const listEl = document.getElementById('footer-cidades-list');
        const countEl = document.getElementById('footer-cidades-count');
        if (!listEl) return;
        try {
          const res = await fetch('/api/cloud/cobertura-publica');
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok || !Array.isArray(data.cidades) || !data.cidades.length) return;
          window.amplixCoberturaPublicaCache = data.cidades;
          if (countEl) countEl.textContent = `${data.cidades.length} cidades atendidas`;
          const esc = (s) => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
          listEl.innerHTML = data.cidades.map(item => {
            const slug = String(item.cidade || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
            const href = `/ar-condicionado/${encodeURIComponent(slug)}`;
            return `<a class="footer-cidade-pill" href="${href}" title="Ar-Condicionado em ${esc(item.cidade)} — ${esc(item.unidade)}">${esc(item.cidade)}</a>`;
          }).join('');

          // Popula também os seletores de cidade do Formulário de Orçamento e da Calculadora de BTUs
          const ordenadas = [...data.cidades].sort((a, b) => String(a.cidade || '').localeCompare(String(b.cidade || ''), 'pt-BR'));
          const optsHtml =
            ordenadas.map(item => `<option value="${esc(item.cidade)}">${esc(item.cidade)}</option>`).join('') +
            '<option value="__CENTRAL__">Outra cidade (Atendimento Central AMPLIX)</option>';
          const selContato = document.getElementById('contato-cidade');
          if (selContato) selContato.innerHTML = '<option value="">Selecione sua cidade *</option>' + optsHtml;
          const selBtu = document.getElementById('btu-lead-cidade');
          if (selBtu) selBtu.innerHTML = '<option value="">Selecione sua cidade *</option>' + optsHtml;
          const selLoja = document.getElementById('loja-lead-cidade');
          if (selLoja) selLoja.innerHTML = '<option value="">Selecione sua cidade *</option>' + optsHtml;
        } catch (e) {}
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', render, { once: true });
      } else {
        render();
      }
    })();

    // Lazy-load do vídeo 1080p da vitrine AMPLIX apenas quando o usuário rolar próximo dele (economiza 5,7 MB no carregamento inicial)
    (function lazyLoadVideoVitrineAmplix() {
      const init = () => {
        const vid = document.getElementById('why-video-player');
        if (!vid || !vid.dataset || !vid.dataset.src) return;
        const ativar = () => {
          if (vid.dataset.loaded) return;
          vid.dataset.loaded = '1';
          const src = document.createElement('source');
          src.src = vid.dataset.src;
          src.type = 'video/mp4';
          vid.appendChild(src);
          vid.load();
          vid.play().catch(() => {});
        };
        if ('IntersectionObserver' in window) {
          const io = new IntersectionObserver((entries) => {
            if (entries.some(e => e.isIntersecting)) {
              ativar();
              io.disconnect();
            }
          }, { rootMargin: '320px 0px' });
          io.observe(vid);
        } else {
          ativar();
        }
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
      } else {
        init();
      }
    })();
