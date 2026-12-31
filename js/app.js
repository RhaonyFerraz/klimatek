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
      const link = 'https://klimatek.com.br/locacao';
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
      const link = 'https://klimatek.com.br/franquias';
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
      const link = 'https://klimatek.com.br/cursos';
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
      return `${txt}\n\n—\n*AMPLIX Climatização & Sistemas HVAC*\n📲 Canal Oficial: ${AMPLIX_WA_FORMATADO}\n🌐 https://klimatek.com.br`;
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
        '🛒 https://klimatek.com.br/loja';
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

    let perfilUnidadeAtivaAmplix = null;

    function obterCabecalhoUnidadePDF() {
      const padrao = {
        id: 'matriz',
        isMatriz: true,
        nome: 'AMPLIX Climatização',
        razaoSocial: 'Rhaony Moura Ferraz',
        cnpj: '26.265.129/0001-15',
        endereco: 'Rua Antonio Luiz Pires, 1359 — Itobi/SP',
        cidade: 'Itobi - SP',
        responsavel: 'Rhaony Moura Ferraz',
        whatsappAtendimento: '(11) 99869-5746',
        emailAtendimento: 'contato@klimatek.com.br'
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
            const msg = `Olá! Gostaria de um orçamento AMPLIX em ${item.cidade}.`;
            const href = `https://wa.me/${encodeURIComponent(item.whatsapp || '5511998695746')}?text=${encodeURIComponent(msg)}`;
            return `<a class="footer-cidade-pill" href="${href}" target="_blank" rel="noopener" title="Atendimento ${esc(item.unidade)}">${esc(item.cidade)}</a>`;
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

    /* ================= FILTROS E RENDERIZAÇÃO DE O.S. ================= */
    function filtrarStatusOS(status, btn) {
      filtroStatusOSAtual = status;
      document.querySelectorAll('.os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarQuadroOS();
    }

    function renderizarQuadroOS() {
      if (!tecnicoLogado) return;
      const todasOS = obterListaOS();
      const container = document.getElementById('os-cards-container');
      const isGerente = (tecnicoLogado.cargo === 'gerente');

      // Filtro de técnico
      let filtroTecnico = 'todos';
      const selTec = document.getElementById('os-filtro-tecnico');
      if (isGerente && selTec) {
        filtroTecnico = selTec.value;
      }

      // Atualiza contador do Arquivo OS no menu lateral da Gerência
      const badgeArq = document.getElementById('badge-arquivo-os');
      if (badgeArq) {
        badgeArq.textContent = todasOS.filter(o => o && o.arquivada === true).length;
      }

      // Se for técnico comum, só vê as dele! Se for Rhaony, obedece o seletor (e oculta O.S. arquivadas do quadro ativo)
      let listaBase = todasOS.filter(os => {
        if (os && os.arquivada === true) return false;
        if (!isGerente) {
          return os.tecnicoId === tecnicoLogado.usuario;
        }
        if (filtroTecnico !== 'todos') {
          return os.tecnicoId === filtroTecnico;
        }
        return true;
      });

      // Atualizar contadores
      const cAberto     = listaBase.filter(o => o.status === 'aberto').length;
      const cAndamento  = listaBase.filter(o => o.status === 'andamento').length;
      const cFinalizado = listaBase.filter(o => o.status === 'finalizado').length;
      const cTodos      = listaBase.length;

      document.getElementById('count-todos').textContent = cTodos;
      document.getElementById('count-aberto').textContent = cAberto;
      document.getElementById('count-andamento').textContent = cAndamento;
      document.getElementById('count-finalizado').textContent = cFinalizado;
      document.getElementById('badge-os-pendentes').textContent = (cAberto + cAndamento);
      if (typeof atualizarBadgeEscalacao === 'function') atualizarBadgeEscalacao();
      if (typeof atualizarBadgeContratosPMOC === 'function') atualizarBadgeContratosPMOC();
      if (typeof atualizarBadgeEstoque === 'function') atualizarBadgeEstoque();
      if (typeof atualizarBadgeCRM === 'function') atualizarBadgeCRM();
      if (typeof atualizarBadgeFinanceiro === 'function') atualizarBadgeFinanceiro();

      // Banner exclusivo do técnico mostrando os trabalhos designados a ele
      const bannerTec = document.getElementById('banner-trabalhos-tecnico');
      if (bannerTec) {
        if (!isGerente) {
          const hojeISO = obterHojeISO();
          const cHoje = listaBase.filter(o => o.dataAgendada === hojeISO && o.status !== 'finalizado').length;
          bannerTec.style.display = 'flex';
          bannerTec.innerHTML = `
            <div>
              <div class="tech-jobs-title">Meus Trabalhos Designados — ${escHtml(tecnicoLogado.nome)}</div>
              <div class="tech-jobs-sub">Todas as Ordens de Serviço atribuídas a você pelo gerente aparecem aqui automaticamente.</div>
            </div>
            <div class="tech-jobs-stats">
              <span class="tjs-pill hoje">📅 Hoje: <strong>${cHoje}</strong></span>
              <span class="tjs-pill aberto">🟡 Abertos: <strong>${cAberto}</strong></span>
              <span class="tjs-pill andamento">🔵 Em Curso: <strong>${cAndamento}</strong></span>
              <span class="tjs-pill done">🟢 Concluídos: <strong>${cFinalizado}</strong></span>
              <button type="button" class="tjs-pill" style="background:#0284c7;border-color:#38bdf8;color:#fff;cursor:pointer;font-weight:800;" onclick="abrirModalIndicarClienteTec()">➕ Indicar Cliente</button>
            </div>
          `;
        } else {
          bannerTec.style.display = 'none';
        }
      }

      const tecnicosAtivosOS = obterListaTecnicos().filter(t => t.ativo !== false);

      // Aplicar filtro de status ativo
      let listaExibicao = listaBase;
      if (filtroStatusOSAtual !== 'todos') {
        listaExibicao = listaBase.filter(o => o.status === filtroStatusOSAtual);
      }

      if (listaExibicao.length === 0) {
        container.innerHTML = `
          <div class="os-empty-state">
            <span>❄️</span>
            Nenhum serviço ${filtroStatusOSAtual !== 'todos' ? 'com status "' + filtroStatusOSAtual + '"' : ''} encontrado no momento.
          </div>
        `;
        return;
      }

      renderizarCardsOSLista(listaExibicao, container, { modoArquivo: false });
      if (isGerente && document.getElementById('tab-content-arquivo-os')?.classList.contains('active')) {
        renderizarArquivoOS();
      }
    }

    function renderizarCardsOSLista(listaExibicao, container, opcoes) {
      if (!container || !tecnicoLogado) return;
      const isGerente = (tecnicoLogado.cargo === 'gerente');
      const modoArquivo = Boolean(opcoes && opcoes.modoArquivo);
      const tecnicosAtivosOS = obterListaTecnicos().filter(t => t.ativo !== false);

      const orcsMapaObs = {};
      try {
        obterListaOrcamentos().forEach(o => { if (o && o.id && o.obs) orcsMapaObs[o.id] = String(o.obs).trim(); });
      } catch (e) {}

      const mapaLaudosDbPorOS = {};
      try {
        const dbL = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        Object.values(dbL || {}).forEach(l => {
          if (l && l.os && l.os !== '—') {
            const kOs = String(l.os).replace(/^#/, '').trim().toUpperCase();
            if (!mapaLaudosDbPorOS[kOs] || l.statusRevisao === 'pendente_central') {
              mapaLaudosDbPorOS[kOs] = l;
            }
          }
        });
      } catch (e) {}

      const listaOrcsOS = isGerente && typeof obterListaOrcamentos === 'function' ? obterListaOrcamentos() : [];
      const listaFinOS  = isGerente && typeof obterListaFinanceiro === 'function' ? obterListaFinanceiro() : [];
      const obterValorDescontoOS = (osItem) => {
        if (!isGerente || !osItem) return { valor: 0, desconto: 0 };
        let valor = Number(osItem.valorOrcamento || osItem.valor || 0);
        let desconto = Number(osItem.descontoOrcamento || osItem.desconto || 0);
        const mOrc = String(osItem.origemOrcamentoId || osItem.modelo || osItem.tipoServ || osItem.desc || '').match(/ORC-\d{4}-\d+/i);
        const codOrc = mOrc ? mOrc[0].toUpperCase() : '';
        if (codOrc && listaOrcsOS.length > 0) {
          const orc = listaOrcsOS.find(x => x && String(x.id || '').toUpperCase() === codOrc);
          if (orc) {
            if (!valor) valor = Number(orc.total || orc.valor || 0);
            if (!desconto) desconto = Number(orc.desconto || 0);
          }
        }
        if (!valor && listaFinOS.length > 0) {
          const fin = listaFinOS.find(f => f && f.tipo === 'receita' && (
            (codOrc && (String(f.refOrcId || '').toUpperCase() === codOrc || String(f.desc || '').toUpperCase().includes(codOrc))) ||
            String(f.desc || '').toUpperCase().includes(String(osItem.id || '').toUpperCase())
          ));
          if (fin) valor = Number(fin.valor || 0);
        }
        const subtotal = (desconto > 0 && valor > 0) ? (valor + desconto) : valor;
        return { valor, desconto, subtotal };
      };

      container.innerHTML = listaExibicao.map(os => {
        const finCardOS = isGerente ? obterValorDescontoOS(os) : { valor: 0, desconto: 0, subtotal: 0 };
        const blocoValorGerente = (isGerente && (finCardOS.valor > 0 || finCardOS.desconto > 0)) ? `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;">
            ${finCardOS.desconto > 0 && finCardOS.subtotal > 0 ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:7px;background:#f1f5f9;border:1px solid #cbd5e1;color:#475569;font-size:0.75rem;font-weight:700;">💵 Sem Desconto: ${formatarMoedaBR(finCardOS.subtotal)}</span>` : ''}
            ${finCardOS.desconto > 0 ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:7px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;font-size:0.75rem;font-weight:800;">🏷️ Desconto: ${formatarMoedaBR(finCardOS.desconto)}</span>` : ''}
            ${finCardOS.valor > 0 ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:7px;background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;font-size:0.78rem;font-weight:800;">💰 ${finCardOS.desconto > 0 ? 'Valor Final' : 'Valor'}: ${formatarMoedaBR(finCardOS.valor)}</span>` : ''}
          </div>
        ` : '';
        const obsOrcTexto = String(os.obsOrcamento || (os.modelo && orcsMapaObs[os.modelo]) || '').trim();
        const blocoObsOrc = obsOrcTexto
          ? `<div style="margin-top:5px;padding:5px 9px;border-radius:6px;background:#fef3c7;border:1px solid #fcd34d;font-size:0.76rem;color:#92400e;line-height:1.35;"><strong>📝 Obs. do Orçamento:</strong> ${escHtml(obsOrcTexto)}</div>`
          : '';
        const telLimpo = os.telefone ? os.telefone.replace(/\D/g, '') : '';
        const msgWaGerente = `Olá *${os.cliente}*! ❄️ Aqui é a *AMPLIX Climatização* sobre o seu atendimento de *${os.tipoServ}* (${os.id}).`;
        const msgWaCentralTec = `Olá Central AMPLIX (${AMPLIX_WA_FORMATADO})! ❄️ Sou o técnico *${tecnicoLogado?.nome || os.tecnicoNome}* falando sobre a O.S. *${os.id}* — Cliente: *${os.cliente}* (${os.tipoServ}).`;
        const linkWa = isGerente
          ? montarUrlWhatsAppPadrao(telLimpo, msgWaGerente)
          : montarUrlWhatsAppPadrao(AMPLIX_WA_NUM_OFICIAL, msgWaCentralTec, { somenteCentral: true, mensagemCentral: msgWaCentralTec });
        const linkTel = telLimpo.length >= 8 ? `tel:+55${telLimpo}` : '';
        const linkMap = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(os.endereco || '')}`;

        const prioClass = os.prioridade === 'urgente' ? 'prio-urgente' : os.prioridade === 'alta' ? 'prio-alta' : 'prio-normal';
        const prioLabel = os.prioridade === 'urgente' ? '🔴 Urgente' : os.prioridade === 'alta' ? '🟡 Alta' : 'Normal';

        const selClass = os.status === 'aberto' ? 'sel-aberto' : os.status === 'andamento' ? 'sel-andamento' : 'sel-finalizado';

        // ===== MODO CAMPO 1-MÃO (BOTÕES GRANDES + WAZE + MAPS + GPS) =====
        if (modoCampoOSAtivo) {
          const dtCampo = os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje';
          const hrCampo = os.horaAgendada || '09:00';
          const emAndamentoCampo = os.status === 'andamento';
          return `
            <div class="os-card os-field-card status-${os.status}${emAndamentoCampo ? ' os-card-piscando-azul' : ''}">
              ${emAndamentoCampo ? `
                <div class="os-aviso-banner azul">
                  <span>${os.checkinHora ? `🔵 NO LOCAL EM SERVIÇO — Chegou às ${escHtml(os.checkinHora)}` : `🔵 TRAJETO INICIADO${os.inicioAtendimentoEm ? ` em ${escHtml(os.inicioAtendimentoEm)}` : ''}`}</span>
                </div>
              ` : ''}
              <div class="field-card-top">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="os-code-badge">${escHtml(os.id)}</span>
                  <span class="os-priority-badge ${prioClass}">${prioLabel}</span>
                </div>
                <span class="field-when-pill">📅 ${dtCampo} • ⏰ ${escHtml(hrCampo)}</span>
              </div>

              <div class="field-client-block">
                <div class="field-client-name">👤 ${escHtml(os.cliente)}</div>
                <div class="field-addr">📍 ${escHtml(os.endereco || 'Endereço a confirmar')}</div>
                ${(os.marca && os.marca !== 'Conforme Orçamento') ? `<div class="field-equip">❄️ <strong>${escHtml(os.marca)}</strong> ${os.btu ? '• ' + escHtml(os.btu) : ''} — <span style="color:#0284c7;font-weight:700;">${escHtml(os.tipoServ)}</span></div>` : `<div class="field-equip"><span style="color:#0284c7;font-weight:700;">❄️ ${escHtml(os.tipoServ)}</span></div>`}
                <div class="field-desc">${escHtml(os.desc || '')}</div>
                ${blocoObsOrc}
                ${renderizarBadgePontoCampo(os)}
                ${typeof renderizarResumoMateriaisOS === 'function' ? renderizarResumoMateriaisOS(os.id) : ''}
                ${typeof renderizarAnexosPdfOS === 'function' ? renderizarAnexosPdfOS(os, isGerente) : ''}
              </div>

              <div class="field-nav-grid">
                <a href="${linkMap}" target="_blank" rel="noopener" class="field-big-btn maps">🗺️ Maps</a>
                <a href="${linkWa}" target="_blank" rel="noopener" class="field-big-btn wa">${isGerente ? '💬 WhatsApp' : '🏢 Central'}</a>
                ${isGerente && linkTel ? `<a href="${linkTel}" class="field-big-btn call">📞 Ligar</a>` : (isGerente ? `<button type="button" class="field-big-btn call" onclick="abrirModalNotificarCaminho('${os.id}')">🚗 A Caminho</button>` : `<a href="${linkWa}" target="_blank" rel="noopener" class="field-big-btn call">📞 Central</a>`)}
              </div>

              <div class="field-primary-stack">
                ${!os.checkinHora && os.status !== 'finalizado' ? `
                  <button type="button" class="field-hero-btn checkin" onclick="registrarCheckinOS('${os.id}')">
                    📍 CHEGUEI NO SERVIÇO (REGISTRAR GPS)
                  </button>
                ` : ''}

                ${os.checkinHora && !os.checkoutHora ? `
                  <button type="button" class="field-hero-btn checkout" onclick="registrarCheckoutOS('${os.id}')">
                    🏁 SAÍ DO SERVIÇO (FINALIZAR PONTO GPS)
                  </button>
                  <button type="button" class="field-hero-btn laudo" onclick="concluirOSComLaudo('${os.id}')">
                    📄 CONCLUIR &amp; EMITIR LAUDO PMOC
                  </button>
                ` : ''}

                ${os.status === 'andamento' && (!os.checkinHora || os.checkoutHora) ? `
                  <button type="button" class="field-hero-btn laudo" onclick="concluirOSComLaudo('${os.id}')">
                    📄 CONCLUIR &amp; EMITIR LAUDO PMOC
                  </button>
                ` : ''}

                ${os.status === 'finalizado' ? `
                  <button type="button" class="field-hero-btn laudo" onclick="concluirOSComLaudo('${os.id}')">
                    📄 ${os.laudoNum ? 'VER / 2ª VIA DO LAUDO PMOC' : 'EMITIR LAUDO PMOC'}
                  </button>
                ` : ''}

                <div class="field-sec-row">
                  <button type="button" class="field-sec-btn" onclick="abrirModalHistoricoOS('${os.id}')">📜 Histórico</button>
                  ${isGerente ? `<button type="button" class="field-sec-btn" onclick="abrirModalNotificarCaminho('${os.id}')">🚗 Avisar a Caminho</button>` : ''}
                  <button type="button" class="field-sec-btn" onclick="imprimirEtiquetaOS('${os.id}')">🏷️ Etiqueta QR</button>
                  ${isGerente ? `<button type="button" class="field-sec-btn" onclick="anexarPdfOS('${os.id}')">📎 Anexar PDF</button>` : ''}
                  ${isGerente ? `<button type="button" class="field-sec-btn" onclick="abrirModalSaidaEstoque('${os.id}')">📦 Materiais</button>` : ''}
                </div>
              </div>
            </div>
          `;
        }

        const tecDefinido = os.tecnicoSelecionadoGerente === true || (!os.origemAprovacaoDigital && !!os.tecnicoId);
        const pagConfirmado = os.pagamentoOk === true;
        const piscarAzul = os.status === 'andamento';
        const piscarVermelho = isGerente && !piscarAzul && os.origemAprovacaoDigital === true && !os.pagamentoRecebidoCliente && !os.avisouKlimatek && !pagConfirmado;
        const piscarVerde = isGerente && !piscarAzul && !piscarVermelho && (os.pagamentoRecebidoCliente === true || os.avisouKlimatek === true) && (!tecDefinido || !pagConfirmado);
        const classePiscar = piscarAzul ? ' os-card-piscando-azul' : (piscarVermelho ? ' os-card-piscando-vermelho' : (piscarVerde ? ' os-card-piscando' : ''));

        return `
          <div class="os-card status-${os.status}${classePiscar}">
            ${piscarAzul ? `
              <div class="os-aviso-banner azul">
                <span>${os.checkinHora ? `🔵 NO LOCAL EM SERVIÇO — Chegou às <strong>${escHtml(os.checkinHora)}</strong>` : `🔵 TRAJETO INICIADO — em <strong>${escHtml(os.inicioAtendimentoEm || 'Agora')}</strong>`}${os.inicioAtendimentoPor ? ` por ${escHtml(os.inicioAtendimentoPor)}` : ''}</span>
              </div>
            ` : ''}
            ${piscarVermelho ? `
              <div class="os-aviso-banner vermelho">
                <span>🔴 ORÇAMENTO APROVADO — AGUARDANDO PAGAMENTO (PIX / CARTÃO)</span>
                <div class="os-aviso-checks">
                  <span class="os-aviso-chip pendente">⏳ Aguardando Pagamento</span>
                  <span class="os-aviso-chip ${tecDefinido ? 'ok' : 'pendente'}">${tecDefinido ? '✅ Técnico Selecionado' : '⏳ Selecionar Técnico'}</span>
                </div>
              </div>
            ` : ''}
            ${piscarVerde ? `
              <div class="os-aviso-banner">
                <span>🟢 PAGAMENTO RECEBIDO / INFORMADO${os.pagamentoFormaCliente ? ` — ${escHtml(os.pagamentoFormaCliente)}` : ''}${os.avisouKlimatekEm ? ` (${escHtml(os.avisouKlimatekEm)})` : ''}!</span>
                <div class="os-aviso-checks">
                  <span class="os-aviso-chip ${tecDefinido ? 'ok' : 'pendente'}">${tecDefinido ? '✅ Técnico Selecionado' : '⏳ Selecionar Técnico'}</span>
                  <span class="os-aviso-chip ${pagConfirmado ? 'ok' : 'pendente'}">${pagConfirmado ? '✅ Pagamento OK' : '⏳ Marcar Pagamento OK'}</span>
                </div>
              </div>
            ` : ''}
            <div class="os-card-header">
              <div class="os-id-title">
                <span class="os-code-badge">${os.id}</span>
                <span class="os-priority-badge ${prioClass}">${prioLabel}</span>
                <span style="font-size:0.75rem;color:var(--text-muted);">Agendado: <strong>${os.dataAgendada || 'Hoje'}</strong></span>
              </div>
              <div class="os-status-control" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                ${modoArquivo ? `
                  <span style="font-size:0.72rem;font-weight:700;padding:4px 9px;border-radius:7px;background:#f1f5f9;border:1px solid #cbd5e1;color:#475569;">🗄️ Arquivada${os.arquivadaEm ? ` • ${escHtml(os.arquivadaEm)}` : ''}</span>
                  <button type="button" class="btn-os-mini" style="background:#e0f2fe;border:1px solid #0284c7;color:#0369a1;font-weight:800;padding:5px 10px;" onclick="restaurarOSDoArquivo('${os.id}')" title="Devolver esta O.S. para o quadro ativo de Ordens de Serviço">
                    ♻️ Restaurar
                  </button>
                  <button type="button" class="btn-os-mini" style="background:#fef2f2;border:1px solid #ef4444;color:#b91c1c;padding:5px 8px;" onclick="excluirOSArquivadaDefinitivo('${os.id}')" title="Excluir definitivamente">
                    🗑️
                  </button>
                ` : (isGerente && os.status === 'finalizado' ? `
                  <button type="button" class="btn-os-mini" style="background:#f1f5f9;border:1px solid #94a3b8;color:#334155;font-weight:800;padding:5px 10px;" onclick="arquivarOS('${os.id}')" title="Mover esta O.S. finalizada para a aba Arquivo OS (preserva histórico, laudo, GPS e NF)">
                    🗄️ Arquivar O.S.
                  </button>
                ` : '')}
                <select class="os-status-select ${selClass}" onchange="alterarStatusOS('${os.id}', this.value)">
                  <option value="aberto" ${os.status === 'aberto' ? 'selected' : ''}>🟡 Aberto</option>
                  <option value="andamento" ${os.status === 'andamento' ? 'selected' : ''}>🔵 Em Andamento</option>
                  <option value="finalizado" ${os.status === 'finalizado' ? 'selected' : ''}>🟢 Finalizado</option>
                </select>
              </div>
            </div>

            <div class="os-card-body">
              <div class="os-info-block">
                <div class="os-info-line">👤 <strong>${os.cliente}</strong>${isGerente && os.telefone ? ` • ${escHtml(os.telefone)}` : ''}</div>
                <div class="os-info-line" style="font-size:0.8rem;color:var(--text-muted);">📍 ${os.endereco}</div>
                ${blocoValorGerente}
                ${(os.marca && os.marca !== 'Conforme Orçamento') ? `
                <div class="os-info-line" style="margin-top:4px;">
                  ❄️ <strong>${escHtml(os.marca)}</strong> ${os.btu ? '• ' + escHtml(os.btu) : ''} ${(os.tipoEq && os.tipoEq !== 'Climatização / HVAC') ? '(' + escHtml(os.tipoEq) + ')' : ''}
                </div>` : ''}
              </div>

              <div class="os-info-block" style="background:rgba(15,23,42,0.04);padding:8px 12px;border-radius:6px;border:1px solid rgba(15,23,42,0.04);">
                <div style="font-size:0.72rem;color:var(--cyan);font-weight:700;text-transform:uppercase;">${os.tipoServ}</div>
                <div style="font-size:0.82rem;color:var(--text);margin-top:2px;line-height:1.4;">${os.desc}</div>
                ${blocoObsOrc}
              </div>
              ${renderizarBadgePontoCampo(os)}
              ${typeof renderizarResumoMateriaisOS === 'function' ? renderizarResumoMateriaisOS(os.id) : ''}
              ${typeof renderizarAnexosPdfOS === 'function' ? renderizarAnexosPdfOS(os, isGerente) : ''}
            </div>

            <div class="os-card-actions">
              <div class="os-tech-tag" style="flex-wrap:wrap;gap:6px;">
                ${isGerente ? `
                  👷 Técnico:
                  <select class="os-tech-select" onchange="reatribuirTecnicoOS('${os.id}', this.value)" title="Selecionar ou trocar o técnico que vai executar este trabalho">
                    ${!os.tecnicoId ? `<option value="" selected disabled>⏳ Selecionar Técnico...</option>` : ''}
                    ${tecnicosAtivosOS.map(t => `<option value="${escHtml(t.usuario)}" ${os.tecnicoId === t.usuario ? 'selected' : ''}>${escHtml(t.nome)}${t.cargo === 'gerente' ? ' (Gerente)' : ''}</option>`).join('')}
                    ${os.tecnicoId && !tecnicosAtivosOS.some(t => t.usuario === os.tecnicoId) ? `<option value="${escHtml(os.tecnicoId)}" selected>${escHtml(os.tecnicoNome || 'Não definido')}</option>` : ''}
                  </select>
                  <span style="display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;margin-left:4px;">
                    🚗
                    <input type="text" value="${escHtml(os.veiculoCarro || '')}" placeholder="Carro/Modelo" onchange="salvarVeiculoOS('${os.id}','veiculoCarro',this.value)" title="Carro utilizado neste atendimento" style="width:108px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.72rem;background:#fff;color:#0f172a;" />
                    <input type="text" value="${escHtml(os.veiculoCor || '')}" placeholder="Cor" onchange="salvarVeiculoOS('${os.id}','veiculoCor',this.value)" title="Cor do veículo" style="width:74px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.72rem;background:#fff;color:#0f172a;" />
                    <input type="text" value="${escHtml(os.veiculoPlaca || '')}" placeholder="Placa" onchange="salvarVeiculoOS('${os.id}','veiculoPlaca',this.value)" title="Placa do veículo" style="width:82px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.72rem;background:#fff;color:#0f172a;text-transform:uppercase;" />
                  </span>
                ` : `
                  👷 Técnico: <strong>${escHtml(os.tecnicoNome || 'A definir')}</strong>
                  ${(os.veiculoCarro || os.veiculoPlaca) ? `<span style="margin-left:6px;color:#475569;">🚗 ${escHtml(os.veiculoCarro || '')}${os.veiculoCor ? ' ' + escHtml(os.veiculoCor) : ''}${os.veiculoPlaca ? ' • ' + escHtml(os.veiculoPlaca) : ''}</span>` : ''}
                `}
              </div>

              <div class="os-action-btns">
                ${isGerente ? `
                  <button type="button" class="btn-os-mini" style="${os.nfArquivoNome ? 'background:#dcfce7;border:1px solid #16a34a;color:#15803d;' : (os.emitirNF ? 'background:#ede9fe;border:1.5px solid #7c3aed;color:#6d28d9;' : 'background:#f8fafc;border:1px solid #cbd5e1;color:#475569;')}" onclick="alternarPainelNFOS('${os.id}')" title="Abrir / recolher todas as opções de Nota Fiscal desta O.S.">
                    🧾 NF${os.nfArquivoNome ? ' ✓' : (os.emitirNF ? ' • Sim' : '')} ${osNfExpandido.has(os.id) ? '▲' : '▼'}
                  </button>
                  <button class="btn-os-mini btn-pag-ok${pagConfirmado ? ' confirmado' : ''}" onclick="alternarPagamentoOkOS('${os.id}')" title="Confirmar que o pagamento desta O.S. está OK">
                    ${pagConfirmado ? '✅ Pagamento OK' : '💳 Marcar Pagamento OK'}
                  </button>
                  <button class="btn-os-mini" style="background:rgba(14,165,233,0.12);border:1px solid #0284c7;color:#0369a1;" onclick="notificarTecnicoWhatsApp('${os.id}')" title="Enviar esta O.S. para o WhatsApp do técnico designado">
                    📲 Avisar Técnico
                  </button>
                  <button class="btn-os-mini" style="background:#f0fdf4;border:1px solid #86efac;color:#15803d;" onclick="abrirModalSaidaEstoque('${os.id}')" title="Marcar peças, gás ou materiais enviados para esta O.S.">
                    📦 Materiais
                  </button>
                  <button type="button" class="btn-os-mini" style="background:#eff6ff;border:1px solid #93c5fd;color:#1d4ed8;" onclick="anexarPdfOS('${os.id}')" title="Anexar PDF (planta, manual, laudo, autorização) visível para o técnico designado">
                    📎 Anexar PDF${Array.isArray(os.anexosPdf) && os.anexosPdf.length ? ` (${os.anexosPdf.length})` : ''}
                  </button>
                ` : ''}
                ${(() => {
                  const msgNaoLidaTec = !isGerente && (Boolean(os.histNaoLidaTecnico) || Boolean(os.infoAdicionaisNaoLida && String(os.infoAdicionaisGerente || '').trim()));
                  const msgNaoLidaGer = isGerente && Boolean(os.histNaoLidaGerente);
                  const piscarHist = msgNaoLidaTec || msgNaoLidaGer;
                  const totalMsgsHist = Array.isArray(os.mensagensHistorico) ? os.mensagensHistorico.length : 0;
                  return `
                    <button class="btn-os-mini${piscarHist ? ' btn-hist-nao-lida' : ''}" style="${piscarHist ? '' : 'background:#f1f5f9;border:1px solid #94a3b8;color:#334155;'}" onclick="abrirModalHistoricoOS('${os.id}')" title="${piscarHist ? (isGerente ? 'Nova mensagem do Técnico no Histórico! Clique para ler.' : 'Nova mensagem da Gerência no Histórico! Clique para ler.') : 'Ver histórico completo: deslocamento, GPS, saídas/retornos e mensagens internas'}">
                      ${piscarHist ? '🔔 Histórico • Nova Msg!' : `📜 Histórico${totalMsgsHist > 0 ? ` (${totalMsgsHist})` : ''}`}
                    </button>
                  `;
                })()}
                <button class="btn-os-mini" style="background:rgba(14,165,233,0.15);border:1.5px solid var(--cyan);color:var(--cyan);" onclick="imprimirEtiquetaOS('${os.id}')" title="Imprimir etiqueta adesiva com QR Code para o técnico levar e colar na máquina">
                  🏷️ Imprimir Etiqueta
                </button>
                <a href="${linkWa}" target="_blank" rel="noopener" class="btn-os-mini btn-os-wa" title="${isGerente ? 'Chamar cliente pelo WhatsApp Oficial AMPLIX (+55 11 99869-5746)' : 'Falar com a Central AMPLIX (+55 11 99869-5746) sobre esta O.S.'}">
                  ${isGerente ? '💬 WhatsApp' : '🏢 Central AMPLIX'}
                </a>
                <a href="${linkMap}" target="_blank" rel="noopener" class="btn-os-mini btn-os-map" title="Abrir rota no Google Maps">
                  📍 Maps
                </a>

                ${!os.checkinHora && os.status !== 'finalizado' ? `
                  <button class="btn-os-mini btn-checkin-campo" onclick="registrarCheckinOS('${os.id}')" title="Registrar horário exato de chegada no local do cliente">
                    📍 Cheguei no Serviço
                  </button>
                ` : ''}

                ${!isGerente && os.checkinHora && os.status !== 'finalizado' ? (os.foraDoServico ? `
                  <button class="btn-os-mini" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#ffffff;border:none;font-weight:800;" onclick="alternarSaidaRetornoServico('${os.id}')" title="Registrar retorno ao serviço com horário e localização GPS">
                    🔄 Voltei para o Serviço
                  </button>
                ` : `
                  <button class="btn-os-mini" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#ffffff;border:none;font-weight:800;" onclick="alternarSaidaRetornoServico('${os.id}')" title="Registrar saída temporária ou término com horário e GPS (almoço, lanche, comprar peça/ferramenta)">
                    🚪 Saí do Serviço
                  </button>
                `) : ''}

                ${os.status === 'aberto' ? `
                  <button class="btn-os-mini btn-os-concluir" onclick="alterarStatusOS('${os.id}', 'andamento')">
                    ▶ Iniciar Trajeto
                  </button>
                ` : ''}

                ${os.status === 'andamento' ? `
                  ${!os.checkinHora ? (isGerente ? `
                    <button type="button" class="btn-os-mini btn-os-andamento-piscando" onclick="abrirModalNotificarCaminho('${os.id}')" title="Clique para avisar o cliente no WhatsApp com os dados do técnico e do veículo">
                      🔵 Em Trajeto${os.inicioAtendimentoEm ? ` • ${escHtml(os.inicioAtendimentoEm)}` : ''}
                    </button>
                  ` : `
                    <span class="btn-os-mini btn-os-andamento-piscando" style="cursor:default;" title="Em trajeto para o atendimento">
                      🔵 Em Trajeto${os.inicioAtendimentoEm ? ` • ${escHtml(os.inicioAtendimentoEm)}` : ''}
                    </span>
                  `) : ''}
                  ${isGerente ? `
                    <button class="btn-os-mini btn-os-concluir" onclick="concluirOSComLaudo('${os.id}')">
                      ✓ Concluir e Emitir Laudo
                    </button>
                  ` : (os.laudoStatusCentral === 'pendente' ? `
                    <button class="btn-os-mini" style="background:#dbeafe;border:1px solid #3b82f6;color:#1d4ed8;" onclick="concluirOSComLaudo('${os.id}')" title="Laudo enviado à Central — clique para ajustar se necessário">
                      ✅ Laudo Enviado à Central
                    </button>
                  ` : `
                    <button class="btn-os-mini btn-os-concluir" onclick="concluirOSComLaudo('${os.id}')">
                      📋 Preencher Laudo da O.S.
                    </button>
                  `)}
                ` : ''}

                ${os.status === 'finalizado' ? (isGerente ? `
                  <button class="btn-os-mini btn-os-verlaudo" onclick="concluirOSComLaudo('${os.id}')">
                    📄 ${os.laudoNum ? '2ª Via do Laudo' : 'Emitir Laudo'}
                  </button>
                ` : (os.laudoStatusCentral === 'pendente' ? `
                  <span class="btn-os-mini" style="background:#fef3c7;border:1px solid #f59e0b;color:#92400e;cursor:default;">
                    ⏳ Laudo Enviado à Gerência
                  </span>
                ` : (os.laudoStatusCentral === 'aprovado' ? `
                  <span class="btn-os-mini" style="background:#dcfce7;border:1px solid #22c55e;color:#166534;cursor:default;">
                    ✅ Laudo Aprovado pela Gerência
                  </span>
                ` : `
                  <button class="btn-os-mini btn-os-concluir" onclick="concluirOSComLaudo('${os.id}')">
                    📤 Enviar Laudo p/ Gerência
                  </button>
                `))) : ''}
              </div>
            </div>
            ${isGerente ? `
              <div style="margin-top:8px;padding:8px 11px;border-radius:9px;background:#f8fafc;border:1px solid #cbd5e1;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                  <label for="obs-finais-${escHtml(os.id)}" style="font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#334155;">
                    📌 Observações Finais (Exclusivo Gerência)${os.obsFinaisGerenteEm ? ` <span style="font-weight:600;color:#64748b;text-transform:none;">• salvo em ${escHtml(os.obsFinaisGerenteEm)}</span>` : ''}
                  </label>
                  <button type="button" class="btn-os-mini" style="background:#0f172a;color:#ffffff;border:none;padding:4px 10px;font-size:0.72rem;" onclick="salvarObsFinaisOS('${os.id}', this)">
                    💾 Salvar Obs.
                  </button>
                </div>
                <textarea id="obs-finais-${escHtml(os.id)}" rows="2" placeholder="Escreva observações finais internas desta O.S. (visível apenas para a Gerência)..." onchange="salvarObsFinaisOS('${os.id}')" style="width:100%;padding:7px 9px;border-radius:7px;border:1px solid #cbd5e1;background:#ffffff;font-size:0.8rem;color:#0f172a;resize:vertical;font-family:inherit;">${escHtml(os.obsFinaisGerente || '')}</textarea>
              </div>
            ` : ''}
            ${(() => {
              const lDb = mapaLaudosDbPorOS[String(os.id || '').replace(/^#/, '').trim().toUpperCase()] || null;
              const stCentralEff = os.laudoStatusCentral || (lDb && (lDb.statusRevisao === 'pendente_central' || lDb.status === 'pendente_central') ? 'pendente' : '');
              const envPorEff = os.laudoEnviadoPor || lDb?.enviadoPorTecnico || lDb?.tecnico || os.tecnicoNome || os.tecnico || 'Técnico';
              const envEmEff = os.laudoEnviadoEm || lDb?.enviadoParaCentralEm || '';
              if (isGerente && stCentralEff === 'pendente') {
                return `
                  <div class="os-laudo-central-banner">
                    <span>📋 <strong>Laudo enviado por ${escHtml(envPorEff)}</strong>${envEmEff ? ` em ${escHtml(envEmEff)}` : ''} — aguardando sua verificação para envio ao cliente.</span>
                    <button type="button" class="btn-revisar-laudo-central" onclick="revisarLaudoCentralGerente('${os.id}')">
                      🔍 Revisar &amp; Enviar ao Cliente
                    </button>
                  </div>`;
              }
              return '';
            })()}
            ${isGerente && os.laudoStatusCentral === 'aprovado' ? `
              <div class="os-laudo-central-banner aprovado">
                <span>✅ Laudo <strong>${escHtml(os.laudoNum || '')}</strong> revisado pela Gerência e liberado para envio ao cliente${os.laudoAprovadoEm ? ` (${escHtml(os.laudoAprovadoEm)})` : ''}.</span>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-revisar-laudo-central" style="background:linear-gradient(135deg,#16a34a,#15803d);box-shadow:0 3px 10px rgba(22,163,74,0.25);" onclick="abrirLaudoAprovadoGerente('${os.id}')">
                    📄 Ver Laudo
                  </button>
                  <button type="button" class="btn-revisar-laudo-central" style="background:#ffffff;color:#166534;border:1px solid #86efac;box-shadow:none;" onclick="revisarLaudoCentralGerente('${os.id}')">
                    ✏️ Editar / Reenviar
                  </button>
                </div>
              </div>
            ` : ''}
            ${isGerente && osNfExpandido.has(os.id) ? `
              <div class="os-nf-drawer">
                <div class="os-nf-drawer-top">
                  <span>🧾 Gestão de Nota Fiscal (NFS-e) — ${escHtml(os.id)}</span>
                  <div style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #c4b5fd;border-radius:6px;padding:2px 8px;">
                    <span style="font-size:0.72rem;color:#475569;">Emitir NF?</span>
                    <select onchange="alterarEmitirNFOS('${os.id}', this.value)" style="border:none;background:transparent;font-size:0.74rem;font-weight:800;color:${os.emitirNF ? '#15803d' : '#64748b'};cursor:pointer;outline:none;">
                      <option value="nao" ${!os.emitirNF ? 'selected' : ''}>Não</option>
                      <option value="sim" ${os.emitirNF ? 'selected' : ''}>Sim</option>
                    </select>
                  </div>
                </div>
                ${os.emitirNF ? `
                  <div class="os-nf-drawer-actions">
                    <button type="button" class="btn-os-mini" style="background:linear-gradient(135deg,#0d9488,#0284c7);color:#ffffff;border:1px solid #0f766e;font-weight:800;" onclick="acionarNFAutomaticaOS('${os.id}')">
                      ⚡ NF Automática
                    </button>
                    <button type="button" class="btn-os-mini" style="background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#ffffff;border:1px solid #5b21b6;" onclick="enviarDadosNFContador('${os.id}')">
                      📲 ${os.nfEnviadaContadorEm ? 'Contador Avisado ✓ (Reenviar)' : 'Enviar Dados p/ Contador'}
                    </button>
                    ${os.nfArquivoNome ? `
                      <button type="button" class="btn-os-mini" style="background:#dcfce7;border:1px solid #16a34a;color:#15803d;" onclick="abrirArquivoNFOS('${os.id}')" title="${escHtml(os.nfArquivoNome)}">
                        📄 Ver NF (${escHtml(os.nfArquivoNome.length > 16 ? os.nfArquivoNome.slice(0, 16) + '…' : os.nfArquivoNome)})
                      </button>
                      <button type="button" class="btn-os-mini" style="background:linear-gradient(135deg,#0284c7,#2563eb);color:#ffffff;border:1px solid #1d4ed8;" onclick="abrirModalEnviarNFCliente('${os.id}')">
                        📤 ${os.nfEnviadaClienteEm ? 'Enviada ao Cliente ✓' : 'Enviar NF p/ Cliente'}
                      </button>
                      <button type="button" class="btn-os-mini" style="background:#ffffff;border:1px solid #cbd5e1;color:#475569;" onclick="acionarUploadNFOS('${os.id}')">
                        🔄 Trocar NF
                      </button>
                      <button type="button" class="btn-os-mini" style="background:#fee2e2;border:1px solid #fca5a5;color:#b91c1c;" onclick="removerArquivoNFOS('${os.id}')">
                        🗑️ Remover
                      </button>
                    ` : `
                      <button type="button" class="btn-os-mini" style="background:#ffffff;border:1.5px solid #8b5cf6;color:#6d28d9;" onclick="acionarUploadNFOS('${os.id}')">
                        📎 Anexar Arquivo NF (PDF / XML / Imagem)
                      </button>
                    `}
                  </div>
                ` : `
                  <div style="font-size:0.75rem;color:#64748b;">Marque <strong>Emitir NF? → Sim</strong> acima para liberar o envio ao Contador, anexo do arquivo da NF e envio ao cliente.</div>
                `}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    function abrirModalIndicarClienteTec() {
      const form = document.getElementById('form-indicar-cliente-tec');
      if (form) form.reset();
      abrirModal('modal-indicar-cliente-tec');
    }

    function salvarIndicacaoClienteTec(e) {
      e.preventDefault();
      if (!tecnicoLogado) return;
      const nome = (document.getElementById('ind-cli-nome')?.value || '').trim();
      const tipoPessoa = document.getElementById('ind-cli-tipo')?.value || 'PF';
      const telefone = (document.getElementById('ind-cli-tel')?.value || '').trim();
      const serv = document.getElementById('ind-cli-serv')?.value || 'Orçamento Geral';
      const endereco = (document.getElementById('ind-cli-end')?.value || '').trim();
      const obs = (document.getElementById('ind-cli-obs')?.value || '').trim();
      if (!nome || !telefone) return;

      const hoje = obterHojeISO();
      const listaCRM = obterListaCRM();
      const novoLead = {
        id: 'CRM-IND-' + String(Date.now()).slice(-5),
        nome,
        tipoPessoa,
        telefone,
        email: '',
        endereco,
        statusFunil: 'lead',
        aparelhos: serv,
        valorPotencial: 'A orçar',
        origem: `Indicação Técnico: ${tecnicoLogado.nome}`,
        dataCadastro: hoje,
        obs: obs || `Possível cliente indicado em campo por ${tecnicoLogado.nome} (${serv}).`,
        osHistorico: [],
        pubCiclo: 30,
        pubProximaData: hoje,
        pubUltimaData: '',
        pubHistorico: []
      };
      listaCRM.unshift(novoLead);
      salvarListaCRM(listaCRM);

      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('INDICACAO_CLIENTE_TEC', `${nome} (${telefone}) — ${serv}`);
      }
      fecharModal('modal-indicar-cliente-tec');
      alert(`✅ Indicação enviada com sucesso!\n\n👤 ${nome} foi registrado como novo Lead no CRM da Gerência sob sua autoria (${tecnicoLogado.nome}).`);
    }

    /* ================= REATRIBUIR TÉCNICO DA O.S. & AVISAR NO WHATSAPP ================= */
    function reatribuirTecnicoOS(osId, novoTecId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const tecObj = obterListaTecnicos().find(t => t.usuario === novoTecId);
      if (!tecObj) return;

      os.tecnicoId = tecObj.usuario;
      os.tecnicoNome = tecObj.nome;
      os.tecnicoSelecionadoGerente = true;
      os.delegadoEm = new Date().toISOString();
      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();
      if (typeof renderizarEscalacaoTecnicos === 'function' && document.getElementById('tab-content-escalacao')?.classList.contains('active')) {
        renderizarEscalacaoTecnicos();
      }
    }

    function alternarPagamentoOkOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.pagamentoOk = !os.pagamentoOk;
      os.pagamentoOkEm = os.pagamentoOk
        ? new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '';
      salvarListaOS(lista);
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria(os.pagamentoOk ? 'OS_PAGAMENTO_OK' : 'OS_PAGAMENTO_PENDENTE', `${os.id} (${os.cliente})`);
      }
      renderizarQuadroOS();
    }

    function notificarTecnicoWhatsApp(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const tecObj = obterListaTecnicos().find(t => t.usuario === os.tecnicoId);
      const telTec = (tecObj && tecObj.telefone) ? tecObj.telefone.replace(/\D/g, '') : '';
      const dataFmt = os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje';
      const horaFmt = os.horaAgendada || '09:00';
      const texto = `👷 *NOVA ORDEM DE SERVIÇO — AMPLIX*\n\n` +
        `📋 *O.S.:* ${os.id}\n` +
        `👨‍🔧 *Técnico:* ${os.tecnicoNome}\n` +
        `👤 *Cliente:* ${os.cliente}\n` +
        `📍 *Endereço:* ${os.endereco || 'A confirmar'}\n` +
        `📅 *Agendamento:* ${dataFmt} às ${horaFmt}\n` +
        `❄️ *Serviço:* ${os.tipoServ}\n` +
        `📝 *Detalhes:* ${os.desc || '—'}\n\n` +
        `Acesse seu *App Amplix Pro* para iniciar o atendimento e emitir o laudo.`;
      const url = telTec.length >= 10
        ? `https://wa.me/55${telTec}?text=${encodeURIComponent(texto)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;
      window.open(url, '_blank');
    }

    let osConhecidasTecnico = new Set();
    let osTecUsuarioSeed = null;

    function tocarSomNovaOS() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        [660, 880].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          gain.gain.value = 0.14;
          osc.connect(gain);
          gain.connect(ctx.destination);
          const t0 = ctx.currentTime + i * 0.16;
          osc.start(t0);
          osc.stop(t0 + 0.14);
        });
      } catch (e) {}
    }

    function verificarNovasOSTecnico(silenciosoInicial = false) {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const minhasOS = obterListaOS().filter(o => o.tecnicoId === tecnicoLogado.usuario);

      if (silenciosoInicial || osTecUsuarioSeed !== tecnicoLogado.usuario) {
        osConhecidasTecnico = new Set(minhasOS.map(o => o.id));
        osTecUsuarioSeed = tecnicoLogado.usuario;
        return;
      }

      const novas = minhasOS.filter(o => !osConhecidasTecnico.has(o.id) && o.status !== 'finalizado');
      minhasOS.forEach(o => osConhecidasTecnico.add(o.id));
      if (novas.length === 0) return;

      const os = novas[0];
      const toast = document.getElementById('alerta-nova-os-tecnico');
      const body  = document.getElementById('toast-os-tec-body');
      const hora  = document.getElementById('toast-os-tec-hora');
      if (toast && body) {
        hora.textContent = `${os.id} • ${os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje'} às ${os.horaAgendada || '09:00'}`;
        body.innerHTML = `<strong>${escHtml(os.cliente)}</strong><br>📍 ${escHtml(os.endereco || '—')}<br>❄️ <strong>${escHtml(os.tipoServ || 'Atendimento')}</strong>`;
        toast.classList.add('show');
      }

      tocarSomNovaOS();
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(`📋 Nova O.S. AMPLIX — ${os.id}`, {
            body: `${os.cliente} • ${os.tipoServ} (${os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje'} às ${os.horaAgendada || '09:00'})`,
            icon: 'imgamplix/favicon-amplix-192.png'
          });
        } catch (e) {}
      }
    }

    function abrirNovaOSToast() {
      document.getElementById('alerta-nova-os-tecnico')?.classList.remove('show');
      abrirModal('modal-portal');
      trocarAbaPortal('os');
      renderizarQuadroOS();
    }

    /* ================= IMPRIMIR FOLHA DE SERVIÇOS DO TÉCNICO (A4 — 1 OU 2 VIAS) ================= */
    function abrirModalFolhaTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const sel = document.getElementById('folha-tec-select');
      const listaTec = obterListaTecnicos();
      const filtroAtual = document.getElementById('os-filtro-tecnico')?.value || 'todos';
      if (sel) {
        sel.innerHTML = '<option value="todos">Todos os Técnicos (Geral)</option>' +
          listaTec.map(t => `<option value="${escHtml(t.usuario)}">${escHtml(t.nome)}${t.cargo === 'gerente' ? ' (Gerente)' : ' (Técnico)'}</option>`).join('');
        if (filtroAtual && (filtroAtual === 'todos' || listaTec.some(t => t.usuario === filtroAtual))) {
          sel.value = filtroAtual;
        }
      }
      const dtEl = document.getElementById('folha-tec-data');
      if (dtEl) dtEl.value = '';
      const stEl = document.getElementById('folha-tec-status');
      if (stEl) stEl.value = 'pendentes';
      atualizarResumoFolhaTecnico();
      abrirModal('modal-folha-tecnico');
    }

    function obterServicosFolhaTecnico() {
      const tecId  = document.getElementById('folha-tec-select')?.value || 'todos';
      const modo   = document.getElementById('folha-tec-status')?.value || 'pendentes';
      const dataF  = document.getElementById('folha-tec-data')?.value || '';
      const hoje   = obterHojeISO();

      let lista = obterListaOS().slice();
      if (tecId !== 'todos') {
        lista = lista.filter(o => o.tecnicoId === tecId);
      }
      if (modo === 'pendentes') {
        lista = lista.filter(o => o.status !== 'finalizado');
      } else if (modo === 'aberto') {
        lista = lista.filter(o => o.status === 'aberto');
      } else if (modo === 'hoje') {
        lista = lista.filter(o => (o.dataAgendada || hoje) === hoje);
      }
      if (dataF) {
        lista = lista.filter(o => o.dataAgendada === dataF);
      }

      lista.sort((a, b) => {
        const da = (a.dataAgendada || '9999-99-99') + ' ' + (a.horaAgendada || '09:00');
        const db = (b.dataAgendada || '9999-99-99') + ' ' + (b.horaAgendada || '09:00');
        return da.localeCompare(db);
      });
      return lista;
    }

    function atualizarResumoFolhaTecnico() {
      const box = document.getElementById('folha-tec-preview-count');
      if (!box) return;
      const itens = obterServicosFolhaTecnico();
      const urg = itens.filter(o => o.prioridade === 'urgente').length;
      if (itens.length === 0) {
        box.style.background = '#fef2f2';
        box.style.borderColor = '#fecaca';
        box.style.color = '#b91c1c';
        box.textContent = '⚠️ Nenhum serviço encontrado com os filtros selecionados.';
      } else {
        box.style.background = '#f0f9ff';
        box.style.borderColor = '#bae6fd';
        box.style.color = '#0369a1';
        box.textContent = `✅ ${itens.length} ${itens.length === 1 ? 'serviço selecionado' : 'serviços selecionados'} para impressão${urg > 0 ? ` (incluindo ${urg} urgente${urg > 1 ? 's' : ''})` : ''}.`;
      }
    }

    function imprimirFolhaTecnico() {
      const itens = obterServicosFolhaTecnico();
      if (itens.length === 0) {
        alert('Nenhum serviço encontrado com os filtros selecionados para imprimir.');
        return;
      }

      const tecId = document.getElementById('folha-tec-select')?.value || 'todos';
      const tecObj = obterListaTecnicos().find(t => t.usuario === tecId);
      const tecNome = tecId === 'todos' ? 'Todos os Técnicos (Equipe AMPLIX)' : (tecObj ? tecObj.nome : tecId);
      const modo = document.getElementById('folha-tec-status')?.value || 'pendentes';
      const dataF = document.getElementById('folha-tec-data')?.value || '';
      const vias = document.getElementById('folha-tec-vias')?.value || '2';

      const mapaModo = {
        pendentes: 'Serviços Pendentes (Abertos + Em Andamento)',
        aberto: 'Somente Serviços Abertos',
        hoje: 'Agendados para Hoje (' + formatarDataBR(obterHojeISO()) + ')',
        todos: 'Todos os Serviços'
      };
      const filtroTexto = mapaModo[modo] + (dataF ? ' • Data: ' + formatarDataBR(dataF) : '');
      const emitidoEm = new Date().toLocaleString('pt-BR');
      const logoUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'imgamplix/logo-amplix.png';

      const totalAb = itens.filter(o => o.status === 'aberto').length;
      const totalAn = itens.filter(o => o.status === 'andamento').length;
      const totalUrg = itens.filter(o => o.prioridade === 'urgente').length;

      const montarVia = (tituloVia, corVia, quebraPagina) => `
        <div class="folha-page" style="${quebraPagina ? 'page-break-after:always;' : ''}">
          <div class="header">
            <div class="brand">
              <img src="${logoUrl}" alt="AMPLIX" class="logo" />
              <div>
                <div class="doc-title">FOLHA DE SERVIÇOS — ROTEIRO DO TÉCNICO</div>
                <div class="doc-sub">AMPLIX Climatização &amp; Sistemas HVAC • Controle Operacional de Campo</div>
              </div>
            </div>
            <div class="via-badge" style="background:${corVia};">${tituloVia}</div>
          </div>

          <div class="meta-grid">
            <div class="meta-box">
              <span class="meta-lbl">Técnico Responsável</span>
              <span class="meta-val">${escHtml(tecNome)}</span>
            </div>
            <div class="meta-box">
              <span class="meta-lbl">Filtro / Período</span>
              <span class="meta-val">${escHtml(filtroTexto)}</span>
            </div>
            <div class="meta-box">
              <span class="meta-lbl">Emitido em</span>
              <span class="meta-val">${escHtml(emitidoEm)}</span>
            </div>
            <div class="meta-box">
              <span class="meta-lbl">Resumo da Folha</span>
              <span class="meta-val">${itens.length} O.S. (${totalAb} Abertas • ${totalAn} Em Curso${totalUrg > 0 ? ' • ' + totalUrg + ' Urgente' : ''})</span>
            </div>
          </div>

          <div class="os-list">
            ${itens.map((os, idx) => {
              const prioTag = os.prioridade === 'urgente'
                ? '<span class="prio urg">URGENTE</span>'
                : os.prioridade === 'alta'
                  ? '<span class="prio alta">ALTA</span>'
                  : '<span class="prio norm">NORMAL</span>';
              const stLabel = os.status === 'finalizado' ? 'Finalizado' : os.status === 'andamento' ? 'Em Andamento' : 'Aberto';
              const dtFmt = os.dataAgendada ? formatarDataBR(os.dataAgendada) : 'Hoje';
              const hrFmt = os.horaAgendada || '09:00';
              return `
                <div class="os-row">
                  <div class="os-row-top">
                    <div>
                      <span class="seq">#${idx + 1}</span>
                      <strong class="os-id">${escHtml(os.id)}</strong>
                      ${prioTag}
                      <span class="st-pill">${stLabel}</span>
                      ${tecId === 'todos' ? `<span class="tec-pill">👷 ${escHtml(os.tecnicoNome || '—')}</span>` : ''}
                    </div>
                    <div class="os-when">📅 ${dtFmt} • ⏰ ${escHtml(hrFmt)}</div>
                  </div>
                  <div class="os-row-grid">
                    <div>
                      <div><strong>Cliente:</strong> ${escHtml(os.cliente)} &nbsp;|&nbsp; <strong>Central AMPLIX:</strong> (11) 99869-5746</div>
                      <div><strong>Endereço:</strong> ${escHtml(os.endereco || '—')}</div>
                    </div>
                    <div>
                      <div><strong>Serviço:</strong> ${escHtml(os.tipoServ || '—')}</div>
                      <div><strong>Equipamento:</strong> ${escHtml(os.marca || 'Ar-Condicionado')} ${os.btu ? '• ' + escHtml(os.btu) : ''} ${os.tipoEq ? '(' + escHtml(os.tipoEq) + ')' : ''}</div>
                    </div>
                  </div>
                  <div class="os-desc"><strong>Relato / Instruções:</strong> ${escHtml(os.desc || '—')}</div>
                  <div class="campo-ctrl">
                    <span>[ ${os.status === 'finalizado' ? 'X' : '&nbsp;'} ] Concluído &nbsp; [ &nbsp; ] Pendência</span>
                    <span>Chegada: ${os.checkinHora ? '<strong>' + escHtml(os.checkinHora) + '</strong>' : '____:____'} &nbsp; Saída: ${os.checkoutHora ? '<strong>' + escHtml(os.checkoutHora) + '</strong>' : '____:____'}</span>
                    ${os.checkinGps && os.checkinGps.lat ? `<span>GPS: <strong>${escHtml(os.checkinGps.lat)}, ${escHtml(os.checkinGps.lng)}</strong></span>` : '<span>Valor/Obs: _______________________</span>'}
                    <span>Visto Cliente: ___________________</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="notes-box">
            <div class="notes-title">Anotações de Campo / Peças, Gás ou Materiais Retirados:</div>
            <div class="notes-line"></div>
            <div class="notes-line"></div>
          </div>

          <div class="sigs">
            <div class="sig-col">
              <div class="sig-line"></div>
              <div class="sig-name">${escHtml(tecNome)}</div>
              <div class="sig-role">Assinatura do Técnico (Recebi os serviços acima)</div>
            </div>
            <div class="sig-col">
              <div class="sig-line"></div>
              <div class="sig-name">${escHtml(tecnicoLogado.nome || 'Rhaony')} — Gerência AMPLIX</div>
              <div class="sig-role">Controle &amp; Liberação de Ordem de Serviço</div>
            </div>
          </div>
        </div>
      `;

      const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Folha de Serviços — ${escHtml(tecNome)} — AMPLIX</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #fff; font-size: 11px; line-height: 1.4; }
    .folha-page { width: 100%; }
    .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2.5px solid #0b1324; padding-bottom: 10px; margin-bottom: 12px; gap: 12px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { height: 42px; width: auto; background: #0b1324; padding: 5px 10px; border-radius: 8px; }
    .doc-title { font-size: 14px; font-weight: 900; color: #0b1324; letter-spacing: 0.03em; }
    .doc-sub { font-size: 10px; color: #475569; margin-top: 2px; }
    .via-badge { color: #fff; font-size: 10px; font-weight: 800; padding: 6px 12px; border-radius: 6px; letter-spacing: 0.04em; white-space: nowrap; }
    .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .meta-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; background: #f8fafc; }
    .meta-lbl { display: block; font-size: 8.5px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .meta-val { display: block; font-size: 10.5px; font-weight: 700; color: #0b1324; margin-top: 2px; }
    .os-list { display: flex; flex-direction: column; gap: 9px; }
    .os-row { border: 1.2px solid #94a3b8; border-radius: 8px; padding: 8px 10px; page-break-inside: avoid; }
    .os-row-top { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; margin-bottom: 6px; gap: 8px; }
    .seq { display: inline-block; background: #0b1324; color: #38bdf8; font-weight: 800; font-size: 10px; padding: 2px 6px; border-radius: 4px; margin-right: 6px; }
    .os-id { font-size: 11.5px; color: #0b1324; margin-right: 6px; }
    .prio { font-size: 9px; font-weight: 800; padding: 2px 6px; border-radius: 4px; margin-right: 4px; }
    .prio.urg { background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; }
    .prio.alta { background: #fef3c7; color: #b45309; border: 1px solid #fcd34d; }
    .prio.norm { background: #e0f2fe; color: #0369a1; }
    .st-pill { font-size: 9px; font-weight: 700; color: #334155; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; }
    .tec-pill { font-size: 9.5px; font-weight: 700; color: #0369a1; margin-left: 6px; }
    .os-when { font-weight: 700; color: #0b1324; font-size: 10.5px; }
    .os-row-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 8px; font-size: 10.5px; margin-bottom: 5px; }
    .os-desc { background: #f8fafc; border-left: 3px solid #0284c7; padding: 4px 8px; font-size: 10px; color: #1e293b; margin-bottom: 6px; }
    .campo-ctrl { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; padding-top: 5px; border-top: 1px dashed #cbd5e1; font-size: 9.5px; color: #334155; font-weight: 600; }
    .notes-box { margin-top: 12px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; page-break-inside: avoid; }
    .notes-title { font-size: 9.5px; font-weight: 700; color: #475569; margin-bottom: 12px; }
    .notes-line { border-bottom: 1px dashed #94a3b8; height: 18px; margin-bottom: 6px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 26px; page-break-inside: avoid; }
    .sig-col { text-align: center; }
    .sig-line { border-top: 1px solid #0f172a; margin-bottom: 4px; }
    .sig-name { font-weight: 700; font-size: 10.5px; color: #0b1324; }
    .sig-role { font-size: 9px; color: #64748b; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  ${montarVia('1ª VIA — TÉCNICO (CAMPO)', '#0284c7', vias === '2')}
  ${vias === '2' ? montarVia('2ª VIA — CONTROLE GERÊNCIA', '#0b1324', false) : ''}
  <script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;

      const win = window.open('', '_blank');
      if (!win) {
        alert('Permita pop-ups no navegador para abrir a folha de impressão.');
        return;
      }
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
      fecharModal('modal-folha-tecnico');
    }

    /* ================= MÓDULO ESCALAÇÃO DE TÉCNICOS (HOJE E PRÓXIMOS DIAS) ================= */
    let escalacaoDiasFiltro = 7;

    function mudarPeriodoEscalacao(dias, btn) {
      escalacaoDiasFiltro = Number(dias);
      document.querySelectorAll('.esc-pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarEscalacaoTecnicos();
    }

    function atualizarBadgeEscalacao() {
      const badge = document.getElementById('badge-escalacao-hoje');
      if (!badge || !tecnicoLogado) return;
      const hoje = obterHojeISO();
      const isGerente = (tecnicoLogado.cargo === 'gerente');
      const osHoje = obterListaOS().filter(o => {
        const dt = o.dataAgendada || hoje;
        if (dt !== hoje || o.status === 'finalizado') return false;
        return isGerente ? true : (o.tecnicoId === tecnicoLogado.usuario);
      });
      badge.textContent = osHoje.length;
    }

    function formatarTituloDiaEscalacao(dataISO) {
      const hoje = obterHojeISO();
      const amanha = somarDiasISO(hoje, 1);
      const d = new Date(dataISO + 'T12:00:00');
      const diaSem = d.toLocaleDateString('pt-BR', { weekday: 'long' });
      const cap = diaSem.charAt(0).toUpperCase() + diaSem.slice(1);
      const br = formatarDataBR(dataISO);
      if (dataISO === hoje) return `Hoje — ${cap} (${br})`;
      if (dataISO === amanha) return `Amanhã — ${cap} (${br})`;
      return `${cap} — ${br}`;
    }

    function imprimirFolhaDiretoTecnicoDia(tecId, dataISO) {
      abrirModalFolhaTecnico();
      const sel = document.getElementById('folha-tec-select');
      const dt = document.getElementById('folha-tec-data');
      const st = document.getElementById('folha-tec-status');
      if (sel) sel.value = tecId;
      if (st) st.value = 'todos';
      if (dt) dt.value = dataISO || '';
      atualizarResumoFolhaTecnico();
    }

    function renderizarEscalacaoTecnicos() {
      if (!tecnicoLogado) return;
      const hojeBox = document.getElementById('escalacao-hoje-container');
      const proxBox = document.getElementById('escalacao-proximos-container');
      if (!hojeBox || !proxBox) return;

      const isGerente = (tecnicoLogado.cargo === 'gerente');
      const btnImp = document.getElementById('btn-esc-imprimir');
      if (btnImp) btnImp.style.display = isGerente ? 'inline-flex' : 'none';

      const hoje = obterHojeISO();
      const dataLimite = somarDiasISO(hoje, escalacaoDiasFiltro);
      const todosTec = obterListaTecnicos().filter(t => t.ativo !== false);
      const tecnicosVisiveis = isGerente ? todosTec : todosTec.filter(t => t.usuario === tecnicoLogado.usuario);
      const todasOS = obterListaOS();

      const ordenarOS = (arr) => arr.slice().sort((a, b) => (a.horaAgendada || '09:00').localeCompare(b.horaAgendada || '09:00'));

      const renderLinhaOS = (os) => {
        const stCor = os.status === 'finalizado' ? '#16a34a' : os.status === 'andamento' ? '#0284c7' : '#d97706';
        const stTxt = os.status === 'finalizado' ? '🟢 Finalizado' : os.status === 'andamento' ? '🔵 Em Curso' : '🟡 Aberto';
        const prioBadge = os.prioridade === 'urgente'
          ? '<span class="esc-prio urg">🔴 URGENTE</span>'
          : os.prioridade === 'alta'
            ? '<span class="esc-prio alta">🟡 ALTA</span>'
            : '';

        const podeBaterPonto = (os.tecnicoId === tecnicoLogado.usuario) || isGerente;
        const gpsLinksHtml = renderizarLinksGPS(os);
        let pontoHtml = '';
        if (os.checkinHora && !os.checkoutHora) {
          pontoHtml = `<span class="esc-ponto-tag ativo"><span class="ponto-dot"></span> No serviço • Chegou ${escHtml(os.checkinHora)}</span> ${gpsLinksHtml}`;
        } else if (os.checkinHora && os.checkoutHora) {
          pontoHtml = `<span class="esc-ponto-tag done">⏱️ Chegou ${escHtml(os.checkinHora)} • Saiu ${escHtml(os.checkoutHora)}${os.duracaoCampo ? ' (' + escHtml(os.duracaoCampo) + ')' : ''}</span> ${gpsLinksHtml}`;
        } else {
          pontoHtml = `<span class="esc-ponto-tag wait">⏳ Aguardando chegada</span>`;
        }

        let btnPontoHtml = '';
        if (podeBaterPonto && os.status !== 'finalizado') {
          if (!os.checkinHora) {
            btnPontoHtml = `<button type="button" class="esc-ponto-btn in" onclick="registrarCheckinOS('${os.id}')">📍 Cheguei</button>`;
          } else if (!os.checkoutHora) {
            btnPontoHtml = `<button type="button" class="esc-ponto-btn out" onclick="registrarCheckoutOS('${os.id}')">🏁 Saí</button>`;
          }
        }

        return `
          <div class="esc-os-item ${os.checkinHora && !os.checkoutHora ? 'em-servico-agora' : ''}">
            <div class="esc-os-row-main">
              <div class="esc-os-time">${escHtml(os.horaAgendada || '09:00')}</div>
              <div class="esc-os-info">
                <div class="esc-os-top">
                  <strong>${escHtml(os.id)}</strong> • ${escHtml(os.cliente)} ${prioBadge}
                </div>
                <div class="esc-os-meta">❄️ ${escHtml(os.tipoServ || 'Atendimento')} • 📍 ${escHtml(os.endereco || 'Endereço a confirmar')}</div>
              </div>
              <div class="esc-os-status" style="color:${stCor};">${stTxt}</div>
            </div>
            <div class="esc-os-ponto-row">
              <div class="esc-ponto-left">${pontoHtml}</div>
              ${btnPontoHtml}
            </div>
          </div>
        `;
      };

      // ===== 1. ESCALAÇÃO DE HOJE =====
      const osHojeTodas = todasOS.filter(o => (o.dataAgendada || hoje) === hoje);
      const escaladosHoje = tecnicosVisiveis.filter(t => osHojeTodas.some(o => o.tecnicoId === t.usuario));

      hojeBox.innerHTML = `
        <div class="esc-section-head">
          <div class="esc-section-title">📅 Escalação de Hoje — ${formatarDataBR(hoje)}</div>
          <span class="esc-section-count">${escaladosHoje.length} de ${tecnicosVisiveis.length} ${tecnicosVisiveis.length === 1 ? 'técnico escalado' : 'técnicos escalados'}</span>
        </div>
        <div class="esc-tech-grid">
          ${tecnicosVisiveis.map(t => {
            const servs = ordenarOS(osHojeTodas.filter(o => o.tecnicoId === t.usuario));
            const temServ = servs.length > 0;
            const pendentes = servs.filter(o => o.status !== 'finalizado').length;
            const osEmCampoAgora = servs.find(o => o.checkinHora && !o.checkoutHora);
            return `
              <div class="esc-tech-card ${osEmCampoAgora ? 'no-servico' : (temServ ? 'escalado' : 'disponivel')}">
                <div class="esc-tech-head">
                  <div>
                    <div class="esc-tech-name">👷 ${escHtml(t.nome)} ${t.usuario === tecnicoLogado.usuario ? '<span class="esc-me-tag">Você</span>' : ''}</div>
                    <div class="esc-tech-role">${escHtml(t.cargo === 'gerente' ? (t.titulo || 'Gerente Geral') : (t.titulo || 'Técnico de Campo'))}</div>
                  </div>
                  <div class="esc-tech-badges">
                    <span class="esc-status-pill ${osEmCampoAgora ? 'live' : (temServ ? 'on' : 'free')}">
                      ${osEmCampoAgora ? `🟢 NO SERVIÇO (desde ${escHtml(osEmCampoAgora.checkinHora)})` : (temServ ? `🔥 Escalado (${servs.length} O.S.${pendentes > 0 ? ' • ' + pendentes + ' pend.' : ''})` : '✅ Disponível Hoje')}
                    </span>
                    ${isGerente && temServ ? `
                      <button type="button" class="esc-mini-print" onclick="imprimirFolhaDiretoTecnicoDia('${escHtml(t.usuario)}', '${hoje}')" title="Imprimir folha de hoje para ${escHtml(t.nome)}">🖨️</button>
                    ` : ''}
                  </div>
                </div>
                <div class="esc-os-list">
                  ${temServ ? servs.map(renderLinhaOS).join('') : `<div class="esc-empty-day">Nenhum serviço atribuído para hoje. Técnico livre para novos chamados ou emergências.</div>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      // ===== 2. PRÓXIMOS DIAS =====
      if (escalacaoDiasFiltro === 0) {
        proxBox.innerHTML = '';
        atualizarBadgeEscalacao();
        return;
      }

      const osFuturas = todasOS.filter(o => {
        if (!o.dataAgendada) return false;
        if (o.dataAgendada <= hoje || o.dataAgendada > dataLimite) return false;
        return isGerente ? true : (o.tecnicoId === tecnicoLogado.usuario);
      });

      const datasUnicas = Array.from(new Set(osFuturas.map(o => o.dataAgendada))).sort();

      if (datasUnicas.length === 0) {
        proxBox.innerHTML = `
          <div class="esc-section-head">
            <div class="esc-section-title">📆 Próximos ${escalacaoDiasFiltro} Dias</div>
          </div>
          <div class="esc-empty-future">
            Nenhum serviço agendado nos próximos ${escalacaoDiasFiltro} dias. Ao cadastrar uma nova O.S. com data futura, a escalação aparecerá aqui automaticamente.
          </div>
        `;
      } else {
        proxBox.innerHTML = `
          <div class="esc-section-head">
            <div class="esc-section-title">📆 Escalação dos Próximos ${escalacaoDiasFiltro} Dias</div>
            <span class="esc-section-count">${osFuturas.length} ${osFuturas.length === 1 ? 'serviço agendado' : 'serviços agendados'} em ${datasUnicas.length} ${datasUnicas.length === 1 ? 'dia' : 'dias'}</span>
          </div>
          <div class="esc-days-stack">
            ${datasUnicas.map(dataISO => {
              const osDia = osFuturas.filter(o => o.dataAgendada === dataISO);
              const tecIdsDia = Array.from(new Set(osDia.map(o => o.tecnicoId)));
              return `
                <div class="esc-day-block">
                  <div class="esc-day-header">
                    <strong>🗓️ ${formatarTituloDiaEscalacao(dataISO)}</strong>
                    <span>${tecIdsDia.length} ${tecIdsDia.length === 1 ? 'técnico escalado' : 'técnicos escalados'} • ${osDia.length} O.S.</span>
                  </div>
                  <div class="esc-tech-grid">
                    ${tecIdsDia.map(tid => {
                      const tObj = todosTec.find(t => t.usuario === tid);
                      const servs = ordenarOS(osDia.filter(o => o.tecnicoId === tid));
                      const nomeTec = tObj ? tObj.nome : (servs[0]?.tecnicoNome || tid);
                      return `
                        <div class="esc-tech-card escalado">
                          <div class="esc-tech-head">
                            <div>
                              <div class="esc-tech-name">👷 ${escHtml(nomeTec)} ${tid === tecnicoLogado.usuario ? '<span class="esc-me-tag">Você</span>' : ''}</div>
                              <div class="esc-tech-role">${servs.length} ${servs.length === 1 ? 'serviço atribuído' : 'serviços atribuídos'}</div>
                            </div>
                            ${isGerente ? `
                              <button type="button" class="esc-mini-print" onclick="imprimirFolhaDiretoTecnicoDia('${escHtml(tid)}', '${dataISO}')" title="Imprimir folha de ${formatarDataBR(dataISO)} para ${escHtml(nomeTec)}">🖨️ Folha</button>
                            ` : ''}
                          </div>
                          <div class="esc-os-list">
                            ${servs.map(renderLinhaOS).join('')}
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      atualizarBadgeEscalacao();
    }

    /* ================= MÓDULO ARQUIVO OS (EXCLUSIVO GERÊNCIA) ================= */
    function salvarObsFinaisOS(osId, btnEl) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const ta = document.getElementById('obs-finais-' + osId);
      if (!ta) return;
      const texto = ta.value.trim();
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.obsFinaisGerente = texto;
      os.obsFinaisGerenteEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      salvarListaOS(lista);
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_OBS_FINAIS', `${osId} (${os.cliente})`);
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Salvo!';
        setTimeout(() => { btnEl.textContent = orig; }, 1600);
      }
    }

    function arquivarOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.arquivada = true;
      os.arquivadaEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      salvarListaOS(lista);
      renderizarQuadroOS();
      if (document.getElementById('tab-content-arquivo-os')?.classList.contains('active')) renderizarArquivoOS();
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_ARQUIVADA', `${os.id} (${os.cliente})`);
    }

    function arquivarTodasOSFinalizadas() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const candidatas = lista.filter(o => o && o.status === 'finalizado' && !o.arquivada);
      if (candidatas.length === 0) {
        alert('ℹ️ Não há nenhuma O.S. finalizada ativa para arquivar no momento.');
        return;
      }
      if (!confirm(`🗄️ Deseja mover ${candidatas.length} O.S. finalizada(s) para o Arquivo OS?\n\nTodo o histórico, fotos, GPS, laudos e NFs continuam salvos e acessíveis na aba Arquivo OS.`)) return;
      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      candidatas.forEach(o => {
        o.arquivada = true;
        o.arquivadaEm = agoraStr;
      });
      salvarListaOS(lista);
      renderizarQuadroOS();
      renderizarArquivoOS();
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_ARQUIVAR_LOTE', `${candidatas.length} O.S. finalizadas arquivadas`);
    }

    function restaurarOSDoArquivo(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.arquivada = false;
      salvarListaOS(lista);
      renderizarQuadroOS();
      renderizarArquivoOS();
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_RESTAURADA', `${os.id} (${os.cliente})`);
    }

    function excluirOSArquivadaDefinitivo(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      if (!confirm(`⚠️ EXCLUIR DEFINITIVAMENTE a O.S. ${os.id} (${os.cliente})?\n\nEsta ação não pode ser desfeita.`)) return;
      const nova = lista.filter(o => o.id !== osId);
      salvarListaOS(nova);
      renderizarQuadroOS();
      renderizarArquivoOS();
      if (typeof registrarAuditoria === 'function') registrarAuditoria('OS_EXCLUIDA_ARQUIVO', `${os.id} (${os.cliente})`);
    }

    function renderizarArquivoOS() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const box = document.getElementById('arquivo-os-lista');
      if (!box) return;

      const todas = obterListaOS();
      const arquivadas = todas.filter(o => o && o.arquivada === true);
      const badgeArq = document.getElementById('badge-arquivo-os');
      if (badgeArq) badgeArq.textContent = arquivadas.length;

      const q = (document.getElementById('arquivo-os-busca')?.value || '').trim().toLowerCase();
      const mes = (document.getElementById('arquivo-os-mes')?.value || '').trim();

      const filtradas = arquivadas.filter(o => {
        if (mes) {
          const bateMes = String(o.dataAgendada || '').startsWith(mes) || String(o.checkoutISO || '').startsWith(mes) || String(o.dataCriacao || '').startsWith(mes);
          if (!bateMes) return false;
        }
        if (q) {
          const txt = `${o.id} ${o.cliente || ''} ${o.tecnicoNome || ''} ${o.tipoServ || ''} ${o.desc || ''} ${o.laudoNum || ''}`.toLowerCase();
          if (!txt.includes(q)) return false;
        }
        return true;
      });

      if (filtradas.length === 0) {
        const finAtivas = todas.filter(o => o && o.status === 'finalizado' && !o.arquivada).length;
        box.innerHTML = `
          <div style="text-align:center;padding:34px 16px;background:#ffffff;border:1.5px dashed #cbd5e1;border-radius:14px;color:#64748b;">
            <div style="font-size:2rem;margin-bottom:6px;">🗄️</div>
            <div style="font-weight:800;color:#0f172a;font-size:0.95rem;">${arquivadas.length === 0 ? 'Nenhuma O.S. arquivada ainda' : 'Nenhuma O.S. encontrada com esses filtros'}</div>
            <div style="font-size:0.8rem;margin-top:4px;">
              ${finAtivas > 0 ? `Você tem <strong>${finAtivas} O.S. finalizada(s)</strong> no quadro ativo pronta(s) para arquivar clicando em <strong>🗄️ Arquivar Todas Finalizadas</strong> acima.` : 'Quando uma O.S. for finalizada, clique em "🗄️ Arquivar O.S." para guardá-la aqui.'}
            </div>
          </div>
        `;
        return;
      }

      renderizarCardsOSLista(filtradas, box, { modoArquivo: true });
    }

    /* ============================================================
       MÓDULO DE CONTRATOS PMOC RECORRENTES (LEI 13.589/2018)
    ============================================================ */
    let filtroContratosPMOCAtual = 'todos';

    function obterMesAtualYYYYMM() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }

    function inicializarBancoContratosPMOC() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_contratos_pmoc_db')) {
        const hoje = obterHojeISO();
        const anoProx = somarDiasISO(hoje, 365);
        const seedContratos = [
          {
            id: 'PMOC-2026-01',
            cliente: 'Condomínio Edifício Mirante',
            cnpj: '18.442.901/0001-72',
            telefone: '(11) 97123-8899',
            responsavel: 'Síndico Roberto Almeida',
            endereco: 'Av. Angélica, 1200 - Higienópolis, São Paulo - SP',
            valorMensal: 2200,
            periodicidade: 'Mensal',
            qtdMaquinas: 14,
            diaVisita: 10,
            horaVisita: '09:00',
            tecnicoId: 'tecnico2',
            tecnicoNome: 'Ana Ferreira',
            art: 'ART-SP-2026-44108',
            vigencia: anoProx,
            equipamentos: '10x Split Inverter (12k a 24k BTU) + 4x Cassete 36.000 BTU. Limpeza de filtros, serpentinas, bandeja de dreno e laudo PMOC ANVISA.',
            status: 'ativo',
            ultimaOsMes: '',
            ultimoFinMes: '',
            criadoEm: hoje
          },
          {
            id: 'PMOC-2026-02',
            cliente: 'Clínica Vida & Saúde',
            cnpj: '45.678.912/0001-34',
            telefone: '(11) 97455-2211',
            responsavel: 'Dra. Mariana Souza',
            endereco: 'Av. Paulista, 1842, Conj. 95 - Bela Vista, São Paulo - SP',
            valorMensal: 1650,
            periodicidade: 'Mensal',
            qtdMaquinas: 8,
            diaVisita: 15,
            horaVisita: '08:30',
            tecnicoId: 'tecnico1',
            tecnicoNome: 'Carlos Oliveira',
            art: 'ART-SP-2026-51290',
            vigencia: anoProx,
            equipamentos: '6x Split Inverter consultórios + 2x Cassete 36.000 BTU + Sistema HVAC de renovação de ar e exaustão.',
            status: 'ativo',
            ultimaOsMes: '',
            ultimoFinMes: '',
            criadoEm: hoje
          }
        ];
        localStorage.setItem('klimatek_contratos_pmoc_db', JSON.stringify(seedContratos));
      }
    }

    function obterListaContratosPMOC() {
      inicializarBancoContratosPMOC();
      try {
        return JSON.parse(localStorage.getItem('klimatek_contratos_pmoc_db') || '[]');
      } catch (e) {
        return [];
      }
    }

    function salvarListaContratosPMOC(lista) {
      localStorage.setItem('klimatek_contratos_pmoc_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_contratos_pmoc_db', lista);
      atualizarBadgeContratosPMOC();
    }

    function atualizarBadgeContratosPMOC() {
      const el = document.getElementById('badge-contratos-ativos');
      if (!el) return;
      const ativos = obterListaContratosPMOC().filter(c => c.status === 'ativo').length;
      el.textContent = ativos;
    }

    function filtrarContratosPMOC(filtro, btn) {
      filtroContratosPMOCAtual = filtro;
      document.querySelectorAll('#tab-content-contratos .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarContratosPMOC();
    }

    function renderizarContratosPMOC() {
      const lista = obterListaContratosPMOC();
      const mesAtual = obterMesAtualYYYYMM();
      const ativos = lista.filter(c => c.status === 'ativo');
      const mrr = ativos.reduce((s, c) => s + Number(c.valorMensal || 0), 0);
      const totalMaq = ativos.reduce((s, c) => s + Number(c.qtdMaquinas || 0), 0);
      const pendMes = ativos.filter(c => c.ultimaOsMes !== mesAtual).length;

      const setTxt = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
      setTxt('pmoc-kpi-ativos', ativos.length);
      setTxt('pmoc-kpi-mrr', formatarMoedaBR(mrr));
      setTxt('pmoc-kpi-maquinas', totalMaq);
      setTxt('pmoc-kpi-pendentes', pendMes);
      atualizarBadgeContratosPMOC();

      let exib = lista.slice();
      if (filtroContratosPMOCAtual === 'ativo') {
        exib = exib.filter(c => c.status === 'ativo');
      } else if (filtroContratosPMOCAtual === 'pendente_mes') {
        exib = exib.filter(c => c.status === 'ativo' && c.ultimaOsMes !== mesAtual);
      } else if (filtroContratosPMOCAtual === 'pausado') {
        exib = exib.filter(c => c.status !== 'ativo');
      }

      const box = document.getElementById('lista-contratos-pmoc');
      if (!box) return;
      if (exib.length === 0) {
        box.innerHTML = `<div class="os-empty-state"><span>🏢</span>Nenhum contrato PMOC encontrado neste filtro.</div>`;
        return;
      }

      box.innerHTML = exib.map(c => {
        const osFeitaMes = c.ultimaOsMes === mesAtual;
        const finFeitoMes = c.ultimoFinMes === mesAtual;
        const isAtivo = c.status === 'ativo';
        return `
          <div class="pmoc-contract-card ${isAtivo ? 'ativo' : 'pausado'}">
            <div class="pmoc-c-top">
              <div>
                <div class="pmoc-c-title">
                  <span class="os-code-badge">${escHtml(c.id)}</span>
                  <strong>${escHtml(c.cliente)}</strong>
                  <span class="pmoc-st-badge ${isAtivo ? 'on' : 'off'}">${isAtivo ? '🟢 Ativo' : '⏸️ Pausado'}</span>
                </div>
                <div class="pmoc-c-sub">
                  ${c.cnpj ? `CNPJ/CPF: ${escHtml(c.cnpj)} • ` : ''}📞 ${escHtml(c.telefone || '—')}${c.responsavel ? ` • Contato: ${escHtml(c.responsavel)}` : ''}
                </div>
              </div>
              <div class="pmoc-c-price">
                <span>${escHtml(c.periodicidade || 'Mensal')}</span>
                <strong>${formatarMoedaBR(c.valorMensal || 0)}<small>/mês</small></strong>
              </div>
            </div>

            <div class="pmoc-c-details">
              <div>📍 <strong>Endereço:</strong> ${escHtml(c.endereco || '—')}</div>
              <div>❄️ <strong>Parque Instalado (${c.qtdMaquinas || 0} máquinas):</strong> ${escHtml(c.equipamentos || '—')}</div>
              <div class="pmoc-c-meta-row">
                <span>📅 Visita fixa: <strong>Dia ${c.diaVisita || 10} às ${escHtml(c.horaVisita || '09:00')}</strong></span>
                <span>👷 Técnico fixo: <strong>${escHtml(c.tecnicoNome || '—')}</strong></span>
                ${c.art ? `<span>📜 ART/TRT: <strong>${escHtml(c.art)}</strong></span>` : ''}
                ${c.vigencia ? `<span>📆 Vigência até: <strong>${formatarDataBR(c.vigencia)}</strong></span>` : ''}
              </div>
            </div>

            <div class="pmoc-c-footer">
              <div class="pmoc-c-month-flags">
                <span class="pmoc-flag ${osFeitaMes ? 'ok' : 'wait'}">${osFeitaMes ? '✅ O.S. deste mês gerada' : '🟡 O.S. do mês pendente'}</span>
                <span class="pmoc-flag ${finFeitoMes ? 'ok' : 'wait'}">${finFeitoMes ? '✅ Mensalidade lançada' : '💰 Mensalidade pendente'}</span>
              </div>
              <div class="pmoc-c-actions">
                ${isAtivo ? `
                  <button type="button" class="btn-os-mini btn-os-concluir" onclick="gerarOSDoContratoPMOC('${c.id}')">📋 Gerar O.S. do Mês</button>
                  <button type="button" class="btn-os-mini" style="background:#dcfce7;border:1px solid #86efac;color:#15803d;" onclick="lancarMensalidadeContratoPMOC('${c.id}')">💰 Lançar Mensalidade</button>
                ` : ''}
                <button type="button" class="btn-os-mini" style="background:#e0f2fe;border:1px solid #7dd3fc;color:#0369a1;" onclick="imprimirContratoPMOCPDF('${c.id}')">🖨️ Contrato PDF</button>
                <button type="button" class="btn-os-mini" onclick="abrirModalContratoPMOC('${c.id}')">✏️ Editar</button>
                <button type="button" class="btn-os-mini" onclick="alternarStatusContratoPMOC('${c.id}')">${isAtivo ? '⏸️ Pausar' : '▶️ Reativar'}</button>
                <button type="button" class="btn-os-mini" style="color:#dc2626;" onclick="excluirContratoPMOC('${c.id}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function abrirModalContratoPMOC(contratoId = null) {
      const selTec = document.getElementById('pmoc-c-tecnico');
      const ativos = obterListaTecnicos().filter(t => t.ativo !== false);
      if (selTec) {
        selTec.innerHTML = ativos.map(t => `<option value="${escHtml(t.usuario)}">${escHtml(t.nome)}${t.cargo === 'gerente' ? ' (Gerente)' : ' (Técnico)'}</option>`).join('');
      }
      const form = document.getElementById('form-contrato-pmoc');
      if (form) form.reset();
      document.getElementById('pmoc-c-id').value = '';
      document.getElementById('modal-contrato-pmoc-titulo').textContent = 'Cadastrar Novo Contrato PMOC';

      if (contratoId) {
        const c = obterListaContratosPMOC().find(x => x.id === contratoId);
        if (c) {
          document.getElementById('modal-contrato-pmoc-titulo').textContent = `Editar Contrato ${c.id}`;
          document.getElementById('pmoc-c-id').value = c.id;
          document.getElementById('pmoc-c-cliente').value = c.cliente || '';
          document.getElementById('pmoc-c-cnpj').value = c.cnpj || '';
          document.getElementById('pmoc-c-telefone').value = c.telefone || '';
          document.getElementById('pmoc-c-responsavel').value = c.responsavel || '';
          document.getElementById('pmoc-c-endereco').value = c.endereco || '';
          document.getElementById('pmoc-c-valor').value = c.valorMensal || 0;
          document.getElementById('pmoc-c-periodicidade').value = c.periodicidade || 'Mensal';
          document.getElementById('pmoc-c-maquinas').value = c.qtdMaquinas || 1;
          document.getElementById('pmoc-c-dia').value = c.diaVisita || 10;
          document.getElementById('pmoc-c-hora').value = c.horaVisita || '09:00';
          if (selTec && c.tecnicoId) selTec.value = c.tecnicoId;
          document.getElementById('pmoc-c-art').value = c.art || '';
          document.getElementById('pmoc-c-vigencia').value = c.vigencia || '';
          document.getElementById('pmoc-c-equipamentos').value = c.equipamentos || '';
        }
      }
      abrirModal('modal-contrato-pmoc');
    }

    function salvarContratoPMOC(e) {
      e.preventDefault();
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaContratosPMOC();
      const idExist = document.getElementById('pmoc-c-id').value;
      const tecId = document.getElementById('pmoc-c-tecnico').value;
      const tecObj = obterListaTecnicos().find(t => t.usuario === tecId);
      const tecNome = tecObj ? tecObj.nome : 'Rhaony';

      const dados = {
        cliente: document.getElementById('pmoc-c-cliente').value.trim(),
        cnpj: document.getElementById('pmoc-c-cnpj').value.trim(),
        telefone: document.getElementById('pmoc-c-telefone').value.trim(),
        responsavel: document.getElementById('pmoc-c-responsavel').value.trim(),
        endereco: document.getElementById('pmoc-c-endereco').value.trim(),
        valorMensal: parseFloat(document.getElementById('pmoc-c-valor').value) || 0,
        periodicidade: document.getElementById('pmoc-c-periodicidade').value || 'Mensal',
        qtdMaquinas: parseInt(document.getElementById('pmoc-c-maquinas').value, 10) || 1,
        diaVisita: Math.min(28, Math.max(1, parseInt(document.getElementById('pmoc-c-dia').value, 10) || 10)),
        horaVisita: document.getElementById('pmoc-c-hora').value || '09:00',
        tecnicoId: tecId,
        tecnicoNome: tecNome,
        art: document.getElementById('pmoc-c-art').value.trim(),
        vigencia: document.getElementById('pmoc-c-vigencia').value || '',
        equipamentos: document.getElementById('pmoc-c-equipamentos').value.trim()
      };

      if (idExist) {
        const idx = lista.findIndex(x => x.id === idExist);
        if (idx !== -1) lista[idx] = { ...lista[idx], ...dados };
      } else {
        const ano = new Date().getFullYear();
        const seq = String(lista.length + 1).padStart(2, '0');
        lista.unshift({
          id: `PMOC-${ano}-${seq}-${String(Date.now()).slice(-2)}`,
          ...dados,
          status: 'ativo',
          ultimaOsMes: '',
          ultimoFinMes: '',
          criadoEm: obterHojeISO()
        });
      }

      salvarListaContratosPMOC(lista);
      fecharModal('modal-contrato-pmoc');
      renderizarContratosPMOC();
    }

    function gerarOSDoContratoPMOC(contratoId, silencioso = false) {
      const listaC = obterListaContratosPMOC();
      const c = listaC.find(x => x.id === contratoId);
      if (!c) return false;
      const mesAtual = obterMesAtualYYYYMM();
      if (!silencioso && c.ultimaOsMes === mesAtual) {
        if (!confirm(`Já foi gerada uma O.S. neste mês para "${c.cliente}". Deseja gerar outra O.S. mesmo assim?`)) return false;
      }

      const [ano, mes] = mesAtual.split('-');
      const diaStr = String(Math.min(28, Math.max(1, Number(c.diaVisita || 10)))).padStart(2, '0');
      const dataVisita = `${ano}-${mes}-${diaStr}`;
      const numRnd = Math.floor(Math.random() * 899) + 100;
      const osId = `OS-${ano}-${numRnd}`;
      const numLaudo = `KTK-${ano}-${numRnd}`;

      const novaOS = {
        id: osId,
        numLaudo: numLaudo,
        contratoPmocId: c.id,
        cliente: c.cliente,
        cpf: c.cnpj || '—',
        telefone: c.telefone || '',
        email: '—',
        endereco: c.endereco || '',
        marca: 'Parque PMOC (' + (c.qtdMaquinas || 1) + ' máq.)',
        modelo: c.periodicidade || 'Mensal',
        btu: '',
        tipoEq: 'Sistemas HVAC / PMOC',
        tipoServ: `Manutenção Preventiva PMOC (${c.periodicidade || 'Mensal'})`,
        desc: `[CONTRATO ${c.id}] Visita periódica PMOC (${c.qtdMaquinas} equipamentos): ${c.equipamentos}`,
        tecnicoId: c.tecnicoId,
        tecnicoNome: c.tecnicoNome,
        prioridade: 'normal',
        dataAgendada: dataVisita,
        horaAgendada: c.horaVisita || '09:00',
        status: 'aberto',
        dataCriacao: new Date().toLocaleString('pt-BR')
      };

      const listaOS = obterListaOS();
      listaOS.unshift(novaOS);
      salvarListaOS(listaOS);

      c.ultimaOsMes = mesAtual;
      salvarListaContratosPMOC(listaC);

      if (!silencioso) {
        renderizarContratosPMOC();
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
        alert(`✅ O.S. ${osId} gerada com sucesso para ${c.cliente}!\n\n📅 Data: ${formatarDataBR(dataVisita)} às ${c.horaVisita || '09:00'}\n👷 Técnico escalado: ${c.tecnicoNome}\n\nEla já aparece em Ordens de Serviço, Escalação e no app do técnico.`);
      }
      return true;
    }

    function gerarOSTodosContratosMes() {
      const mesAtual = obterMesAtualYYYYMM();
      const pendentes = obterListaContratosPMOC().filter(c => c.status === 'ativo' && c.ultimaOsMes !== mesAtual);
      if (pendentes.length === 0) {
        alert('✅ Todos os contratos PMOC ativos já possuem O.S. gerada para este mês!');
        return;
      }
      if (!confirm(`⚡ Gerar automaticamente ${pendentes.length} ${pendentes.length === 1 ? 'Ordem de Serviço' : 'Ordens de Serviço'} PMOC para este mês?\n\nCada O.S. será atribuída ao técnico fixo na data combinada.`)) return;
      pendentes.forEach(c => gerarOSDoContratoPMOC(c.id, true));
      renderizarContratosPMOC();
      renderizarQuadroOS();
      if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
      alert(`✅ ${pendentes.length} O.S. PMOC geradas e enviadas para a Escalação dos técnicos!`);
    }

    function lancarMensalidadeContratoPMOC(contratoId) {
      const listaC = obterListaContratosPMOC();
      const c = listaC.find(x => x.id === contratoId);
      if (!c) return;
      const mesAtual = obterMesAtualYYYYMM();
      if (c.ultimoFinMes === mesAtual) {
        if (!confirm(`A mensalidade deste mês para "${c.cliente}" já foi lançada no Financeiro. Deseja lançar novamente?`)) return;
      }

      const listaFin = obterListaFinanceiro();
      const novoFin = {
        id: 'FIN-' + String(Date.now()).slice(-5),
        tipo: 'receita',
        status: 'pendente',
        desc: `Mensalidade Contrato PMOC ${c.id} (${mesAtual}) — ${c.qtdMaquinas} máquinas`,
        cliente: c.cliente,
        valor: Number(c.valorMensal || 0),
        forma: 'Pix / Boleto',
        data: obterHojeISO()
      };
      listaFin.unshift(novoFin);
      salvarListaFinanceiro(listaFin);

      c.ultimoFinMes = mesAtual;
      salvarListaContratosPMOC(listaC);
      renderizarContratosPMOC();
      if (typeof renderizarModuloFinanceiro === 'function') renderizarModuloFinanceiro();
      alert(`💰 Mensalidade de ${formatarMoedaBR(c.valorMensal || 0)} lançada no Financeiro (status: A Receber) para ${c.cliente}!`);
    }

    function alternarStatusContratoPMOC(contratoId) {
      const lista = obterListaContratosPMOC();
      const c = lista.find(x => x.id === contratoId);
      if (!c) return;
      c.status = c.status === 'ativo' ? 'pausado' : 'ativo';
      salvarListaContratosPMOC(lista);
      renderizarContratosPMOC();
    }

    function excluirContratoPMOC(contratoId) {
      const lista = obterListaContratosPMOC();
      const c = lista.find(x => x.id === contratoId);
      if (!c) return;
      if (!confirm(`Deseja excluir o contrato PMOC "${c.cliente}" (${c.id})?`)) return;
      salvarListaContratosPMOC(lista.filter(x => x.id !== contratoId));
      renderizarContratosPMOC();
    }

    function imprimirContratoPMOCPDF(contratoId) {
      const c = obterListaContratosPMOC().find(x => x.id === contratoId);
      if (!c) return;
      const logoUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'imgamplix/logo-amplix.png';
      const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Contrato PMOC ${escHtml(c.id)} — ${escHtml(c.cliente)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 11.5px; line-height: 1.55; }
    .hdr { display: flex; align-items: center; justify-content: space-between; border-bottom: 2.5px solid #0b1324; padding-bottom: 12px; margin-bottom: 16px; }
    .logo { height: 44px; background: #0b1324; padding: 6px 12px; border-radius: 8px; }
    .ttl { font-size: 15px; font-weight: 900; color: #0b1324; }
    .sub { font-size: 10px; color: #475569; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; background: #f8fafc; }
    .box h4 { font-size: 11px; text-transform: uppercase; color: #0369a1; margin-bottom: 6px; letter-spacing: 0.04em; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; }
    .clause { margin-bottom: 10px; font-size: 11px; text-align: justify; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-top: 42px; text-align: center; }
    .sig-line { border-top: 1px solid #0f172a; margin-bottom: 5px; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:12px;">
      <img src="${logoUrl}" alt="AMPLIX" class="logo" />
      <div>
        <div class="ttl">CONTRATO DE MANUTENÇÃO PREVENTIVA — PMOC</div>
        <div class="sub">Lei Federal nº 13.589/2018 • Portaria MS nº 3.523/1998 • ABNT NBR 13971</div>
      </div>
    </div>
    <div style="text-align:right;font-size:10.5px;">
      <strong>Nº ${escHtml(c.id)}</strong><br/>Emitido em ${new Date().toLocaleDateString('pt-BR')}
    </div>
  </div>

  <div class="box">
    <h4>1. Identificação do Contratante</h4>
    <div class="grid2">
      <div><strong>Razão Social / Cliente:</strong> ${escHtml(c.cliente)}</div>
      <div><strong>CNPJ / CPF:</strong> ${escHtml(c.cnpj || '—')}</div>
      <div><strong>Telefone / WhatsApp:</strong> ${escHtml(c.telefone || '—')}</div>
      <div><strong>Responsável:</strong> ${escHtml(c.responsavel || '—')}</div>
    </div>
    <div style="margin-top:6px;"><strong>Endereço de Atendimento:</strong> ${escHtml(c.endereco || '—')}</div>
  </div>

  <div class="box">
    <h4>2. Escopo Técnico &amp; Parque de Equipamentos</h4>
    <div class="grid2" style="margin-bottom:6px;">
      <div><strong>Quantidade de Máquinas:</strong> ${c.qtdMaquinas || 1} equipamento(s)</div>
      <div><strong>Periodicidade:</strong> ${escHtml(c.periodicidade || 'Mensal')} (Dia ${c.diaVisita || 10} às ${escHtml(c.horaVisita || '09:00')})</div>
      <div><strong>Técnico Responsável:</strong> ${escHtml(c.tecnicoNome || 'Equipe AMPLIX')}</div>
      <div><strong>ART / TRT Vinculada:</strong> ${escHtml(c.art || 'Conforme emissão técnica')}</div>
    </div>
    <div><strong>Descrição dos Equipamentos:</strong> ${escHtml(c.equipamentos || '—')}</div>
  </div>

  <div class="box">
    <h4>3. Condições Comerciais &amp; Vigência</h4>
    <div class="grid2">
      <div><strong>Valor Mensal Recorrente:</strong> ${formatarMoedaBR(c.valorMensal || 0)}</div>
      <div><strong>Vigência / Renovação:</strong> ${c.vigencia ? formatarDataBR(c.vigencia) : '12 meses (renovação automática)'}</div>
    </div>
  </div>

  <div class="clause"><strong>CLÁUSULA DE CONFORMIDADE PMOC:</strong> A CONTRATADA (AMPLIX Climatização &amp; Sistemas HVAC) compromete-se a executar o Plano de Manutenção, Operação e Controle (PMOC) conforme a Lei 13.589/2018 e normas ANVISA, fornecendo laudo técnico digital com registro fotográfico, medições de campo e etiqueta QR Code para rastreabilidade de cada equipamento atendido.</div>
  <div class="clause"><strong>CLÁUSULA DE ATENDIMENTO:</strong> As visitas preventivas ocorrerão conforme periodicidade acordada, podendo ser reagendadas mediante aviso prévio. Peças de reposição não inclusas no escopo preventivo serão orçadas separadamente para aprovação do contratante.</div>

  <div class="sigs">
    <div><div class="sig-line"></div><strong>${escHtml(c.cliente)}</strong><br/><span style="font-size:9.5px;color:#64748b;">Contratante</span></div>
    <div><div class="sig-line"></div><strong>AMPLIX Climatização &amp; HVAC</strong><br/><span style="font-size:9.5px;color:#64748b;">Contratada — Responsável: ${escHtml(tecnicoLogado?.nome || 'Rhaony')}</span></div>
  </div>
  <script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;
      const win = window.open('', '_blank');
      if (!win) { alert('Permita pop-ups para imprimir o contrato PMOC.'); return; }
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
    }

    /* ============================================================
       MÓDULO DE CONTROLE DE ESTOQUE (GÁS, PEÇAS, O.S., TÉCNICO & LUCRO REAL)
    ============================================================ */
    let filtroEstoqueAtual = 'todos';

    function inicializarBancoEstoque() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_estoque_db')) {
        const seedItens = [
          { id: 'EST-01', nome: 'Gás Refrigerante R-410A', categoria: 'Gás Refrigerante', unidade: 'kg', qtd: 14, min: 4, custoUnit: 68, vendaUnit: 160 },
          { id: 'EST-02', nome: 'Gás Refrigerante R-32 Inverter', categoria: 'Gás Refrigerante', unidade: 'kg', qtd: 9, min: 3, custoUnit: 75, vendaUnit: 175 },
          { id: 'EST-03', nome: 'Tubo de Cobre 1/4" + Isolamento', categoria: 'Tubulação & Isolamento', unidade: 'm', qtd: 32, min: 10, custoUnit: 24, vendaUnit: 58 },
          { id: 'EST-04', nome: 'Capacitor Duplo 35+5 uF 440V', categoria: 'Elétrica & Placas', unidade: 'un', qtd: 2, min: 4, custoUnit: 32, vendaUnit: 110 },
          { id: 'EST-05', nome: 'Suporte Condensadora 45cm Reforçado', categoria: 'Peças & Suportes', unidade: 'par', qtd: 8, min: 3, custoUnit: 38, vendaUnit: 95 },
          { id: 'EST-06', nome: 'Bactericida Higienizador ANVISA 1L', categoria: 'Químicos & Limpeza', unidade: 'L', qtd: 6, min: 3, custoUnit: 29, vendaUnit: 70 }
        ];
        localStorage.setItem('klimatek_estoque_db', JSON.stringify(seedItens));
      }
      if (!localStorage.getItem('klimatek_estoque_mov_db')) {
        localStorage.setItem('klimatek_estoque_mov_db', '[]');
      }
    }

    function obterListaEstoque() {
      inicializarBancoEstoque();
      try { return JSON.parse(localStorage.getItem('klimatek_estoque_db') || '[]'); } catch (e) { return []; }
    }

    function salvarListaEstoque(lista) {
      localStorage.setItem('klimatek_estoque_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_estoque_db', lista);
      atualizarBadgeEstoque();
    }

    function obterMovimentosEstoque() {
      inicializarBancoEstoque();
      try { return JSON.parse(localStorage.getItem('klimatek_estoque_mov_db') || '[]'); } catch (e) { return []; }
    }

    function salvarMovimentosEstoque(lista) {
      localStorage.setItem('klimatek_estoque_mov_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_estoque_mov_db', lista);
    }

    function atualizarBadgeEstoque() {
      const el = document.getElementById('badge-estoque-alerta');
      if (!el) return;
      const baixos = obterListaEstoque().filter(i => Number(i.qtd) <= Number(i.min)).length;
      el.textContent = baixos;
      if (baixos > 0) {
        el.style.background = 'rgba(239, 68, 68, 0.25)';
        el.style.color = '#fecaca';
        el.style.borderColor = 'rgba(239, 68, 68, 0.5)';
      } else {
        el.style.background = '';
        el.style.color = '';
        el.style.borderColor = '';
      }
    }

    function renderizarResumoMateriaisOS(osId) {
      const movs = obterMovimentosEstoque().filter(m => m.osId === osId);
      if (movs.length === 0) return '';
      const isGerMat = Boolean(typeof tecnicoLogado !== 'undefined' && tecnicoLogado && tecnicoLogado.cargo === 'gerente');
      const resumoItens = movs.map(m => `${m.qtd} ${m.unidade} ${m.itemNome}`).join(' • ');
      if (!isGerMat) {
        return `<div class="ponto-campo-bar" style="background:#f8fafc;border:1px solid #cbd5e1;color:#334155;">📦 <strong>Materiais (${movs.length}):</strong> ${escHtml(resumoItens)}</div>`;
      }
      const custo = movs.reduce((s, m) => s + Number(m.custoTotal || 0), 0);
      const lucro = movs.reduce((s, m) => s + Number(m.lucroReal || 0), 0);
      return `<div class="ponto-campo-bar" style="background:#f8fafc;border:1px solid #cbd5e1;color:#334155;">📦 <strong>Materiais (${movs.length}):</strong> ${escHtml(resumoItens)} &nbsp;|&nbsp; <strong>Custo:</strong> ${formatarMoedaBR(custo)} &nbsp;•&nbsp; <strong style="color:#15803d;">Lucro: ${formatarMoedaBR(lucro)}</strong></div>`;
    }

    function filtrarEstoque(filtro, btn) {
      filtroEstoqueAtual = filtro;
      document.querySelectorAll('#tab-content-estoque .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarModuloEstoque();
    }

    function renderizarModuloEstoque() {
      const itens = obterListaEstoque();
      const movs  = obterMovimentosEstoque();

      const valorEstoque = itens.reduce((s, i) => s + (Number(i.qtd || 0) * Number(i.custoUnit || 0)), 0);
      const qtdBaixo     = itens.filter(i => Number(i.qtd) <= Number(i.min)).length;
      const custoOS      = movs.reduce((s, m) => s + Number(m.custoTotal || 0), 0);
      const lucroOS      = movs.reduce((s, m) => s + Number(m.lucroReal || 0), 0);

      const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      setTxt('est-kpi-valor', formatarMoedaBR(valorEstoque));
      setTxt('est-kpi-baixo', qtdBaixo);
      setTxt('est-kpi-custo-os', formatarMoedaBR(custoOS));
      setTxt('est-kpi-lucro', formatarMoedaBR(lucroOS));
      atualizarBadgeEstoque();

      const boxItens = document.getElementById('estoque-lista-container');
      const boxMovs  = document.getElementById('estoque-movimentos-container');
      if (!boxItens || !boxMovs) return;

      if (filtroEstoqueAtual === 'movimentos') {
        boxItens.style.display = 'none';
        boxMovs.style.display = 'block';
        if (movs.length === 0) {
          boxMovs.innerHTML = `<div class="os-empty-state"><span>📤</span>Nenhuma saída de material para O.S. registrada ainda. Clique em "Enviar Material p/ O.S." acima!</div>`;
        } else {
          boxMovs.innerHTML = `
            <div class="est-mov-list">
              ${movs.map(m => `
                <div class="est-mov-card">
                  <div class="est-mov-top">
                    <div>
                      <span class="os-code-badge">${escHtml(m.osId)}</span>
                      <strong>${escHtml(m.itemNome)}</strong> (${m.qtd} ${escHtml(m.unidade)})
                    </div>
                    <span style="font-size:0.74rem;color:#64748b;">📅 ${escHtml(m.dataHora)}</span>
                  </div>
                  <div class="est-mov-meta">
                    <span>👷 Técnico da O.S.: <strong>${escHtml(m.tecnicoNome || '—')}</strong></span>
                    <span>👤 Cliente: <strong>${escHtml(m.cliente || '—')}</strong></span>
                    ${m.obs ? `<span>📝 ${escHtml(m.obs)}</span>` : ''}
                  </div>
                  <div class="est-mov-fin">
                    <span>Custo: <strong>${formatarMoedaBR(m.custoTotal)}</strong></span>
                    <span>Cobrado: <strong>${formatarMoedaBR(m.vendaTotal)}</strong></span>
                    <span class="est-lucro-pill">Lucro Real: ${formatarMoedaBR(m.lucroReal)}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }
        return;
      }

      boxMovs.style.display = 'none';
      boxItens.style.display = 'grid';

      let lista = itens.slice();
      if (filtroEstoqueAtual === 'baixo') {
        lista = lista.filter(i => Number(i.qtd) <= Number(i.min));
      } else if (filtroEstoqueAtual !== 'todos') {
        lista = lista.filter(i => i.categoria === filtroEstoqueAtual);
      }

      if (lista.length === 0) {
        boxItens.innerHTML = `<div class="os-empty-state" style="grid-column:1/-1;"><span>📦</span>Nenhum item encontrado neste filtro.</div>`;
        return;
      }

      boxItens.innerHTML = lista.map(i => {
        const baixo = Number(i.qtd) <= Number(i.min);
        const margem = Number(i.vendaUnit || 0) - Number(i.custoUnit || 0);
        return `
          <div class="est-item-card ${baixo ? 'baixo' : ''}">
            <div class="est-item-head">
              <div>
                <span class="est-cat-pill">${escHtml(i.categoria)}</span>
                <h4>${escHtml(i.nome)}</h4>
              </div>
              <span class="est-qtd-badge ${baixo ? 'low' : 'ok'}">${i.qtd} ${escHtml(i.unidade)}</span>
            </div>
            <div class="est-item-prices">
              <div><span>Custo Unit.</span><strong>${formatarMoedaBR(i.custoUnit)}</strong></div>
              <div><span>Cobrado</span><strong>${formatarMoedaBR(i.vendaUnit)}</strong></div>
              <div><span>Lucro/Unid.</span><strong style="color:#15803d;">+${formatarMoedaBR(margem)}</strong></div>
            </div>
            <div class="est-item-foot">
              <span style="font-size:0.73rem;color:${baixo ? '#dc2626' : '#64748b'};font-weight:${baixo ? '800' : '600'};">
                ${baixo ? `⚠️ Estoque baixo (mín: ${i.min} ${i.unidade})` : `Mínimo: ${i.min} ${i.unidade}`}
              </span>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="btn-os-mini" style="background:#dcfce7;border:1px solid #86efac;color:#15803d;" onclick="reporItemEstoque('${i.id}')" title="Adicionar entrada de estoque">➕ Repor</button>
                <button type="button" class="btn-os-mini" style="background:#e0f2fe;border:1px solid #7dd3fc;color:#0369a1;" onclick="abrirModalSaidaEstoque(null, '${i.id}')" title="Enviar este item para uma O.S.">📤 p/ O.S.</button>
                <button type="button" class="btn-os-mini" onclick="abrirModalItemEstoque('${i.id}')">✏️</button>
                <button type="button" class="btn-os-mini" style="color:#dc2626;" onclick="excluirItemEstoque('${i.id}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function abrirModalItemEstoque(itemId = null) {
      const form = document.getElementById('form-item-estoque');
      if (form) form.reset();
      document.getElementById('est-i-id').value = '';
      document.getElementById('modal-item-estoque-titulo').textContent = 'Cadastrar Item no Estoque';

      if (itemId) {
        const it = obterListaEstoque().find(x => x.id === itemId);
        if (it) {
          document.getElementById('modal-item-estoque-titulo').textContent = `Editar Item — ${it.nome}`;
          document.getElementById('est-i-id').value = it.id;
          document.getElementById('est-i-nome').value = it.nome;
          document.getElementById('est-i-cat').value = it.categoria;
          document.getElementById('est-i-un').value = it.unidade;
          document.getElementById('est-i-qtd').value = it.qtd;
          document.getElementById('est-i-min').value = it.min;
          document.getElementById('est-i-custo').value = it.custoUnit;
          document.getElementById('est-i-venda').value = it.vendaUnit;
        }
      }
      abrirModal('modal-item-estoque');
    }

    function salvarItemEstoque(e) {
      e.preventDefault();
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaEstoque();
      const idExist = document.getElementById('est-i-id').value;
      const dados = {
        nome: document.getElementById('est-i-nome').value.trim(),
        categoria: document.getElementById('est-i-cat').value,
        unidade: document.getElementById('est-i-un').value,
        qtd: parseFloat(document.getElementById('est-i-qtd').value) || 0,
        min: parseFloat(document.getElementById('est-i-min').value) || 0,
        custoUnit: parseFloat(document.getElementById('est-i-custo').value) || 0,
        vendaUnit: parseFloat(document.getElementById('est-i-venda').value) || 0
      };

      if (idExist) {
        const idx = lista.findIndex(x => x.id === idExist);
        if (idx !== -1) lista[idx] = { ...lista[idx], ...dados };
      } else {
        lista.unshift({ id: 'EST-' + String(Date.now()).slice(-4), ...dados });
      }
      salvarListaEstoque(lista);
      fecharModal('modal-item-estoque');
      renderizarModuloEstoque();
    }

    function reporItemEstoque(itemId) {
      const lista = obterListaEstoque();
      const it = lista.find(x => x.id === itemId);
      if (!it) return;
      const entrada = prompt(`📥 Reposição de Estoque — ${it.nome}\nEstoque atual: ${it.qtd} ${it.unidade}\n\nQuantos ${it.unidade} chegaram?`, '5');
      if (entrada === null) return;
      const num = parseFloat(String(entrada).replace(',', '.'));
      if (isNaN(num) || num <= 0) return;
      it.qtd = Number((Number(it.qtd) + num).toFixed(2));
      salvarListaEstoque(lista);
      renderizarModuloEstoque();
    }

    function excluirItemEstoque(itemId) {
      const lista = obterListaEstoque();
      const it = lista.find(x => x.id === itemId);
      if (!it) return;
      if (!confirm(`Excluir "${it.nome}" do estoque?`)) return;
      salvarListaEstoque(lista.filter(x => x.id !== itemId));
      renderizarModuloEstoque();
    }

    function abrirModalSaidaEstoque(osIdPre = null, itemIdPre = null) {
      const selOS = document.getElementById('saida-os-select');
      const selIt = document.getElementById('saida-item-select');
      const osLista = obterListaOS();
      const itLista = obterListaEstoque();

      if (osLista.length === 0) {
        alert('Cadastre pelo menos uma Ordem de Serviço antes de enviar materiais.');
        return;
      }
      if (itLista.length === 0) {
        alert('Cadastre pelo menos um item no Estoque primeiro.');
        return;
      }

      if (selOS) {
        selOS.innerHTML = osLista.map(o =>
          `<option value="${escHtml(o.id)}">${escHtml(o.id)} — ${escHtml(o.cliente)} (👷 ${escHtml(o.tecnicoNome || 'Sem técnico')})</option>`
        ).join('');
        if (osIdPre && osLista.some(o => o.id === osIdPre)) selOS.value = osIdPre;
      }

      if (selIt) {
        selIt.innerHTML = itLista.map(i =>
          `<option value="${escHtml(i.id)}">${escHtml(i.nome)} — Disp: ${i.qtd} ${escHtml(i.unidade)}</option>`
        ).join('');
        if (itemIdPre && itLista.some(i => i.id === itemIdPre)) selIt.value = itemIdPre;
      }

      document.getElementById('saida-qtd').value = '1';
      document.getElementById('saida-obs').value = '';
      atualizarInfoOSSaidaEstoque();
      atualizarCalculoSaidaEstoque();
      abrirModal('modal-saida-estoque');
    }

    function atualizarInfoOSSaidaEstoque() {
      const box = document.getElementById('saida-os-info-box');
      const osId = document.getElementById('saida-os-select')?.value;
      const os = obterListaOS().find(o => o.id === osId);
      if (!box || !os) return;
      box.innerHTML = `
        <div><strong>📋 ${escHtml(os.id)}</strong> • ${escHtml(os.tipoServ || 'Atendimento')}</div>
        <div>👤 <strong>Cliente:</strong> ${escHtml(os.cliente)}</div>
        <div style="color:#0369a1;font-weight:800;margin-top:2px;">👷 Técnico Responsável pela O.S.: ${escHtml(os.tecnicoNome || 'Não definido')}</div>
      `;
    }

    function atualizarCalculoSaidaEstoque() {
      const itId = document.getElementById('saida-item-select')?.value;
      const qtd  = parseFloat(document.getElementById('saida-qtd')?.value) || 0;
      const it   = obterListaEstoque().find(i => i.id === itId);
      if (!it) return;
      const vendaSug = Number((qtd * Number(it.vendaUnit || 0)).toFixed(2));
      const vendaEl = document.getElementById('saida-venda-total');
      if (vendaEl) vendaEl.value = vendaSug;
      atualizarLucroManualSaida();
    }

    function atualizarLucroManualSaida() {
      const itId = document.getElementById('saida-item-select')?.value;
      const qtd  = parseFloat(document.getElementById('saida-qtd')?.value) || 0;
      const vendaTotal = parseFloat(document.getElementById('saida-venda-total')?.value) || 0;
      const it   = obterListaEstoque().find(i => i.id === itId);
      const box  = document.getElementById('saida-lucro-preview');
      if (!it || !box) return;
      const custoTotal = qtd * Number(it.custoUnit || 0);
      const lucro = vendaTotal - custoTotal;
      box.innerHTML = `Custo do Estoque: <strong>${formatarMoedaBR(custoTotal)}</strong> &nbsp;•&nbsp; Lucro Real: <strong style="color:${lucro >= 0 ? '#15803d' : '#dc2626'};">${formatarMoedaBR(lucro)}</strong>`;
    }

    function confirmarSaidaMaterialOS(e) {
      e.preventDefault();
      const osId = document.getElementById('saida-os-select').value;
      const itId = document.getElementById('saida-item-select').value;
      const qtd  = parseFloat(document.getElementById('saida-qtd').value) || 0;
      const vendaTotal = parseFloat(document.getElementById('saida-venda-total').value) || 0;
      const obs  = document.getElementById('saida-obs').value.trim();

      const listaEst = obterListaEstoque();
      const it = listaEst.find(i => i.id === itId);
      const os = obterListaOS().find(o => o.id === osId);
      if (!it || !os || qtd <= 0) return;

      if (qtd > Number(it.qtd)) {
        if (!confirm(`⚠️ Atenção: você está enviando ${qtd} ${it.unidade}, mas o estoque atual é ${it.qtd} ${it.unidade}. Deseja continuar e zerar o saldo?`)) return;
      }

      it.qtd = Math.max(0, Number((Number(it.qtd) - qtd).toFixed(2)));
      salvarListaEstoque(listaEst);

      const custoTotal = Number((qtd * Number(it.custoUnit || 0)).toFixed(2));
      const lucroReal  = Number((vendaTotal - custoTotal).toFixed(2));

      const movs = obterMovimentosEstoque();
      movs.unshift({
        id: 'MOV-' + String(Date.now()).slice(-5),
        dataHora: new Date().toLocaleString('pt-BR'),
        osId: os.id,
        cliente: os.cliente,
        tecnicoId: os.tecnicoId || '',
        tecnicoNome: os.tecnicoNome || 'Não definido',
        itemId: it.id,
        itemNome: it.nome,
        unidade: it.unidade,
        qtd,
        custoUnit: Number(it.custoUnit || 0),
        custoTotal,
        vendaTotal,
        lucroReal,
        obs
      });
      salvarMovimentosEstoque(movs);
      if (typeof registrarAuditoria === 'function') registrarAuditoria('SAIDA_ESTOQUE', `${qtd} ${it.unidade} de ${it.nome} p/ ${os.id} (Técnico: ${os.tecnicoNome})`);

      fecharModal('modal-saida-estoque');
      renderizarModuloEstoque();
      renderizarQuadroOS();
      alert(`✅ Enviado ${qtd} ${it.unidade} de "${it.nome}" para a O.S. ${os.id} (Técnico: ${os.tecnicoNome})!\n\n💰 Lucro Real registrado: ${formatarMoedaBR(lucroReal)}`);
    }

    function imprimirRelatorioEstoquePDF() {
      const itens = obterListaEstoque();
      const movs  = obterMovimentosEstoque();
      const valorEstoque = itens.reduce((s, i) => s + (Number(i.qtd || 0) * Number(i.custoUnit || 0)), 0);
      const qtdBaixo = itens.filter(i => Number(i.qtd) <= Number(i.min)).length;
      const custoOS  = movs.reduce((s, m) => s + Number(m.custoTotal || 0), 0);
      const vendaOS  = movs.reduce((s, m) => s + Number(m.vendaTotal || 0), 0);
      const lucroOS  = movs.reduce((s, m) => s + Number(m.lucroReal || 0), 0);
      const logoUrl  = window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'imgamplix/logo-amplix.png';

      const htmlDoc = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Relatório de Estoque &amp; Materiais por O.S. — AMPLIX</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 10.5px; line-height: 1.45; }
    .hdr { display: flex; align-items: center; justify-content: space-between; border-bottom: 2.5px solid #0b1324; padding-bottom: 10px; margin-bottom: 14px; }
    .logo { height: 40px; background: #0b1324; padding: 5px 10px; border-radius: 8px; }
    .ttl { font-size: 14px; font-weight: 900; color: #0b1324; }
    .sub { font-size: 9.5px; color: #475569; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; }
    .kpi span { display: block; font-size: 8.5px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi strong { font-size: 12.5px; color: #0b1324; }
    h3 { font-size: 11.5px; color: #0b1324; margin: 12px 0 6px; border-left: 3.5px solid #0284c7; padding-left: 8px; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
    th { background: #0b1324; color: #ffffff; font-size: 9.5px; }
    tr:nth-child(even) td { background: #f8fafc; }
    .low { color: #dc2626; font-weight: 800; }
    .ok { color: #15803d; font-weight: 700; }
    .foot { margin-top: 22px; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 8px; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:10px;">
      <img src="${logoUrl}" alt="AMPLIX" class="logo" />
      <div>
        <div class="ttl">RELATÓRIO DE ESTOQUE &amp; MATERIAIS POR O.S.</div>
        <div class="sub">AMPLIX Climatização &amp; Sistemas HVAC • Controle de Almoxarifado e Lucro Real</div>
      </div>
    </div>
    <div style="text-align:right;font-size:9.5px;">
      <strong>Emitido em:</strong><br/>${new Date().toLocaleString('pt-BR')}
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><span>Valor em Estoque</span><strong>${formatarMoedaBR(valorEstoque)}</strong></div>
    <div class="kpi"><span>Itens Estoque Baixo</span><strong style="color:${qtdBaixo > 0 ? '#dc2626' : '#15803d'};">${qtdBaixo} de ${itens.length}</strong></div>
    <div class="kpi"><span>Custo Enviado p/ O.S.</span><strong>${formatarMoedaBR(custoOS)}</strong></div>
    <div class="kpi"><span>Lucro Real Materiais</span><strong style="color:#15803d;">${formatarMoedaBR(lucroOS)}</strong></div>
  </div>

  <h3>1. Posição Atual do Estoque (${itens.length} itens)</h3>
  <table>
    <thead>
      <tr><th>Item</th><th>Categoria</th><th>Qtd Atual</th><th>Mín.</th><th>Status</th><th>Custo Unit.</th><th>Total Estoque</th></tr>
    </thead>
    <tbody>
      ${itens.map(i => {
        const baixo = Number(i.qtd) <= Number(i.min);
        return `<tr>
          <td><strong>${escHtml(i.nome)}</strong></td>
          <td>${escHtml(i.categoria)}</td>
          <td>${i.qtd} ${escHtml(i.unidade)}</td>
          <td>${i.min} ${escHtml(i.unidade)}</td>
          <td class="${baixo ? 'low' : 'ok'}">${baixo ? 'BAIXO / REPOR' : 'OK'}</td>
          <td>${formatarMoedaBR(i.custoUnit)}</td>
          <td><strong>${formatarMoedaBR(Number(i.qtd) * Number(i.custoUnit))}</strong></td>
        </tr>`;
      }).join('')}
    </tbody>
  </table>

  <h3>2. Materiais Enviados por Ordem de Serviço &amp; Técnico (${movs.length} registros)</h3>
  ${movs.length === 0 ? '<p style="color:#64748b;padding:8px 0;">Nenhuma saída de material registrada para O.S. até o momento.</p>' : `
  <table>
    <thead>
      <tr><th>Data</th><th>O.S.</th><th>Técnico</th><th>Cliente</th><th>Material</th><th>Qtd</th><th>Custo</th><th>Cobrado</th><th>Lucro Real</th></tr>
    </thead>
    <tbody>
      ${movs.map(m => `<tr>
        <td>${escHtml(m.dataHora)}</td>
        <td><strong>${escHtml(m.osId)}</strong></td>
        <td><strong>${escHtml(m.tecnicoNome)}</strong></td>
        <td>${escHtml(m.cliente)}</td>
        <td>${escHtml(m.itemNome)}</td>
        <td>${m.qtd} ${escHtml(m.unidade)}</td>
        <td>${formatarMoedaBR(m.custoTotal)}</td>
        <td>${formatarMoedaBR(m.vendaTotal)}</td>
        <td class="ok"><strong>${formatarMoedaBR(m.lucroReal)}</strong></td>
      </tr>`).join('')}
      <tr>
        <td colspan="6" style="text-align:right;"><strong>TOTAIS:</strong></td>
        <td><strong>${formatarMoedaBR(custoOS)}</strong></td>
        <td><strong>${formatarMoedaBR(vendaOS)}</strong></td>
        <td class="ok"><strong>${formatarMoedaBR(lucroOS)}</strong></td>
      </tr>
    </tbody>
  </table>`}

  <div class="foot">
    <span>Responsável: ${escHtml(tecnicoLogado?.nome || 'Rhaony')} — Gerência AMPLIX</span>
    <span>Documento interno de controle de almoxarifado</span>
  </div>
  <script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;

      const win = window.open('', '_blank');
      if (!win) { alert('Permita pop-ups para imprimir o relatório de estoque.'); return; }
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
    }

    /* ================= CHECK-IN (CHEGADA) & CHECK-OUT (SAÍDA) COM PROVA DE PRESENÇA GPS ================= */
    function formatarHoraAtualBR() {
      const agora = new Date();
      return String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');
    }

    function calcularDuracaoCampo(isoInicio, isoFim) {
      if (!isoInicio || !isoFim) return '';
      const diffMin = Math.max(1, Math.round((new Date(isoFim) - new Date(isoInicio)) / 60000));
      const h = Math.floor(diffMin / 60);
      const m = diffMin % 60;
      if (h > 0 && m > 0) return `${h}h ${m}min`;
      if (h > 0) return `${h}h`;
      return `${m}min`;
    }

    function capturarGPSParaOS(osId, tipo, pularEstadoCapturando = false) {
      const campoGps = tipo === 'checkin' ? 'checkinGps' : (tipo === 'inicio' ? 'inicioGps' : 'checkoutGps');
      const campoSt  = tipo === 'checkin' ? 'checkinGpsStatus' : (tipo === 'inicio' ? 'inicioGpsStatus' : 'checkoutGpsStatus');

      const atualizarOSGps = (dadosGps, statusStr) => {
        const lista = obterListaOS();
        const alvo = lista.find(o => o.id === osId);
        if (!alvo) return;
        alvo[campoGps] = dadosGps;
        alvo[campoSt]  = statusStr;
        salvarListaOS(lista);
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function' && document.getElementById('tab-content-escalacao')?.classList.contains('active')) {
          renderizarEscalacaoTecnicos();
        }
      };

      if (!('geolocation' in navigator)) {
        atualizarOSGps(null, 'indisponivel');
        return;
      }

      const salvarPosicao = (pos) => {
        const lat = Number(pos.coords.latitude).toFixed(6);
        const lng = Number(pos.coords.longitude).toFixed(6);
        const precisao = Math.round(pos.coords.accuracy || 0);
        atualizarOSGps({
          lat,
          lng,
          precisao,
          mapaUrl: `https://www.google.com/maps?q=${lat},${lng}`,
          hora: formatarHoraAtualBR()
        }, 'ok');
      };

      if (!pularEstadoCapturando) {
        atualizarOSGps(null, 'capturando');
      }

      // 1ª tentativa: alta precisão (timeout generoso p/ permitir pop-up de permissão e GPS frio)
      navigator.geolocation.getCurrentPosition(
        salvarPosicao,
        (err) => {
          if (err && err.code === 1) {
            atualizarOSGps(null, 'negado');
            return;
          }
          // 2ª tentativa automática: rede/Wi-Fi (muito mais rápida dentro de imóveis/prédios)
          navigator.geolocation.getCurrentPosition(
            salvarPosicao,
            (err2) => {
              const motivo = err2 && err2.code === 1 ? 'negado' : 'indisponivel';
              atualizarOSGps(null, motivo);
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
          );
        },
        { enableHighAccuracy: true, timeout: 18000, maximumAge: 30000 }
      );
    }

    function renderizarLinksGPS(os) {
      const partes = [];
      if (os.checkinGps && os.checkinGps.mapaUrl) {
        const acc = os.checkinGps.precisao ? ` (±${os.checkinGps.precisao}m)` : '';
        partes.push(`<a href="${os.checkinGps.mapaUrl}" target="_blank" rel="noopener" class="gps-map-pill in" title="Abrir localização exata da entrada/chegada no Google Maps (${os.checkinGps.lat}, ${os.checkinGps.lng})">📍 GPS Entrada${acc}</a>`);
      } else if (os.checkinGpsStatus === 'capturando') {
        partes.push(`<span class="gps-map-pill wait">📡 Capturando GPS Entrada...</span>`);
      } else if (os.checkinHora) {
        partes.push(`<button type="button" class="gps-map-pill off" style="cursor:pointer;" onclick="capturarGPSParaOS('${os.id}','checkin')" title="Clique para capturar novamente o GPS da entrada">🔄 Capturar GPS Entrada</button>`);
      }

      if (os.checkoutGps && os.checkoutGps.mapaUrl) {
        const acc = os.checkoutGps.precisao ? ` (±${os.checkoutGps.precisao}m)` : '';
        partes.push(`<a href="${os.checkoutGps.mapaUrl}" target="_blank" rel="noopener" class="gps-map-pill out" title="Abrir localização exata da saída no Google Maps (${os.checkoutGps.lat}, ${os.checkoutGps.lng})">🚪 GPS Saída${acc}</a>`);
      } else if (os.checkoutGpsStatus === 'capturando') {
        partes.push(`<span class="gps-map-pill wait">📡 Capturando GPS Saída...</span>`);
      } else if (os.checkoutHora) {
        partes.push(`<button type="button" class="gps-map-pill off" style="cursor:pointer;" onclick="capturarGPSParaOS('${os.id}','checkout')" title="Clique para capturar novamente o GPS da saída">🔄 Capturar GPS Saída</button>`);
      }

      if (os.retornoGps && os.retornoGps.mapaUrl) {
        const acc = os.retornoGps.precisao ? ` (±${os.retornoGps.precisao}m)` : '';
        partes.push(`<a href="${os.retornoGps.mapaUrl}" target="_blank" rel="noopener" class="gps-map-pill in" title="Abrir localização exata do retorno no Google Maps (${os.retornoGps.lat}, ${os.retornoGps.lng})">🔄 GPS Retorno${acc}</a>`);
      } else if (os.retornoGpsStatus === 'capturando') {
        partes.push(`<span class="gps-map-pill wait">📡 Capturando GPS Retorno...</span>`);
      }
      return partes.join('');
    }

    function renderizarBadgePontoCampo(os) {
      const gpsHtml = renderizarLinksGPS(os);
      const totalMovs = Array.isArray(os.registrosPonto) ? os.registrosPonto.length : 0;
      const movInfo = totalMovs > 0 ? ` • ${totalMovs} reg. ponto` : '';
      if (os.checkinHora && os.foraDoServico && os.status !== 'finalizado') {
        return `<div class="ponto-campo-bar" style="background:#fffbeb;border:1.5px solid #f59e0b;color:#92400e;">⏸️ <strong>Fora do serviço</strong> (saiu às <strong>${escHtml(os.ultimaSaidaHora || os.checkoutHora || '')}</strong> • chegou às ${escHtml(os.checkinHora)}${movInfo}) ${gpsHtml}</div>`;
      }
      if (os.checkinHora && !os.foraDoServico && os.status !== 'finalizado') {
        const voltaTxt = os.ultimoRetornoHora ? ` • <strong>Voltou às ${escHtml(os.ultimoRetornoHora)}</strong>` : '';
        return `<div class="ponto-campo-bar ativo"><span class="ponto-dot"></span> <strong>No serviço agora</strong> • Chegou às <strong>${escHtml(os.checkinHora)}</strong>${voltaTxt}${movInfo} ${gpsHtml}</div>`;
      }
      if (os.checkinHora && os.checkoutHora) {
        return `<div class="ponto-campo-bar concluido">⏱️ <strong>Chegou:</strong> ${escHtml(os.checkinHora)} &nbsp;•&nbsp; <strong>Últ. Saída:</strong> ${escHtml(os.checkoutHora)}${os.duracaoCampo ? ` &nbsp;•&nbsp; <strong>Duração:</strong> ${escHtml(os.duracaoCampo)}` : ''}${movInfo} ${gpsHtml}</div>`;
      }
      return '';
    }

    function capturarGPSParaRegistroPonto(osId, regId, tipoCampo) {
      const campoGps = tipoCampo === 'retorno' ? 'retornoGps' : 'checkoutGps';
      const campoSt  = tipoCampo === 'retorno' ? 'retornoGpsStatus' : 'checkoutGpsStatus';

      const salvarNoRegistro = (dadosGps, statusStr) => {
        const lista = obterListaOS();
        const alvo = lista.find(o => o.id === osId);
        if (!alvo) return;
        alvo[campoGps] = dadosGps;
        alvo[campoSt]  = statusStr;
        if (Array.isArray(alvo.registrosPonto)) {
          const item = alvo.registrosPonto.find(r => r.id === regId);
          if (item) {
            item.gps = dadosGps;
            item.gpsStatus = statusStr;
          }
        }
        salvarListaOS(lista);
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function' && document.getElementById('tab-content-escalacao')?.classList.contains('active')) {
          renderizarEscalacaoTecnicos();
        }
      };

      if (!('geolocation' in navigator)) {
        salvarNoRegistro(null, 'indisponivel');
        return;
      }

      const onPos = (pos) => {
        const lat = Number(pos.coords.latitude).toFixed(6);
        const lng = Number(pos.coords.longitude).toFixed(6);
        const precisao = Math.round(pos.coords.accuracy || 0);
        salvarNoRegistro({
          lat, lng, precisao,
          mapaUrl: `https://www.google.com/maps?q=${lat},${lng}`,
          hora: formatarHoraAtualBR()
        }, 'ok');
      };

      salvarNoRegistro(null, 'capturando');
      navigator.geolocation.getCurrentPosition(
        onPos,
        (err) => {
          if (err && err.code === 1) { salvarNoRegistro(null, 'negado'); return; }
          navigator.geolocation.getCurrentPosition(
            onPos,
            (err2) => { salvarNoRegistro(null, (err2 && err2.code === 1) ? 'negado' : 'indisponivel'); },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
          );
        },
        { enableHighAccuracy: true, timeout: 18000, maximumAge: 30000 }
      );
    }

    function alternarSaidaRetornoServico(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const hora = formatarHoraAtualBR();
      const agoraISO = new Date().toISOString();
      const dataHoraBR = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      const nomeTec = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : (os.tecnicoNome || 'Técnico');
      if (!Array.isArray(os.registrosPonto)) os.registrosPonto = [];

      const regId = 'PT-' + Date.now();
      if (!os.foraDoServico) {
        // Técnico está saindo do serviço (almoço, lanche, comprar peça/ferramenta, etc.)
        os.foraDoServico = true;
        os.ultimaSaidaHora = hora;
        os.checkoutHora = hora;
        os.checkoutISO = agoraISO;
        os.duracaoCampo = calcularDuracaoCampo(os.checkinISO, agoraISO);
        os.registrosPonto.push({
          id: regId,
          tipo: 'saida',
          hora,
          dataHora: dataHoraBR,
          iso: agoraISO,
          tecnico: nomeTec,
          gps: null,
          gpsStatus: 'capturando'
        });
        salvarListaOS(lista);
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
        if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();
        capturarGPSParaRegistroPonto(osId, regId, 'checkout');
      } else {
        // Técnico voltou para o serviço!
        os.foraDoServico = false;
        os.ultimoRetornoHora = hora;
        os.retornoHora = hora;
        os.retornoISO = agoraISO;
        os.registrosPonto.push({
          id: regId,
          tipo: 'retorno',
          hora,
          dataHora: dataHoraBR,
          iso: agoraISO,
          tecnico: nomeTec,
          gps: null,
          gpsStatus: 'capturando'
        });
        salvarListaOS(lista);
        renderizarQuadroOS();
        if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
        if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();
        capturarGPSParaRegistroPonto(osId, regId, 'retorno');
      }
    }

    function registrarCheckinOS(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const hora = formatarHoraAtualBR();
      const nomeTec = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : (os.tecnicoNome || 'Técnico');
      os.checkinHora = hora;
      os.checkinISO = new Date().toISOString();
      os.checkinPor = nomeTec;
      os.checkinGpsStatus = 'capturando';
      os.foraDoServico = false;
      os.checkoutHora = '';
      os.checkoutISO = '';
      os.duracaoCampo = '';
      os.checkoutGps = null;
      os.checkoutGpsStatus = '';
      if (os.status === 'aberto') {
        os.status = 'andamento';
        if (!os.inicioAtendimentoEm) {
          os.inicioAtendimentoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          os.inicioAtendimentoPor = nomeTec;
        }
      }

      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
      if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();

      capturarGPSParaOS(osId, 'checkin', true);
    }

    function registrarCheckoutOS(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const hora = formatarHoraAtualBR();
      const fimISO = new Date().toISOString();
      os.checkoutHora = hora;
      os.checkoutISO = fimISO;
      os.checkoutGpsStatus = 'capturando';
      os.duracaoCampo = calcularDuracaoCampo(os.checkinISO, fimISO);

      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
      if (typeof renderizarAgendaTecnicos === 'function') renderizarAgendaTecnicos();

      capturarGPSParaOS(osId, 'checkout', true);

      if (os.status !== 'finalizado') {
        const isGerCk = Boolean(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
        const msgCk = isGerCk
          ? `🏁 Saída registrada às ${hora}${os.duracaoCampo ? ` (Duração: ${os.duracaoCampo})` : ''}!\n\nDeseja finalizar a O.S. ${os.id} e emitir o Laudo Técnico com QR Code agora?`
          : `🏁 Saída registrada às ${hora}${os.duracaoCampo ? ` (Duração: ${os.duracaoCampo})` : ''}!\n\nDeseja finalizar a O.S. ${os.id} e enviar o Laudo Técnico para revisão da Gerência agora?`;
        const concluir = confirm(msgCk);
        if (concluir) {
          const listaAtualizada = obterListaOS();
          const alvo = listaAtualizada.find(o => o.id === osId);
          if (alvo) {
            alvo.status = 'finalizado';
            salvarListaOS(listaAtualizada);
          }
          renderizarQuadroOS();
          if (typeof renderizarEscalacaoTecnicos === 'function') renderizarEscalacaoTecnicos();
          concluirOSComLaudo(osId);
        }
      }
    }

    /* ================= ALTERAR STATUS DA O.S. ================= */
    function alterarStatusOS(osId, novoStatus) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      const statusAntigo = os.status;
      os.status = novoStatus;
      if (novoStatus === 'andamento') {
        const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        os.inicioAtendimentoEm = agoraStr;
        os.inicioAtendimentoPor = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : (os.tecnicoNome || 'Técnico');
        if (typeof registrarAuditoria === 'function') {
          registrarAuditoria('OS_INICIAR_ATENDIMENTO', `${os.id} (${os.cliente}) iniciado em ${agoraStr}`);
        }
      }
      if (novoStatus === 'finalizado') {
        os.finalizadoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        if (!os.checkoutHora) {
          os.checkoutHora = formatarHoraAtualBR();
          os.checkoutISO = new Date().toISOString();
          if (os.checkinISO) os.duracaoCampo = calcularDuracaoCampo(os.checkinISO, os.checkoutISO);
        }
      }
      salvarListaOS(lista);
      renderizarQuadroOS();

      // Quando muda para Em Andamento, captura GPS do início do trajeto e (se Gerente) abre aviso ao cliente
      if (novoStatus === 'andamento' && statusAntigo !== 'andamento') {
        capturarGPSParaOS(osId, 'inicio');
        if (usuarioPodeEnviarWhatsAppCliente()) {
          abrirModalNotificarCaminho(osId);
        }
        return;
      }

      if (novoStatus === 'finalizado' && statusAntigo !== 'finalizado') {
        const querEmitir = confirm(`🎉 Serviço "${os.id}" concluído com sucesso!\n\nDeseja abrir o formulário agora para emitir o Laudo de Garantia e gerar a Etiqueta com QR Code para colar no ar do cliente?`);
        if (querEmitir) {
          concluirOSComLaudo(osId);
        }
      }
    }

    function salvarVeiculoOS(osId, campo, valor) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      const valLimpo = campo === 'veiculoPlaca' ? String(valor || '').trim().toUpperCase() : String(valor || '').trim();
      os[campo] = valLimpo;
      salvarListaOS(lista);
    }

    const osNfExpandido = new Set();

    function alternarPainelNFOS(osId) {
      if (osNfExpandido.has(osId)) osNfExpandido.delete(osId);
      else osNfExpandido.add(osId);
      renderizarQuadroOS();
    }

    function alterarEmitirNFOS(osId, valor) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.emitirNF = (valor === 'sim');
      osNfExpandido.add(osId);
      salvarListaOS(lista);
      renderizarQuadroOS();
    }

    function acionarNFAutomaticaOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const os = obterListaOS().find(o => o.id === osId);
      if (!os) return;
      alert(`⚡ NF Automática (${os.id} — ${os.cliente})\n\nBotão pronto! Aguardando a configuração das regras/API de emissão automática da NFS-e.`);
    }

    function enviarDadosNFContador(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      // Puxa CPF/CNPJ, Tipo PF/PJ e e-mail do CRM se disponível
      const cliCRM = obterListaCRM().find(c => c.nome && os.cliente && c.nome.trim().toLowerCase() === os.cliente.trim().toLowerCase());
      const tipoPessoa = (cliCRM && cliCRM.tipoPessoa) || 'PF';
      const docLabel   = tipoPessoa === 'PJ' ? 'CNPJ' : 'CPF';
      const cpfCnpj    = (cliCRM && (cliCRM.cpfCnpj || cliCRM.cpf)) || (os.cpf && os.cpf !== '—' ? os.cpf : 'A informar');
      const emailCli   = (cliCRM && cliCRM.email) || (os.email && os.email !== '—' ? os.email : '—');
      const telCli     = os.telefone || (cliCRM && cliCRM.telefone) || '—';

      // Busca valor do orçamento vinculado, se existir
      const orcVinc = os.modelo ? obterListaOrcamentos().find(o => o.id === os.modelo) : null;
      const valorNum = Number(os.valorTotalOrcamento || (orcVinc && orcVinc.total) || 0);
      const valorStr = valorNum > 0 ? formatarMoedaBR(valorNum) : 'A informar';
      const dataStr  = os.dataAgendada ? formatarDataBR(os.dataAgendada) : formatarDataBR(obterHojeISO());

      const msgContador =
        `Olá! Tudo bem? 🧾\n` +
        `Segue solicitação de *Emissão de Nota Fiscal (NFS-e)* — *AMPLIX Climatização* (CNPJ 26.265.129/0001-15):\n\n` +
        `📋 *Ordem de Serviço:* ${os.id}\n` +
        `👤 *Cliente:* ${os.cliente} (${tipoPessoa === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'})\n` +
        `🆔 *${docLabel}:* ${cpfCnpj}\n` +
        `📍 *Endereço:* ${os.endereco || '—'}\n` +
        `📱 *Telefone:* ${telCli}\n` +
        `📧 *E-mail:* ${emailCli}\n\n` +
        `❄️ *Serviço Prestado:* ${os.tipoServ || 'Serviço de Climatização / HVAC'}\n` +
        `📝 *Detalhes:* ${os.desc || '—'}\n` +
        `💰 *Valor Total:* ${valorStr}\n` +
        `📅 *Data do Serviço:* ${dataStr}\n\n` +
        `Por favor, enviar o PDF/XML da NF assim que emitida. Muito obrigado!`;

      const telCont = normalizarTelWhatsAppBR(AMPLIX_WA_CONTADOR) || ('55' + AMPLIX_WA_CONTADOR);
      const urlCont = `https://wa.me/${telCont}?text=${encodeURIComponent(msgContador)}`;

      os.nfEnviadaContadorEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      salvarListaOS(lista);
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('NF_ENVIADA_CONTADOR', `${os.id} (${os.cliente}) — ${valorStr}`);
      }
      renderizarQuadroOS();
      window.open(urlCont, '_blank', 'noopener');
    }

    function acionarUploadNFOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      let inp = document.getElementById('input-upload-nf-os-hidden');
      if (!inp) {
        inp = document.createElement('input');
        inp.type = 'file';
        inp.id = 'input-upload-nf-os-hidden';
        inp.accept = '.pdf,.xml,image/*';
        inp.style.display = 'none';
        document.body.appendChild(inp);
      }
      inp.value = '';
      inp.onchange = async (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
          alert('O arquivo da Nota Fiscal é muito grande (máximo 5 MB).');
          return;
        }
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result || '');
          const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          const chaveId = String(osId).replace(/[^a-zA-Z0-9_-]/g, '_');
          const pacoteNF = {
            osId,
            nome: file.name,
            tipo: file.type || 'application/pdf',
            tamanho: file.size,
            salvoEm: agoraStr,
            dataUrl
          };

          // Salva na nuvem Firebase em nó dedicado (não pesa klimatek_os_db)
          let salvouNuvem = false;
          try {
            const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
            if (cfg) {
              const res = await fetch(montarUrlEndpointNuvem(cfg, `nf_arquivos/${chaveId}`), {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pacoteNF)
              });
              salvouNuvem = res.ok;
            }
          } catch (e) {}

          // Salva também na VPS Hostinger 100 GB via proxy seguro
          try {
            fetch(`/api/vps/db/nf_arquivo_${chaveId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(pacoteNF)
            }).catch(() => {});
          } catch (e) {}

          // Também salva cópia local se couber no localStorage
          try { localStorage.setItem(`klimatek_nf_${chaveId}`, JSON.stringify(pacoteNF)); } catch (e) {}

          const lista = obterListaOS();
          const os = lista.find(o => o.id === osId);
          if (os) {
            os.nfArquivoNome = file.name;
            os.nfArquivoTipo = file.type || 'application/pdf';
            os.nfArquivoEm = agoraStr;
            os.nfArquivoNuvem = salvouNuvem;
            salvarListaOS(lista);
            renderizarQuadroOS();
          }
          if (typeof registrarAuditoria === 'function') {
            registrarAuditoria('NF_ANEXADA_OS', `${osId} — ${file.name}`);
          }
          alert(`✅ Nota Fiscal "${file.name}" anexada na O.S. ${osId} com sucesso!${salvouNuvem ? '\n☁️ Sincronizada na nuvem!' : ''}`);
        };
        reader.readAsDataURL(file);
      };
      inp.click();
    }

    async function abrirArquivoNFOS(osId) {
      const chaveId = String(osId).replace(/[^a-zA-Z0-9_-]/g, '_');
      let pacote = null;
      try {
        pacote = JSON.parse(localStorage.getItem(`klimatek_nf_${chaveId}`) || 'null');
      } catch (e) {}

      if (!pacote || !pacote.dataUrl) {
        try {
          const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
          if (cfg) {
            const res = await fetch(montarUrlEndpointNuvem(cfg, `nf_arquivos/${chaveId}`), { headers: obterHeadersNuvem(false) });
            if (res.ok) pacote = await res.json();
          }
        } catch (e) {}
      }

      if (!pacote || !pacote.dataUrl) {
        alert('Arquivo da Nota Fiscal não encontrado. Clique em "🔄 Trocar NF" para anexar novamente.');
        return;
      }

      // Se for PDF ou imagem, abre visualizador limpo em nova aba (sem caixa "Salvar como")
      const isPdf = (pacote.tipo || '').includes('pdf');
      const isImg = (pacote.tipo || '').startsWith('image/');
      if (isPdf || isImg) {
        const w = window.open('', '_blank');
        if (w) {
          w.document.open();
          w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>NF ${osId} — ${pacote.nome || ''}</title><style>*{margin:0;padding:0;box-sizing:border-box}body{background:#0f172a;font-family:Inter,sans-serif;color:#fff;min-height:100vh;display:flex;flex-direction:column}.bar{background:#0b1324;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b}.btn{background:#0284c7;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px}</style></head><body><div class="bar"><strong>🧾 ${pacote.nome || 'Nota Fiscal'} (${osId})</strong><a class="btn" href="${pacote.dataUrl}" download="${pacote.nome || 'NF-' + osId}">⬇️ Baixar</a></div>${isPdf ? `<iframe src="${pacote.dataUrl}" style="flex:1;width:100%;border:none;min-height:90vh;background:#fff;"></iframe>` : `<div style="padding:20px;text-align:center;"><img src="${pacote.dataUrl}" style="max-width:100%;max-height:85vh;border-radius:10px;" /></div>`}</body></html>`);
          w.document.close();
          return;
        }
      }

      // Para XML ou fallback, faz download
      const a = document.createElement('a');
      a.href = pacote.dataUrl;
      a.download = pacote.nome || `NF-${osId}.xml`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    /* ============================================================
       ANEXOS PDF NA ORDEM DE SERVIÇO (GERENTE ANEXA → TÉCNICO DESIGNADO VISUALIZA)
    ============================================================ */
    function renderizarAnexosPdfOS(os, isGerente) {
      const anexos = Array.isArray(os && os.anexosPdf) ? os.anexosPdf.filter(Boolean) : [];
      if (!anexos.length) return '';
      const chips = anexos.map(a => {
        const kb = a.tamanho ? (a.tamanho >= 1048576 ? (a.tamanho / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(a.tamanho / 1024)) + ' KB') : '';
        const safeOs = escHtml(os.id).replace(/'/g, "\\'");
        const safeAid = escHtml(a.id).replace(/'/g, "\\'");
        const safeNome = escHtml(a.nome || 'Documento.pdf').replace(/'/g, "\\'");
        return `
          <span style="display:inline-flex;align-items:center;gap:6px;background:#ffffff;border:1px solid #93c5fd;border-radius:9px;padding:5px 10px;font-size:0.76rem;font-weight:700;color:#1d4ed8;box-shadow:0 1px 2px rgba(15,23,42,0.04);">
            <button type="button" onclick="abrirPdfAnexoOS('${safeOs}','${safeAid}','${safeNome}')" style="border:none;background:transparent;color:#1d4ed8;font-weight:800;font-size:0.76rem;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:0;text-align:left;" title="Abrir / baixar PDF anexado">
              📄 ${escHtml(a.nome || 'Documento.pdf')}${kb ? ` <span style="font-weight:600;color:#64748b;font-size:0.69rem;">(${kb})</span>` : ''}
            </button>
            ${isGerente ? `<button type="button" onclick="removerPdfAnexoOS('${safeOs}','${safeAid}')" title="Remover PDF" style="border:none;background:#fee2e2;color:#b91c1c;width:18px;height:18px;border-radius:999px;font-size:0.7rem;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;">×</button>` : ''}
          </span>`;
      }).join('');
      return `
        <div style="margin-top:8px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:9px 11px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span style="font-size:0.72rem;font-weight:800;color:#1e40af;text-transform:uppercase;letter-spacing:0.03em;">
              📎 PDFs Anexados nesta O.S. (${anexos.length})
            </span>
            ${isGerente ? `<button type="button" onclick="anexarPdfOS('${escHtml(os.id).replace(/'/g, "\\'")}')" style="border:1px solid #93c5fd;background:#ffffff;color:#1d4ed8;border-radius:7px;padding:3px 9px;font-size:0.71rem;font-weight:800;cursor:pointer;">＋ Adicionar PDF</button>` : `<span style="font-size:0.69rem;color:#3b82f6;font-weight:700;">Toque no PDF para abrir</span>`}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">${chips}</div>
        </div>`;
    }

    function anexarPdfOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode anexar PDFs nas Ordens de Serviço.');
        return;
      }
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'application/pdf,.pdf';
      inp.multiple = true;
      inp.onchange = async () => {
        const files = Array.from(inp.files || []);
        if (!files.length) return;
        let adicionados = 0;
        for (const file of files) {
          const isPdf = (file.type || '').toLowerCase().includes('pdf') || /\.pdf$/i.test(file.name || '');
          if (!isPdf) {
            alert(`⚠️ "${file.name}" não é um arquivo PDF. Selecione apenas arquivos .pdf.`);
            continue;
          }
          if (file.size > 8 * 1024 * 1024) {
            alert(`⚠️ O PDF "${file.name}" é maior que 8 MB. Compacte o PDF antes de anexar.`);
            continue;
          }
          const dataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = () => reject(new Error('Falha ao ler arquivo'));
            r.readAsDataURL(file);
          }).catch(() => null);
          if (!dataUrl) continue;

          const anexoId = 'pdf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
          const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          const pacote = {
            id: anexoId,
            osId,
            nome: file.name,
            tipo: 'application/pdf',
            tamanho: file.size,
            salvoEm: agoraStr,
            salvoPor: tecnicoLogado.nome || tecnicoLogado.usuario || 'Gerência',
            dataUrl
          };

          let salvouNuvem = false;
          try {
            const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
            if (cfg) {
              const res = await fetch(montarUrlEndpointNuvem(cfg, `os_anexos_pdf/${anexoId}`), {
                method: 'PUT',
                headers: obterHeadersNuvem(true),
                body: JSON.stringify(pacote)
              });
              salvouNuvem = res.ok;
            }
          } catch (e) {}

          if (!salvouNuvem) {
            alert(`⚠️ Não foi possível enviar "${file.name}" para a nuvem. Verifique sua conexão e tente novamente.`);
            continue;
          }

          try { localStorage.setItem(`klimatek_os_pdf_${anexoId}`, JSON.stringify(pacote)); } catch (e) {}

          const lista = obterListaOS();
          const os = lista.find(o => o.id === osId);
          if (os) {
            if (!Array.isArray(os.anexosPdf)) os.anexosPdf = [];
            os.anexosPdf.push({
              id: anexoId,
              nome: file.name,
              tamanho: file.size,
              salvoEm: agoraStr,
              salvoPor: pacote.salvoPor
            });
            salvarListaOS(lista);
            adicionados++;
          }
        }
        if (adicionados > 0) {
          renderizarQuadroOS();
          if (typeof registrarAuditoria === 'function') {
            registrarAuditoria('PDF_ANEXADO_OS', `${osId} — ${adicionados} PDF(s) anexado(s)`);
          }
          alert(`✅ ${adicionados} PDF(s) anexado(s) na O.S. ${osId}!\nO técnico designado já pode abrir e visualizar direto na O.S. dele.`);
        }
      };
      inp.click();
    }

    async function abrirPdfAnexoOS(osId, anexoId, nomeHint) {
      let pacote = null;
      try {
        pacote = JSON.parse(localStorage.getItem(`klimatek_os_pdf_${anexoId}`) || 'null');
      } catch (e) {}

      if (!pacote || !pacote.dataUrl) {
        try {
          const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
          if (cfg) {
            const res = await fetch(montarUrlEndpointNuvem(cfg, `os_anexos_pdf/${anexoId}`), {
              headers: obterHeadersNuvem(false)
            });
            if (res.status === 403) {
              alert('🔒 Acesso negado: este PDF só pode ser visualizado pela Gerência ou pelo técnico designado nesta O.S.');
              return;
            }
            if (res.ok) {
              pacote = await res.json();
              if (pacote && pacote.dataUrl) {
                try { localStorage.setItem(`klimatek_os_pdf_${anexoId}`, JSON.stringify(pacote)); } catch (e) {}
              }
            }
          }
        } catch (e) {}
      }

      if (!pacote || !pacote.dataUrl) {
        alert('⚠️ Não foi possível carregar o PDF anexado. Verifique sua conexão e tente novamente.');
        return;
      }

      const nomeArq = pacote.nome || nomeHint || `Anexo-${osId}.pdf`;
      // Converte dataUrl base64 em Blob PDF para abrir suavemente no PC e no celular
      let blobUrl = '';
      try {
        const parts = String(pacote.dataUrl).split(',');
        const b64 = parts[1] || '';
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: 'application/pdf' });
        blobUrl = URL.createObjectURL(blob);
      } catch (e) {
        blobUrl = pacote.dataUrl;
      }

      const w = window.open('', '_blank');
      if (w) {
        w.document.open();
        w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${escHtml(nomeArq)} — ${escHtml(osId)}</title><style>*{margin:0;padding:0;box-sizing:border-box}body{background:#0f172a;font-family:Inter,Arial,sans-serif;color:#fff;min-height:100vh;display:flex;flex-direction:column}.bar{background:#0b1324;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:1px solid #1e293b}.btn{background:#0284c7;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px;white-space:nowrap}</style></head><body><div class="bar"><strong style="font-size:13px;">📄 ${escHtml(nomeArq)} (${escHtml(osId)})</strong><a class="btn" href="${blobUrl}" download="${escHtml(nomeArq)}">⬇️ Baixar PDF</a></div><iframe src="${blobUrl}" style="flex:1;width:100%;border:none;min-height:92vh;background:#fff;"></iframe></body></html>`);
        w.document.close();
        return;
      }

      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = nomeArq;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    async function removerPdfAnexoOS(osId, anexoId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      if (!confirm(`Remover este PDF anexado da O.S. ${osId}?`)) return;
      try { localStorage.removeItem(`klimatek_os_pdf_${anexoId}`); } catch (e) {}
      try {
        const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        if (cfg) {
          await fetch(montarUrlEndpointNuvem(cfg, `os_anexos_pdf/${anexoId}`), {
            method: 'DELETE',
            headers: obterHeadersNuvem(false)
          });
        }
      } catch (e) {}
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (os && Array.isArray(os.anexosPdf)) {
        os.anexosPdf = os.anexosPdf.filter(a => a && a.id !== anexoId);
        salvarListaOS(lista);
        renderizarQuadroOS();
      }
    }

    async function removerArquivoNFOS(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      if (!confirm(`Remover o arquivo de Nota Fiscal anexado na O.S. ${osId}?`)) return;
      const chaveId = String(osId).replace(/[^a-zA-Z0-9_-]/g, '_');
      try { localStorage.removeItem(`klimatek_nf_${chaveId}`); } catch (e) {}
      try {
        const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        if (cfg) {
          await fetch(montarUrlEndpointNuvem(cfg, `nf_arquivos/${chaveId}`), { method: 'DELETE' });
        }
      } catch (e) {}
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (os) {
        os.nfArquivoNome = '';
        os.nfArquivoTipo = '';
        os.nfArquivoEm = '';
        os.nfArquivoNuvem = false;
        salvarListaOS(lista);
        renderizarQuadroOS();
      }
    }

    let nfEnvioAtualOS = null;

    function abrirModalEnviarNFCliente(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const os = obterListaOS().find(o => o.id === osId);
      if (!os) return;
      nfEnvioAtualOS = os;

      const cliCRM = obterListaCRM().find(c => c.nome && os.cliente && c.nome.trim().toLowerCase() === os.cliente.trim().toLowerCase());
      const tel = os.telefone || (cliCRM && cliCRM.telefone) || '';
      const email = (os.email && os.email !== '—' ? os.email : '') || (cliCRM && cliCRM.email) || '';

      const tit = document.getElementById('env-nf-titulo');
      const sub = document.getElementById('env-nf-sub');
      if (tit) tit.textContent = `Enviar NF — ${os.id} (${os.cliente})`;
      if (sub) sub.textContent = `Arquivo anexado: ${os.nfArquivoNome || 'Nota Fiscal'} • Escolha WhatsApp, E-mail ou ambos:`;

      const telEl = document.getElementById('env-nf-tel');
      const emEl  = document.getElementById('env-nf-email');
      if (telEl) telEl.value = tel;
      if (emEl)  emEl.value  = email;

      const chkWa = document.getElementById('env-nf-chk-wa');
      const chkEm = document.getElementById('env-nf-chk-email');
      if (chkWa) chkWa.checked = true;
      if (chkEm) chkEm.checked = true;

      atualizarBotoesEnvioNFCliente();
      abrirModal('modal-enviar-nf-cliente');
    }

    function registrarEnvioNFCliente(osId, canal) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (os) {
        os.nfEnviadaClienteEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        salvarListaOS(lista);
        renderizarQuadroOS();
      }
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('NF_ENVIADA_CLIENTE', `${osId} via ${canal}`);
      }
    }

    function atualizarBotoesEnvioNFCliente() {
      if (!nfEnvioAtualOS) return;
      const os = nfEnvioAtualOS;
      const usarWa    = !!document.getElementById('env-nf-chk-wa')?.checked;
      const usarEmail = !!document.getElementById('env-nf-chk-email')?.checked;
      const telVal    = (document.getElementById('env-nf-tel')?.value || '').trim();
      const emailVal  = (document.getElementById('env-nf-email')?.value || '').trim();

      const linkNF = `https://klimatek.com.br/?nf=${encodeURIComponent(os.id)}`;
      const msgNF =
        `Olá ${os.cliente}! ❄️\n\n` +
        `Segue a *Nota Fiscal (NFS-e)* referente ao atendimento *${os.id}* (${os.tipoServ || 'AMPLIX Climatização'}):\n\n` +
        `📄 *Baixar / Visualizar Nota Fiscal:*\n${linkNF}\n\n` +
        `Qualquer dúvida, estamos à disposição!\n` +
        `Atenciosamente,\nAMPLIX Climatização & Sistemas HVAC\n📲 Canal Oficial: ${AMPLIX_WA_FORMATADO} • https://klimatek.com.br`;

      const prev = document.getElementById('env-nf-preview');
      if (prev) prev.value = msgNF;

      const assunto = `Nota Fiscal AMPLIX — ${os.id} (${os.cliente})`;
      const waUrl = montarUrlWhatsAppPadrao(telVal, msgNF);
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailVal)}&su=${encodeURIComponent(assunto)}&body=${encodeURIComponent(msgNF)}`;
      const mailtoUrl = `mailto:${encodeURIComponent(emailVal)}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(msgNF)}`;

      let html = '';
      if (!usarWa && !usarEmail) {
        html = `<div style="padding:10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:0.78rem;font-weight:700;text-align:center;">Marque pelo menos uma opção acima: WhatsApp, E-mail ou ambos.</div>`;
      } else {
        if (usarWa) {
          html += `
            <a href="${waUrl}" target="_blank" rel="noopener" onclick="registrarEnvioNFCliente('${escHtml(os.id)}','WhatsApp')" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#25d366,#16a34a);text-decoration:none;font-size:0.9rem;padding:12px;">
              💬 Enviar NF no WhatsApp de ${escHtml(os.cliente)}${telVal ? ` (${escHtml(telVal)})` : ''}
            </a>
          `;
        }
        if (usarEmail) {
          html += `
            <a href="${gmailUrl}" target="_blank" rel="noopener" onclick="registrarEnvioNFCliente('${escHtml(os.id)}','Gmail')" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#0284c7,#2563eb);text-decoration:none;font-size:0.88rem;padding:11px;">
              ✉️ Enviar NF via Gmail${emailVal ? ` para ${escHtml(emailVal)}` : ''}
            </a>
            <a href="${mailtoUrl}" onclick="registrarEnvioNFCliente('${escHtml(os.id)}','E-mail')" class="crm-action-btn" style="display:flex;justify-content:center;width:100%;padding:9px;text-decoration:none;font-weight:700;">
              📧 Abrir App de E-mail do Dispositivo (Outlook / Mail)
            </a>
          `;
        }
      }

      html += `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="crm-action-btn" style="justify-content:center;padding:9px;font-weight:700;" onclick="abrirArquivoNFOS('${escHtml(os.id)}')">
            📄 Baixar Arquivo NF
          </button>
          <button type="button" class="crm-action-btn" style="justify-content:center;padding:9px;font-weight:700;" onclick="copiarTextoEnvioNF(this)">
            📋 Copiar Mensagem + Link
          </button>
        </div>
      `;

      const acoes = document.getElementById('env-nf-acoes');
      if (acoes) acoes.innerHTML = html;
    }

    function copiarTextoEnvioNF(btnEl) {
      const txt = document.getElementById('env-nf-preview')?.value || '';
      if (!txt) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Copiado!';
        setTimeout(() => { btnEl.textContent = orig; }, 2000);
      }
    }

    function formatarDataHoraISO(isoStr, horaFallback) {
      if (isoStr) {
        try {
          const d = new Date(isoStr);
          if (!isNaN(d.getTime())) {
            return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          }
        } catch (e) {}
      }
      return horaFallback || '';
    }

    function abrirModalHistoricoOS(osId) {
      const os = obterListaOS().find(o => o.id === osId);
      if (!os) return;
      const tit = document.getElementById('hist-os-titulo');
      const sub = document.getElementById('hist-os-sub');
      const body = document.getElementById('hist-os-body');

      const stLabel = os.status === 'finalizado' ? '🟢 Finalizado' : (os.status === 'andamento' ? '🔵 Em Andamento' : '🟡 Aberto');
      if (tit) tit.textContent = `${os.id} — ${os.cliente}`;
      if (sub) {
        const veic = (os.veiculoCarro || os.veiculoPlaca)
          ? ` • 🚗 ${os.veiculoCarro || ''}${os.veiculoCor ? ' ' + os.veiculoCor : ''}${os.veiculoPlaca ? ' (' + os.veiculoPlaca + ')' : ''}`
          : '';
        sub.textContent = `👷 Técnico: ${os.tecnicoNome || 'A definir'}${veic} • Status: ${stLabel}`;
      }

      const inicioTxt = os.inicioAtendimentoEm || '';
      const chegadaTxt = formatarDataHoraISO(os.checkinISO, os.checkinHora);
      const terminoTxt = formatarDataHoraISO(os.checkoutISO, os.checkoutHora) || os.finalizadoEm || '';
      const gpsInicioLink = (os.inicioGps && os.inicioGps.lat && os.inicioGps.lng)
        ? `<a href="https://www.google.com/maps?q=${os.inicioGps.lat},${os.inicioGps.lng}" target="_blank" rel="noopener" style="margin-left:8px;font-size:0.72rem;font-weight:700;color:#0284c7;text-decoration:none;">📍 Ver GPS Início</a>`
        : '';
      const gpsChegadaLink = (os.checkinGps && os.checkinGps.lat && os.checkinGps.lng)
        ? `<a href="https://www.google.com/maps?q=${os.checkinGps.lat},${os.checkinGps.lng}" target="_blank" rel="noopener" style="margin-left:8px;font-size:0.72rem;font-weight:700;color:#0284c7;text-decoration:none;">📍 Ver GPS Entrada</a>`
        : '';
      const gpsSaidaLink = (os.checkoutGps && os.checkoutGps.lat && os.checkoutGps.lng)
        ? `<a href="https://www.google.com/maps?q=${os.checkoutGps.lat},${os.checkoutGps.lng}" target="_blank" rel="noopener" style="margin-left:8px;font-size:0.72rem;font-weight:700;color:#0284c7;text-decoration:none;">📍 Ver GPS Saída</a>`
        : '';

      const linhaItem = (icone, titulo, valor, feito, extraHtml = '') => `
        <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid ${feito ? '#bae6fd' : '#e2e8f0'};background:${feito ? '#f0f9ff' : '#f8fafc'};">
          <div style="font-size:1.15rem;line-height:1.2;">${icone}</div>
          <div style="flex:1;">
            <div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:${feito ? '#0369a1' : '#64748b'};">${titulo}</div>
            <div style="font-size:0.86rem;font-weight:700;color:${feito ? '#0b1324' : '#94a3b8'};margin-top:2px;">
              ${feito ? escHtml(valor) : '⏳ Ainda não registrado'}${extraHtml}
            </div>
          </div>
        </div>
      `;

      if (body) {
        const isGerHist = !!(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
        const infoAtual = String(os.infoAdicionaisGerente || '').trim();
        const infoData  = os.infoAdicionaisEm ? ` (atualizado em ${escHtml(os.infoAdicionaisEm)})` : '';

        // Marca leitura automática para o lado que abriu o Histórico (para de piscar)
        const precisouMarcarLidaTec = !isGerHist && (os.histNaoLidaTecnico || (os.infoAdicionaisNaoLida && infoAtual));
        const precisouMarcarLidaGer = isGerHist && os.histNaoLidaGerente;
        if (precisouMarcarLidaTec || precisouMarcarLidaGer) {
          const listaLida = obterListaOS();
          const alvoLida = listaLida.find(o => o.id === osId);
          if (alvoLida) {
            const agoraLida = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            if (precisouMarcarLidaTec) {
              alvoLida.histNaoLidaTecnico = false;
              alvoLida.infoAdicionaisNaoLida = false;
              alvoLida.infoAdicionaisLidaPor = (tecnicoLogado && tecnicoLogado.nome) ? tecnicoLogado.nome : 'Técnico';
              alvoLida.infoAdicionaisLidaEm = agoraLida;
              os.histNaoLidaTecnico = false;
              os.infoAdicionaisNaoLida = false;
              os.infoAdicionaisLidaPor = alvoLida.infoAdicionaisLidaPor;
              os.infoAdicionaisLidaEm = agoraLida;
            }
            if (precisouMarcarLidaGer) {
              alvoLida.histNaoLidaGerente = false;
              alvoLida.histLidaGerenteEm = agoraLida;
              os.histNaoLidaGerente = false;
              os.histLidaGerenteEm = agoraLida;
            }
            salvarListaOS(listaLida);
            renderizarQuadroOS();
          }
        }
        const statusLeituraHtml = (isGerHist && infoAtual)
          ? (os.infoAdicionaisNaoLida
              ? `<div style="font-size:0.72rem;font-weight:700;color:#b45309;margin-top:6px;">🔔 Aguardando leitura do técnico (botão Histórico piscando para ele)</div>`
              : (os.infoAdicionaisLidaPor ? `<div style="font-size:0.72rem;font-weight:700;color:#15803d;margin-top:6px;">✓ Visualizada por ${escHtml(os.infoAdicionaisLidaPor)}${os.infoAdicionaisLidaEm ? ` em ${escHtml(os.infoAdicionaisLidaEm)}` : ''}</div>` : ''))
          : '';

        const msgsInternas = Array.isArray(os.mensagensHistorico) ? os.mensagensHistorico : [];
        const listaMsgsHtml = msgsInternas.length > 0
          ? msgsInternas.map(m => {
              const ehGerMsg = m.cargo === 'gerente';
              const ehMinha = (isGerHist && ehGerMsg) || (!isGerHist && !ehGerMsg);
              return `
                <div style="align-self:${ehMinha ? 'flex-end' : 'flex-start'};max-width:88%;padding:8px 11px;border-radius:11px;background:${ehGerMsg ? '#fffbeb' : '#e0f2fe'};border:1px solid ${ehGerMsg ? '#fcd34d' : '#7dd3fc'};">
                  <div style="font-size:0.68rem;font-weight:800;color:${ehGerMsg ? '#92400e' : '#0369a1'};margin-bottom:2px;">
                    ${ehGerMsg ? '👑' : '👷'} ${escHtml(m.autor || (ehGerMsg ? 'Gerência' : 'Técnico'))} • <span style="font-weight:600;opacity:0.85;">${escHtml(m.dataHora || '')}</span>
                  </div>
                  <div style="font-size:0.82rem;color:#0f172a;white-space:pre-wrap;line-height:1.4;">${escHtml(m.texto || '')}</div>
                </div>
              `;
            }).join('')
          : `<div style="font-size:0.76rem;color:#64748b;text-align:center;padding:8px 0;">Nenhuma mensagem enviada nesta O.S. ainda. Use o campo abaixo para se comunicar entre Técnico e Gerência.</div>`;
        const movsPontoHtml = (Array.isArray(os.registrosPonto) && os.registrosPonto.length > 0)
          ? os.registrosPonto.map(r => {
              const isVolta = r.tipo === 'retorno';
              const gpsLk = (r.gps && r.gps.lat && r.gps.lng)
                ? `<a href="https://www.google.com/maps?q=${r.gps.lat},${r.gps.lng}" target="_blank" rel="noopener" style="margin-left:8px;font-size:0.72rem;font-weight:700;color:#0284c7;text-decoration:none;">📍 Ver GPS${r.gps.precisao ? ` (±${r.gps.precisao}m)` : ''}</a>`
                : (r.gpsStatus === 'capturando' ? `<span style="margin-left:8px;font-size:0.7rem;color:#64748b;">📡 Capturando GPS...</span>` : '');
              return linhaItem(
                isVolta ? '🔄' : '🚪',
                isVolta ? 'Retorno ao Serviço' : 'Saída do Serviço (Pausa / Deslocamento)',
                `${r.dataHora || r.hora || ''}${r.tecnico ? ` • por ${r.tecnico}` : ''}`,
                true,
                gpsLk
              );
            }).join('')
          : linhaItem('🏁', 'Término / Saída do Serviço', terminoTxt + (os.duracaoCampo ? ` • Duração: ${os.duracaoCampo}` : ''), Boolean(terminoTxt), gpsSaidaLink);

        body.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:9px;">
            ${linhaItem('📋', 'O.S. Criada / Registrada', os.dataCriacao || (os.dataAgendada ? formatarDataBR(os.dataAgendada) : '—'), Boolean(os.dataCriacao || os.dataAgendada))}
            ${linhaItem('▶', 'Início do Trajeto (Deslocamento)', inicioTxt + (os.inicioAtendimentoPor ? ` • por ${os.inicioAtendimentoPor}` : ''), Boolean(inicioTxt), gpsInicioLink)}
            ${linhaItem('📍', 'Entrada / Chegada no Serviço (Check-in)', chegadaTxt, Boolean(chegadaTxt), gpsChegadaLink)}
            ${movsPontoHtml}
          </div>

          <div style="margin-top:12px;border-top:1px solid #e2e8f0;padding-top:12px;">
            <div style="font-size:0.74rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#0369a1;margin-bottom:6px;">
              💬 Mensagens da O.S. (Técnico ↔ Gerência)
            </div>
            <div id="hist-chat-lista" style="display:flex;flex-direction:column;gap:7px;max-height:210px;overflow-y:auto;padding:8px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;">
              ${listaMsgsHtml}
            </div>
            <form onsubmit="enviarMensagemHistoricoOS(event, '${escHtml(os.id)}')" style="display:flex;gap:6px;margin-top:8px;">
              <input type="text" id="hist-chat-input" placeholder="${isGerHist ? 'Escreva uma mensagem para o técnico desta O.S....' : 'Escreva uma mensagem para a Gerência sobre esta O.S....'}" autocomplete="off" style="flex:1;padding:8px 11px;border-radius:9px;border:1.5px solid #cbd5e1;font-size:0.82rem;color:#0f172a;background:#ffffff;" />
              <button type="submit" class="btn-emitir" style="padding:8px 14px;font-size:0.8rem;white-space:nowrap;">
                Enviar ➤
              </button>
            </form>
          </div>

          <div style="margin-top:12px;border-top:1px solid #e2e8f0;padding-top:12px;">
            <button type="button" class="crm-action-btn" style="width:100%;justify-content:space-between;padding:9px 12px;font-weight:800;background:#fffbeb;border-color:#fcd34d;color:#92400e;" onclick="alternarInfoAdicionaisHistoricoOS()">
              <span>📝 Informações Adicionais${infoAtual ? ' (Preenchido ✓)' : ''}</span>
              <span id="hist-info-seta">▼</span>
            </button>
            <div id="hist-info-box" style="display:${infoAtual ? 'block' : 'none'};margin-top:8px;padding:10px 12px;border-radius:10px;border:1px solid #fde68a;background:#fffbeb;">
              ${isGerHist ? `
                <label for="hist-info-textarea" style="display:block;font-size:0.7rem;font-weight:800;text-transform:uppercase;color:#92400e;margin-bottom:5px;">Anotações da Gerência${infoData}</label>
                <textarea id="hist-info-textarea" rows="4" placeholder="Escreva aqui informações adicionais, observações internas, combinações com o cliente ou detalhes técnicos..." style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #fcd34d;background:#ffffff;font-size:0.82rem;color:#0f172a;resize:vertical;">${escHtml(infoAtual)}</textarea>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px;">
                  <div>${statusLeituraHtml}</div>
                  <button type="button" class="btn-emitir" style="padding:8px 14px;font-size:0.8rem;" onclick="salvarInfoAdicionaisOS('${escHtml(os.id)}', this)">
                    💾 Salvar Informações
                  </button>
                </div>
              ` : `
                <div style="font-size:0.7rem;font-weight:800;text-transform:uppercase;color:#92400e;margin-bottom:4px;">Anotações da Gerência${infoData}</div>
                <div style="font-size:0.84rem;color:#1e293b;white-space:pre-wrap;line-height:1.45;">${infoAtual ? escHtml(infoAtual) : 'Nenhuma informação adicional registrada pela gerência.'}</div>
              `}
            </div>
          </div>
        `;
        const seta = document.getElementById('hist-info-seta');
        if (seta && infoAtual) seta.textContent = '▲';
      }

      abrirModal('modal-historico-os');
    }

    function alternarInfoAdicionaisHistoricoOS() {
      const box = document.getElementById('hist-info-box');
      const seta = document.getElementById('hist-info-seta');
      if (!box) return;
      const aberto = box.style.display !== 'none';
      box.style.display = aberto ? 'none' : 'block';
      if (seta) seta.textContent = aberto ? '▼' : '▲';
      if (!aberto) {
        const ta = document.getElementById('hist-info-textarea');
        if (ta) setTimeout(() => ta.focus(), 60);
      }
    }

    function enviarMensagemHistoricoOS(e, osId) {
      if (e) e.preventDefault();
      if (!tecnicoLogado) return;
      const inp = document.getElementById('hist-chat-input');
      const texto = (inp ? inp.value : '').trim();
      if (!texto) return;

      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      if (!Array.isArray(os.mensagensHistorico)) os.mensagensHistorico = [];

      const isGer = tecnicoLogado.cargo === 'gerente';
      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

      os.mensagensHistorico.push({
        id: 'MSG-' + Date.now(),
        autor: tecnicoLogado.nome || (isGer ? 'Gerência' : 'Técnico'),
        cargo: isGer ? 'gerente' : 'tecnico',
        texto,
        dataHora: agoraStr
      });

      if (isGer) {
        os.histNaoLidaTecnico = true;
      } else {
        os.histNaoLidaGerente = true;
      }

      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('OS_MSG_HISTORICO', `${osId} (${isGer ? 'Gerência' : 'Técnico'}): ${texto.slice(0, 60)}`);
      }
      abrirModalHistoricoOS(osId);
      setTimeout(() => {
        const chatBox = document.getElementById('hist-chat-lista');
        if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
        document.getElementById('hist-chat-input')?.focus();
      }, 60);
    }

    function salvarInfoAdicionaisOS(osId, btnEl) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const texto = (document.getElementById('hist-info-textarea')?.value || '').trim();
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;
      os.infoAdicionaisGerente = texto;
      os.infoAdicionaisEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      os.infoAdicionaisNaoLida = Boolean(texto);
      os.infoAdicionaisLidaPor = '';
      os.infoAdicionaisLidaEm = '';
      salvarListaOS(lista);
      renderizarQuadroOS();
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('OS_INFO_ADICIONAIS', `${osId} (${os.cliente})`);
      }
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Salvo na Nuvem!';
        setTimeout(() => { btnEl.textContent = orig; }, 1800);
      }
    }

    /* ================= AVISO DE TÉCNICO A CAMINHO NO WHATSAPP (EXCLUSIVO GERENTE + VEÍCULO) ================= */
    let osParaNotificarCaminho = null;

    function montarTextoAvisoCaminho(os) {
      const carro = String(os.veiculoCarro || '').trim();
      const cor   = String(os.veiculoCor || '').trim();
      const placa = String(os.veiculoPlaca || '').trim().toUpperCase();
      const temVeiculo = carro || cor || placa;
      const blocoVeiculo = temVeiculo
        ? `\n\n🚗 *Dados do Veículo (Segurança / Portaria):*\n` +
          (carro ? `• Veículo: *${carro}*\n` : '') +
          (cor   ? `• Cor: *${cor}*\n` : '') +
          (placa ? `• Placa: *${placa}*\n` : '')
        : '';
      return `Olá *${os.cliente}*! Aqui é da *AMPLIX Climatização* ❄️.\n\nInformamos que o nosso técnico *${os.tecnicoNome || 'AMPLIX'}* está a caminho para executar o trabalho referente à O.S. *${os.id}* (${os.tipoServ}).${blocoVeiculo}\nQualquer dúvida ou ponto de referência, pode nos responder por aqui!`;
    }

    function atualizarVeiculoNoModalCaminho() {
      if (!osParaNotificarCaminho) return;
      const carro = (document.getElementById('caminho-veiculo-carro')?.value || '').trim();
      const cor   = (document.getElementById('caminho-veiculo-cor')?.value || '').trim();
      const placa = (document.getElementById('caminho-veiculo-placa')?.value || '').trim().toUpperCase();

      osParaNotificarCaminho.veiculoCarro = carro;
      osParaNotificarCaminho.veiculoCor   = cor;
      osParaNotificarCaminho.veiculoPlaca = placa;

      const lista = obterListaOS();
      const idx = lista.findIndex(o => o.id === osParaNotificarCaminho.id);
      if (idx !== -1) {
        lista[idx].veiculoCarro = carro;
        lista[idx].veiculoCor   = cor;
        lista[idx].veiculoPlaca = placa;
        salvarListaOS(lista);
      }

      const prev = document.getElementById('caminho-msg-preview');
      if (prev) prev.textContent = padronizarMensagemWhatsApp(montarTextoAvisoCaminho(osParaNotificarCaminho));
    }

    function abrirModalNotificarCaminho(osId) {
      if (!usuarioPodeEnviarWhatsAppCliente()) return;
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      osParaNotificarCaminho = os;

      document.getElementById('caminho-cliente-nome').textContent = os.cliente;
      document.getElementById('caminho-cliente-tel').textContent = os.telefone || 'Sem telefone';
      document.getElementById('caminho-tec-nome').textContent = os.tecnicoNome || 'Não definido';
      document.getElementById('caminho-os-id').textContent = os.id;
      document.getElementById('caminho-tipo-serv').textContent = os.tipoServ;

      const cCarro = document.getElementById('caminho-veiculo-carro');
      const cCor   = document.getElementById('caminho-veiculo-cor');
      const cPlaca = document.getElementById('caminho-veiculo-placa');
      if (cCarro) cCarro.value = os.veiculoCarro || '';
      if (cCor)   cCor.value   = os.veiculoCor || '';
      if (cPlaca) cPlaca.value = os.veiculoPlaca || '';

      document.getElementById('caminho-msg-preview').textContent = padronizarMensagemWhatsApp(montarTextoAvisoCaminho(os));

      abrirModal('modal-notificar-caminho');
    }

    function confirmarEnvioMensagemCaminho() {
      if (!osParaNotificarCaminho || !usuarioPodeEnviarWhatsAppCliente()) return;
      atualizarVeiculoNoModalCaminho();
      const os = osParaNotificarCaminho;
      const telLimpo = os.telefone ? os.telefone.replace(/\D/g, '') : '';
      const textoMsg = montarTextoAvisoCaminho(os);
      const urlWa = montarUrlWhatsAppPadrao(telLimpo, textoMsg);
      window.open(urlWa, '_blank', 'noopener');
      fecharModal('modal-notificar-caminho');
      renderizarQuadroOS();
    }

    function buscarClienteCRMPorOS(os) {
      if (!os || typeof obterListaCRM !== 'function') return null;
      const crm = obterListaCRM();
      if (!Array.isArray(crm) || crm.length === 0) return null;
      const nomeAlvo = String(os.cliente || '').trim().toLowerCase();
      const telAlvo = String(os.telefone || '').replace(/\D/g, '');
      return crm.find(c =>
        (os.crmId && c.id === os.crmId) ||
        (nomeAlvo && String(c.nome || '').trim().toLowerCase() === nomeAlvo) ||
        (telAlvo && telAlvo.length >= 8 && String(c.telefone || '').replace(/\D/g, '') === telAlvo)
      ) || null;
    }

    /* ================= CONCLUIR O.S. E PREENCHER LAUDO AUTOMATICAMENTE ================= */
    function concluirOSComLaudo(osId, pularAutoRevisao) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      const isGerenteCheck = Boolean(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
      if (isGerenteCheck && !pularAutoRevisao && (os.laudoStatusCentral === 'pendente' || os.laudoNum || (Array.isArray(os.laudoFotos) && os.laudoFotos.length > 0))) {
        revisarLaudoCentralGerente(osId);
        return;
      }

      const cliCRM = buscarClienteCRMPorOS(os);
      const cpfReal = (os.cpf && os.cpf !== '—' ? os.cpf : '') || (cliCRM && (cliCRM.cpfCnpj || cliCRM.cpf)) || '';
      const telReal = (os.telefone && os.telefone !== '—' ? os.telefone : '') || (cliCRM && cliCRM.telefone) || '';
      const emailReal = (os.email && os.email !== '—' ? os.email : '') || (cliCRM && cliCRM.email) || '';
      const endReal = (os.endereco && os.endereco !== '—' ? os.endereco : '') || (cliCRM && cliCRM.endereco) || '';

      const isGerente = Boolean(tecnicoLogado && tecnicoLogado.cargo === 'gerente');
      if (!isGerente) {
        const ehMinhaOS = (os.tecnicoId === tecnicoLogado?.usuario) || (os.tecnico && tecnicoLogado?.nome && os.tecnico.toLowerCase() === tecnicoLogado.nome.toLowerCase());
        const podePreencher = ehMinhaOS && (os.status === 'andamento' || (os.status === 'finalizado' && os.laudoStatusCentral !== 'aprovado'));
        if (!podePreencher) {
          alert('🔒 Você só pode preencher o laudo da O.S. que está executando (ou recém-finalizada antes da aprovação da Gerência).');
          return;
        }
        laudoOSVinculadaAtual = os.id;
      } else {
        laudoOSVinculadaAtual = '';
      }
      laudoEmRevisaoCentralNum = '';

      const tabLaudoEl = document.getElementById('tab-content-laudo');
      if (tabLaudoEl) {
        tabLaudoEl.classList.toggle('modo-tecnico', !isGerente);
        tabLaudoEl.classList.add('modo-os-vinculada');
      }

      // Preencher o formulário de laudo com os dados da O.S. (+ fallback automático do CRM)
      document.getElementById('l-cliente').value  = os.cliente || '';
      const elCpf = document.getElementById('l-cpf');
      if (elCpf) {
        elCpf.value = isGerente ? cpfReal : '';
        elCpf.dataset.realVal = cpfReal;
      }
      const elTel = document.getElementById('l-telefone');
      if (elTel) {
        if (isGerente) {
          elTel.value = telReal;
          elTel.dataset.realTel = telReal;
          elTel.readOnly = false;
        } else {
          elTel.value = 'Central AMPLIX';
          elTel.dataset.realTel = telReal;
          elTel.readOnly = true;
        }
      }
      const elEmail = document.getElementById('l-email');
      if (elEmail) {
        elEmail.value = isGerente ? emailReal : '';
        elEmail.dataset.realVal = emailReal;
      }
      document.getElementById('l-endereco').value = endReal;

      if (os.marca)  document.getElementById('l-marca').value   = os.marca;
      if (os.modelo) document.getElementById('l-modelo').value  = os.modelo;
      if (os.btu)    document.getElementById('l-btu').value     = os.btu;
      if (os.tipoEq) document.getElementById('l-tipo-eq').value = os.tipoEq;

      if (os.tipoServ) {
        const selServ = document.getElementById('l-tipo-serv');
        for (let opt of selServ.options) {
          if (os.tipoServ.includes(opt.value) || opt.value.includes(os.tipoServ)) {
            selServ.value = opt.value;
            break;
          }
        }
      }

      document.getElementById('l-os').value = os.id;
      document.getElementById('l-desc').value = `Serviço realizado conforme O.S. ${os.id}: ${os.desc || ''}. Testes de estanqueidade, vácuo e rendimento térmico aprovados dentro dos padrões dos fabricantes.`;
      document.getElementById('l-tecnico').value = os.tecnicoNome || (tecnicoLogado ? tecnicoLogado.nome : '');

      const btnTxt = document.getElementById('btn-emitir-laudo-texto');
      if (btnTxt) {
        btnTxt.textContent = isGerente
          ? 'Gerar Laudo PMOC + Garantia e QR Code'
          : '📤 Enviar Laudo para a O.S. da Gerência (Revisão)';
      }

      document.getElementById('laudo-origem-info').innerHTML = isGerente
        ? `<span style="color:var(--cyan);font-weight:700;">✓ Dados carregados da O.S. #${escHtml(os.id)} (${escHtml(os.cliente)}).</span> Revise e gere o Laudo com QR Code:`
        : `<span style="color:#0369a1;font-weight:800;">📋 Laudo vinculado à O.S. #${escHtml(os.id)} (${escHtml(os.cliente)}).</span> Preencha os dados técnicos, checklist e fotos e clique em <strong>Enviar Laudo para a O.S. da Gerência</strong>.`;

      trocarAbaPortal('laudo');
    }

    async function abrirLaudoAprovadoGerente(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const os = obterListaOS().find(o => o.id === osId);
      if (!os) return;
      let laudo = null;
      const osIdNormRev = String(os.id || '').replace(/^#/, '').trim().toUpperCase();
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        if (os.laudoNum && db[os.laudoNum]) laudo = db[os.laudoNum];
        else if (db[osIdNormRev]) laudo = db[osIdNormRev];
        else laudo = Object.values(db).find(l => l && String(l.os || '').replace(/^#/, '').trim().toUpperCase() === osIdNormRev);
      } catch (e) {}
      if ((!laudo || !Array.isArray(laudo.fotos) || laudo.fotos.length === 0) && os.laudoNum) {
        const cfgL = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        const urlsBusca = [
          montarUrlEndpointNuvem(cfgL, `klimatek_laudos_db/${encodeURIComponent(os.laudoNum)}`),
          montarUrlEndpointNuvem(cfgL, `laudos_publicos/${encodeURIComponent(os.laudoNum)}`)
        ];
        for (const u of urlsBusca) {
          try {
            const resL = await fetch(u, { headers: typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(false) : {} });
            if (resL.ok) {
              const lCloud = await resL.json();
              if (lCloud && typeof lCloud === 'object') {
                laudo = laudo ? { ...laudo, ...lCloud, fotos: (lCloud.fotos && lCloud.fotos.length) ? lCloud.fotos : (laudo.fotos || []) } : lCloud;
                if (laudo.fotos && laudo.fotos.length > 0) break;
              }
            }
          } catch (e) {}
        }
        if (laudo) salvarLaudoNoBanco(laudo);
      }
      if (laudo && (!Array.isArray(laudo.fotos) || laudo.fotos.length === 0) && Array.isArray(os.laudoFotos) && os.laudoFotos.length > 0) {
        laudo.fotos = os.laudoFotos.slice(0, 4);
      }
      if (!laudo) {
        alert('⚠️ Laudo não encontrado no banco. Clique em "Editar / Reenviar" para gerar novamente.');
        return;
      }
      laudoAbertoModoPublicoLGPD = false;
      renderizarCertificadoDigital(laudo);
    }

    async function revisarLaudoCentralGerente(osId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode revisar e liberar laudos enviados pelos técnicos.');
        return;
      }
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      let laudo = null;
      const osIdNormRev = String(os.id || '').replace(/^#/, '').trim().toUpperCase();
      try {
        const db = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        if (os.laudoNum && db[os.laudoNum]) laudo = db[os.laudoNum];
        else if (db[osIdNormRev]) laudo = db[osIdNormRev];
        else laudo = Object.values(db).find(l => l && String(l.os || '').replace(/^#/, '').trim().toUpperCase() === osIdNormRev);
      } catch (e) {}

      // Fallback na nuvem (klimatek_laudos_db + laudos_publicos) caso o técnico tenha enviado de outro aparelho
      if ((!laudo || !Array.isArray(laudo.fotos) || laudo.fotos.length === 0) && os.laudoNum) {
        const cfgL = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        const urlsBusca = [
          montarUrlEndpointNuvem(cfgL, `klimatek_laudos_db/${encodeURIComponent(os.laudoNum)}`),
          montarUrlEndpointNuvem(cfgL, `laudos_publicos/${encodeURIComponent(os.laudoNum)}`)
        ];
        for (const u of urlsBusca) {
          try {
            const resL = await fetch(u, { headers: typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(false) : {} });
            if (resL.ok) {
              const lCloud = await resL.json();
              if (lCloud && typeof lCloud === 'object') {
                laudo = laudo ? { ...laudo, ...lCloud, fotos: (lCloud.fotos && lCloud.fotos.length) ? lCloud.fotos : (laudo.fotos || []) } : lCloud;
                if (laudo.fotos && laudo.fotos.length > 0) break;
              }
            }
          } catch (e) {}
        }
        if (laudo) salvarLaudoNoBanco(laudo);
      }
      // Garante fotos salvas diretamente na O.S. como 3ª camada de segurança
      if (laudo && (!Array.isArray(laudo.fotos) || laudo.fotos.length === 0) && Array.isArray(os.laudoFotos) && os.laudoFotos.length > 0) {
        laudo.fotos = os.laudoFotos.slice(0, 4);
      }

      concluirOSComLaudo(osId, true);

      // Limpa previews antigos antes de carregar as fotos enviadas pelo técnico
      for (let s = 1; s <= 4; s++) {
        fotosLaudoTemp[s] = '';
        const pOld = document.getElementById('preview-foto-laudo-' + s);
        const bOld = document.getElementById('btn-rem-foto-' + s);
        if (pOld) { pOld.src = ''; pOld.classList.remove('show'); }
        if (bOld) bOld.style.display = 'none';
      }

      if (laudo) {
        laudoEmRevisaoCentralNum = laudo.numLaudo || os.laudoNum || '';
        const cliCRMRev = buscarClienteCRMPorOS(os);
        const cpfRev = (laudo.cpf && laudo.cpf !== '—' ? laudo.cpf : '') || (os.cpf && os.cpf !== '—' ? os.cpf : '') || (cliCRMRev && (cliCRMRev.cpfCnpj || cliCRMRev.cpf)) || '';
        const telRev = (laudo.telefone && laudo.telefone !== '—' && laudo.telefone !== 'Central AMPLIX' ? laudo.telefone : '') || (os.telefone || '') || (cliCRMRev && cliCRMRev.telefone) || '';
        const emailRev = (laudo.email && laudo.email !== '—' ? laudo.email : '') || (os.email || '') || (cliCRMRev && cliCRMRev.email) || '';
        const endRev = (laudo.endereco && laudo.endereco !== '—' ? laudo.endereco : '') || (os.endereco || '') || (cliCRMRev && cliCRMRev.endereco) || '';
        const setV = (id, v) => { const el = document.getElementById(id); if (el && v && v !== '—') el.value = v; };
        setV('l-cliente', laudo.cliente);
        setV('l-cpf', cpfRev);
        setV('l-telefone', telRev);
        setV('l-email', emailRev);
        setV('l-endereco', endRev);
        setV('l-marca', laudo.marca);
        setV('l-modelo', laudo.modelo);
        setV('l-btu', laudo.btu);
        setV('l-tipo-eq', laudo.tipoEq);
        setV('l-ns-evap', laudo.nsEvap);
        setV('l-ns-cond', laudo.nsCond);
        setV('l-tipo-serv', laudo.tipoServ);
        setV('l-data-serv', laudo.dataServStr || laudo.dataServ);
        setV('l-garantia', String(laudo.garantiaDias || 90));
        setV('l-desc', laudo.desc);
        setV('l-obs', laudo.obs);
        setV('l-pmoc-ambiente', laudo.pmocAmbiente);
        setV('l-pmoc-area', laudo.pmocArea);
        setV('l-pmoc-ocupantes', laudo.pmocOcupantes);
        setV('l-pmoc-periodicidade', laudo.pmocPeriodicidade);
        setV('l-pmoc-prox', laudo.pmocProxData);
        setV('l-pmoc-art', laudo.pmocArt);
        setV('l-pmoc-temp-ins', laudo.pmocTempIns);
        setV('l-pmoc-temp-ret', laudo.pmocTempRet);
        setV('l-pmoc-corrente', laudo.pmocCorrente);
        setV('l-pmoc-pressao', laudo.pmocPressao);
        setV('l-tecnico', laudo.tecnico);
        setV('l-crea', laudo.crea);
        setV('l-tel-tec', laudo.telTec);

        // Restaura checkboxes do checklist
        if (Array.isArray(laudo.checklist)) {
          document.querySelectorAll('.laudo-chk').forEach(chk => {
            chk.checked = laudo.checklist.includes(chk.value);
          });
        }
        // Restaura fotos enviadas pelo técnico (IDs corretos preview-foto-laudo-1..4 + classe .show)
        const fotosRestaurar = (Array.isArray(laudo.fotos) && laudo.fotos.length > 0)
          ? laudo.fotos
          : (Array.isArray(os.laudoFotos) ? os.laudoFotos : []);
        if (fotosRestaurar.length > 0) {
          for (let s = 1; s <= 4; s++) fotosLaudoTemp[s] = '';
          fotosRestaurar.filter(Boolean).slice(0, 4).forEach((f, idx) => {
            const slot = idx + 1;
            fotosLaudoTemp[slot] = f;
            const prev = document.getElementById('preview-foto-laudo-' + slot);
            const btnRem = document.getElementById('btn-rem-foto-' + slot);
            if (prev) {
              prev.src = f;
              prev.classList.add('show');
            }
            if (btnRem) btnRem.style.display = 'inline-flex';
          });
        }
      }

      const btnTxt = document.getElementById('btn-emitir-laudo-texto');
      if (btnTxt) btnTxt.textContent = '✅ Aprovar Laudo & Enviar para o Cliente';

      const info = document.getElementById('laudo-origem-info');
      if (info) {
        info.innerHTML = `<div style="background:#fffbeb;border:1.5px solid #f59e0b;border-radius:10px;padding:10px 12px;color:#92400e;font-size:0.82rem;">
          🔍 <strong>Revisão da Gerência:</strong> Laudo preenchido e enviado por <strong>${escHtml(os.laudoEnviadoPor || laudo?.enviadoPorTecnico || 'Técnico')}</strong> (${escHtml(os.laudoEnviadoEm || laudo?.enviadoParaCentralEm || '')}) para a O.S. <strong>#${escHtml(os.id)}</strong>. Confira todos os campos e clique em <strong>Aprovar Laudo &amp; Enviar para o Cliente</strong>.
        </div>`;
      }
    }

    /* ================= CADASTRAR NOVA O.S. (EXCLUSIVO RHAONY) ================= */
    function salvarNovaOS(e) {
      e.preventDefault();
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('❌ Apenas o Gerente Geral Rhaony tem permissão para cadastrar novas Ordens de Serviço.');
        return;
      }

      const lista = obterListaOS();
      const ano = new Date().getFullYear();
      const novoNum = Math.floor(Math.random() * 899) + 100;
      const novoId = `OS-${ano}-${novoNum}`;
      const numLaudo = `KTK-${ano}-${novoNum}`;

      const tecSelect = document.getElementById('cad-tecnico');
      const tecId = tecSelect.value;
      const tecObj = obterListaTecnicos().find(t => t.usuario === tecId);
      const tecNome = tecObj ? tecObj.nome : 'Rhaony';
      const dataHoje = new Date().toISOString().split('T')[0];
      const dataAgendada = document.getElementById('cad-data').value || dataHoje;
      const horaAgendada = document.getElementById('cad-hora')?.value || '09:00';

      // Detector de conflito de agenda do técnico
      const conflito = lista.find(o =>
        o.tecnicoId === tecId &&
        o.dataAgendada === dataAgendada &&
        (o.horaAgendada || '09:00') === horaAgendada &&
        o.status !== 'finalizado'
      );
      if (conflito) {
        if (!confirm(`⚠️ Conflito de Agenda!\n\n${tecNome} já possui a O.S. #${conflito.id} (${conflito.cliente}) agendada em ${formatarDataBR(dataAgendada)} às ${horaAgendada}.\n\nDeseja cadastrar mesmo assim?`)) {
          return;
        }
      }

      const novaOS = {
        id: novoId,
        numLaudo: numLaudo,
        cliente: document.getElementById('cad-cliente').value.trim(),
        cpf: document.getElementById('cad-cpf').value.trim() || '—',
        telefone: document.getElementById('cad-telefone').value.trim(),
        email: document.getElementById('cad-email').value.trim() || '—',
        endereco: document.getElementById('cad-endereco').value.trim(),
        marca: document.getElementById('cad-marca').value || 'A definir',
        modelo: '—',
        btu: document.getElementById('cad-btu').value || '',
        tipoEq: 'Split',
        tipoServ: document.getElementById('cad-tipo-serv').value,
        desc: document.getElementById('cad-desc').value.trim(),
        tecnicoId: tecId,
        tecnicoNome: tecNome,
        prioridade: document.getElementById('cad-prioridade').value,
        dataAgendada: dataAgendada,
        horaAgendada: horaAgendada,
        dataServFmt: new Date(dataAgendada + 'T12:00:00').toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric' }),
        status: 'aberto',
        dataCriacao: new Date().toLocaleString('pt-BR')
      };

      // Gerar URL pública do laudo e QR Code na hora do cadastro da O.S.
      const isLocNova = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const urlBase = isLocNova ? 'https://klimatek.com.br/' : (window.location.origin + window.location.pathname);
      const urlConsulta = `${urlBase}?laudo=${encodeURIComponent(numLaudo)}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=8&data=${encodeURIComponent(urlConsulta)}`;

      novaOS.urlConsulta = urlConsulta;
      novaOS.qrUrl = qrUrl;

      if (typeof registrarAuditoria === 'function') registrarAuditoria('NOVA_OS', `${novoId} — ${novaOS.cliente} (Técnico: ${tecNome})`);
      // Salva no banco de O.S.
      lista.unshift(novaOS);
      salvarListaOS(lista);

      // Sincroniza automaticamente o cliente no CRM Klimatek
      try {
        if (typeof sincronizarClienteOSnoCRM === 'function') {
          sincronizarClienteOSnoCRM(novaOS);
        }
      } catch (errSync) {
        console.warn('Erro ao sincronizar O.S. com CRM:', errSync);
      }

      // Define como laudoAtual para que a impressão da etiqueta e o WhatsApp funcionem na hora
      laudoAtual = {
        numLaudo: numLaudo,
        os: novoId,
        cliente: novaOS.cliente,
        cpf: novaOS.cpf,
        telefone: novaOS.telefone,
        email: novaOS.email,
        endereco: novaOS.endereco,
        marca: novaOS.marca,
        modelo: novaOS.modelo,
        btu: novaOS.btu,
        tipoEq: novaOS.tipoEq,
        tipoServ: novaOS.tipoServ,
        desc: novaOS.desc,
        obs: '—',
        tecnico: novaOS.tecnicoNome,
        crea: 'CREA-SP Autorizado',
        dataServFmt: novaOS.dataServFmt,
        dataFimFmt: 'Ativada após conclusão técnica',
        status: 'aberto',
        urlConsulta: urlConsulta,
        qrUrl: qrUrl
      };

      // Salva também no banco de laudos + nuvem pública para abrir pelo QR/link curto
      salvarLaudoNoBanco(laudoAtual);
      if (typeof publicarLaudoPublicoNuvem === 'function') publicarLaudoPublicoNuvem(laudoAtual);

      // Atualiza o modal de sucesso com os dados da etiqueta pronta
      document.getElementById('res-num-laudo').textContent = `${novoId} • ${numLaudo}`;
      document.getElementById('res-cliente-eq').textContent = `${novaOS.cliente} • ${novaOS.marca} ${novaOS.btu} • Técnico: ${tecNome}`;
      document.getElementById('res-qr-img').src = qrUrl;
      const linkElNova = document.getElementById('res-laudo-link');
      if (linkElNova) {
        linkElNova.href = urlConsulta;
        linkElNova.textContent = urlConsulta;
      }
      if (typeof inicializarEnvioLaudoModal === 'function') inicializarEnvioLaudoModal();

      document.getElementById('form-nova-os').reset();
      fecharModal('modal-portal');
      setTimeout(() => abrirModal('modal-sucesso-laudo'), 150);
    }

    /* ================= IMPRIMIR ETIQUETA DIRETO DA O.S. ================= */
    function imprimirEtiquetaOS(osId) {
      const lista = obterListaOS();
      const os = lista.find(o => o.id === osId);
      if (!os) return;

      const ano = new Date().getFullYear();
      const numLaudo = os.numLaudo || os.laudoNum || `KTK-${ano}-${os.id.replace(/\D/g, '') || String(Date.now()).slice(-6)}`;
      const isLocEt = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const urlBase = isLocEt ? 'https://klimatek.com.br/' : (window.location.origin + window.location.pathname);
      const urlConsulta = `${urlBase}?laudo=${encodeURIComponent(numLaudo)}`;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=8&data=${encodeURIComponent(urlConsulta)}`;

      laudoAtual = {
        numLaudo: numLaudo,
        os: os.id,
        cliente: os.cliente,
        cpf: os.cpf || '—',
        telefone: os.telefone,
        email: os.email || '—',
        endereco: os.endereco,
        marca: os.marca || 'Ar Condicionado',
        modelo: os.modelo || '—',
        btu: os.btu || '',
        tipoEq: os.tipoEq || 'Split',
        tipoServ: os.tipoServ,
        desc: os.desc,
        obs: '—',
        tecnico: os.tecnicoNome,
        crea: 'CREA-SP Autorizado',
        dataServFmt: os.dataServFmt || os.dataAgendada || 'Em atendimento',
        dataFimFmt: os.status === 'finalizado' ? (os.dataFimFmt || 'Válido conforme laudo') : 'Ativada após conclusão técnica',
        status: os.status,
        urlConsulta: urlConsulta,
        qrUrl: qrUrl
      };

      salvarLaudoNoBanco(laudoAtual);
      if (typeof publicarLaudoPublicoNuvem === 'function') publicarLaudoPublicoNuvem(laudoAtual);
      imprimirEtiquetaAtual();
    }

    function limparFormLaudo() {
      if (!confirm('Deseja limpar todos os campos do formulário?')) return;
      const campos = ['l-cliente','l-cpf','l-telefone','l-email','l-endereco',
        'l-marca','l-modelo','l-btu','l-tipo-eq','l-ns-evap','l-ns-cond',
        'l-tipo-serv','l-garantia','l-os','l-desc','l-obs','l-crea','l-tel-tec',
        'l-pmoc-ambiente','l-pmoc-area','l-pmoc-ocupantes','l-pmoc-prox','l-pmoc-art',
        'l-pmoc-temp-ins','l-pmoc-temp-ret','l-pmoc-corrente','l-pmoc-pressao'];
      campos.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = id === 'l-data-serv' ? new Date().toISOString().split('T')[0] : '';
      });
      if (tecnicoLogado) document.getElementById('l-tecnico').value = tecnicoLogado.nome;
      document.getElementById('laudo-origem-info').textContent = 'Preencha os dados abaixo para emitir o laudo de garantia e criar a etiqueta adesiva da máquina.';
      if (typeof removerFotoLaudo === 'function') { removerFotoLaudo(1); removerFotoLaudo(2); removerFotoLaudo(3); removerFotoLaudo(4); }
      if (typeof limparAssinaturaCliente === 'function') limparAssinaturaCliente();
    }

    // Inicialização da página
    document.addEventListener('DOMContentLoaded', () => {
      inicializarBancoOS();
      inicializarBancoCRM();
      atualizarBadgeCRM();

      ['login-user','login-pass'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') fazerLogin(); });
      });
      const hoje = new Date().toISOString().split('T')[0];
      const dateField = document.getElementById('l-data-serv');
      if (dateField) dateField.value = hoje;
      const cadDateField = document.getElementById('cad-data');
      if (cadDateField) cadDateField.value = hoje;

      // Máscara no telefone do cadastro de O.S.
      const cadTel = document.getElementById('cad-telefone');
      if (cadTel) {
        cadTel.addEventListener('input', function () {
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
      }

      // Máscara no telefone do CRM
      const crmTel = document.getElementById('crm-telefone');
      if (crmTel) {
        crmTel.addEventListener('input', function () {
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
      }
    });

    /* ============================================================
       MÓDULO: LAUDO TÉCNICO DE VISITA (PRÉ-ORÇAMENTO)
    ============================================================ */
    let lvFiltroStatusAtual = 'todos';
    let lvFotosTemp = [];

    function obterListaLaudosVisita() {
      try {
        const raw = JSON.parse(localStorage.getItem('klimatek_laudos_visita_db') || '[]');
        return Array.isArray(raw) ? raw : [];
      } catch (e) {
        return [];
      }
    }

    function salvarListaLaudosVisita(lista) {
      localStorage.setItem('klimatek_laudos_visita_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_laudos_visita_db', lista);
      atualizarBadgeLaudosVisita();
    }

    function atualizarBadgeLaudosVisita() {
      const lista = obterListaLaudosVisita();
      const aguardando = lista.filter(v => (v.status || 'aguardando') === 'aguardando').length;
      const badge = document.getElementById('badge-laudos-visita');
      if (badge) badge.textContent = aguardando > 0 ? aguardando : lista.length;
    }

    function popularSelectCRMLaudoVisita() {
      const wrap = document.getElementById('lv-crm-picker-wrap');
      const sel = document.getElementById('lv-crm-select');
      if (!wrap || !sel) return;
      const isGerente = tecnicoLogado && tecnicoLogado.cargo === 'gerente';
      if (!isGerente || typeof obterListaCRM !== 'function') {
        wrap.style.display = 'none';
        return;
      }
      wrap.style.display = 'block';
      const clientes = obterListaCRM();
      sel.innerHTML = '<option value="">— Selecionar cliente já cadastrado ou preencher manualmente abaixo —</option>';
      clientes.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.nome}${c.telefone ? ' • ' + c.telefone : ''}${c.cidade ? ' (' + c.cidade + ')' : ''}`;
        sel.appendChild(opt);
      });
    }

    function preencherLaudoVisitaDoCRM(crmId) {
      if (!crmId || typeof obterListaCRM !== 'function') return;
      const c = obterListaCRM().find(x => x.id === crmId);
      if (!c) return;
      const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
      setV('lv-cliente', c.nome);
      setV('lv-telefone', c.telefone);
      setV('lv-doc', c.cpfCnpj || c.cpf || '');
      setV('lv-email', c.email);
      setV('lv-endereco', [c.endereco, c.bairro, c.cidade].filter(Boolean).join(' - '));
    }

    function atualizarDeltaTLaudoVisita() {
      const ret = parseFloat(document.getElementById('lv-m-ret')?.value);
      const ins = parseFloat(document.getElementById('lv-m-ins')?.value);
      const pill = document.getElementById('lv-delta-t-pill');
      if (!pill) return;
      if (!isNaN(ret) && !isNaN(ins)) {
        const dt = (ret - ins).toFixed(1);
        const statusTxt = dt >= 8 && dt <= 16 ? '✅ Rendimento térmico dentro da faixa ideal (8°C a 16°C)' : '⚠️ Delta T fora da faixa ideal — avaliar troca térmica / fluido / limpeza';
        pill.style.display = 'block';
        pill.textContent = `🌡️ Delta T (ΔT) calculado: ${dt}°C — ${statusTxt}`;
      } else {
        pill.style.display = 'none';
      }
    }

    function normalizarFotoLaudoVisita(f, idx) {
      if (typeof f === 'string') {
        return { src: f, titulo: `Registro Técnico 0${idx + 1}`, legenda: '', selo: 'CRÍTICO' };
      }
      return {
        src: (f && f.src) || '',
        titulo: (f && f.titulo) || `Registro Técnico 0${idx + 1}`,
        legenda: (f && f.legenda) || '',
        selo: (f && f.selo) || 'CRÍTICO'
      };
    }

    function atualizarCampoFotoLaudoVisita(idx, campo, valor) {
      if (!lvFotosTemp[idx]) return;
      lvFotosTemp[idx] = normalizarFotoLaudoVisita(lvFotosTemp[idx], idx);
      lvFotosTemp[idx][campo] = valor;
    }

    function renderizarPreviewFotosLaudoVisita() {
      const grid = document.getElementById('lv-fotos-preview');
      const st = document.getElementById('lv-fotos-status');
      if (!grid) return;
      if (st) st.textContent = lvFotosTemp.length ? `${lvFotosTemp.length}/4 foto(s) anexada(s) (melhoria automática aplicada).` : 'Nenhuma foto anexada.';
      grid.innerHTML = lvFotosTemp.map((raw, i) => {
        const f = normalizarFotoLaudoVisita(raw, i);
        const seloOpts = ['CRÍTICO', 'AVANÇADO', 'NÃO CONFORME', 'ATENÇÃO', 'OK']
          .map(op => `<option value="${op}" ${f.selo === op ? 'selected' : ''}>Selo: ${op}</option>`).join('');
        return `
          <div class="lv-foto-card">
            <div class="lv-foto-thumb">
              <img src="${f.src}" alt="Foto visita ${i + 1}" />
              <button type="button" class="lv-foto-del" title="Remover foto" onclick="removerFotoLaudoVisita(${i})">✕</button>
            </div>
            <div class="lv-foto-meta">
              <input type="text" placeholder="Título da Figura 0${i + 1} (ex: Circuito Elétrico)" value="${escHtml(f.titulo)}" oninput="atualizarCampoFotoLaudoVisita(${i}, 'titulo', this.value)" />
              <input type="text" placeholder="Legenda técnica da foto..." value="${escHtml(f.legenda)}" oninput="atualizarCampoFotoLaudoVisita(${i}, 'legenda', this.value)" />
              <select onchange="atualizarCampoFotoLaudoVisita(${i}, 'selo', this.value)">${seloOpts}</select>
            </div>
          </div>`;
      }).join('');
    }

    function removerFotoLaudoVisita(idx) {
      lvFotosTemp.splice(idx, 1);
      renderizarPreviewFotosLaudoVisita();
    }

    function adicionarFotosLaudoVisita(event) {
      const files = Array.from(event.target?.files || []);
      if (!files.length) return;
      const vagas = Math.max(0, 4 - lvFotosTemp.length);
      if (vagas === 0) {
        alert('Limite máximo de 4 fotos por Laudo de Visita atingido.');
        event.target.value = '';
        return;
      }
      files.slice(0, vagas).forEach(file => {
        const reader = new FileReader();
        reader.onload = function (ev) {
          const img = new Image();
          img.onload = function () {
            const maxDim = 960;
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w >= h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
              else { w = Math.round(w * (maxDim / h)); h = maxDim; }
            }
            const cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            const ctx = cv.getContext('2d');
            try { ctx.filter = 'brightness(1.08) contrast(1.14) saturate(1.06)'; } catch (e) {}
            ctx.drawImage(img, 0, 0, w, h);
            const idx = lvFotosTemp.length;
            lvFotosTemp.push({
              src: cv.toDataURL('image/jpeg', 0.78),
              titulo: `Registro Técnico 0${idx + 1}`,
              legenda: '',
              selo: 'CRÍTICO'
            });
            renderizarPreviewFotosLaudoVisita();
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
      event.target.value = '';
    }

    async function aprimorarTextoLaudoVisitaIA(btn) {
      const getV = id => (document.getElementById(id)?.value || '').trim();
      const getChk = id => Boolean(document.getElementById(id)?.checked);
      const diagBruto = getV('lv-diagnostico');
      const recBruta = getV('lv-recomendacao');
      if (!diagBruto && !recBruta) {
        alert('Escreva pelo menos algumas palavras no campo "Diagnóstico Técnico Constatado" antes de clicar em Aprimorar com IA.');
        return;
      }
      const txtOrig = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = '✨ Aprimorando parecer técnico...'; }
      try {
        const payload = {
          cliente: getV('lv-cliente'),
          administradora: getV('lv-administradora'),
          motivo: getV('lv-motivo'),
          tipoEq: getV('lv-tipo-eq'),
          marcaModelo: getV('lv-marca-modelo'),
          btu: getV('lv-btu'),
          diagnosticoBruto: diagBruto,
          recomendacaoBruta: recBruta,
          checklist: {
            eletricaAdequada: getChk('lv-chk-eletrica'),
            drenoOk: getChk('lv-chk-dreno'),
            tubulacaoOk: getChk('lv-chk-tubulacao'),
            acessoSeguro: getChk('lv-chk-acesso'),
            necessitaLimpeza: getChk('lv-chk-limpeza'),
            suspeitaVazamento: getChk('lv-chk-vazamento')
          },
          medicoes: {
            tensao: getV('lv-m-tensao'),
            corrente: getV('lv-m-corrente'),
            pressao: getV('lv-m-pressao'),
            retorno: getV('lv-m-ret'),
            insuflamento: getV('lv-m-ins')
          },
          fotosLegendas: lvFotosTemp.map((f, i) => normalizarFotoLaudoVisita(f, i)).map(f => `${f.titulo}: ${f.legenda} (${f.selo})`)
        };
        const res = await fetch('/api/ai/laudo-visita', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Não foi possível conectar à IA técnica.');
        }
        if (data.diagnostico) document.getElementById('lv-diagnostico').value = data.diagnostico;
        if (data.recomendacao) document.getElementById('lv-recomendacao').value = data.recomendacao;
        if (data.conclusao && document.getElementById('lv-conclusao')) document.getElementById('lv-conclusao').value = data.conclusao;
        alert('✨ Texto técnico aprimorado no padrão AMPLIX! Revise e clique em Salvar.');
      } catch (err) {
        alert('⚠️ ' + (err.message || 'Falha ao aprimorar texto com IA.'));
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = txtOrig || '✨ Aprimorar Texto Técnico com IA'; }
      }
    }

    async function publicarLaudoVisitaOnline(item) {
      if (!item || !item.id) return;
      try {
        const cfg = typeof obterConfigNuvem === 'function' ? obterConfigNuvem() : null;
        if (!cfg || typeof montarUrlEndpointNuvem !== 'function') return;
        const urlPub = montarUrlEndpointNuvem(cfg, `laudos_visita_publicos/${encodeURIComponent(item.id)}`);
        await fetch(urlPub, {
          method: 'PUT',
          headers: typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(true) : { 'Content-Type': 'application/json' },
          body: JSON.stringify(item)
        });
      } catch (e) {}
    }

    function obterLinkPublicoLaudoVisita(lvId) {
      return `https://klimatek.com.br/laudo-visita/${encodeURIComponent(lvId)}`;
    }

    function copiarLinkLaudoVisita(lvId, btn) {
      const link = obterLinkPublicoLaudoVisita(lvId);
      const okFeedback = () => {
        if (!btn) return;
        const orig = btn.textContent;
        btn.textContent = '✅ Link Copiado!';
        setTimeout(() => { btn.textContent = orig; }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(okFeedback).catch(() => prompt('Copie o link do Laudo de Visita:', link));
      } else {
        prompt('Copie o link do Laudo de Visita:', link);
      }
    }

    function abrirFormularioNovoLaudoVisita(lvId) {
      const wrap = document.getElementById('lv-form-wrap');
      const form = document.getElementById('form-laudo-visita');
      if (!wrap || !form) return;
      form.reset();
      lvFotosTemp = [];
      popularSelectCRMLaudoVisita();
      const hoje = typeof obterHojeISO === 'function' ? obterHojeISO() : new Date().toISOString().slice(0, 10);
      const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
      const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };

      if (lvId) {
        const item = obterListaLaudosVisita().find(x => x.id === lvId);
        if (item) {
          document.getElementById('lv-form-titulo').textContent = `✏️ Editar Laudo de Visita ${item.id}`;
          setV('lv-id', item.id);
          setV('lv-cliente', item.cliente);
          setV('lv-administradora', item.administradora);
          setV('lv-telefone', item.telefone);
          setV('lv-doc', item.doc);
          setV('lv-email', item.email);
          setV('lv-data', item.dataVisita || hoje);
          setV('lv-hora-ini', item.horaInicio);
          setV('lv-hora-fim', item.horaFim);
          setV('lv-motivo', item.motivo || 'Vistoria Técnica de Campo');
          setV('lv-endereco', item.endereco);
          setV('lv-urgencia', item.urgencia || 'normal');
          setV('lv-tipo-eq', item.tipoEq || 'Split Hi-Wall Inverter');
          setV('lv-marca-modelo', item.marcaModelo);
          setV('lv-btu', item.btu);
          setV('lv-ambiente', item.ambiente);
          setV('lv-rede', item.rede || '220V Monofásico/Bifásico');
          setV('lv-tecnico', item.tecnico || (tecnicoLogado ? tecnicoLogado.nome : ''));
          setV('lv-m-tensao', item.medicoes?.tensao);
          setV('lv-m-corrente', item.medicoes?.corrente);
          setV('lv-m-pressao', item.medicoes?.pressao);
          setV('lv-m-ret', item.medicoes?.retorno);
          setV('lv-m-ins', item.medicoes?.insuflamento);
          setChk('lv-chk-eletrica', item.checklist?.eletrica);
          setChk('lv-chk-dreno', item.checklist?.dreno);
          setChk('lv-chk-tubulacao', item.checklist?.tubulacao);
          setChk('lv-chk-acesso', item.checklist?.acesso);
          setChk('lv-chk-limpeza', item.checklist?.limpeza);
          setChk('lv-chk-vazamento', item.checklist?.vazamento);
          setV('lv-diagnostico', item.diagnostico);
          setV('lv-recomendacao', item.recomendacao);
          setV('lv-conclusao', item.conclusao);
          setV('lv-obs', item.obs);
          lvFotosTemp = Array.isArray(item.fotos) ? item.fotos.map((f, i) => normalizarFotoLaudoVisita(f, i)) : [];
        }
      } else {
        document.getElementById('lv-form-titulo').textContent = '📋 Novo Laudo Técnico de Visita — AMPLIX';
        setV('lv-id', '');
        setV('lv-data', hoje);
        setV('lv-tecnico', tecnicoLogado ? tecnicoLogado.nome : '');
      }

      atualizarDeltaTLaudoVisita();
      renderizarPreviewFotosLaudoVisita();
      wrap.style.display = 'block';
      wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function fecharFormularioLaudoVisita() {
      const wrap = document.getElementById('lv-form-wrap');
      if (wrap) wrap.style.display = 'none';
    }

    function salvarLaudoVisita(e, imprimirAgora = false) {
      if (e) e.preventDefault();
      const getV = id => (document.getElementById(id)?.value || '').trim();
      const getChk = id => Boolean(document.getElementById(id)?.checked);

      const cliente = getV('lv-cliente');
      const telefone = getV('lv-telefone');
      const endereco = getV('lv-endereco');
      const diagnostico = getV('lv-diagnostico');
      if (!cliente || !telefone || !endereco || !diagnostico) {
        alert('Preencha Cliente, WhatsApp, Endereço e Diagnóstico Técnico para salvar o Laudo de Visita.');
        return;
      }

      const ret = parseFloat(getV('lv-m-ret'));
      const ins = parseFloat(getV('lv-m-ins'));
      const deltaT = (!isNaN(ret) && !isNaN(ins)) ? (ret - ins).toFixed(1) : '';

      const lista = obterListaLaudosVisita();
      const idExistente = getV('lv-id');
      const ano = new Date().getFullYear();
      let itemFinal = null;

      const dados = {
        cliente,
        administradora: getV('lv-administradora'),
        telefone,
        doc: getV('lv-doc'),
        email: getV('lv-email'),
        dataVisita: getV('lv-data') || new Date().toISOString().slice(0, 10),
        horaInicio: getV('lv-hora-ini'),
        horaFim: getV('lv-hora-fim'),
        motivo: getV('lv-motivo'),
        endereco,
        urgencia: getV('lv-urgencia') || 'normal',
        tipoEq: getV('lv-tipo-eq'),
        marcaModelo: getV('lv-marca-modelo'),
        btu: getV('lv-btu'),
        ambiente: getV('lv-ambiente'),
        rede: getV('lv-rede'),
        tecnico: getV('lv-tecnico') || (tecnicoLogado ? tecnicoLogado.nome : 'Equipe AMPLIX'),
        tecnicoUsuario: tecnicoLogado ? tecnicoLogado.usuario : '',
        medicoes: {
          tensao: getV('lv-m-tensao'),
          corrente: getV('lv-m-corrente'),
          pressao: getV('lv-m-pressao'),
          retorno: getV('lv-m-ret'),
          insuflamento: getV('lv-m-ins'),
          deltaT
        },
        checklist: {
          eletrica: getChk('lv-chk-eletrica'),
          dreno: getChk('lv-chk-dreno'),
          tubulacao: getChk('lv-chk-tubulacao'),
          acesso: getChk('lv-chk-acesso'),
          limpeza: getChk('lv-chk-limpeza'),
          vazamento: getChk('lv-chk-vazamento')
        },
        diagnostico,
        recomendacao: getV('lv-recomendacao'),
        conclusao: getV('lv-conclusao'),
        obs: getV('lv-obs'),
        fotos: lvFotosTemp.slice(0, 4).map((f, i) => normalizarFotoLaudoVisita(f, i)),
        atualizadoEm: new Date().toISOString()
      };

      if (idExistente) {
        const idx = lista.findIndex(x => x.id === idExistente);
        if (idx !== -1) {
          lista[idx] = { ...lista[idx], ...dados };
          itemFinal = lista[idx];
        }
      }
      if (!itemFinal) {
        const seq = String(lista.length + 1).padStart(3, '0');
        itemFinal = {
          id: `AMPLIX-LV-${ano}-${seq}`,
          status: 'aguardando',
          criadoEm: new Date().toISOString(),
          ...dados
        };
        lista.unshift(itemFinal);
      }

      salvarListaLaudosVisita(lista);
      publicarLaudoVisitaOnline(itemFinal);
      fecharFormularioLaudoVisita();
      renderizarModuloLaudoVisita();
      if (imprimirAgora) {
        imprimirLaudoVisita(itemFinal.id);
      } else {
        alert(`✅ Laudo Técnico de Visita ${itemFinal.id} salvo e publicado online com QR Code!`);
      }
    }

    function filtrarLaudosVisita(status, btn) {
      lvFiltroStatusAtual = status;
      document.querySelectorAll('#lv-filter-pills .lv-pill').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarListaLaudosVisita();
    }

    function renderizarModuloLaudoVisita() {
      atualizarBadgeLaudosVisita();
      const lista = obterListaLaudosVisita();
      const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setT('lv-kpi-total', lista.length);
      setT('lv-kpi-aguardando', lista.filter(x => (x.status || 'aguardando') === 'aguardando').length);
      setT('lv-kpi-orcados', lista.filter(x => x.status === 'orcado').length);
      setT('lv-kpi-criticos', lista.filter(x => x.urgencia === 'critico').length);
      renderizarListaLaudosVisita();
    }

    function renderizarListaLaudosVisita() {
      const box = document.getElementById('lv-lista-container');
      if (!box) return;
      const termo = (document.getElementById('lv-busca')?.value || '').trim().toLowerCase();
      const isGerente = tecnicoLogado && tecnicoLogado.cargo === 'gerente';
      let lista = obterListaLaudosVisita();

      if (lvFiltroStatusAtual !== 'todos') {
        lista = lista.filter(x => (x.status || 'aguardando') === lvFiltroStatusAtual);
      }
      if (termo) {
        lista = lista.filter(x =>
          `${x.id} ${x.cliente} ${x.administradora || ''} ${x.telefone} ${x.marcaModelo} ${x.tipoEq} ${x.tecnico} ${x.diagnostico}`
            .toLowerCase().includes(termo)
        );
      }

      if (!lista.length) {
        box.innerHTML = `
          <div style="grid-column:1/-1;background:#fff;border:1px dashed #cbd5e1;border-radius:16px;padding:34px 20px;text-align:center;color:#64748b;">
            <div style="font-size:1.6rem;margin-bottom:6px;">📋</div>
            <strong style="color:#0f172a;display:block;margin-bottom:4px;">Nenhum Laudo de Visita encontrado</strong>
            <span style="font-size:0.82rem;">Clique em <strong>＋ Novo Laudo de Visita</strong> para emitir um parecer técnico no padrão executivo AMPLIX.</span>
          </div>`;
        return;
      }

      const urgLabel = { normal: '🟢 Normal', atencao: '🟡 Atenção', critico: '🔴 Crítico' };
      const stLabel = { aguardando: '⏳ Aguardando Orçamento', orcado: '💰 Orçamento Gerado' };

      box.innerHTML = lista.map(lv => {
        const st = lv.status || 'aguardando';
        const urg = lv.urgencia || 'normal';
        const dataBR = lv.dataVisita ? lv.dataVisita.split('-').reverse().join('/') : '—';
        const dtTxt = lv.medicoes?.deltaT ? `ΔT ${lv.medicoes.deltaT}°C` : '';
        const fotosCount = Array.isArray(lv.fotos) ? lv.fotos.length : 0;
        return `
          <div class="lv-card">
            <div class="lv-card-top">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="lv-badge-id">${escHtml(lv.id)}</span>
                <span class="lv-badge-st ${st}">${stLabel[st] || st}</span>
                <span class="lv-badge-urg ${urg}">${urgLabel[urg] || urg}</span>
              </div>
              <span style="font-size:0.74rem;color:#64748b;font-weight:700;">📅 ${dataBR}${lv.horaInicio ? ' • ' + escHtml(lv.horaInicio) : ''}</span>
            </div>

            <div>
              <div style="font-size:0.98rem;font-weight:800;color:#0b1324;">${escHtml(lv.cliente)}${lv.administradora ? ' <span style="font-weight:600;color:#0369a1;font-size:0.82rem;">(' + escHtml(lv.administradora) + ')</span>' : ''}</div>
              <div style="font-size:0.76rem;color:#64748b;">📱 ${escHtml(lv.telefone)} • 📍 ${escHtml(lv.endereco)}</div>
            </div>

            <div class="lv-card-meta">
              <span class="lv-meta-chip">🎯 ${escHtml(lv.motivo || 'Vistoria Técnica')}</span>
              <span class="lv-meta-chip">❄️ ${escHtml(lv.tipoEq || 'Equipamento')}${lv.btu ? ' • ' + escHtml(lv.btu) : ''}</span>
              ${dtTxt ? `<span class="lv-meta-chip">🌡️ ${escHtml(dtTxt)}</span>` : ''}
              <span class="lv-meta-chip">👷 ${escHtml(lv.tecnico || 'Técnico')}</span>
              ${fotosCount ? `<span class="lv-meta-chip">📷 ${fotosCount} foto(s)</span>` : ''}
            </div>

            <div class="lv-card-body">
              <strong>Diagnóstico:</strong> ${escHtml(lv.diagnostico).slice(0, 190)}${(lv.diagnostico || '').length > 190 ? '...' : ''}
            </div>

            <div class="lv-card-actions">
              <button type="button" class="lv-act-btn" onclick="imprimirLaudoVisita('${escHtml(lv.id)}')">🖨️ PDF Executivo</button>
              <button type="button" class="lv-act-btn wa" onclick="enviarWhatsAppLaudoVisita('${escHtml(lv.id)}')">💬 WhatsApp</button>
              <button type="button" class="lv-act-btn" onclick="copiarLinkLaudoVisita('${escHtml(lv.id)}', this)">🔗 Copiar Link</button>
              ${isGerente ? `<button type="button" class="lv-act-btn orc" onclick="gerarOrcamentoDeLaudoVisita('${escHtml(lv.id)}')">💰 Gerar Orçamento</button>` : ''}
              <button type="button" class="lv-act-btn" onclick="abrirFormularioNovoLaudoVisita('${escHtml(lv.id)}')">✏️ Editar</button>
              ${isGerente ? `<button type="button" class="lv-act-btn del" onclick="excluirLaudoVisita('${escHtml(lv.id)}')">🗑️</button>` : ''}
            </div>
          </div>`;
      }).join('');
    }

    function gerarOrcamentoDeLaudoVisita(lvId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode converter o Laudo de Visita em Orçamento em PDF.');
        return;
      }
      const lista = obterListaLaudosVisita();
      const idx = lista.findIndex(x => x.id === lvId);
      if (idx === -1) return;
      const lv = lista[idx];

      if (typeof abrirModalFormOrcamento !== 'function') {
        alert('Módulo de Orçamentos indisponível.');
        return;
      }

      abrirModalFormOrcamento();
      const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
      setV('orc-cliente', lv.administradora ? `${lv.administradora} (${lv.cliente})` : lv.cliente);
      setV('orc-telefone', lv.telefone);
      setV('orc-email', lv.email);
      setV('orc-endereco', lv.endereco);
      setV('orc-obs', `Referente ao Laudo Técnico de Visita ${lv.id}. Diagnóstico: ${lv.diagnostico}${lv.obs ? ' | Obs: ' + lv.obs : ''}`);

      const editor = document.getElementById('orc-items-editor');
      if (editor) {
        editor.innerHTML = '';
        const linhas = String(lv.recomendacao || '')
          .split(/\r?\n/)
          .map(s => s.replace(/^[-•*\d.)\s]+/, '').trim())
          .filter(Boolean);
        if (linhas.length > 0) {
          linhas.forEach(desc => adicionarItemOrcamento(desc, 1, 0));
        } else {
          adicionarItemOrcamento(`${lv.motivo || 'Serviço Técnico'} — ${lv.tipoEq || 'Equipamento'}${lv.btu ? ' ' + lv.btu : ''}`, 1, 0);
        }
        if (typeof recalcularTotalOrcamento === 'function') recalcularTotalOrcamento();
      }

      lista[idx].status = 'orcado';
      lista[idx].orcamentoGeradoEm = new Date().toISOString();
      salvarListaLaudosVisita(lista);
      renderizarModuloLaudoVisita();
    }

    function enviarWhatsAppLaudoVisita(lvId) {
      const lv = obterListaLaudosVisita().find(x => x.id === lvId);
      if (!lv) return;
      publicarLaudoVisitaOnline(lv);
      const fone = String(lv.telefone || '').replace(/\D/g, '');
      const foneFull = fone.length >= 10 && !fone.startsWith('55') ? '55' + fone : fone;
      const dataBR = lv.dataVisita ? lv.dataVisita.split('-').reverse().join('/') : '';
      const horTxt = (lv.horaInicio && lv.horaFim) ? ` (${lv.horaInicio} às ${lv.horaFim})` : (lv.horaInicio ? ` (${lv.horaInicio})` : '');
      const link = obterLinkPublicoLaudoVisita(lv.id);
      const linhas = [
        `Olá! Tudo bem? 👋`,
        ``,
        `Segue o *Laudo Técnico de Visita* referente à inspeção realizada em *${dataBR}${horTxt}*${lv.administradora ? ' no imóvel administrado pela *' + lv.administradora + '* (Inquilino: *' + lv.cliente + '*)' : ' para *' + lv.cliente + '*'}.`,
        ``,
        `📋 *Laudo Nº:* ${lv.id}`,
        `👷 *Responsável Técnico:* ${lv.tecnico || 'Equipe AMPLIX'}`,
        `🏢 *Empresa:* AMPLIX Climatização`,
        ``,
        `No documento constam todas as constatações técnicas, o registro fotográfico comentado e as recomendações corretivas.`,
        ``,
        `🔗 *Acesse o Laudo Digital Oficial (com opção para baixar o PDF):*`,
        link,
        ``,
        `Ficamos à disposição para esclarecer qualquer dúvida e encaminhar o orçamento completo dos serviços recomendados! ✅`
      ].join('\n');
      window.open(`https://wa.me/${foneFull}?text=${encodeURIComponent(linhas)}`, '_blank', 'noopener');
    }

    function imprimirLaudoVisita(lvId) {
      const lv = obterListaLaudosVisita().find(x => x.id === lvId);
      if (!lv) return;
      publicarLaudoVisitaOnline(lv);
      const origin = window.location.origin;
      const publicLink = obterLinkPublicoLaudoVisita(lv.id);
      const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=8&color=0b1324&bgcolor=ffffff&data=${encodeURIComponent(publicLink)}`;
      const logoSrc = `${origin}/imgamplix/logo-amplix.png`;
      const dataBR = lv.dataVisita ? lv.dataVisita.split('-').reverse().join('/') : '—';
      const horarioTxt = (lv.horaInicio || lv.horaFim)
        ? ` — ${lv.horaInicio ? 'Início às <strong>' + escHtml(lv.horaInicio) + '</strong>' : ''}${lv.horaInicio && lv.horaFim ? ' e ' : ''}${lv.horaFim ? 'término às <strong>' + escHtml(lv.horaFim) + '</strong>' : ''}`
        : '';
      const emissaoBR = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
      const admTxt = String(lv.administradora || '').trim();
      const subHeader = admTxt ? `${lv.id} • ${admTxt} (${lv.cliente})` : `${lv.id} • ${lv.cliente}`;
      const chk = lv.checklist || {};
      const med = lv.medicoes || {};

      const cardsCrit = [
        { cls: chk.eletrica ? 'ok' : 'red', pill: chk.eletrica ? 'Conforme' : 'Crítico', title: 'Circuito Elétrico', desc: chk.eletrica ? 'Ponto elétrico e proteção por disjuntor verificados em condições adequadas.' : 'Circuito elétrico sem adequação ou proteção exclusiva recomendada (ABNT NBR 5410).' },
        { cls: chk.vazamento ? 'red' : 'ok', pill: chk.vazamento ? 'Crítico' : 'Normal', title: 'Estanqueidade / Gás', desc: chk.vazamento ? 'Indício ou ponto de vazamento de fluido refrigerante identificado na vistoria.' : 'Sem indícios aparentes de vazamento nas conexões inspecionadas.' },
        { cls: chk.limpeza ? 'amber' : 'ok', pill: chk.limpeza ? 'Avançado' : 'Normal', title: 'Sujidade & Filtros', desc: chk.limpeza ? 'Filtros e componentes com excesso de impurezas, exigindo higienização técnica.' : 'Nível de limpeza e conservação dos filtros dentro do aceitável.' },
        { cls: (!chk.tubulacao || !chk.dreno) ? 'amber' : 'ok', pill: (!chk.tubulacao || !chk.dreno) ? 'Atenção' : 'Conforme', title: 'Infraestrutura', desc: (!chk.tubulacao || !chk.dreno) ? 'Tubulação, isolamento térmico ou drenagem necessitam revisão técnica.' : 'Tubulação, isolamento térmico e drenagem verificados na inspeção.' }
      ];

      const fotosNorm = (Array.isArray(lv.fotos) ? lv.fotos : []).slice(0, 4).map((f, idx) => normalizarFotoLaudoVisita(f, idx)).filter(f => f.src);
      const seloCls = (s) => {
        const u = String(s || '').toUpperCase();
        if (u.includes('CRÍT') || u.includes('CRIT')) return 'crit';
        if (u.includes('OK') || u.includes('CONF') || u.includes('NORM')) return 'ok';
        return 'warn';
      };

      const diagBlocos = String(lv.diagnostico || '').split(/\r?\n+/).map(s => s.trim()).filter(Boolean);
      const recBlocos = String(lv.recomendacao || '').split(/\r?\n+/).map(s => s.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean);
      const conclusaoTxt = String(lv.conclusao || '').trim() ||
        `Com base na inspeção presencial realizada em ${dataBR} e nas evidências técnicas registradas, recomenda-se a execução das adequações descritas na Seção ${fotosNorm.length ? '7' : '6'} para restabelecer a segurança elétrica, a eficiência térmica e a confiabilidade do equipamento. A AMPLIX Climatização permanece à disposição ${admTxt ? 'da ' + admTxt + ' e ' : ''}de ${lv.cliente} para o envio do orçamento detalhado e pronta execução dos serviços.`;

      const medItems = [
        med.tensao ? `Tensão: <strong>${escHtml(med.tensao)}</strong>` : '',
        med.corrente ? `Corrente: <strong>${escHtml(med.corrente)}</strong>` : '',
        med.pressao ? `Pressão: <strong>${escHtml(med.pressao)}</strong>` : '',
        med.retorno ? `Retorno: <strong>${escHtml(med.retorno)}°C</strong>` : '',
        med.insuflamento ? `Insufl.: <strong>${escHtml(med.insuflamento)}°C</strong>` : '',
        med.deltaT ? `Delta T: <strong>${escHtml(med.deltaT)}°C</strong>` : ''
      ].filter(Boolean);

      const totalPags = fotosNorm.length > 0 ? 3 : 2;

      const w = window.open('', '_blank', 'width=940,height=1120');
      if (!w) { alert('Libere pop-ups no navegador para abrir o PDF do Laudo de Visita.'); return; }
      w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8" />
        <title>Laudo Técnico de Visita ${escHtml(lv.id)} — AMPLIX Climatização</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Orbitron:wght@600;700;800;900&display=swap" rel="stylesheet" />
        <style>
          @page { size: A4 portrait; margin: 0; }
          * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { font-family: 'Inter', Arial, sans-serif; background: #e2e8f0; color: #0f172a; line-height: 1.5; }
          .toolbar-print { position: sticky; top: 0; z-index: 100; background: #060d1f; color: #f8fafc; padding: 12px 24px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(56,189,248,0.25); }
          .toolbar-print .left { display: flex; align-items: center; gap: 12px; font-size: 0.85rem; font-weight: 600; }
          .toolbar-print .left img { height: 28px; }
          .toolbar-print button { background: linear-gradient(135deg, #0284c7, #2563eb); color: #fff; border: none; padding: 9px 18px; border-radius: 9px; font-weight: 700; cursor: pointer; }
          .page { width: 210mm; height: 297mm; margin: 16px auto; background: #fff; overflow: hidden; box-shadow: 0 18px 50px rgba(15,23,42,0.18); page-break-after: always; break-after: page; display: flex; flex-direction: column; }
          .page:last-of-type { page-break-after: auto; break-after: auto; }
          @media print { body { background: #fff; } .toolbar-print { display: none !important; } .page { margin: 0; box-shadow: none; } }
          .inner-header { background: #060d1f; color: #fff; padding: 6mm 15mm; display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #0284c7; flex-shrink: 0; }
          .inner-header img { height: 30px; }
          .inner-header-right { text-align: right; }
          .inner-header-right .h-tag { font-family: 'Orbitron', sans-serif; font-size: 7.2pt; letter-spacing: 0.14em; color: #38bdf8; text-transform: uppercase; display: block; }
          .inner-header-right .h-sub { font-size: 8.2pt; color: #cbd5e1; font-weight: 600; }
          .inner-body { padding: 7.5mm 15mm 5.5mm; flex: 1; display: flex; flex-direction: column; gap: 5mm; }
          .inner-footer { padding: 4mm 15mm 5.5mm; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; font-size: 7.6pt; color: #64748b; flex-shrink: 0; }
          .inner-footer strong { color: #0b1324; }
          .sec-head { display: flex; align-items: center; gap: 8px; margin-bottom: 2.8mm; }
          .sec-num { width: 22px; height: 22px; border-radius: 6px; background: #0284c7; color: #fff; font-family: 'Orbitron', sans-serif; font-size: 8pt; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
          .sec-head h2 { font-family: 'Orbitron', sans-serif; font-size: 10.2pt; font-weight: 800; color: #0b1324; text-transform: uppercase; letter-spacing: 0.04em; }
          .info-table { width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; font-size: 8.8pt; }
          .info-table tr { border-bottom: 1px solid #e2e8f0; }
          .info-table th { width: 30%; text-align: left; padding: 6.5px 11px; background: #f1f5f9; color: #334155; font-weight: 700; font-size: 8.2pt; }
          .info-table td { padding: 6.5px 11px; color: #0f172a; }
          .prose { font-size: 9pt; color: #334155; text-align: justify; line-height: 1.58; }
          .crit-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3.2mm; }
          .crit-card { border-radius: 10px; padding: 3.2mm; border: 1px solid #e2e8f0; background: #f8fafc; border-top: 3.5px solid #0284c7; }
          .crit-card.red { border-top-color: #dc2626; background: #fef2f2; border-color: #fecaca; }
          .crit-card.amber { border-top-color: #d97706; background: #fffbeb; border-color: #fde68a; }
          .crit-card.ok { border-top-color: #16a34a; background: #f0fdf4; border-color: #bbf7d0; }
          .crit-pill { display: inline-block; font-size: 6.6pt; font-weight: 800; padding: 2px 7px; border-radius: 999px; text-transform: uppercase; margin-bottom: 4px; color: #fff; background: #0284c7; }
          .crit-card.red .crit-pill { background: #dc2626; }
          .crit-card.amber .crit-pill { background: #d97706; }
          .crit-card.ok .crit-pill { background: #16a34a; }
          .crit-card h4 { font-size: 8.4pt; font-weight: 800; color: #0b1324; margin-bottom: 3px; }
          .crit-card p { font-size: 7.5pt; color: #475569; line-height: 1.38; }
          .scope-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.2mm 6mm; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 3.5mm 4.5mm; }
          .scope-item { display: flex; align-items: flex-start; gap: 7px; font-size: 8.4pt; color: #1e293b; }
          .scope-chk { color: #0284c7; font-weight: 900; }
          .med-strip { display: flex; flex-wrap: wrap; gap: 8px; padding: 3mm 4mm; border-radius: 9px; background: #f0f9ff; border: 1px solid #bae6fd; font-size: 8.2pt; color: #0c4a6e; }
          .photo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; flex: 1; }
          .photo-card { border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background: #fff; display: flex; flex-direction: column; }
          .photo-img-box { position: relative; height: 67mm; background: #0b1324; overflow: hidden; }
          .photo-img-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
          .photo-badge { position: absolute; top: 8px; left: 8px; background: rgba(6,13,31,0.85); color: #fff; font-family: 'Orbitron', sans-serif; font-size: 7pt; font-weight: 700; padding: 3px 9px; border-radius: 999px; border: 1px solid rgba(56,189,248,0.45); }
          .photo-sev { position: absolute; top: 8px; right: 8px; font-size: 6.8pt; font-weight: 800; padding: 3px 8px; border-radius: 999px; text-transform: uppercase; color: #fff; }
          .photo-sev.crit { background: #dc2626; }
          .photo-sev.warn { background: #d97706; }
          .photo-sev.ok { background: #16a34a; }
          .photo-cap { padding: 3.5mm 4mm 4mm; flex: 1; }
          .photo-cap h4 { font-size: 8.8pt; font-weight: 800; color: #0b1324; margin-bottom: 3px; }
          .photo-cap p { font-size: 7.9pt; color: #475569; line-height: 1.48; text-align: justify; }
          .finding-list { display: flex; flex-direction: column; gap: 2.5mm; }
          .finding-item { padding: 2.8mm 3.8mm; border-radius: 9px; background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3.5px solid #dc2626; font-size: 8.4pt; color: #1e293b; line-height: 1.48; }
          .finding-item.amber { border-left-color: #d97706; }
          .rec-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
          .rec-card { padding: 3mm 3.8mm; border-radius: 10px; background: #f0f9ff; border: 1px solid #bae6fd; font-size: 8.2pt; color: #0f172a; line-height: 1.45; }
          .rec-card .rec-n { display: inline-block; font-family: 'Orbitron', sans-serif; font-size: 6.8pt; font-weight: 800; color: #0369a1; background: #e0f2fe; padding: 2px 7px; border-radius: 999px; margin-bottom: 4px; }
          .conclusion-box { background: linear-gradient(135deg, #060d1f 0%, #0d1f42 100%); color: #f8fafc; border-radius: 12px; padding: 4.5mm 5.5mm; border-left: 4px solid #38bdf8; }
          .conclusion-box h3 { font-family: 'Orbitron', sans-serif; font-size: 8.8pt; color: #38bdf8; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 4px; }
          .conclusion-box p { font-size: 8.4pt; color: #e2e8f0; line-height: 1.54; text-align: justify; }
          .sig-section { margin-top: auto; padding-top: 5mm; display: grid; grid-template-columns: 1fr 1fr auto; gap: 8mm; align-items: start; }
          .sig-box { text-align: center; }
          .sig-line { border-top: 1.5px solid #334155; padding-top: 6px; }
          .sig-box strong { display: block; font-size: 9pt; color: #0b1324; }
          .sig-box span { display: block; font-size: 7.6pt; color: #64748b; }
          .qr-verify-box { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 10px; border: 1px solid #cbd5e1; background: #f8fafc; }
          .qr-verify-box img { width: 58px; height: 58px; display: block; border-radius: 4px; }
          .qr-verify-txt { font-size: 6.7pt; color: #475569; line-height: 1.35; max-width: 96px; }
          .qr-verify-txt strong { display: block; font-size: 7.2pt; color: #0b1324; margin-bottom: 2px; }
        </style></head><body>
        <div class="toolbar-print">
          <div class="left"><img src="${logoSrc}" alt="AMPLIX" /><span>Laudo Técnico de Visita • ${escHtml(subHeader)}</span></div>
          <button type="button" onclick="window.print()">🖨️ Salvar em PDF / Imprimir A4</button>
        </div>

        <section class="page">
          <header class="inner-header">
            <img src="${logoSrc}" alt="AMPLIX" />
            <div class="inner-header-right"><span class="h-tag">Laudo Técnico de Visita</span><span class="h-sub">Nº ${escHtml(subHeader)}</span></div>
          </header>
          <main class="inner-body">
            <div>
              <div class="sec-head"><span class="sec-num">1</span><h2>Identificação da Vistoria e Partes Envolvidas</h2></div>
              <table class="info-table">
                <tr><th>Laudo Técnico Nº</th><td><strong>${escHtml(lv.id)}</strong></td></tr>
                ${admTxt ? `<tr><th>Administradora / Empresa</th><td><strong>${escHtml(admTxt)}</strong></td></tr>` : ''}
                <tr><th>${admTxt ? 'Inquilino / Ocupante' : 'Cliente'}</th><td><strong>${escHtml(lv.cliente)}</strong>${lv.telefone ? ' — ' + escHtml(lv.telefone) : ''}</td></tr>
                ${lv.endereco ? `<tr><th>Endereço do Local</th><td>${escHtml(lv.endereco)}</td></tr>` : ''}
                <tr><th>Data e Horário da Visita</th><td>${escHtml(dataBR)}${horarioTxt}</td></tr>
                <tr><th>Equipamento / Ambiente</th><td>${escHtml(lv.tipoEq || 'Equipamento')}${lv.marcaModelo ? ' • ' + escHtml(lv.marcaModelo) : ''}${lv.btu ? ' (' + escHtml(lv.btu) + ')' : ''}${lv.ambiente ? ' — ' + escHtml(lv.ambiente) : ''}</td></tr>
                <tr><th>Empresa Executora</th><td><strong>AMPLIX Climatização</strong></td></tr>
                <tr><th>Responsável Técnico</th><td><strong>${escHtml(lv.tecnico || 'Equipe AMPLIX')}</strong></td></tr>
              </table>
            </div>
            <div>
              <div class="sec-head"><span class="sec-num">2</span><h2>Objetivo do Laudo</h2></div>
              <p class="prose">O presente Laudo Técnico de Visita tem por objetivo registrar de forma clara, imparcial e documentada as condições reais de instalação, operação, alimentação elétrica, estanqueidade frigorígena e higienização constatadas durante a vistoria técnica realizada para <strong>${escHtml(admTxt || lv.cliente)}</strong>${admTxt ? ' (ocupante: <strong>' + escHtml(lv.cliente) + '</strong>)' : ''}. Este documento subsidia a tomada de decisão quanto às adequações corretivas e preventivas indispensáveis à segurança e ao correto funcionamento do equipamento de climatização.</p>
            </div>
            <div>
              <div class="sec-head"><span class="sec-num">3</span><h2>Resumo Executivo de Criticidade</h2></div>
              <div class="crit-grid">${cardsCrit.map(c => `<div class="crit-card ${c.cls}"><span class="crit-pill">${c.pill}</span><h4>${c.title}</h4><p>${c.desc}</p></div>`).join('')}</div>
            </div>
            ${medItems.length ? `<div class="med-strip"><strong>Medições em Campo:</strong> ${medItems.join(' • ')}</div>` : ''}
            <div>
              <div class="sec-head"><span class="sec-num">4</span><h2>Escopo da Inspeção Técnica Realizada</h2></div>
              <div class="scope-grid">
                <div class="scope-item"><span class="scope-chk">✓</span><span>Verificação do ponto de alimentação elétrica e proteção por disjuntor</span></div>
                <div class="scope-item"><span class="scope-chk">✓</span><span>Inspeção das conexões elétricas, borneira e condutores</span></div>
                <div class="scope-item"><span class="scope-chk">✓</span><span>Avaliação visual das válvulas de serviço e conexões flangeadas</span></div>
                <div class="scope-item"><span class="scope-chk">✓</span><span>Inspeção do isolamento térmico e sistema de drenagem</span></div>
                <div class="scope-item"><span class="scope-chk">✓</span><span>Análise do estado de conservação e sujidade de filtros e componentes</span></div>
                <div class="scope-item"><span class="scope-chk">✓</span><span>Levantamento fotográfico e parecer técnico das não conformidades</span></div>
              </div>
            </div>
          </main>
          <footer class="inner-footer"><span><strong>AMPLIX Climatização</strong></span><span>Laudo Técnico de Visita nº ${escHtml(lv.id)} • <strong>Página 1 de ${totalPags}</strong></span></footer>
        </section>

        ${fotosNorm.length ? `
        <section class="page">
          <header class="inner-header">
            <img src="${logoSrc}" alt="AMPLIX" />
            <div class="inner-header-right"><span class="h-tag">Registro Fotográfico Técnico • Evidências de Campo</span><span class="h-sub">Nº ${escHtml(lv.id)} • Visita realizada em ${escHtml(dataBR)}</span></div>
          </header>
          <main class="inner-body">
            <div>
              <div class="sec-head"><span class="sec-num">5</span><h2>Registro Fotográfico Comentado</h2></div>
              <p class="prose">As imagens a seguir foram registradas in loco durante a vistoria técnica de ${escHtml(dataBR)}, comprovando as condições e não conformidades identificadas no equipamento.</p>
            </div>
            <div class="photo-grid">
              ${fotosNorm.map((f, i) => `
                <article class="photo-card">
                  <div class="photo-img-box"><img src="${f.src}" alt="Figura ${i + 1}" /><span class="photo-badge">FIGURA 0${i + 1}</span><span class="photo-sev ${seloCls(f.selo)}">${escHtml(f.selo)}</span></div>
                  <div class="photo-cap"><h4>${escHtml(f.titulo)}</h4><p>${escHtml(f.legenda || 'Evidência fotográfica registrada durante a vistoria técnica.')}</p></div>
                </article>`).join('')}
            </div>
          </main>
          <footer class="inner-footer"><span><strong>AMPLIX Climatização</strong></span><span>Laudo Técnico de Visita nº ${escHtml(lv.id)} • <strong>Página 2 de ${totalPags}</strong></span></footer>
        </section>` : ''}

        <section class="page">
          <header class="inner-header">
            <img src="${logoSrc}" alt="AMPLIX" />
            <div class="inner-header-right"><span class="h-tag">Parecer Técnico, Recomendações &amp; Conclusão</span><span class="h-sub">Nº ${escHtml(subHeader)}</span></div>
          </header>
          <main class="inner-body">
            <div>
              <div class="sec-head"><span class="sec-num">${fotosNorm.length ? '6' : '5'}</span><h2>Constatações Técnicas Detalhadas</h2></div>
              <div class="finding-list">${(diagBlocos.length ? diagBlocos : [lv.diagnostico || 'Vistoria técnica realizada.']).map((b, i) => `<div class="finding-item ${i >= 2 ? 'amber' : ''}">${escHtml(b)}</div>`).join('')}</div>
            </div>
            <div>
              <div class="sec-head"><span class="sec-num">${fotosNorm.length ? '7' : '6'}</span><h2>Recomendações Técnicas (Base para Orçamento)</h2></div>
              <div class="rec-grid">${(recBlocos.length ? recBlocos.slice(0, 6) : ['Elaborar proposta comercial detalhada para correção das não conformidades constatadas.']).map((r, i) => `<div class="rec-card"><span class="rec-n">AÇÃO 0${i + 1}</span><div>${escHtml(r)}</div></div>`).join('')}</div>
              ${lv.obs ? `<p class="prose" style="margin-top:3mm;"><strong>Observações Adicionais:</strong> ${escHtml(lv.obs)}</p>` : ''}
            </div>
            <div class="conclusion-box">
              <h3>${fotosNorm.length ? '8' : '7'}. Conclusão Técnica</h3>
              <p>${escHtml(conclusaoTxt)}</p>
            </div>
            <div class="sig-section">
              <div class="sig-box"><div class="sig-line"><strong>${escHtml(lv.tecnico || 'Equipe AMPLIX')}</strong><span>Responsável Técnico — AMPLIX Climatização</span></div></div>
              <div class="sig-box"><div class="sig-line"><strong>${escHtml(admTxt ? admTxt + ' / ' + lv.cliente : lv.cliente)}</strong><span>Ciência do Cliente / Responsável no Local</span><span>Documento emitido em ${escHtml(emissaoBR)}</span></div></div>
              <div class="qr-verify-box"><img src="${qrSrc}" alt="QR Code Laudo Digital" /><div class="qr-verify-txt"><strong>Laudo Digital</strong>Escaneie para abrir a versão online oficial e salvar o PDF.</div></div>
            </div>
          </main>
          <footer class="inner-footer"><span><strong>AMPLIX Climatização</strong></span><span>Laudo Técnico de Visita nº ${escHtml(lv.id)} • <strong>Página ${totalPags} de ${totalPags}</strong></span></footer>
        </section>
      </body></html>`);
      w.document.close();
    }

    function excluirLaudoVisita(lvId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      if (!confirm(`Deseja realmente excluir o Laudo de Visita ${lvId}?`)) return;
      const nova = obterListaLaudosVisita().filter(x => x.id !== lvId);
      salvarListaLaudosVisita(nova);
      renderizarModuloLaudoVisita();
    }

    /* ============================================================
       MÓDULO CRM AMPLIX — GESTÃO COMERCIAL, CLIENTES & PUBLICIDADE
    ============================================================ */

    let filtroFunilCRMAtual = 'todos';
    let filtroPubCRMAtual = 'todos';
    let novoCicloPubSelecionado = 30;

    function obterHojeISO() {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function somarDiasISO(dataISO, dias) {
      const base = dataISO ? new Date(dataISO + 'T12:00:00') : new Date();
      base.setDate(base.getDate() + Number(dias || 0));
      const y = base.getFullYear();
      const m = String(base.getMonth() + 1).padStart(2, '0');
      const day = String(base.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function formatarDataBR(dataISO) {
      if (!dataISO) return '—';
      const partes = dataISO.split('-');
      if (partes.length !== 3) return dataISO;
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    function calcularDiffDiasHoje(dataISO) {
      if (!dataISO) return null;
      const hoje = new Date(obterHojeISO() + 'T12:00:00');
      const alvo = new Date(dataISO + 'T12:00:00');
      return Math.round((alvo - hoje) / (1000 * 60 * 60 * 24));
    }

    function inicializarBancoCRM() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      const hoje = obterHojeISO();
      if (!localStorage.getItem('klimatek_crm_db')) {
        const dadosIniciaisCRM = [
          {
            id: 'CRM-LEAD-201',
            nome: 'Beatriz Vasconcelos',
            tipoPessoa: 'PF',
            telefone: '(11) 98711-2233',
            email: 'beatriz.vasc@gmail.com',
            endereco: 'Rua Oscar Freire, 920, Apto 110 - Jardins, São Paulo - SP',
            statusFunil: 'lead',
            aparelhos: '3x Multi-Split Inverter 9.000 BTU',
            valorPotencial: 'R$ 5.400,00',
            origem: 'Formulário do Site',
            dataCadastro: hoje,
            obs: 'Lead interessado em climatizar 3 quartos. Solicitou visita técnica para avaliação da tubulação de cobre.',
            osHistorico: [],
            pubCiclo: 30,
            pubProximaData: hoje,
            pubUltimaData: '',
            pubHistorico: []
          },
          {
            id: 'CRM-ORC-202',
            nome: 'Condomínio Edifício Mirante',
            tipoPessoa: 'PJ',
            telefone: '(11) 97123-8899',
            email: 'sindico@edificiomirante.com.br',
            endereco: 'Av. Angélica, 1200 - Higienópolis, São Paulo - SP',
            statusFunil: 'orcamento',
            aparelhos: 'Plano PMOC para 14 aparelhos Splits e Cassetes',
            valorPotencial: 'R$ 2.200,00/mês',
            origem: 'Indicação Comercial',
            dataCadastro: hoje,
            obs: 'Proposta comercial de PMOC enviada ao síndico. Aguardando votação em assembleia.',
            osHistorico: [],
            pubCiclo: 60,
            pubProximaData: somarDiasISO(hoje, 3),
            pubUltimaData: '',
            pubHistorico: []
          },
          {
            id: 'CRM-CTR-203',
            nome: 'Panificadora Bella Paulista',
            tipoPessoa: 'PJ',
            telefone: '(11) 96544-3322',
            email: 'gerencia@bellapaulista.com.br',
            endereco: 'Rua Haddock Lobo, 354 - Cerqueira César, São Paulo - SP',
            statusFunil: 'contrato',
            aparelhos: '4x Cassete 36.000 BTU + Cortina de Ar',
            valorPotencial: 'R$ 1.650,00/mês',
            origem: 'Contrato Recorrente',
            dataCadastro: hoje,
            obs: 'Contrato PMOC ativo com manutenções preventivas quinzenais nas câmaras frias e salão.',
            osHistorico: [],
            pubCiclo: 90,
            pubProximaData: somarDiasISO(hoje, 14),
            pubUltimaData: '',
            pubHistorico: []
          }
        ];

        // Sincroniza também os clientes que já estão cadastrados nas Ordens de Serviço
        try {
          const todasOS = (typeof obterListaOS === 'function') ? obterListaOS() : [];
          todasOS.forEach((os, idx) => {
            if (!os.cliente) return;
            const jaExiste = dadosIniciaisCRM.find(c => c.nome.toLowerCase() === os.cliente.toLowerCase());
            if (!jaExiste) {
              const isPJ = (os.cpf && os.cpf.includes('/')) || os.cliente.toLowerCase().includes('ltda') || os.cliente.toLowerCase().includes('tech') || os.cliente.toLowerCase().includes('advocacia');
              const cicloPadrao = idx === 0 ? 30 : idx === 1 ? 60 : 90;
              const diasAte = idx === 0 ? 0 : idx === 1 ? 5 : 22;
              dadosIniciaisCRM.push({
                id: 'CRM-OS-' + os.id.replace(/\D/g, ''),
                nome: os.cliente,
                tipoPessoa: isPJ ? 'PJ' : 'PF',
                telefone: os.telefone || '',
                email: (os.email && os.email !== '—') ? os.email : '',
                endereco: os.endereco || '',
                statusFunil: 'ativo',
                aparelhos: `${os.marca || ''} ${os.modelo || ''} ${os.btu || ''} (${os.tipoEq || 'Split'})`.trim(),
                valorPotencial: os.status === 'finalizado' ? 'Concluído' : 'Em Execução',
                origem: 'O.S. #' + os.id,
                dataCadastro: os.dataAgendada || hoje,
                obs: `Cliente com O.S. cadastrada (${os.tipoServ || 'Serviço Klimatek'}). ${os.desc || ''}`,
                osHistorico: [os.id],
                pubCiclo: cicloPadrao,
                pubProximaData: somarDiasISO(hoje, diasAte),
                pubUltimaData: '',
                pubHistorico: []
              });
            }
          });
        } catch (e) {
          console.warn('Erro ao sincronizar OSs para seed CRM:', e);
        }

        localStorage.setItem('klimatek_crm_db', JSON.stringify(dadosIniciaisCRM));
      } else {
        // Migração automática para contatos antigos sem etiqueta de publicidade
        try {
          const atual = JSON.parse(localStorage.getItem('klimatek_crm_db') || '[]');
          let alterado = false;
          atual.forEach((c, i) => {
            if (typeof c.pubCiclo === 'undefined') {
              alterado = true;
              if (i === 0) { c.pubCiclo = 30; c.pubProximaData = hoje; }
              else if (i === 1) { c.pubCiclo = 60; c.pubProximaData = somarDiasISO(hoje, 3); }
              else if (i === 2) { c.pubCiclo = 90; c.pubProximaData = somarDiasISO(hoje, 14); }
              else { c.pubCiclo = 90; c.pubProximaData = somarDiasISO(hoje, 20 + (i * 5)); }
              c.pubUltimaData = c.pubUltimaData || '';
              c.pubHistorico = c.pubHistorico || [];
            }
          });
          if (alterado) {
            localStorage.setItem('klimatek_crm_db', JSON.stringify(atual));
          }
        } catch (errMig) {}
      }
    }

    function obterListaCRM() {
      inicializarBancoCRM();
      try {
        return JSON.parse(localStorage.getItem('klimatek_crm_db') || '[]');
      } catch (e) {
        return [];
      }
    }

    function salvarListaCRM(lista) {
      localStorage.setItem('klimatek_crm_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_crm_db', lista);
    }

    function atualizarBadgeCRM() {
      const badge = document.getElementById('badge-crm-total');
      if (!badge) return;
      const lista = obterListaCRM();
      badge.textContent = lista.length;
    }

    // Sincronização automática O.S. -> CRM (já cria etiqueta de 90 dias para retorno!)
    function sincronizarClienteOSnoCRM(novaOS) {
      if (!novaOS || !novaOS.cliente) return;
      const lista = obterListaCRM();
      const hoje = obterHojeISO();
      const telLimpo = (novaOS.telefone || '').replace(/\D/g, '');
      const nomeNorm = novaOS.cliente.trim().toLowerCase();

      let cliente = lista.find(c => {
        const cTel = (c.telefone || '').replace(/\D/g, '');
        const cNome = (c.nome || '').trim().toLowerCase();
        return (telLimpo && cTel && telLimpo === cTel) || (cNome === nomeNorm);
      });

      const aparelhoDesc = `${novaOS.marca || ''} ${novaOS.btu || ''} (${novaOS.tipoEq || 'Split'})`.trim();

      if (cliente) {
        if (!cliente.osHistorico) cliente.osHistorico = [];
        if (!cliente.osHistorico.includes(novaOS.id)) {
          cliente.osHistorico.push(novaOS.id);
        }
        if (cliente.statusFunil === 'lead' || cliente.statusFunil === 'orcamento') {
          cliente.statusFunil = 'ativo';
        }
        if (!cliente.endereco && novaOS.endereco) cliente.endereco = novaOS.endereco;
        if (!cliente.email && novaOS.email && novaOS.email !== '—') cliente.email = novaOS.email;
        if (aparelhoDesc) cliente.aparelhos = aparelhoDesc;
        if (!cliente.pubCiclo) {
          cliente.pubCiclo = 90;
          cliente.pubProximaData = somarDiasISO(hoje, 90);
        }
        cliente.obs = (cliente.obs ? cliente.obs + '\n' : '') + `[O.S. #${novaOS.id}] ${novaOS.tipoServ}: ${novaOS.desc || ''}`;
      } else {
        const isPJ = (novaOS.cpf && novaOS.cpf.includes('/')) || novaOS.cliente.toLowerCase().includes('ltda') || novaOS.cliente.toLowerCase().includes('tech') || novaOS.cliente.toLowerCase().includes('consult');
        cliente = {
          id: 'CRM-' + Date.now(),
          nome: novaOS.cliente.trim(),
          tipoPessoa: isPJ ? 'PJ' : 'PF',
          telefone: novaOS.telefone || '',
          email: (novaOS.email && novaOS.email !== '—') ? novaOS.email : '',
          endereco: novaOS.endereco || '',
          statusFunil: 'ativo',
          aparelhos: aparelhoDesc,
          valorPotencial: 'Em Execução',
          origem: 'O.S. #' + novaOS.id,
          dataCadastro: novaOS.dataAgendada || hoje,
          obs: `Cadastrado automaticamente via O.S. #${novaOS.id} (${novaOS.tipoServ}). ${novaOS.desc || ''}`,
          osHistorico: [novaOS.id],
          pubCiclo: 90,
          pubProximaData: somarDiasISO(hoje, 90),
          pubUltimaData: '',
          pubHistorico: []
        };
        lista.unshift(cliente);
      }

      salvarListaCRM(lista);
      atualizarBadgeCRM();
    }

    function filtrarFunilCRM(status, btnElement) {
      filtroFunilCRMAtual = status;
      document.querySelectorAll('.crm-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnElement) btnElement.classList.add('active');
      renderizarCRM();
    }

    function filtrarPublicidadeCRM(periodo, btnElement) {
      filtroPubCRMAtual = periodo;
      document.querySelectorAll('.crm-pub-btn').forEach(b => b.classList.remove('active'));
      if (btnElement) btnElement.classList.add('active');
      renderizarCRM();
    }

    function obterStatusPublicidadeInfo(c) {
      if (!c.pubCiclo || Number(c.pubCiclo) === 0 || !c.pubProximaData) {
        return {
          classe: 'pub-none',
          texto: '🏷️ Sem etiqueta de publicidade',
          diff: null,
          urgente: false
        };
      }
      const diff = calcularDiffDiasHoje(c.pubProximaData);
      const cicloLabel = `${c.pubCiclo}d`;
      const dataFmt = formatarDataBR(c.pubProximaData);

      if (diff < 0) {
        const atraso = Math.abs(diff);
        return {
          classe: 'pub-urgente',
          texto: `🔥 Atrasada há ${atraso}d • ${dataFmt} (${cicloLabel})`,
          diff,
          urgente: true
        };
      }
      if (diff === 0) {
        return {
          classe: 'pub-urgente',
          texto: `🔥 Enviar Publicidade HOJE (${cicloLabel})`,
          diff,
          urgente: true
        };
      }
      if (diff <= 7) {
        return {
          classe: 'pub-semana',
          texto: `📅 Publicidade em ${diff} ${diff === 1 ? 'dia' : 'dias'} • ${dataFmt} (${cicloLabel})`,
          diff,
          urgente: false
        };
      }
      if (diff <= 30) {
        return {
          classe: 'pub-mes',
          texto: `🗓️ Publicidade em ${diff} dias • ${dataFmt} (${cicloLabel})`,
          diff,
          urgente: false
        };
      }
      return {
        classe: 'pub-futuro',
        texto: `📣 Agendada p/ ${dataFmt} (${cicloLabel})`,
        diff,
        urgente: false
      };
    }

    function renderizarCRM() {
      const lista = obterListaCRM();
      const container = document.getElementById('crm-cards-container');
      if (!container) return;

      // Atualizar contadores do funil
      const cTotal      = lista.length;
      const cLead       = lista.filter(c => c.statusFunil === 'lead').length;
      const cOrcamento  = lista.filter(c => c.statusFunil === 'orcamento').length;
      const cAtivo      = lista.filter(c => c.statusFunil === 'ativo').length;
      const cContrato   = lista.filter(c => c.statusFunil === 'contrato').length;

      // Atualizar contadores do Radar de Publicidade (Hoje / Semana / Mês / Sem etiqueta)
      const cPubHoje = lista.filter(c => {
        if (!c.pubCiclo || !c.pubProximaData) return false;
        return calcularDiffDiasHoje(c.pubProximaData) <= 0;
      }).length;
      const cPubSemana = lista.filter(c => {
        if (!c.pubCiclo || !c.pubProximaData) return false;
        return calcularDiffDiasHoje(c.pubProximaData) <= 7;
      }).length;
      const cPubMes = lista.filter(c => {
        if (!c.pubCiclo || !c.pubProximaData) return false;
        return calcularDiffDiasHoje(c.pubProximaData) <= 30;
      }).length;
      const cPubSem = lista.filter(c => !c.pubCiclo || Number(c.pubCiclo) === 0 || !c.pubProximaData).length;

      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      setTxt('crm-stat-total', cTotal);
      setTxt('crm-stat-leads', cLead);
      setTxt('crm-stat-orcamentos', cOrcamento);
      setTxt('crm-stat-ativos', cAtivo);
      setTxt('count-crm-todos', cTotal);
      setTxt('count-crm-lead', cLead);
      setTxt('count-crm-orcamento', cOrcamento);
      setTxt('count-crm-ativo', cAtivo);
      setTxt('count-crm-contrato', cContrato);

      setTxt('count-pub-todos', cTotal);
      setTxt('count-pub-hoje', cPubHoje);
      setTxt('count-pub-semana', cPubSemana);
      setTxt('count-pub-mes', cPubMes);
      setTxt('count-pub-sem', cPubSem);

      atualizarBadgeCRM();

      // Aplicar filtros de busca, funil e radar de publicidade
      const buscaInput = document.getElementById('crm-busca');
      const termo = buscaInput ? buscaInput.value.toLowerCase().trim() : '';

      let listaExibicao = [...lista];
      if (filtroFunilCRMAtual !== 'todos') {
        listaExibicao = listaExibicao.filter(c => c.statusFunil === filtroFunilCRMAtual);
      }

      if (filtroPubCRMAtual === 'hoje') {
        listaExibicao = listaExibicao.filter(c => c.pubCiclo && c.pubProximaData && calcularDiffDiasHoje(c.pubProximaData) <= 0);
      } else if (filtroPubCRMAtual === 'semana') {
        listaExibicao = listaExibicao.filter(c => c.pubCiclo && c.pubProximaData && calcularDiffDiasHoje(c.pubProximaData) <= 7);
      } else if (filtroPubCRMAtual === 'mes') {
        listaExibicao = listaExibicao.filter(c => c.pubCiclo && c.pubProximaData && calcularDiffDiasHoje(c.pubProximaData) <= 30);
      } else if (filtroPubCRMAtual === 'sem') {
        listaExibicao = listaExibicao.filter(c => !c.pubCiclo || Number(c.pubCiclo) === 0 || !c.pubProximaData);
      }

      if (termo) {
        listaExibicao = listaExibicao.filter(c => {
          return (c.id && c.id.toLowerCase().includes(termo)) ||
                 (c.nome && c.nome.toLowerCase().includes(termo)) ||
                 (c.telefone && c.telefone.toLowerCase().includes(termo)) ||
                 (c.email && c.email.toLowerCase().includes(termo)) ||
                 (c.endereco && c.endereco.toLowerCase().includes(termo)) ||
                 (c.aparelhos && c.aparelhos.toLowerCase().includes(termo)) ||
                 (c.obs && c.obs.toLowerCase().includes(termo));
        });
      }

      // Quando filtrando por período de publicidade, ordenar pelos mais urgentes primeiro
      if (filtroPubCRMAtual === 'hoje' || filtroPubCRMAtual === 'semana' || filtroPubCRMAtual === 'mes') {
        listaExibicao.sort((a, b) => (calcularDiffDiasHoje(a.pubProximaData) ?? 9999) - (calcularDiffDiasHoje(b.pubProximaData) ?? 9999));
      }

      // ===== Organização: ordenação, índice A–Z e visão em lista =====
      const ordem = document.getElementById('crm-ordenacao')?.value || 'nome-asc';
      const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const letraDe = c => { const l = norm(c.nome).charAt(0).toUpperCase(); return /[A-Z]/.test(l) ? l : '#'; };
      const qtdOS = c => contarOSDoCliente(c);

      // Monta barra A–Z com base na lista já filtrada (antes do filtro de letra)
      const letrasDisponiveis = new Set(listaExibicao.map(letraDe));
      const azBar = document.getElementById('crm-az-bar');
      if (azBar) {
        const letras = ['TODOS', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'];
        azBar.innerHTML = letras.map(l => {
          const ativo = (l === 'TODOS' && filtroLetraCRM === 'todos') || l === filtroLetraCRM;
          const desab = l !== 'TODOS' && !letrasDisponiveis.has(l);
          return `<button class="crm-az-btn ${ativo ? 'active' : ''}" ${desab ? 'disabled' : ''} onclick="filtrarLetraCRM('${l === 'TODOS' ? 'todos' : l}')">${l === 'TODOS' ? 'Todos' : l}</button>`;
        }).join('');
      }
      if (filtroLetraCRM !== 'todos') {
        listaExibicao = listaExibicao.filter(c => letraDe(c) === filtroLetraCRM);
      }

      if (!(filtroPubCRMAtual === 'hoje' || filtroPubCRMAtual === 'semana' || filtroPubCRMAtual === 'mes')) {
        listaExibicao.sort((a, b) => {
          if (ordem === 'nome-desc') return norm(b.nome).localeCompare(norm(a.nome));
          if (ordem === 'recentes') return String(b.dataCadastro || '').localeCompare(String(a.dataCadastro || ''));
          if (ordem === 'mais-os') return qtdOS(b) - qtdOS(a);
          if (ordem === 'publicidade') return (calcularDiffDiasHoje(a.pubProximaData) ?? 99999) - (calcularDiffDiasHoje(b.pubProximaData) ?? 99999);
          return norm(a.nome).localeCompare(norm(b.nome));
        });
      }

      const countInfo = document.getElementById('crm-count-info');
      if (countInfo) countInfo.innerHTML = `Mostrando <strong>${listaExibicao.length}</strong> de <strong>${lista.length}</strong> clientes cadastrados${filtroLetraCRM !== 'todos' ? ` • Letra <strong>${filtroLetraCRM}</strong>` : ''}`;

      document.getElementById('crm-view-lista')?.classList.toggle('active', visaoCRMAtual === 'lista');
      document.getElementById('crm-view-cards')?.classList.toggle('active', visaoCRMAtual === 'cards');

      if (listaExibicao.length > 0 && visaoCRMAtual === 'lista') {
        let letraAtual = '';
        const agruparPorLetra = ordem === 'nome-asc' || ordem === 'nome-desc';
        const linhas = listaExibicao.map(c => {
          const tel = (c.telefone || '').replace(/\D/g, '');
          const pubInfo = obterStatusPublicidadeInfo(c);
          const funil = { lead: ['badge-lead', 'Lead'], orcamento: ['badge-orcamento', 'Orçamento'], ativo: ['badge-ativo', 'Ativo'], contrato: ['badge-contrato', 'PMOC'] }[c.statusFunil] || ['badge-lead', 'Lead'];
          const ini = (c.nome || '?').split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase();
          const ult = ultimoAtendimentoCliente(c);
          let sep = '';
          const l = letraDe(c);
          if (agruparPorLetra && l !== letraAtual) { letraAtual = l; sep = `<tr class="letra-sep"><td colspan="7">${l}</td></tr>`; }
          return `${sep}
            <tr onclick="abrirFichaCliente('${c.id}')">
              <td>
                <div style="display:flex;align-items:center;gap:10px;">
                  <div class="crm-avatar ${c.tipoPessoa === 'PJ' ? 'pj' : ''}">${ini}</div>
                  <div>
                    <div style="font-weight:800;color:#0b1324;">${c.nome}</div>
                    <div style="font-size:0.7rem;color:#94a3b8;">${c.tipoPessoa || 'PF'}${c.cpfCnpj ? ` • ${c.tipoPessoa === 'PJ' ? 'CNPJ' : 'CPF'}: ${escHtml(c.cpfCnpj)}` : ` • ${c.id}`}</div>
                  </div>
                </div>
              </td>
              <td>${c.telefone || '—'}<div style="font-size:0.72rem;color:#94a3b8;">${c.email || ''}</div></td>
              <td style="max-width:220px;">${c.endereco || '—'}</td>
              <td><span class="crm-funil-badge ${funil[0]}">${funil[1]}</span></td>
              <td style="text-align:center;font-weight:800;color:#0284c7;">${qtdOS(c)}</td>
              <td style="min-width:195px;"><div style="font-weight:600;margin-bottom:4px;">${ult ? formatarDataBR(ult) : '—'}</div><div><span class="pub-tag-badge ${pubInfo.classe}">${pubInfo.texto}</span></div></td>
              <td onclick="event.stopPropagation()">
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  <button class="crm-action-btn primary" style="padding:5px 9px;font-size:0.72rem;" onclick="abrirFichaCliente('${c.id}')">📂 Ficha</button>
                  ${tel.length >= 10 ? `<a class="crm-wa-btn" style="margin-left:0;" href="https://wa.me/55${tel}" target="_blank">💬</a>` : ''}
                  <button class="crm-action-btn" style="padding:5px 9px;font-size:0.72rem;" onclick="abrirModalFormCRM('${c.id}')">✏️</button>
                </div>
              </td>
            </tr>`;
        }).join('');

        container.innerHTML = `
          <div class="crm-table-wrap">
            <table class="crm-table">
              <thead><tr><th>Cliente</th><th>Contato</th><th>Endereço</th><th>Funil</th><th style="text-align:center;">O.S.</th><th>Último Atend. / Publicidade</th><th>Ações</th></tr></thead>
              <tbody>${linhas}</tbody>
            </table>
          </div>`;
        return;
      }

      if (listaExibicao.length === 0) {
        container.innerHTML = `
          <div class="crm-empty-state">
            <span>📣</span>
            <div>Nenhuma atividade ou contato encontrado com os filtros atuais.</div>
            <button class="crm-action-btn primary" onclick="filtrarPublicidadeCRM('todos', document.getElementById('pub-filter-todos'))" style="margin-top:8px;">Mostrar Todos os Contatos</button>
          </div>
        `;
        return;
      }

      container.innerHTML = listaExibicao.map(c => {
        const telLimpo = (c.telefone || '').replace(/\D/g, '');
        const msgWa = encodeURIComponent(`Olá ${c.nome}! Aqui é da equipe técnica e comercial da AMPLIX Climatização. Como podemos te ajudar hoje?`);
        const linkWa = telLimpo.length >= 10 ? `https://wa.me/55${telLimpo}?text=${msgWa}` : '#';
        const linkMap = c.endereco ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.endereco)}` : '#';

        let funilClass = 'badge-lead';
        let funilLabel = '🟣 Lead / Prospect';
        if (c.statusFunil === 'orcamento') {
          funilClass = 'badge-orcamento';
          funilLabel = '🟡 Em Orçamento';
        } else if (c.statusFunil === 'ativo') {
          funilClass = 'badge-ativo';
          funilLabel = '🟢 Cliente Ativo';
        } else if (c.statusFunil === 'contrato') {
          funilClass = 'badge-contrato';
          funilLabel = '🔵 Contrato PMOC';
        }

        const pubInfo = obterStatusPublicidadeInfo(c);
        const ultimaPubTxt = c.pubUltimaData ? ` • Última enviada: ${formatarDataBR(c.pubUltimaData)}` : '';

        const chipsOS = (c.osHistorico && c.osHistorico.length > 0)
          ? `<div class="crm-info-item"><span style="font-size:0.95rem;">📋</span> <div><strong style="color:var(--cyan);">O.S. Vinculadas:</strong> <span class="crm-chips-wrap">${c.osHistorico.map(o => `<span class="os-chip">${o}</span>`).join(' ')}</span></div></div>`
          : '';

        const obsHtml = c.obs ? `<div class="crm-client-obs">📝 <strong>Histórico Comercial:</strong> ${c.obs}</div>` : '';

        return `
          <div class="crm-client-card funil-${c.statusFunil}">
            <div class="crm-client-header">
              <div class="crm-client-name" style="flex-wrap:wrap;">
                ${c.nome}
                <span class="badge-tipo">${c.tipoPessoa || 'PF'}</span>
                <span class="crm-funil-badge ${funilClass}">${funilLabel}</span>
                <span class="pub-tag-badge ${pubInfo.classe}">${pubInfo.texto}</span>
              </div>
              <div class="crm-action-group" style="flex-wrap:wrap;">
                <button class="crm-action-btn" style="background:#f8fafc;border-color:#94a3b8;color:#0b1324;" title="Abrir Ficha Completa (O.S., Laudos, Orçamentos e Pagamentos)" onclick="abrirFichaCliente('${c.id}')">
                  📂 Ficha
                </button>
                <button class="crm-action-btn pub-btn ${pubInfo.urgente ? 'pulse-urgente' : ''}" title="Enviar publicidade no WhatsApp e reetiquetar (30/60/90d)" onclick="abrirModalPublicidadeCRM('${c.id}')">
                  📣 Publicidade
                </button>
                <button class="crm-action-btn" style="background:linear-gradient(135deg,#0284c7,#2563eb);border-color:transparent;color:#ffffff;font-weight:800;" title="Abrir diretamente o Portal do Cliente (acesso Gerência)" onclick="abrirPortalDoCliente('${c.id}')">
                  🛡️ Abrir Portal
                </button>
                <button class="crm-action-btn" style="background:#eef2ff;border-color:#a5b4fc;color:#4338ca;" title="Ver QR Code exclusivo e Portal de Laudos deste cliente" onclick="abrirModalQRCliente('${c.id}')">
                  📱 QR do Cliente
                </button>
                <button class="crm-action-btn" style="background:#f0f9ff;border-color:#7dd3fc;color:#0369a1;" title="Gerar Orçamento em PDF para este cliente" onclick="criarOrcamentoParaClienteCRM('${c.id}')">
                  📝 Orçamento
                </button>
                <button class="crm-action-btn primary" title="Criar Ordem de Serviço com os dados deste cliente" onclick="criarOSParaClienteCRM('${c.id}')">
                  ➕ Criar O.S.
                </button>
                <button class="crm-action-btn" title="Editar dados cadastrais e etiqueta" onclick="abrirModalFormCRM('${c.id}')">
                  ✏️ Editar
                </button>
                <button class="crm-action-btn danger" title="Remover contato do CRM" onclick="excluirClienteCRM('${c.id}')">
                  🗑️
                </button>
              </div>
            </div>

            <div class="crm-client-body">
              <div class="crm-info-col">
                <div class="crm-info-item">
                  <span>📞</span>
                  <div>
                    <strong>WhatsApp / Tel:</strong> ${c.telefone || 'Não informado'}
                    ${telLimpo.length >= 10 ? `<a href="${linkWa}" target="_blank" class="crm-wa-btn">💬 Conversar</a>` : ''}
                  </div>
                </div>
                <div class="crm-info-item">
                  <span>✉️</span>
                  <div><strong>E-mail:</strong> ${c.email ? `<a href="mailto:${c.email}">${c.email}</a>` : 'Não informado'}</div>
                </div>
                <div class="crm-info-item">
                  <span>📍</span>
                  <div><strong>Endereço:</strong> ${c.endereco ? `<a href="${linkMap}" target="_blank" title="Abrir no Google Maps">${c.endereco}</a>` : 'Não informado'}</div>
                </div>
              </div>

              <div class="crm-info-col">
                <div class="crm-info-item">
                  <span>❄️</span>
                  <div><strong>Equipamento / Interesse:</strong> ${c.aparelhos || 'Não especificado'}</div>
                </div>
                <div class="crm-info-item">
                  <span>💰</span>
                  <div><strong>Valor Estimado / Status:</strong> <span style="color:#15803d;font-weight:700;">${c.valorPotencial || 'A negociar'}</span></div>
                </div>
                <div class="crm-info-item">
                  <span>🏷️</span>
                  <div><strong>Origem:</strong> <span style="color:var(--cyan);font-weight:600;">${c.origem || 'CRM'}</span> • Cadastro: ${formatarDataBR(c.dataCadastro)}${ultimaPubTxt}</div>
                </div>
                ${chipsOS}
              </div>

              ${obsHtml}
            </div>
          </div>
        `;
      }).join('');
    }

    /* ================= ORGANIZAÇÃO DE CLIENTES: LISTA, A–Z & FICHA COMPLETA ================= */
    let visaoCRMAtual = localStorage.getItem('klimatek_crm_visao') || 'lista';
    let filtroLetraCRM = 'todos';

    function trocarVisaoCRM(v) {
      visaoCRMAtual = v;
      localStorage.setItem('klimatek_crm_visao', v);
      renderizarCRM();
    }

    function filtrarLetraCRM(l) {
      filtroLetraCRM = l;
      renderizarCRM();
    }

    function osDoCliente(c) {
      const nome = (c.nome || '').trim().toLowerCase();
      const tel = (c.telefone || '').replace(/\D/g, '');
      const hist = (c.osHistorico || []).map(s => String(s).toUpperCase());
      return obterListaOS().filter(o =>
        hist.includes(String(o.id).toUpperCase()) ||
        (tel.length >= 8 && (o.telefone || '').replace(/\D/g, '') === tel) ||
        (nome && (o.cliente || '').trim().toLowerCase() === nome)
      );
    }

    function contarOSDoCliente(c) {
      return osDoCliente(c).length;
    }

    function ultimoAtendimentoCliente(c) {
      const datas = osDoCliente(c).map(o => o.dataAgendada).filter(Boolean).sort();
      return datas.length ? datas[datas.length - 1] : '';
    }

    function abrirFichaCliente(clienteId) {
      const c = obterListaCRM().find(x => x.id === clienteId);
      if (!c) return;
      const nome = (c.nome || '').trim().toLowerCase();
      const tel = (c.telefone || '').replace(/\D/g, '');
      const mesmo = (n, t) => (nome && (n || '').trim().toLowerCase() === nome) || (tel.length >= 8 && (t || '').replace(/\D/g, '') === tel);

      const oss = osDoCliente(c).sort((a, b) => String(b.dataAgendada || '').localeCompare(String(a.dataAgendada || '')));
      const laudos = (typeof obterLaudosDoCliente === 'function') ? obterLaudosDoCliente(c).filter(l => l.status === 'finalizado' || l._estado === 'ativa' || l._estado === 'expirada') : [];
      const orcs = obterListaOrcamentos().filter(o => mesmo(o.cliente, o.telefone));
      const fins = obterListaFinanceiro().filter(f => f.tipo === 'receita' && mesmo(f.cliente, ''));
      const totalPago = fins.filter(f => f.status === 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const pubInfo = obterStatusPublicidadeInfo(c);
      const funilLbl = { lead: '🟣 Lead', orcamento: '🟡 Em Orçamento', ativo: '🟢 Cliente Ativo', contrato: '🔵 Contrato PMOC' }[c.statusFunil] || 'Lead';
      const stIcon = s => s === 'finalizado' ? '✅' : s === 'andamento' ? '🔧' : '⏳';
      const vazio = t => `<div style="font-size:0.78rem;color:#94a3b8;padding:6px 2px;">${t}</div>`;
      const isGerente = tecnicoLogado && tecnicoLogado.cargo === 'gerente';

      document.getElementById('ficha-cliente-conteudo').innerHTML = `
        <div class="portal-cli-hero" style="margin-top:10px;">
          <div>
            <div class="portal-cli-name">${c.nome}</div>
            <div class="portal-cli-meta">
              <span>📞 ${c.telefone || '—'}</span>
              <span>✉️ ${c.email || '—'}</span>
              <span>📍 ${c.endereco || '—'}</span>
            </div>
            <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">
              <span class="badge-tipo">${c.tipoPessoa || 'PF'}</span>
              <span class="crm-funil-badge badge-${c.statusFunil || 'lead'}">${funilLbl}</span>
              <span class="pub-tag-badge ${pubInfo.classe}">${pubInfo.texto}</span>
            </div>
          </div>
          <div style="text-align:right;font-size:0.75rem;color:#64748b;">
            <div>Código</div><strong style="color:#0284c7;font-family:var(--font-heading);">${c.id}</strong>
            <div style="margin-top:4px;">Origem: ${c.origem || 'CRM'}</div>
            <div>Cadastro: ${formatarDataBR(c.dataCadastro)}</div>
          </div>
        </div>

        <div class="ficha-stats">
          <div class="ficha-stat"><strong>${oss.length}</strong><span>📋 O.S.</span></div>
          <div class="ficha-stat"><strong>${laudos.length}</strong><span>🛡️ Laudos</span></div>
          <div class="ficha-stat"><strong>${orcs.length}</strong><span>📝 Orçamentos</span></div>
          <div class="ficha-stat"><strong style="color:#15803d;font-size:0.95rem;">${formatarMoedaBR(totalPago)}</strong><span>💰 Total Pago</span></div>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${tel.length >= 10 ? `<a class="crm-action-btn" style="background:#dcfce7;border-color:#86efac;color:#15803d;" href="https://wa.me/55${tel}" target="_blank">💬 WhatsApp</a>` : ''}
          <button class="crm-action-btn" onclick="fecharModal('modal-ficha-cliente');abrirModalFormCRM('${c.id}')">✏️ Editar</button>
          ${isGerente ? `<button class="crm-action-btn primary" onclick="fecharModal('modal-ficha-cliente');criarOSParaClienteCRM('${c.id}')">➕ Nova O.S.</button>` : ''}
          ${isGerente ? `<button class="crm-action-btn" onclick="fecharModal('modal-ficha-cliente');criarOrcamentoParaClienteCRM('${c.id}')">📝 Orçamento</button>` : ''}
          <button class="crm-action-btn" onclick="fecharModal('modal-ficha-cliente');abrirModalQRCliente('${c.id}')">📱 QR / Portal</button>
          ${isGerente ? `<button class="crm-action-btn" style="background:#eff6ff;border-color:#93c5fd;color:#1d4ed8;font-weight:700;" onclick="enviarConvitePortalClienteCRM('${c.id}')">🔑 Convite Portal</button>` : ''}
          ${isGerente && c.email ? `<button class="crm-action-btn" style="background:#fffbeb;border-color:#fcd34d;color:#92400e;font-weight:700;" onclick="resetarSenhaPortalClienteGerente('${c.id}')">🔓 Resetar Senha</button>` : ''}
          <button class="crm-action-btn pub-btn" onclick="fecharModal('modal-ficha-cliente');abrirModalPublicidadeCRM('${c.id}')">📣 Publicidade</button>
        </div>

        <div class="ficha-sec">
          <h4>❄️ Equipamentos / Interesse</h4>
          <div style="font-size:0.82rem;color:#334155;">${c.aparelhos || 'Não informado'} • <strong style="color:#15803d;">${c.valorPotencial || ''}</strong></div>
        </div>

        <div class="ficha-sec">
          <h4>📋 Histórico de Ordens de Serviço (${oss.length})</h4>
          ${oss.length ? oss.map(o => `
            <div class="ficha-item">
              <span>${stIcon(o.status)} <strong>${o.id}</strong> • ${o.tipoServ || ''} • ${o.marca || ''} ${o.btu || ''}</span>
              <span style="color:#64748b;">📅 ${formatarDataBR(o.dataAgendada)} ${o.horaAgendada || ''} • 👷 ${o.tecnicoNome || ''}</span>
            </div>`).join('') : vazio('Nenhuma O.S. registrada para este cliente.')}
        </div>

        <div class="ficha-sec">
          <h4>🛡️ Laudos de Garantia (${laudos.length})</h4>
          ${laudos.length ? laudos.map((l, i) => `
            <div class="ficha-item">
              <span><strong>${l.numLaudo}</strong> • ${l.tipoServ || ''} • ${l.marca || ''} ${l.btu || ''}</span>
              <span style="display:flex;align-items:center;gap:6px;">
                <span style="color:${l._estado === 'expirada' ? '#dc2626' : '#15803d'};font-weight:700;">${l._estado === 'expirada' ? 'Expirada' : 'Válida'} até ${l.dataFimFmt || '—'}</span>
                <button class="crm-action-btn" style="padding:4px 8px;font-size:0.7rem;" onclick="verLaudoFicha('${c.id}', ${i})">👁️ Ver</button>
              </span>
            </div>`).join('') : vazio('Nenhum laudo emitido ainda.')}
        </div>

        <div class="ficha-sec">
          <h4>📝 Orçamentos (${orcs.length})</h4>
          ${orcs.length ? orcs.map(o => `
            <div class="ficha-item">
              <span><strong>${o.id}</strong> • ${formatarDataBR(o.dataEmissao)} • ${o.status === 'aprovado' ? '🟢 Aprovado' : o.status === 'recusado' ? '🔴 Recusado' : '🟡 Em aberto'}</span>
              <span style="display:flex;align-items:center;gap:6px;">
                <strong>${formatarMoedaBR(o.total)}</strong>
                <button class="crm-action-btn" style="padding:4px 8px;font-size:0.7rem;" onclick="imprimirOrcamentoPDF('${o.id}')">📄 PDF</button>
              </span>
            </div>`).join('') : vazio('Nenhum orçamento emitido.')}
        </div>

        <div class="ficha-sec">
          <h4>💰 Pagamentos (${fins.length})</h4>
          ${fins.length ? fins.map(f => `
            <div class="ficha-item">
              <span>${f.status === 'pago' ? '✅' : '⏳'} ${f.desc} • ${f.forma} • ${formatarDataBR(f.data)}</span>
              <span style="display:flex;align-items:center;gap:6px;">
                <strong style="color:${f.status === 'pago' ? '#15803d' : '#a16207'};">${formatarMoedaBR(f.valor)}</strong>
                <button class="crm-action-btn" style="padding:4px 8px;font-size:0.7rem;" onclick="imprimirReciboPagamentoPDF('${f.id}')">🧾</button>
              </span>
            </div>`).join('') : vazio('Nenhum pagamento registrado.')}
        </div>

        ${c.obs ? `<div class="ficha-sec"><h4>📝 Observações / Histórico Comercial</h4><div class="crm-client-obs" style="margin-top:0;">${c.obs}</div></div>` : ''}
      `;
      abrirModal('modal-ficha-cliente');
    }

    function verLaudoFicha(clienteId, idx) {
      const c = obterListaCRM().find(x => x.id === clienteId);
      if (!c) return;
      const laudos = obterLaudosDoCliente(c).filter(l => l.status === 'finalizado' || l._estado === 'ativa' || l._estado === 'expirada');
      if (laudos[idx]) {
        fecharModal('modal-ficha-cliente');
        renderizarCertificadoDigital(laudos[idx]);
      }
    }

    function atualizarDataPubFormulario() {
      const ciclo = Number(document.getElementById('crm-pub-ciclo')?.value || 0);
      const dataEl = document.getElementById('crm-pub-data');
      if (!dataEl) return;
      if (ciclo > 0) {
        dataEl.value = somarDiasISO(obterHojeISO(), ciclo);
      } else {
        dataEl.value = '';
      }
    }

    function atualizarCampoDocCRM() {
      const tipo = document.getElementById('crm-tipo-pessoa')?.value || 'PF';
      const lbl  = document.getElementById('crm-doc-label');
      const inp  = document.getElementById('crm-cpf-cnpj');
      if (!inp) return;
      if (tipo === 'PJ') {
        if (lbl) lbl.textContent = 'CNPJ (Pessoa Jurídica)';
        inp.placeholder = '00.000.000/0000-00';
        inp.maxLength = 18;
      } else {
        if (lbl) lbl.textContent = 'CPF (Pessoa Física)';
        inp.placeholder = '000.000.000-00';
        inp.maxLength = 14;
      }
      mascararDocCRM(inp);
    }

    function mascararDocCRM(inputEl) {
      if (!inputEl) return;
      const tipo = document.getElementById('crm-tipo-pessoa')?.value || 'PF';
      let d = String(inputEl.value || '').replace(/\D/g, '');
      if (tipo === 'PJ') {
        d = d.slice(0, 14);
        d = d.replace(/^(\d{2})(\d)/, '$1.$2');
        d = d.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3');
        d = d.replace(/\.(\d{3})(\d)/, '.$1/$2');
        d = d.replace(/(\d{4})(\d)/, '$1-$2');
      } else {
        d = d.slice(0, 11);
        d = d.replace(/(\d{3})(\d)/, '$1.$2');
        d = d.replace(/(\d{3})(\d)/, '$1.$2');
        d = d.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
      }
      inputEl.value = d;
    }

    async function buscarCepCRM(inputEl) {
      if (!inputEl) return;
      let d = String(inputEl.value || '').replace(/\D/g, '').slice(0, 8);
      inputEl.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
      if (d.length !== 8) return;
      try {
        const res = await fetch(`https://viacep.com.br/ws/${d}/json/`);
        if (!res.ok) return;
        const data = await res.json();
        if (data && !data.erro) {
          const elRua = document.getElementById('crm-end-rua');
          const elBairro = document.getElementById('crm-end-bairro');
          const elCidade = document.getElementById('crm-end-cidade');
          const elUf = document.getElementById('crm-end-uf');
          if (elRua && data.logradouro && !elRua.value.trim()) elRua.value = data.logradouro + ', ';
          if (elBairro && data.bairro) elBairro.value = data.bairro;
          if (elCidade && data.localidade) elCidade.value = data.localidade;
          if (elUf && data.uf) elUf.value = data.uf;
        }
      } catch (e) {}
    }

    function montarEnderecoCompletoCRM() {
      const rua = document.getElementById('crm-end-rua')?.value.trim() || '';
      const bairro = document.getElementById('crm-end-bairro')?.value.trim() || '';
      const cidade = document.getElementById('crm-end-cidade')?.value.trim() || '';
      const uf = document.getElementById('crm-end-uf')?.value.trim() || '';
      const cep = document.getElementById('crm-cep')?.value.trim() || '';
      const partes = [];
      if (rua) partes.push(rua);
      if (bairro) partes.push(bairro);
      const cidUf = cidade && uf ? `${cidade}/${uf}` : (cidade || uf);
      if (cidUf) partes.push(cidUf);
      let completo = partes.join(' — ');
      if (cep) completo += (completo ? ` (CEP ${cep})` : `CEP ${cep}`);
      return completo;
    }

    function abrirModalFormCRM(clienteId) {
      const form = document.getElementById('form-crm');
      if (!form) return;
      form.reset();

      if (clienteId) {
        const lista = obterListaCRM();
        const c = lista.find(item => item.id === clienteId);
        if (c) {
          document.getElementById('crm-id').value = c.id;
          document.getElementById('modal-crm-titulo').textContent = 'Editar Contato no CRM';
          document.getElementById('crm-nome').value = c.nome || '';
          document.getElementById('crm-tipo-pessoa').value = c.tipoPessoa || 'PF';
          const docEl = document.getElementById('crm-cpf-cnpj');
          if (docEl) docEl.value = c.cpfCnpj || c.cpf || '';
          document.getElementById('crm-telefone').value = c.telefone || '';
          document.getElementById('crm-email').value = c.email || '';
          const elCep = document.getElementById('crm-cep');
          const elRua = document.getElementById('crm-end-rua');
          const elBairro = document.getElementById('crm-end-bairro');
          const elCidade = document.getElementById('crm-end-cidade');
          const elUf = document.getElementById('crm-end-uf');
          if (elCep) elCep.value = c.cep || '';
          if (elRua) elRua.value = c.endRua || c.endereco || '';
          if (elBairro) elBairro.value = c.endBairro || '';
          if (elCidade) elCidade.value = c.endCidade || '';
          if (elUf) elUf.value = c.endUf || '';
          document.getElementById('crm-endereco').value = c.endereco || '';
          document.getElementById('crm-status-funil').value = c.statusFunil || 'lead';
          document.getElementById('crm-aparelhos').value = c.aparelhos || '';
          document.getElementById('crm-valor').value = c.valorPotencial || '';
          document.getElementById('crm-obs').value = c.obs || '';
          document.getElementById('crm-pub-ciclo').value = String(c.pubCiclo || 0);
          document.getElementById('crm-pub-data').value = c.pubProximaData || '';
        }
      } else {
        document.getElementById('crm-id').value = '';
        document.getElementById('modal-crm-titulo').textContent = 'Cadastrar Novo Lead / Cliente';
        document.getElementById('crm-tipo-pessoa').value = 'PF';
        const docEl = document.getElementById('crm-cpf-cnpj');
        if (docEl) docEl.value = '';
        const elUf = document.getElementById('crm-end-uf');
        if (elUf) elUf.value = 'SP';
        document.getElementById('crm-status-funil').value = 'lead';
        document.getElementById('crm-pub-ciclo').value = '30';
        document.getElementById('crm-pub-data').value = somarDiasISO(obterHojeISO(), 30);
      }

      atualizarCampoDocCRM();
      // Bloqueia sugestões de preenchimento automático do navegador (inclusive endereços salvos)
      const sufixoRnd = Date.now();
      form.querySelectorAll('input[type="text"], input[type="tel"], input[type="email"]').forEach((el, idx) => {
        el.setAttribute('autocomplete', 'one-time-code');
        el.setAttribute('aria-autocomplete', 'none');
        el.setAttribute('data-lpignore', 'true');
        el.setAttribute('data-form-type', 'other');
        el.setAttribute('name', `amplix_crm_${idx}_${sufixoRnd}`);
        el.setAttribute('readonly', 'readonly');
        el.onfocus = function () { this.removeAttribute('readonly'); };
      });
      form.querySelectorAll('select').forEach((el, idx) => {
        el.setAttribute('autocomplete', 'one-time-code');
        el.setAttribute('name', `amplix_crm_sel_${idx}_${sufixoRnd}`);
      });
      abrirModal('modal-form-crm');
      setTimeout(() => {
        const f = document.getElementById('crm-nome');
        if (f) {
          f.removeAttribute('readonly');
          f.focus();
        }
      }, 200);
    }

    function salvarClienteCRM(e) {
      e.preventDefault();
      const id = document.getElementById('crm-id').value.trim();
      const nome = document.getElementById('crm-nome').value.trim();
      const telefone = document.getElementById('crm-telefone').value.trim();
      const endRua = document.getElementById('crm-end-rua')?.value.trim() || '';
      const endBairro = document.getElementById('crm-end-bairro')?.value.trim() || '';
      const endCidade = document.getElementById('crm-end-cidade')?.value.trim() || '';
      const endUf = document.getElementById('crm-end-uf')?.value.trim() || '';
      const cep = document.getElementById('crm-cep')?.value.trim() || '';
      const enderecoCompleto = montarEnderecoCompletoCRM();

      if (!nome || !telefone) {
        alert('Por favor, preencha os campos obrigatórios: Nome e Telefone/WhatsApp.');
        return;
      }

      const lista = obterListaCRM();
      const hoje = obterHojeISO();
      const pubCiclo = Number(document.getElementById('crm-pub-ciclo')?.value || 0);
      let pubProximaData = document.getElementById('crm-pub-data')?.value || '';
      if (pubCiclo > 0 && !pubProximaData) {
        pubProximaData = somarDiasISO(hoje, pubCiclo);
      }
      if (pubCiclo === 0) {
        pubProximaData = '';
      }

      if (id) {
        const idx = lista.findIndex(c => c.id === id);
        if (idx !== -1) {
          lista[idx].nome = nome;
          lista[idx].tipoPessoa = document.getElementById('crm-tipo-pessoa').value;
          lista[idx].cpfCnpj = document.getElementById('crm-cpf-cnpj')?.value.trim() || '';
          lista[idx].telefone = telefone;
          lista[idx].email = document.getElementById('crm-email').value.trim();
          lista[idx].cep = cep;
          lista[idx].endRua = endRua;
          lista[idx].endBairro = endBairro;
          lista[idx].endCidade = endCidade;
          lista[idx].endUf = endUf;
          lista[idx].endereco = enderecoCompleto;
          lista[idx].statusFunil = document.getElementById('crm-status-funil').value;
          lista[idx].aparelhos = document.getElementById('crm-aparelhos').value.trim();
          lista[idx].valorPotencial = document.getElementById('crm-valor').value.trim();
          lista[idx].obs = document.getElementById('crm-obs').value.trim();
          lista[idx].pubCiclo = pubCiclo;
          lista[idx].pubProximaData = pubProximaData;
        }
      } else {
        const novoCliente = {
          id: 'CRM-' + Date.now(),
          nome: nome,
          tipoPessoa: document.getElementById('crm-tipo-pessoa').value,
          cpfCnpj: document.getElementById('crm-cpf-cnpj')?.value.trim() || '',
          telefone: telefone,
          email: document.getElementById('crm-email').value.trim(),
          cep: cep,
          endRua: endRua,
          endBairro: endBairro,
          endCidade: endCidade,
          endUf: endUf,
          endereco: enderecoCompleto,
          statusFunil: document.getElementById('crm-status-funil').value,
          aparelhos: document.getElementById('crm-aparelhos').value.trim(),
          valorPotencial: document.getElementById('crm-valor').value.trim(),
          origem: 'Cadastro Manual CRM',
          dataCadastro: hoje,
          obs: document.getElementById('crm-obs').value.trim(),
          osHistorico: [],
          pubCiclo: pubCiclo,
          pubProximaData: pubProximaData,
          pubUltimaData: '',
          pubHistorico: []
        };
        lista.unshift(novoCliente);
      }

      salvarListaCRM(lista);
      fecharModal('modal-form-crm');
      renderizarCRM();
      atualizarBadgeCRM();
    }

    /* ================= FLUXO DE PUBLICIDADE & REETIQUETAGEM ================= */
    function abrirModalPublicidadeCRM(clienteId) {
      const lista = obterListaCRM();
      const c = lista.find(item => item.id === clienteId);
      if (!c) return;

      document.getElementById('pub-cliente-id').value = c.id;
      document.getElementById('pub-cliente-nome').textContent = c.nome;
      document.getElementById('pub-cliente-tel').textContent = c.telefone || 'Sem telefone';

      const pubInfo = obterStatusPublicidadeInfo(c);
      const badgeEl = document.getElementById('pub-etiqueta-atual');
      badgeEl.className = `pub-tag-badge ${pubInfo.classe}`;
      badgeEl.textContent = pubInfo.texto;

      const totalEnviadas = (c.pubHistorico && c.pubHistorico.length) ? c.pubHistorico.length : 0;
      document.getElementById('pub-ultima-info').textContent = c.pubUltimaData
        ? `Última publicidade enviada em ${formatarDataBR(c.pubUltimaData)} • Total de campanhas enviadas: ${totalEnviadas}`
        : 'Última publicidade: Nenhuma campanha registrada ainda';

      document.getElementById('pub-wa-status').style.display = 'none';

      // Aplica primeiro template padrão
      const firstTplBtn = document.querySelector('#modal-publicidade-crm .pub-tpl-btn');
      aplicarTemplatePublicidade('higienizacao', firstTplBtn);

      // Pré-seleciona o ciclo atual do cliente (ou 30 dias se não tiver)
      const cicloSugerido = [30, 60, 90].includes(Number(c.pubCiclo)) ? Number(c.pubCiclo) : 30;
      selecionarReetiquetaPub(cicloSugerido, document.getElementById('retag-opt-' + cicloSugerido));

      abrirModal('modal-publicidade-crm');
    }

    function aplicarTemplatePublicidade(tipo, btnEl) {
      document.querySelectorAll('#modal-publicidade-crm .pub-tpl-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');

      const nome = document.getElementById('pub-cliente-nome').textContent || 'Cliente';
      let msg = '';
      if (tipo === 'higienizacao') {
        msg = `Olá ${nome}! ❄️ Aqui é da *AMPLIX Climatização*.\n\nPassando para lembrar da importância da *higienização e limpeza bactericida* do seu ar-condicionado para garantir ar puro, mais rendimento e economia de energia.\n\nEstamos com condições especiais nesta semana! Gostaria de agendar um horário?`;
      } else if (tipo === 'preventiva') {
        msg = `Olá ${nome}! 🔧 Aqui é da *AMPLIX Climatização*.\n\nEstamos com campanha especial de *Manutenção Preventiva e Revisão Técnica* para evitar falhas e reduzir o consumo elétrico dos seus equipamentos.\n\nPosso enviar um orçamento sem compromisso?`;
      } else {
        msg = `Olá ${nome}! 😊 Tudo bem? Aqui é da equipe *AMPLIX Climatização*.\n\nEstamos com condições promocionais para instalações, revisões e planos PMOC neste mês. Se precisar de qualquer atendimento ou orçamento, é só responder por aqui!`;
      }
      document.getElementById('pub-msg-texto').value = msg;
    }

    function selecionarReetiquetaPub(dias, btnEl) {
      novoCicloPubSelecionado = Number(dias || 0);
      document.querySelectorAll('#modal-publicidade-crm .retag-opt').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');

      const previewEl = document.getElementById('pub-proxima-preview');
      if (novoCicloPubSelecionado > 0) {
        const proxData = somarDiasISO(obterHojeISO(), novoCicloPubSelecionado);
        previewEl.innerHTML = `📅 Nova etiqueta: <strong>Publicidade em ${novoCicloPubSelecionado} dias</strong> • Próximo envio previsto para <strong>${formatarDataBR(proxData)}</strong>`;
      } else {
        previewEl.innerHTML = `🚫 A etiqueta de publicidade será <strong>removida</strong> deste contato.`;
      }
    }

    function abrirWhatsAppPublicidade() {
      const id = document.getElementById('pub-cliente-id').value;
      const lista = obterListaCRM();
      const c = lista.find(item => item.id === id);
      if (!c) return;

      const msg = document.getElementById('pub-msg-texto').value.trim();
      const telLimpo = (c.telefone || '').replace(/\D/g, '');
      const urlWa = telLimpo.length >= 10
        ? `https://wa.me/55${telLimpo}?text=${encodeURIComponent(msg)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;

      window.open(urlWa, '_blank');
      document.getElementById('pub-wa-status').style.display = 'block';
    }

    function confirmarPublicidadeEReetiquetar() {
      const id = document.getElementById('pub-cliente-id').value;
      const lista = obterListaCRM();
      const idx = lista.findIndex(item => item.id === id);
      if (idx === -1) return;

      const hoje = obterHojeISO();
      const msg = document.getElementById('pub-msg-texto').value.trim();
      const proxData = novoCicloPubSelecionado > 0 ? somarDiasISO(hoje, novoCicloPubSelecionado) : '';

      lista[idx].pubUltimaData = hoje;
      lista[idx].pubCiclo = novoCicloPubSelecionado;
      lista[idx].pubProximaData = proxData;
      if (!lista[idx].pubHistorico) lista[idx].pubHistorico = [];
      lista[idx].pubHistorico.unshift({
        data: hoje,
        proximoCiclo: novoCicloPubSelecionado,
        proximaData: proxData,
        resumo: msg.slice(0, 90)
      });

      const logReetiqueta = novoCicloPubSelecionado > 0
        ? `[Publicidade ${formatarDataBR(hoje)}] Enviada e reetiquetado p/ +${novoCicloPubSelecionado} dias (${formatarDataBR(proxData)}).`
        : `[Publicidade ${formatarDataBR(hoje)}] Enviada (etiqueta pausada).`;
      lista[idx].obs = (lista[idx].obs ? lista[idx].obs + '\n' : '') + logReetiqueta;

      salvarListaCRM(lista);
      fecharModal('modal-publicidade-crm');
      renderizarCRM();
      atualizarBadgeCRM();
    }

    /* ============================================================
       MÓDULO ORÇAMENTOS EM PDF & FINANCEIRO BÁSICO AMPLIX
    ============================================================ */
    let filtroOrcAtual = 'todos';
    let filtroFinAtual = 'todos';

    function formatarMoedaBR(val) {
      const n = Number(val || 0);
      return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function inicializarBancoOrcamentos() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_orcamentos_db')) {
        const hoje = obterHojeISO();
        const seedOrc = [
          {
            id: 'ORC-2026-101',
            cliente: 'Beatriz Vasconcelos',
            telefone: '(11) 98711-2233',
            email: 'beatriz.vasc@gmail.com',
            endereco: 'Rua Oscar Freire, 920, Apto 110 - Jardins, São Paulo - SP',
            dataEmissao: hoje,
            validade: somarDiasISO(hoje, 15),
            status: 'aberto',
            itens: [
              { desc: 'Instalação Split Inverter 9.000 BTU (3 unidades)', qtd: 3, unit: 680 },
              { desc: 'Tubulação de Cobre + Isolamento Térmico (metro)', qtd: 9, unit: 95 },
              { desc: 'Suporte Reforçado p/ Condensadora + Coxins', qtd: 3, unit: 110 }
            ],
            desconto: 125,
            total: 3100,
            pagamento: 'Pix (5% desc.), Cartão em até 6x ou 50% entrada + 50% na conclusão',
            garantia: '90 dias de garantia técnica formal com QR Code AMPLIX',
            obs: 'Execução prevista em 1 dia útil. Inclui teste de vácuo e estanqueidade.'
          },
          {
            id: 'ORC-2026-102',
            cliente: 'Condomínio Edifício Mirante',
            telefone: '(11) 97123-8899',
            email: 'sindico@edificiomirante.com.br',
            endereco: 'Av. Angélica, 1200 - Higienópolis, São Paulo - SP',
            dataEmissao: hoje,
            validade: somarDiasISO(hoje, 20),
            status: 'aberto',
            itens: [
              { desc: 'Plano PMOC Mensal — Preventiva e Higienização (14 aparelhos)', qtd: 1, unit: 2200 }
            ],
            desconto: 0,
            total: 2200,
            pagamento: 'Boleto / Pix mensal com emissão de Laudo PMOC',
            garantia: 'Garantia contínua de manutenção e atendimento prioritário 24h',
            obs: 'Inclui relatório técnico mensal e selo QR Code em todas as máquinas.'
          }
        ];
        localStorage.setItem('klimatek_orcamentos_db', JSON.stringify(seedOrc));
      }
    }

    function inicializarBancoFinanceiro() {
      if (localStorage.getItem('klimatek_modo_producao') === 'true') return;
      if (!localStorage.getItem('klimatek_fin_db')) {
        const hoje = obterHojeISO();
        const seedFin = [
          {
            id: 'FIN-101',
            tipo: 'receita',
            status: 'pago',
            desc: 'Higienização Completa VRF — O.S. #OS-2024-103',
            cliente: 'Nexus Tech Brasil',
            valor: 1450,
            forma: 'Pix',
            data: hoje
          },
          {
            id: 'FIN-102',
            tipo: 'receita',
            status: 'pendente',
            desc: 'Manutenção Corretiva Cassete LG — O.S. #OS-2024-102',
            cliente: 'Dra. Camila Prado',
            valor: 680,
            forma: 'Cartão de Crédito',
            data: hoje
          },
          {
            id: 'FIN-103',
            tipo: 'despesa',
            status: 'pago',
            desc: 'Compra de Tubulação de Cobre + Gás R410A (Estoque)',
            cliente: 'Refrigeração Paulista',
            valor: 420,
            forma: 'Pix',
            data: hoje
          }
        ];
        localStorage.setItem('klimatek_fin_db', JSON.stringify(seedFin));
      }
    }

    function obterListaOrcamentos() {
      inicializarBancoOrcamentos();
      try { return JSON.parse(localStorage.getItem('klimatek_orcamentos_db') || '[]'); } catch (e) { return []; }
    }
    function salvarListaOrcamentos(lista) {
      localStorage.setItem('klimatek_orcamentos_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_orcamentos_db', lista);
    }
    function obterListaFinanceiro() {
      inicializarBancoFinanceiro();
      try { return JSON.parse(localStorage.getItem('klimatek_fin_db') || '[]'); } catch (e) { return []; }
    }
    function salvarListaFinanceiro(lista) {
      localStorage.setItem('klimatek_fin_db', JSON.stringify(lista));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_fin_db', lista);
    }

    function atualizarBadgeFinanceiro() {
      const el = document.getElementById('badge-orc-abertos');
      if (!el) return;
      const abertos = obterListaOrcamentos().filter(o => o.status === 'aberto').length;
      el.textContent = abertos;
    }

    function trocarSubAbaFinanceiro(sub, btnEl) {
      document.querySelectorAll('#tab-content-financeiro .fin-subtab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('#tab-content-financeiro .fin-panel').forEach(p => p.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      const panel = document.getElementById('fin-panel-' + sub);
      if (panel) panel.classList.add('active');
      if (sub === 'graficos' && typeof renderizarGraficosFinanceiros === 'function') {
        renderizarGraficosFinanceiros();
      }
    }

    function filtrarOrcamentos(status, btnEl) {
      filtroOrcAtual = status;
      document.querySelectorAll('#fin-panel-orcamentos .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      renderizarListaOrcamentos();
    }

    function filtrarFinanceiro(status, btnEl) {
      filtroFinAtual = status;
      document.querySelectorAll('#fin-panel-caixa .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      renderizarListaFinanceiro();
    }

    function renderizarModuloFinanceiro() {
      const mesFech = document.getElementById('fechamento-mes-ref');
      if (mesFech && !mesFech.value) mesFech.value = obterHojeISO().slice(0, 7);
      const orcs = obterListaOrcamentos();
      const fins = obterListaFinanceiro();

      const totalRecebido = fins.filter(f => f.tipo === 'receita' && f.status === 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const pendentesArr  = fins.filter(f => f.tipo === 'receita' && f.status === 'pendente');
      const totalPendente = pendentesArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalDespesas = fins.filter(f => f.tipo === 'despesa').reduce((s, f) => s + Number(f.valor || 0), 0);
      const saldoLiquido  = totalRecebido - totalDespesas;

      const orcsAbertosArr = orcs.filter(o => o.status === 'aberto');
      const totalOrcAbertos = orcsAbertosArr.reduce((s, o) => s + Number(o.total || 0), 0);

      const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      setTxt('fin-kpi-recebido', formatarMoedaBR(totalRecebido));
      setTxt('fin-kpi-saldo-sub', `Saldo líquido: ${formatarMoedaBR(saldoLiquido)}`);
      setTxt('fin-kpi-pendente', formatarMoedaBR(totalPendente));
      setTxt('fin-kpi-pendente-qtd', `${pendentesArr.length} ${pendentesArr.length === 1 ? 'lançamento pendente' : 'lançamentos pendentes'}`);
      setTxt('fin-kpi-orc-abertos', formatarMoedaBR(totalOrcAbertos));
      setTxt('fin-kpi-orc-qtd', `${orcsAbertosArr.length} ${orcsAbertosArr.length === 1 ? 'proposta aguardando' : 'propostas aguardando'}`);
      setTxt('fin-kpi-despesas', formatarMoedaBR(totalDespesas));
      setTxt('count-sub-orc', orcs.length);
      setTxt('count-sub-fin', fins.length);

      atualizarBadgeFinanceiro();
      renderizarListaOrcamentos();
      renderizarListaFinanceiro();
    }

    function renderizarListaOrcamentos() {
      const container = document.getElementById('orc-list-container');
      if (!container) return;
      let lista = obterListaOrcamentos();
      if (filtroOrcAtual !== 'todos') {
        lista = lista.filter(o => o.status === filtroOrcAtual);
      }

      if (lista.length === 0) {
        container.innerHTML = `<div class="crm-empty-state"><span>📝</span><div>Nenhum orçamento encontrado neste filtro.</div></div>`;
        return;
      }

      container.innerHTML = lista.map(o => {
        const badgeCls = o.status === 'aprovado' ? 'badge-ativo' : o.status === 'recusado' ? 'pub-urgente' : 'badge-orcamento';
        const badgeLbl = o.status === 'aprovado' ? '🟢 Aprovado' : o.status === 'recusado' ? '🔴 Recusado' : '🟡 Em Aberto';
        const itensResumo = (o.itens || []).map(it => `• ${it.qtd}x ${it.desc} (${formatarMoedaBR(it.qtd * it.unit)})`).join('<br>');

        return `
          <div class="orc-card status-${o.status}">
            <div class="orc-card-top">
              <div class="orc-title-wrap">
                <span class="os-code-badge">${o.id}</span>
                <strong style="font-size:1rem;color:#0b1324;">${o.cliente}</strong>
                <span class="crm-funil-badge ${badgeCls}">${badgeLbl}</span>
                ${o.aprovadoDigitalEm ? `<span style="font-size:0.7rem;font-weight:800;background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:999px;">✍️ Assinado Digital (${escHtml(o.aprovadoDigitalEm)})</span>` : ''}
              </div>
              <div class="orc-total-pill">${formatarMoedaBR(o.total)}</div>
            </div>

            <div class="orc-items-preview">
              ${itensResumo || 'Sem itens discriminados'}
              ${Number(o.desconto || 0) > 0 ? `<div style="margin-top:4px;color:#15803d;font-weight:700;">Desconto aplicado: - ${formatarMoedaBR(o.desconto)}</div>` : ''}
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;font-size:0.78rem;color:#64748b;">
              <div>📅 Emissão: <strong>${formatarDataBR(o.dataEmissao)}</strong> • Válido até: <strong>${formatarDataBR(o.validade)}</strong> • 📞 ${o.telefone || '—'}</div>
              <div class="crm-action-group" style="flex-wrap:wrap;">
                <button class="crm-action-btn primary" onclick="imprimirOrcamentoPDF('${o.id}')">📄 Gerar PDF</button>
                <button class="crm-action-btn" style="background:#e0f2fe;border-color:#7dd3fc;color:#0369a1;font-weight:700;" onclick="compartilharLinkAprovacaoOrcamento('${o.id}')" title="Gerar link exclusivo para o cliente assinar e aprovar pelo celular">🔗 Link Aprovação</button>
                <button class="crm-action-btn" style="background:#f0fdf4;border-color:#86efac;color:#15803d;font-weight:700;" onclick="abrirModalCobrancaPix('${o.id}', ${Number(o.total || 0)}, '${escHtml(o.cliente).replace(/'/g, '')}', '${escHtml(o.telefone || '').replace(/'/g, '')}')" title="Gerar QR Code Pix (Banco Central) ou link parcelado Mercado Pago">💳 Pix / Cartão</button>
                <button class="crm-action-btn" style="background:#dcfce7;border-color:#86efac;color:#15803d;" onclick="enviarOrcamentoWhatsApp('${o.id}')">💬 WhatsApp</button>
                ${o.status !== 'aprovado' ? `<button class="crm-action-btn" style="background:#059669;color:#fff;border-color:transparent;" onclick="aprovarOrcamentoEVirarOS('${o.id}')">✅ Aprovar & Virar O.S.</button>` : ''}
                <button class="crm-action-btn" onclick="abrirModalFormOrcamento('${o.id}')">✏️ Editar</button>
                <button class="crm-action-btn danger" onclick="excluirOrcamento('${o.id}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function renderizarListaFinanceiro() {
      const container = document.getElementById('fin-list-container');
      if (!container) return;
      let lista = obterListaFinanceiro();
      if (filtroFinAtual === 'pendente') lista = lista.filter(f => f.tipo === 'receita' && f.status === 'pendente');
      else if (filtroFinAtual === 'pago') lista = lista.filter(f => f.tipo === 'receita' && f.status === 'pago');
      else if (filtroFinAtual === 'despesa') lista = lista.filter(f => f.tipo === 'despesa');

      if (lista.length === 0) {
        container.innerHTML = `<div class="crm-empty-state"><span>💵</span><div>Nenhum lançamento financeiro neste filtro.</div></div>`;
        return;
      }

      container.innerHTML = lista.map(f => {
        const isReceita = f.tipo === 'receita';
        const valCls = isReceita ? 'pos' : 'neg';
        const sinal = isReceita ? '+' : '-';
        const statusBadge = f.status === 'pago'
          ? '<span class="crm-funil-badge badge-ativo">✅ Pago / Recebido</span>'
          : '<span class="crm-funil-badge badge-orcamento">⏳ Pendente</span>';

        return `
          <div class="orc-card ${isReceita ? 'fin-receita' : 'fin-despesa'}">
            <div class="orc-card-top" style="margin-bottom:6px;">
              <div class="orc-title-wrap">
                <strong style="font-size:0.95rem;color:#0b1324;">${f.desc}</strong>
                ${statusBadge}
              </div>
              <div class="orc-total-pill ${valCls}">${sinal} ${formatarMoedaBR(f.valor)}</div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:0.8rem;color:#64748b;">
              <div>👤 <strong>${f.cliente || '—'}</strong> • 💳 ${f.forma} • 📅 ${formatarDataBR(f.data)}</div>
              <div class="crm-action-group" style="flex-wrap:wrap;">
                ${isReceita ? `<button class="crm-action-btn primary" title="Gerar Recibo Oficial em PDF" onclick="imprimirReciboPagamentoPDF('${f.id}')">🧾 Recibo PDF</button>` : ''}
                ${isReceita ? `<button class="crm-action-btn" style="background:#dcfce7;border-color:#86efac;color:#15803d;" title="Enviar confirmação de recibo no WhatsApp" onclick="enviarReciboWhatsApp('${f.id}')">💬 Recibo</button>` : ''}
                ${f.status === 'pendente'
                  ? `<button class="crm-action-btn" style="background:#dcfce7;border-color:#86efac;color:#15803d;" onclick="alternarStatusPagamentoFin('${f.id}')">✅ Marcar como Pago</button>`
                  : `<button class="crm-action-btn" onclick="alternarStatusPagamentoFin('${f.id}')">↩ Marcar Pendente</button>`}
                <button class="crm-action-btn danger" onclick="excluirLancamentoFin('${f.id}')">🗑️</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    function popularSelectCRMOrcamento() {
      const sel = document.getElementById('orc-crm-select');
      if (!sel) return;
      const crm = obterListaCRM();
      sel.innerHTML = '<option value="">— Selecione um cliente do CRM ou digite abaixo —</option>' +
        crm.map(c => `<option value="${c.id}">${c.nome} — ${c.telefone || 'sem tel'}</option>`).join('');
    }

    function preencherOrcamentoDoCRM(crmId) {
      if (!crmId) return;
      const c = obterListaCRM().find(item => item.id === crmId);
      if (!c) return;
      document.getElementById('orc-cliente').value = c.nome || '';
      document.getElementById('orc-telefone').value = c.telefone || '';
      document.getElementById('orc-email').value = c.email || '';
      document.getElementById('orc-endereco').value = c.endereco || '';
    }

    function criarOrcamentoParaClienteCRM(crmId) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('ℹ️ Apenas o Gerente Geral (Rhaony) pode gerar Orçamentos em PDF.');
        return;
      }
      abrirModalFormOrcamento();
      document.getElementById('orc-crm-select').value = crmId;
      preencherOrcamentoDoCRM(crmId);
    }

    function adicionarItemOrcamento(desc = '', qtd = 1, unit = 0) {
      const editor = document.getElementById('orc-items-editor');
      if (!editor) return;
      const row = document.createElement('div');
      row.className = 'orc-item-row';
      row.innerHTML = `
        <input type="text" class="orc-it-desc" placeholder="Ex: Instalação Split 12.000 BTU" value="${String(desc).replace(/"/g, '&quot;')}" required />
        <input type="number" class="orc-it-qtd" min="1" step="1" value="${qtd}" oninput="recalcularTotalOrcamento()" required />
        <input type="number" class="orc-it-unit" min="0" step="0.01" value="${unit}" oninput="recalcularTotalOrcamento()" required />
        <div class="orc-item-sub">${formatarMoedaBR(qtd * unit)}</div>
        <button type="button" class="orc-item-del" title="Remover item" onclick="this.parentElement.remove(); recalcularTotalOrcamento();">✕</button>
      `;
      editor.appendChild(row);
      recalcularTotalOrcamento();
    }

    function recalcularTotalOrcamento() {
      const rows = document.querySelectorAll('#orc-items-editor .orc-item-row');
      let soma = 0;
      rows.forEach(r => {
        const q = Number(r.querySelector('.orc-it-qtd')?.value || 0);
        const u = Number(r.querySelector('.orc-it-unit')?.value || 0);
        const sub = q * u;
        soma += sub;
        const subEl = r.querySelector('.orc-item-sub');
        if (subEl) subEl.textContent = formatarMoedaBR(sub);
      });
      const desc = Number(document.getElementById('orc-desconto')?.value || 0);
      const total = Math.max(0, soma - desc);
      const prev = document.getElementById('orc-total-preview');
      if (prev) prev.textContent = formatarMoedaBR(total);
      return total;
    }

    function abrirModalFormOrcamento(orcId) {
      const form = document.getElementById('form-orcamento');
      if (!form) return;
      form.reset();
      popularSelectCRMOrcamento();
      document.getElementById('orc-items-editor').innerHTML = '';

      if (orcId) {
        const o = obterListaOrcamentos().find(item => item.id === orcId);
        if (o) {
          document.getElementById('orc-id').value = o.id;
          document.getElementById('modal-orc-titulo').textContent = `Editar Orçamento ${o.id}`;
          document.getElementById('orc-cliente').value = o.cliente || '';
          document.getElementById('orc-telefone').value = o.telefone || '';
          document.getElementById('orc-email').value = o.email || '';
          document.getElementById('orc-endereco').value = o.endereco || '';
          document.getElementById('orc-validade').value = o.validade || somarDiasISO(obterHojeISO(), 15);
          document.getElementById('orc-desconto').value = o.desconto || 0;
          document.getElementById('orc-pagamento').value = o.pagamento || '';
          document.getElementById('orc-garantia').value = o.garantia || '';
          document.getElementById('orc-obs').value = o.obs || '';
          (o.itens || []).forEach(it => adicionarItemOrcamento(it.desc, it.qtd, it.unit));
        }
      } else {
        document.getElementById('orc-id').value = '';
        document.getElementById('modal-orc-titulo').textContent = 'Criar Novo Orçamento em PDF';
        document.getElementById('orc-validade').value = somarDiasISO(obterHojeISO(), 15);
        adicionarItemOrcamento('Instalação / Serviço Técnico AMPLIX', 1, 0);
      }

      recalcularTotalOrcamento();
      abrirModal('modal-form-orcamento');
    }

    function salvarOrcamento(e, gerarPdfAgora = false) {
      if (e) e.preventDefault();
      const cliente = document.getElementById('orc-cliente').value.trim();
      const telefone = document.getElementById('orc-telefone').value.trim();
      if (!cliente || !telefone) {
        alert('Por favor, preencha o Nome e o WhatsApp do cliente.');
        return;
      }

      const itens = [];
      document.querySelectorAll('#orc-items-editor .orc-item-row').forEach(r => {
        const desc = r.querySelector('.orc-it-desc')?.value.trim();
        const qtd  = Number(r.querySelector('.orc-it-qtd')?.value || 1);
        const unit = Number(r.querySelector('.orc-it-unit')?.value || 0);
        if (desc) itens.push({ desc, qtd, unit });
      });

      if (itens.length === 0) {
        alert('Adicione pelo menos 1 item ao orçamento.');
        return;
      }

      const desconto = Number(document.getElementById('orc-desconto').value || 0);
      const total = Math.max(0, itens.reduce((s, it) => s + (it.qtd * it.unit), 0) - desconto);
      const idExistente = document.getElementById('orc-id').value.trim();
      const lista = obterListaOrcamentos();
      const hoje = obterHojeISO();
      let orcFinal = null;

      if (idExistente) {
        const idx = lista.findIndex(o => o.id === idExistente);
        if (idx !== -1) {
          lista[idx] = {
            ...lista[idx],
            cliente,
            telefone,
            email: document.getElementById('orc-email').value.trim(),
            endereco: document.getElementById('orc-endereco').value.trim(),
            validade: document.getElementById('orc-validade').value || somarDiasISO(hoje, 15),
            itens, desconto, total,
            pagamento: document.getElementById('orc-pagamento').value.trim(),
            garantia: document.getElementById('orc-garantia').value.trim(),
            obs: document.getElementById('orc-obs').value.trim()
          };
          orcFinal = lista[idx];
        }
      } else {
        const ano = new Date().getFullYear();
        const num = Math.floor(Math.random() * 899) + 100;
        orcFinal = {
          id: `ORC-${ano}-${num}`,
          cliente,
          telefone,
          email: document.getElementById('orc-email').value.trim(),
          endereco: document.getElementById('orc-endereco').value.trim(),
          dataEmissao: hoje,
          validade: document.getElementById('orc-validade').value || somarDiasISO(hoje, 15),
          status: 'aberto',
          itens, desconto, total,
          pagamento: document.getElementById('orc-pagamento').value.trim(),
          garantia: document.getElementById('orc-garantia').value.trim(),
          obs: document.getElementById('orc-obs').value.trim()
        };
        lista.unshift(orcFinal);
      }

      salvarListaOrcamentos(lista);

      // Atualiza ou cadastra cliente no CRM como "Em Orçamento"
      try {
        const crm = obterListaCRM();
        const telDig = telefone.replace(/\D/g, '');
        const idxCrm = crm.findIndex(c => (telDig && (c.telefone || '').replace(/\D/g, '') === telDig) || c.nome.toLowerCase() === cliente.toLowerCase());
        if (idxCrm !== -1) {
          if (crm[idxCrm].statusFunil === 'lead') crm[idxCrm].statusFunil = 'orcamento';
          crm[idxCrm].valorPotencial = formatarMoedaBR(total);
        } else {
          crm.unshift({
            id: 'CRM-ORC-' + Date.now(),
            nome: cliente,
            tipoPessoa: 'PF',
            telefone,
            email: orcFinal.email,
            endereco: orcFinal.endereco,
            statusFunil: 'orcamento',
            aparelhos: itens[0]?.desc || 'Orçamento AMPLIX',
            valorPotencial: formatarMoedaBR(total),
            origem: 'Orçamento ' + orcFinal.id,
            dataCadastro: hoje,
            obs: `Orçamento #${orcFinal.id} gerado no valor de ${formatarMoedaBR(total)}.`,
            osHistorico: [],
            pubCiclo: 30,
            pubProximaData: somarDiasISO(hoje, 30),
            pubUltimaData: '',
            pubHistorico: []
          });
        }
        salvarListaCRM(crm);
        atualizarBadgeCRM();
      } catch (err) {}

      fecharModal('modal-form-orcamento');
      renderizarModuloFinanceiro();
      if (orcFinal && typeof publicarOrcamentoNuvem === 'function') {
        publicarOrcamentoNuvem(orcFinal);
      }

      if (gerarPdfAgora && orcFinal) {
        imprimirOrcamentoPDF(orcFinal.id);
      }
      return orcFinal;
    }

    function salvarEEnviarPropostaOrcamento(e) {
      if (e) e.preventDefault();
      const enviarWa    = !!document.getElementById('orc-canal-wa')?.checked;
      const enviarEmail = !!document.getElementById('orc-canal-email')?.checked;

      if (!enviarWa && !enviarEmail) {
        alert('Selecione pelo menos uma opção de envio: WhatsApp, E-mail ou ambos.');
        return;
      }

      let emailDestino = (document.getElementById('orc-email')?.value || '').trim();
      if (enviarEmail && !emailDestino) {
        const digitado = prompt('Informe o E-mail do cliente para enviar a proposta:');
        if (!digitado || !digitado.includes('@')) {
          alert('Informe um e-mail válido ou desmarque a opção "Enviar por E-mail".');
          return;
        }
        emailDestino = digitado.trim();
        const emEl = document.getElementById('orc-email');
        if (emEl) emEl.value = emailDestino;
      }

      const orc = salvarOrcamento(null, false);
      if (!orc) return;

      const linkAprov = typeof gerarLinkAprovacaoOrcamento === 'function'
        ? gerarLinkAprovacaoOrcamento(orc)
        : 'https://klimatek.com.br/';
      const linkPdf = `${linkAprov}&pdf=1`;
      const itensTexto = (orc.itens || []).map((it, i) =>
        `${i + 1}. ${it.qtd}x ${it.desc} — ${formatarMoedaBR(Number(it.qtd) * Number(it.unit))}`
      ).join('\n');

      const corpoProposta =
        `Olá ${orc.cliente}!\n\n` +
        `Segue a Proposta Comercial da AMPLIX Climatização & Sistemas HVAC (${orc.id}):\n\n` +
        `${itensTexto}\n\n` +
        (Number(orc.desconto || 0) > 0 ? `Desconto: -${formatarMoedaBR(orc.desconto)}\n` : '') +
        `VALOR TOTAL: ${formatarMoedaBR(orc.total)}\n` +
        `Pagamento: ${orc.pagamento || 'Pix / Cartão'}\n` +
        `Garantia: ${orc.garantia || '90 dias com QR Code'}\n` +
        (orc.obs ? `Observações: ${orc.obs}\n` : '') +
        `\n📄 Ver / Baixar PDF do Orçamento:\n${linkPdf}\n\n` +
        `✍️ Aprovar e assinar em 1 clique pelo celular (Pix ou Cartão):\n${linkAprov}\n\n` +
        `Atenciosamente,\nAMPLIX Climatização & Sistemas HVAC\n📲 Canal Oficial: ${AMPLIX_WA_FORMATADO} • https://klimatek.com.br`;

      const waUrl = montarUrlWhatsAppPadrao(orc.telefone, corpoProposta);

      const assunto = `Proposta Comercial AMPLIX (${orc.id}) — ${formatarMoedaBR(orc.total)}`;
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailDestino)}&su=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpoProposta)}`;
      const mailtoUrl = `mailto:${encodeURIComponent(emailDestino)}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpoProposta)}`;

      const canaisUsados = [];
      let botoesHtml = '';

      if (enviarWa) {
        canaisUsados.push('WhatsApp');
        botoesHtml += `
          <div style="font-size:0.74rem;font-weight:700;color:#15803d;background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:7px 10px;text-align:center;">
            📲 Envio padronizado exclusivamente pelo WhatsApp Oficial AMPLIX: <strong>${AMPLIX_WA_FORMATADO}</strong>
          </div>
          <a href="${waUrl}" target="_blank" rel="noopener" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#25d366,#16a34a);text-decoration:none;font-size:0.92rem;padding:13px;">
            💬 Enviar no WhatsApp de ${escHtml(orc.cliente)} (${escHtml(orc.telefone)})
          </a>
        `;
      }

      if (enviarEmail) {
        canaisUsados.push('E-mail');
        botoesHtml += `
          <a href="${gmailUrl}" target="_blank" rel="noopener" class="btn-emitir" style="display:flex;justify-content:center;width:100%;background:linear-gradient(135deg,#0284c7,#2563eb);text-decoration:none;font-size:0.9rem;padding:12px;">
            ✉️ Enviar via Gmail para ${escHtml(emailDestino)}
          </a>
          <a href="${mailtoUrl}" class="crm-action-btn" style="display:flex;justify-content:center;width:100%;padding:10px;text-decoration:none;font-weight:700;">
            📧 Abrir App de E-mail do Dispositivo (Outlook / Mail)
          </a>
        `;
      }

      botoesHtml += `
        <button type="button" class="crm-action-btn" style="width:100%;justify-content:center;padding:10px;font-weight:700;background:#f0f9ff;border-color:#7dd3fc;color:#0369a1;" onclick="imprimirOrcamentoPDF('${escHtml(orc.id)}')">
          📄 Baixar / Salvar PDF do Orçamento (para anexar se desejar)
        </button>
        <button type="button" class="crm-action-btn" style="width:100%;justify-content:center;padding:10px;font-weight:700;" onclick="copiarTextoPropostaDisparo(this)">
          📋 Copiar Texto Completo + Links (PDF e Aprovação)
        </button>
      `;

      const tit = document.getElementById('disp-prop-titulo');
      const acoes = document.getElementById('disp-prop-acoes');
      const prev = document.getElementById('disp-prop-preview');
      if (tit) tit.textContent = `Proposta ${orc.id} — ${orc.cliente} (${formatarMoedaBR(orc.total)})`;
      if (acoes) acoes.innerHTML = botoesHtml;
      if (prev) prev.value = corpoProposta;

      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('PROPOSTA_ENVIADA', `${orc.id} (${orc.cliente}) via ${canaisUsados.join(' + ')}`);
      }

      setTimeout(() => abrirModal('modal-disparo-proposta'), 80);
    }

    function copiarTextoPropostaDisparo(btnEl) {
      const prev = document.getElementById('disp-prop-preview');
      if (!prev) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(prev.value).catch(() => {});
      } else {
        prev.select();
        document.execCommand('copy');
      }
      if (btnEl) {
        btnEl.textContent = '✅ Proposta Copiada!';
        setTimeout(() => { btnEl.textContent = '📋 Copiar Texto Completo + Link de Aprovação'; }, 2200);
      }
    }

    function imprimirOrcamentoPDF(orcIdOuObj, abrirNaMesmaAba = false) {
      const o = (orcIdOuObj && typeof orcIdOuObj === 'object')
        ? orcIdOuObj
        : obterListaOrcamentos().find(item => item.id === orcIdOuObj);
      if (!o) return;
      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;
      const faviconAbsUrl = new URL('imgamplix/favicon-amplix-192.png', window.location.href).href;
      const subtotalBruto = (o.itens || []).reduce((s, it) => s + (Number(it.qtd) * Number(it.unit)), 0);
      const dataEmissaoVal = o.dataEmissao || o.data || obterHojeISO();
      const linkAprovDireto = `https://klimatek.com.br/?orc=${encodeURIComponent(o.id)}`;

      const linhasTabela = (o.itens || []).map((it, i) => `
        <tr>
          <td style="text-align:center;color:#64748b;font-weight:700;">${String(i + 1).padStart(2, '0')}</td>
          <td><strong>${it.desc}</strong></td>
          <td style="text-align:center;">${it.qtd}</td>
          <td style="text-align:right;">${formatarMoedaBR(it.unit)}</td>
          <td style="text-align:right;font-weight:700;color:#0b1324;">${formatarMoedaBR(Number(it.qtd) * Number(it.unit))}</td>
        </tr>
      `).join('');

      const barraAcaoTop = abrirNaMesmaAba ? `
<div class="no-print" style="position:sticky;top:0;z-index:100;background:#0b1324;color:#fff;padding:10px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(0,0,0,0.2);">
  <button onclick="window.print()" style="background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff;border:none;border-radius:8px;padding:10px 18px;font-weight:800;font-size:13px;cursor:pointer;">📄 Salvar em PDF / Imprimir</button>
  <a href="${linkAprovDireto}" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;text-decoration:none;border-radius:8px;padding:10px 18px;font-weight:800;font-size:13px;">✍️ Aprovar e Assinar Online</a>
</div>` : '';

      const htmlPDF = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Orçamento AMPLIX — ${o.id}</title>
<link rel="icon" type="image/svg+xml" href="${faviconAbsUrl}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Orbitron:wght@700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',sans-serif;background:#fff;color:#0f172a;font-size:13px;line-height:1.5}
  .page{max-width:820px;margin:0 auto;padding:30px 36px}
  .hdr{display:flex;align-items:center;justify-content:space-between;padding-bottom:18px;border-bottom:3px solid #0284c7;margin-bottom:22px}
  .hdr-meta{text-align:right}
  .hdr-code{font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#0284c7}
  .hdr-sub{font-size:11px;color:#64748b;margin-top:2px}
  .banner{background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;padding:14px 20px;border-radius:10px;display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
  .banner h1{font-family:'Orbitron',sans-serif;font-size:16px;letter-spacing:0.06em;text-transform:uppercase}
  .banner span{font-size:11px;opacity:0.9}
  .cli-box{display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin-bottom:20px}
  .cli-item label{display:block;font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;letter-spacing:0.06em}
  .cli-item div{font-size:12.5px;font-weight:600;color:#0b1324}
  table{width:100%;border-collapse:collapse;margin-bottom:16px}
  th{background:#0b1324;color:#fff;font-size:10.5px;text-transform:uppercase;letter-spacing:0.06em;padding:10px 10px;text-align:left}
  td{padding:10px 10px;border-bottom:1px solid #e2e8f0;font-size:12.5px}
  .totais{margin-left:auto;width:300px;background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:8px;padding:12px 16px;margin-bottom:20px}
  .tot-row{display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px;color:#334155}
  .tot-final{display:flex;justify-content:space-between;font-family:'Orbitron',sans-serif;font-size:16px;font-weight:900;color:#0284c7;border-top:1.5px solid #bae6fd;padding-top:8px;margin-top:6px}
  .cond-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}
  .cond-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px}
  .cond-box h4{font-size:10.5px;text-transform:uppercase;color:#0284c7;letter-spacing:0.08em;margin-bottom:4px}
  .cond-box p{font-size:12px;color:#334155}
  .sigs{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:36px;text-align:center}
  .sig-line{border-top:1.5px solid #0b1324;padding-top:6px;font-size:11px;font-weight:700;color:#0b1324}
  .sig-sub{font-size:10px;color:#64748b}
  .ftr{margin-top:24px;padding-top:12px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#64748b}
  @media print{.no-print{display:none!important}body{background:#fff}.page{padding:14px 20px}-webkit-print-color-adjust:exact;print-color-adjust:exact}
</style>
</head>
<body>
${barraAcaoTop}
<div class="page">
  <div class="hdr">
    <div>
      <img src="${logoAbsUrl}" alt="AMPLIX" style="height:48px;width:auto;display:block;margin-bottom:4px;" />
      ${(() => {
        const uPdf = (o && o.unidadePerfil) || (typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX Climatização', razaoSocial: 'Rhaony Moura Ferraz', cnpj: '26.265.129/0001-15', endereco: 'Itobi - SP', whatsappAtendimento: '(11) 99869-5746', emailAtendimento: 'contato@klimatek.com.br' });
        const subLinha = [uPdf.nome, uPdf.cnpj ? 'CNPJ ' + uPdf.cnpj : '', uPdf.endereco].filter(Boolean).join(' • ');
        return `<div style="font-size:10.5px;color:#64748b;letter-spacing:0.06em;text-transform:uppercase;font-weight:700;">${escHtml(subLinha || 'Especialistas em Climatização & HVAC')}</div>`;
      })()}
    </div>
    <div class="hdr-meta">
      <div class="hdr-code">${o.id}</div>
      <div class="hdr-sub">Emissão: <strong>${formatarDataBR(dataEmissaoVal)}</strong></div>
      <div class="hdr-sub">Validade: <strong>${formatarDataBR(o.validade)}</strong></div>
    </div>
  </div>

  <div class="banner">
    <div>
      <h1>Proposta Comercial / Orçamento</h1>
      <span>Atendimento Residencial, Comercial e Corporativo</span>
    </div>
    <div style="text-align:right;font-family:'Orbitron',sans-serif;font-size:18px;font-weight:900;">${formatarMoedaBR(o.total)}</div>
  </div>

  <div class="cli-box">
    <div class="cli-item"><label>Cliente</label><div>${o.cliente}</div></div>
    <div class="cli-item"><label>WhatsApp / Telefone</label><div>${o.telefone || '—'}</div></div>
    <div class="cli-item"><label>E-mail</label><div>${o.email || '—'}</div></div>
    <div class="cli-item"><label>Endereço</label><div>${o.endereco || '—'}</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:45px;text-align:center;">Item</th>
        <th>Descrição do Serviço / Material</th>
        <th style="width:65px;text-align:center;">Qtd</th>
        <th style="width:115px;text-align:right;">Valor Unit.</th>
        <th style="width:120px;text-align:right;">Subtotal</th>
      </tr>
    </thead>
    <tbody>${linhasTabela}</tbody>
  </table>

  <div class="totais">
    <div class="tot-row"><span>Subtotal:</span><strong>${formatarMoedaBR(subtotalBruto)}</strong></div>
    ${Number(o.desconto || 0) > 0 ? `<div class="tot-row" style="color:#15803d;"><span>Desconto Especial:</span><strong>- ${formatarMoedaBR(o.desconto)}</strong></div>` : ''}
    <div class="tot-final"><span>TOTAL:</span><span>${formatarMoedaBR(o.total)}</span></div>
  </div>

  <div class="cond-grid">
    <div class="cond-box">
      <h4>💳 Condições de Pagamento</h4>
      <p>${o.pagamento || 'A combinar'}</p>
    </div>
    <div class="cond-box">
      <h4>🛡️ Garantia Técnica AMPLIX</h4>
      <p>${o.garantia || '90 dias de garantia técnica formal com QR Code'}</p>
    </div>
  </div>
  ${o.obs ? `<div class="cond-box" style="margin-bottom:14px;"><h4>📝 Observações</h4><p>${o.obs}</p></div>` : ''}

  <div class="sigs">
    <div>
      <div class="sig-line">AMPLIX CLIMATIZAÇÃO</div>
      <div class="sig-sub">Rhaony • Gerência Técnica & Comercial</div>
    </div>
    <div>
      <div class="sig-line">${o.cliente}</div>
      <div class="sig-sub">Aprovação do Cliente • Data: ____/____/______</div>
    </div>
  </div>

  <div class="ftr">
    <img src="${logoAbsUrl}" alt="AMPLIX" style="height:22px;width:auto;" />
    ${(() => {
      const uPdf = (o && o.unidadePerfil) || (typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { emailAtendimento: 'contato@klimatek.com.br', whatsappAtendimento: '(11) 99869-5746', cidade: 'Itobi - SP', cnpj: '26.265.129/0001-15' });
      const rodape = [uPdf.emailAtendimento, uPdf.whatsappAtendimento, uPdf.cidade || uPdf.endereco, uPdf.cnpj ? 'CNPJ ' + uPdf.cnpj : ''].filter(Boolean).join(' • ');
      return `<div>${escHtml(rodape)}</div>`;
    })()}
  </div>
</div>
${abrirNaMesmaAba ? '' : '<script>window.onload = function(){ setTimeout(() => window.print(), 450); };<\\/script>'}
</body>
</html>`;

      if (abrirNaMesmaAba) {
        document.open();
        document.write(htmlPDF);
        document.close();
        return;
      }

      const win = window.open('', '_blank', 'width=920,height=780');
      if (!win) {
        alert('Permita pop-ups no navegador para gerar o PDF do orçamento.');
        return;
      }
      win.document.open();
      win.document.write(htmlPDF);
      win.document.close();
    }

    function enviarOrcamentoWhatsApp(orcId) {
      const o = obterListaOrcamentos().find(item => item.id === orcId);
      if (!o) return;
      const linkAprov = typeof gerarLinkAprovacaoOrcamento === 'function'
        ? gerarLinkAprovacaoOrcamento(o)
        : `https://klimatek.com.br/?orc=${encodeURIComponent(o.id)}`;
      const linkPdf = `${linkAprov}&pdf=1`;
      const itensTxt = (o.itens || []).map(it => `• ${it.qtd}x ${it.desc} — ${formatarMoedaBR(it.qtd * it.unit)}`).join('\n');
      const msg = `Olá *${o.cliente}*! ❄️\nSegue o seu orçamento *AMPLIX Climatização* (${o.id}):\n\n${itensTxt}\n${Number(o.desconto || 0) > 0 ? `\n🎁 Desconto especial: - ${formatarMoedaBR(o.desconto)}` : ''}\n\n💰 *Valor Total: ${formatarMoedaBR(o.total)}*\n💳 Pagamento: ${o.pagamento || 'A combinar'}\n🛡️ Garantia: ${o.garantia || '90 dias com QR Code'}\n📅 Validade: até ${formatarDataBR(o.validade)}\n\n📄 *Ver / Baixar PDF do Orçamento:*\n${linkPdf}\n\n✍️ *Aprovar e Assinar em 1 Clique (Pix ou Cartão):*\n${linkAprov}\n\nSe aprovar, já agendamos nossa equipe técnica!`;
      abrirWhatsAppOficialCliente(o.telefone, msg, `Orçamento ${o.id}`);
    }

    function aprovarOrcamentoEVirarOS(orcId) {
      const lista = obterListaOrcamentos();
      const idx = lista.findIndex(o => o.id === orcId);
      if (idx === -1) return;
      const o = lista[idx];

      lista[idx].status = 'aprovado';
      salvarListaOrcamentos(lista);

      // Lança automaticamente como "A Receber" no Financeiro
      const fins = obterListaFinanceiro();
      const jaLancado = fins.some(f => f.refOrcId === o.id);
      if (!jaLancado) {
        fins.unshift({
          id: 'FIN-' + Date.now(),
          refOrcId: o.id,
          tipo: 'receita',
          status: 'pendente',
          desc: `Orçamento Aprovado ${o.id} — ${o.itens?.[0]?.desc || 'Serviço AMPLIX'}`,
          cliente: o.cliente,
          valor: o.total,
          forma: 'Pix',
          data: obterHojeISO()
        });
        salvarListaFinanceiro(fins);
      }

      // Pré-preenche formulário de Nova O.S. e abre a aba
      document.getElementById('cad-cliente').value = o.cliente || '';
      document.getElementById('cad-telefone').value = o.telefone || '';
      document.getElementById('cad-email').value = o.email || '';
      document.getElementById('cad-endereco').value = o.endereco || '';
      const resumoItens = (o.itens || []).map(it => `${it.qtd}x ${it.desc}`).join('; ');
      document.getElementById('cad-desc').value = `Orçamento ${o.id} APROVADO (${formatarMoedaBR(o.total)}). Serviços: ${resumoItens}.${o.obs ? ` | Obs. do Orçamento: ${o.obs}` : ''}`;

      renderizarModuloFinanceiro();
      trocarAbaPortal('nova-os');
      setTimeout(() => {
        const serv = document.getElementById('cad-tipo-serv');
        if (serv) serv.focus();
      }, 150);
    }

    function excluirOrcamento(orcId) {
      if (!confirm(`Deseja excluir o orçamento ${orcId}?`)) return;
      const nova = obterListaOrcamentos().filter(o => o.id !== orcId);
      salvarListaOrcamentos(nova);
      renderizarModuloFinanceiro();
    }

    function abrirModalFormFinanceiro() {
      const form = document.getElementById('form-financeiro');
      if (form) form.reset();
      document.getElementById('fin-data').value = obterHojeISO();
      abrirModal('modal-form-financeiro');
    }

    function salvarLancamentoFinanceiro(e) {
      e.preventDefault();
      const desc = document.getElementById('fin-desc').value.trim();
      const valor = Number(document.getElementById('fin-valor').value || 0);
      if (!desc || valor <= 0) {
        alert('Informe uma descrição e um valor maior que zero.');
        return;
      }
      const lista = obterListaFinanceiro();
      lista.unshift({
        id: 'FIN-' + Date.now(),
        tipo: document.getElementById('fin-tipo').value,
        status: document.getElementById('fin-status').value,
        desc,
        cliente: document.getElementById('fin-cliente').value.trim() || '—',
        valor,
        forma: document.getElementById('fin-forma').value,
        data: document.getElementById('fin-data').value || obterHojeISO()
      });
      salvarListaFinanceiro(lista);
      fecharModal('modal-form-financeiro');
      renderizarModuloFinanceiro();
    }

    function alternarStatusPagamentoFin(finId) {
      const lista = obterListaFinanceiro();
      const idx = lista.findIndex(f => f.id === finId);
      if (idx === -1) return;
      lista[idx].status = (lista[idx].status === 'pago') ? 'pendente' : 'pago';
      salvarListaFinanceiro(lista);
      renderizarModuloFinanceiro();
    }

    function excluirLancamentoFin(finId) {
      if (!confirm('Deseja remover este lançamento financeiro?')) return;
      const nova = obterListaFinanceiro().filter(f => f.id !== finId);
      salvarListaFinanceiro(nova);
      renderizarModuloFinanceiro();
    }

    /* ================= RECIBO OFICIAL DE PAGAMENTO EM PDF & WHATSAPP ================= */
    function valorPorExtensoBR(valor) {
      const n = Number(valor || 0);
      if (isNaN(n) || n <= 0) return 'zero reais';
      const un = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
      const dz = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
      const ct = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

      const grupo = (num) => {
        if (num === 0) return '';
        if (num === 100) return 'cem';
        const c = Math.floor(num / 100);
        const r = num % 100;
        const p = [];
        if (c > 0) p.push(ct[c]);
        if (r > 0) {
          if (r < 20) p.push(un[r]);
          else {
            const d = Math.floor(r / 10);
            const u = r % 10;
            p.push(u > 0 ? `${dz[d]} e ${un[u]}` : dz[d]);
          }
        }
        return p.join(' e ');
      };

      const inteiro = Math.floor(n);
      const centavos = Math.round((n - inteiro) * 100);
      const partes = [];

      if (inteiro > 0) {
        const milhar = Math.floor(inteiro / 1000);
        const resto  = inteiro % 1000;
        const txtInt = [];
        if (milhar > 0) txtInt.push(milhar === 1 ? 'um mil' : `${grupo(milhar)} mil`);
        if (resto > 0) txtInt.push(grupo(resto));
        const sep = (milhar > 0 && resto > 0 && (resto < 100 || resto % 100 === 0)) ? ' e ' : ', ';
        partes.push(`${txtInt.join(sep)} ${inteiro === 1 ? 'real' : 'reais'}`);
      }
      if (centavos > 0) {
        partes.push(`${grupo(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}`);
      }
      return partes.join(' e ');
    }

    function imprimirReciboPagamentoPDF(finId) {
      const f = obterListaFinanceiro().find(item => item.id === finId);
      if (!f) return;

      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;
      const faviconAbsUrl = new URL('imgamplix/favicon-amplix-192.png', window.location.href).href;
      const numRecibo = `REC-${new Date().getFullYear()}-${String(f.id).replace(/\D/g, '').slice(-4) || '001'}`;
      const extenso = valorPorExtensoBR(f.valor);
      const pago = f.status === 'pago';

      // Tenta localizar CPF/endereço do cliente no CRM para enriquecer o recibo
      const cliCRM = obterListaCRM().find(c => c.nome && f.cliente && c.nome.toLowerCase() === f.cliente.toLowerCase());
      const telCli = cliCRM?.telefone || '—';
      const endCli = cliCRM?.endereco || '—';

      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Recibo de Pagamento AMPLIX — ${numRecibo}</title>
<link rel="icon" type="image/svg+xml" href="${faviconAbsUrl}">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Orbitron:wght@700;900&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',sans-serif;background:#f1f5f9;color:#0f172a;font-size:13px;line-height:1.55;padding:24px}
  .recibo{max-width:780px;margin:0 auto;background:#fff;border:2px solid #0284c7;border-radius:14px;padding:30px 34px;box-shadow:0 16px 40px rgba(15,23,42,0.12)}
  .hdr{display:flex;align-items:center;justify-content:space-between;padding-bottom:16px;border-bottom:2.5px solid #0284c7;margin-bottom:20px}
  .rec-code{font-family:'Orbitron',sans-serif;font-size:15px;font-weight:900;color:#0284c7;text-align:right}
  .rec-sub{font-size:11px;color:#64748b;text-align:right;margin-top:2px}
  .banner{background:${pago ? 'linear-gradient(135deg,#059669,#10b981)' : 'linear-gradient(135deg,#d97706,#f59e0b)'};color:#fff;padding:14px 20px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;margin-bottom:22px}
  .banner h1{font-family:'Orbitron',sans-serif;font-size:16px;letter-spacing:0.06em;text-transform:uppercase}
  .banner .val{font-family:'Orbitron',sans-serif;font-size:21px;font-weight:900}
  .decl{background:#f8fafc;border:1.5px solid #e2e8f0;border-left:5px solid #0284c7;border-radius:10px;padding:18px 20px;font-size:14px;color:#1e293b;margin-bottom:20px;line-height:1.7}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:22px}
  .box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 14px}
  .box label{display:block;font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748b;letter-spacing:0.06em}
  .box div{font-size:12.5px;font-weight:700;color:#0b1324;margin-top:2px}
  .sig-wrap{display:flex;justify-content:space-between;align-items:flex-end;margin-top:34px;padding-top:16px;border-top:1px dashed #cbd5e1}
  .sig-col{width:280px;text-align:center}
  .sig-line{border-top:1.5px solid #0b1324;padding-top:6px;font-size:11.5px;font-weight:800;color:#0b1324}
  .sig-sub{font-size:10px;color:#64748b}
  .ftr{margin-top:22px;padding-top:12px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#64748b}
  @media print{body{background:#fff;padding:0}.recibo{box-shadow:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>
</head>
<body>
<div class="recibo">
  <div class="hdr">
    <div>
      <img src="${logoAbsUrl}" alt="AMPLIX" style="height:46px;width:auto;display:block;margin-bottom:4px;" />
      <div style="font-size:10px;color:#64748b;letter-spacing:0.1em;text-transform:uppercase;">Especialistas em Climatização & HVAC</div>
    </div>
    <div>
      <div class="rec-code">${numRecibo}</div>
      <div class="rec-sub">Data: <strong>${formatarDataBR(f.data)}</strong></div>
      <div class="rec-sub">Status: <strong style="color:${pago ? '#15803d' : '#b45309'};">${pago ? '✓ QUITADO' : '⏳ PENDENTE'}</strong></div>
    </div>
  </div>

  <div class="banner">
    <div>
      <h1>${pago ? '✓ Recibo de Pagamento' : '⏳ Comprovante de Lançamento'}</h1>
      <span style="font-size:11px;opacity:0.92;">Documento oficial emitido pelo sistema AMPLIX</span>
    </div>
    <div class="val">${formatarMoedaBR(f.valor)}</div>
  </div>

  <div class="decl">
    ${pago ? 'Recebemos de' : 'Lançamento referente a'} <strong>${f.cliente || 'Cliente AMPLIX'}</strong>, a importância de
    <strong>${formatarMoedaBR(f.valor)}</strong> (<em>${extenso}</em>), referente a:
    <strong>${f.desc}</strong>, com pagamento via <strong>${f.forma}</strong> na data de <strong>${formatarDataBR(f.data)}</strong>.
    ${pago ? '<br><br>Para maior clareza, firmamos o presente recibo dando plena e geral quitação pelo valor acima discriminado.' : ''}
  </div>

  <div class="grid">
    <div class="box"><label>Pagador / Cliente</label><div>${f.cliente || '—'}</div></div>
    <div class="box"><label>Forma de Pagamento</label><div>${f.forma}</div></div>
    <div class="box"><label>Telefone do Cliente</label><div>${telCli}</div></div>
    <div class="box"><label>Endereço</label><div>${endCli}</div></div>
  </div>

  <div class="sig-wrap">
    ${(() => {
      const uPdf = typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX CLIMATIZAÇÃO', cidade: 'Itobi - SP', responsavel: 'Rhaony', cnpj: '26.265.129/0001-15', whatsappAtendimento: '(11) 99869-5746', emailAtendimento: 'contato@klimatek.com.br' };
      const rodapeRec = [uPdf.emailAtendimento, uPdf.whatsappAtendimento, uPdf.nome, uPdf.cnpj ? 'CNPJ ' + uPdf.cnpj : ''].filter(Boolean).join(' • ');
      return `
    <div style="font-size:11px;color:#64748b;">
      ${escHtml(uPdf.cidade || 'Itobi - SP')}, ${formatarDataBR(f.data)}<br>
      Autenticação digital: <strong>${f.id}</strong>
    </div>
    <div class="sig-col">
      <div class="sig-line">${escHtml(uPdf.nome || 'AMPLIX CLIMATIZAÇÃO')}</div>
      <div class="sig-sub">${escHtml(uPdf.responsavel || 'Responsável Financeiro')} • Gerência / Financeiro</div>
    </div>
  </div>

  <div class="ftr">
    <img src="${logoAbsUrl}" alt="AMPLIX" style="height:20px;width:auto;" />
    <div>${escHtml(rodapeRec)}</div>
  </div>`;
    })()}
</div>
<script>window.onload = function(){ setTimeout(() => window.print(), 400); };<\/script>
</body>
</html>`;
      const win = window.open('', '_blank', 'width=880,height=720');
      if (!win) { alert('Permita pop-ups para gerar o PDF do recibo.'); return; }
      win.document.open(); win.document.write(html); win.document.close();
    }

    function enviarReciboWhatsApp(finId) {
      const f = obterListaFinanceiro().find(item => item.id === finId);
      if (!f) return;
      const numRecibo = `REC-${new Date().getFullYear()}-${String(f.id).replace(/\D/g, '').slice(-4) || '001'}`;
      const cliCRM = obterListaCRM().find(c => c.nome && f.cliente && c.nome.toLowerCase() === f.cliente.toLowerCase());
      const tel = (cliCRM?.telefone || '').replace(/\D/g, '');
      const msg = `🧾 *RECIBO DE PAGAMENTO — AMPLIX CLIMATIZAÇÃO*\n\n• Nº Recibo: *${numRecibo}*\n• Cliente: *${f.cliente || '—'}*\n• Referente a: *${f.desc}*\n• Valor: *${formatarMoedaBR(f.valor)}* (${valorPorExtensoBR(f.valor)})\n• Forma de Pagamento: *${f.forma}*\n• Data: *${formatarDataBR(f.data)}*\n• Status: *${f.status === 'pago' ? '✅ QUITADO' : '⏳ PENDENTE'}*\n\nObrigado pela confiança na *AMPLIX*! ❄️`;
      abrirWhatsAppOficialCliente(tel, msg, `Recibo ${numRecibo}`);
    }

    /* ================= FECHAMENTO MENSAL EXECUTIVO EM PDF (DIRETORIA & CONTADOR) ================= */
    function gerarFechamentoMensalPDF() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 O Fechamento Mensal em PDF é exclusivo da Gerência.');
        return;
      }

      const mesInp = document.getElementById('fechamento-mes-ref');
      const mesPadrao = obterHojeISO().slice(0, 7);
      if (mesInp && !mesInp.value) mesInp.value = mesPadrao;
      const mesRef = (mesInp && mesInp.value) ? mesInp.value : mesPadrao; // YYYY-MM
      const [anoNum, mesNum] = mesRef.split('-').map(Number);
      const nomesMeses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
      const tituloMes = `${nomesMeses[(mesNum || 1) - 1] || mesRef} / ${anoNum || ''}`;
      const emitidoEm = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

      // 1. Financeiro do Mês
      const finMes = obterListaFinanceiro().filter(f => String(f.data || '').startsWith(mesRef));
      const recPagasArr = finMes.filter(f => f.tipo === 'receita' && f.status === 'pago');
      const recPendArr  = finMes.filter(f => f.tipo === 'receita' && f.status !== 'pago');
      const despArr     = finMes.filter(f => f.tipo === 'despesa');

      const totalRecebido = recPagasArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalPendente = recPendArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalDespesas = despArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const lucroLiquido  = totalRecebido - totalDespesas;
      const margemPct     = totalRecebido > 0 ? ((lucroLiquido / totalRecebido) * 100).toFixed(1) : '0.0';

      let totPix = 0, totMP = 0, totOutros = 0;
      recPagasArr.forEach(f => {
        const fm = String(f.forma || '').toLowerCase();
        const v = Number(f.valor || 0);
        if (fm.includes('pix')) totPix += v;
        else if (fm.includes('mercado') || fm.includes('cart')) totMP += v;
        else totOutros += v;
      });

      // 2. O.S., Produtividade por Técnico e Controle Fiscal (NF) do Mês
      const todasOS = obterListaOS();
      const osMes = todasOS.filter(o =>
        String(o.dataAgendada || '').startsWith(mesRef) ||
        String(o.checkoutISO || '').startsWith(mesRef) ||
        String(o.dataFinalizacao || '').startsWith(mesRef) ||
        String(o.dataCriacao || '').startsWith(mesRef)
      );
      const osNF = osMes.filter(o => o.emitirNF === true || o.emitirNF === 'sim');
      const nfEmitidas = osNF.filter(o => Boolean(o.nfArquivoNome || o.nfAnexoData || o.nfAnexoUrl)).length;
      const nfPendentes = osNF.length - nfEmitidas;

      const prodTec = {};
      osMes.forEach(o => {
        const t = o.tecnicoNome || o.tecnico || 'Não atribuído';
        if (!prodTec[t]) prodTec[t] = { finalizadas: 0, andamento: 0, abertas: 0, total: 0 };
        prodTec[t].total++;
        if (o.status === 'finalizado') prodTec[t].finalizadas++;
        else if (o.status === 'andamento') prodTec[t].andamento++;
        else prodTec[t].abertas++;
      });

      const linhasFinHtml = finMes.length > 0
        ? finMes.map(f => `
          <tr>
            <td>${escHtml(formatarDataBR(f.data || ''))}</td>
            <td><strong>${escHtml(f.cliente || '—')}</strong><br><span style="color:#64748b;font-size:10.5px;">${escHtml(f.desc || '')}</span></td>
            <td>${f.tipo === 'despesa' ? '<span style="color:#b91c1c;font-weight:700;">Despesa</span>' : '<span style="color:#15803d;font-weight:700;">Receita</span>'}</td>
            <td>${escHtml(f.forma || '—')}</td>
            <td>${f.status === 'pago' ? '✅ Pago' : '⏳ Pendente'}</td>
            <td style="text-align:right;font-weight:800;color:${f.tipo === 'despesa' ? '#b91c1c' : '#0f172a'};">${f.tipo === 'despesa' ? '- ' : ''}${formatarMoedaBR(f.valor)}</td>
          </tr>
        `).join('')
        : `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:16px;">Nenhum lançamento financeiro registrado em ${escHtml(tituloMes)}.</td></tr>`;

      const linhasNFHtml = osNF.length > 0
        ? osNF.map(o => {
            const cli = typeof buscarClienteCRMPorOS === 'function' ? buscarClienteCRMPorOS(o) : null;
            const doc = (cli && (cli.cpfCnpj || cli.cpf)) || (o.cpf && o.cpf !== '—' ? o.cpf : '—');
            const anexada = Boolean(o.nfArquivoNome || o.nfAnexoData || o.nfAnexoUrl);
            return `
              <tr>
                <td><strong>${escHtml(o.id)}</strong></td>
                <td>${escHtml(o.cliente || '—')}</td>
                <td>${escHtml(doc)}</td>
                <td>${escHtml(o.dataAgendada ? formatarDataBR(o.dataAgendada) : '—')}</td>
                <td>${anexada ? '<span style="color:#15803d;font-weight:700;">✅ NF Anexada</span>' : '<span style="color:#b45309;font-weight:700;">⏳ Pendente</span>'}</td>
              </tr>
            `;
          }).join('')
        : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:14px;">Nenhuma O.S. marcada para emissão de NF em ${escHtml(tituloMes)}.</td></tr>`;

      const linhasTecHtml = Object.keys(prodTec).length > 0
        ? Object.entries(prodTec).sort((a, b) => b[1].total - a[1].total).map(([nome, st]) => `
          <tr>
            <td><strong>${escHtml(nome)}</strong></td>
            <td style="text-align:center;color:#15803d;font-weight:700;">${st.finalizadas}</td>
            <td style="text-align:center;color:#0369a1;font-weight:700;">${st.andamento}</td>
            <td style="text-align:center;color:#b45309;font-weight:700;">${st.abertas}</td>
            <td style="text-align:center;font-weight:800;">${st.total}</td>
          </tr>
        `).join('')
        : `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:14px;">Nenhuma O.S. registrada em ${escHtml(tituloMes)}.</td></tr>`;

      const uPdfFech = typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX', razaoSocial: 'Rhaony Moura Ferraz', cnpj: '26.265.129/0001-15', endereco: 'Rua Antonio Luiz Pires, 1359 — Itobi/SP', whatsappAtendimento: '(11) 99869-5746', emailAtendimento: 'contato@klimatek.com.br' };
      const msgContador = encodeURIComponent(
        `📊 *FECHAMENTO MENSAL ${uPdfFech.nome} — ${tituloMes}*\n` +
        `• Razão Social: ${uPdfFech.razaoSocial}${uPdfFech.cnpj ? ' (CNPJ ' + uPdfFech.cnpj + ')' : ''}\n\n` +
        `💰 *Resumo Financeiro:*\n` +
        `- Receita Recebida: *${formatarMoedaBR(totalRecebido)}* (Pix: ${formatarMoedaBR(totPix)} | Cartão/MP: ${formatarMoedaBR(totMP)} | Outros: ${formatarMoedaBR(totOutros)})\n` +
        `- A Receber (Pendente): *${formatarMoedaBR(totalPendente)}*\n` +
        `- Despesas: *${formatarMoedaBR(totalDespesas)}*\n` +
        `- Lucro Líquido: *${formatarMoedaBR(lucroLiquido)}* (Margem ${margemPct}%)\n\n` +
        `🧾 *Notas Fiscais:* ${osNF.length} solicitada(s) (${nfEmitidas} anexada(s), ${nfPendentes} pendente(s))\n` +
        `📋 *Ordens de Serviço no Mês:* ${osMes.length} total\n\n` +
        `Segue o PDF completo em anexo!`
      );
      const waContadorUrl = `https://wa.me/5511994500277?text=${msgContador}`;
      const logoAbsUrl = new URL('imgamplix/logo-amplix.png', window.location.href).href;

      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>Fechamento Mensal AMPLIX — ${escHtml(tituloMes)}</title>
<style>
  * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
  body { margin: 0; padding: 20px; background: #f1f5f9; color: #0f172a; }
  .toolbar { max-width: 860px; margin: 0 auto 14px; display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap; }
  .tb-btn { padding: 10px 16px; border-radius: 9px; border: none; font-weight: 800; font-size: 13px; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }
  .tb-print { background: #0284c7; color: #fff; }
  .tb-wa { background: #16a34a; color: #fff; }
  .page { max-width: 860px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 28px 32px; box-shadow: 0 10px 30px rgba(15,23,42,0.1); }
  .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0b1324; padding-bottom: 14px; margin-bottom: 18px; gap: 12px; }
  .hdr-title { font-size: 20px; font-weight: 900; color: #0b1324; margin: 0; }
  .hdr-sub { font-size: 11.5px; color: #475569; margin-top: 3px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 11px 12px; background: #f8fafc; }
  .kpi-lbl { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #475569; letter-spacing: 0.04em; }
  .kpi-val { font-size: 17px; font-weight: 900; margin-top: 4px; color: #0f172a; }
  .kpi-sub { font-size: 10px; color: #64748b; margin-top: 3px; }
  h2 { font-size: 13px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.05em; color: #0369a1; border-left: 4px solid #0284c7; padding-left: 8px; margin: 20px 0 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #0f172a; color: #fff; text-align: left; padding: 8px 9px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
  td { padding: 7px 9px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  tr:nth-child(even) td { background: #f8fafc; }
  .ftr { margin-top: 24px; padding-top: 12px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 10.5px; color: #64748b; }
  @media print {
    body { background: #fff; padding: 0; }
    .toolbar { display: none !important; }
    .page { box-shadow: none; padding: 10px 14px; max-width: 100%; border-radius: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <a href="${waContadorUrl}" target="_blank" rel="noopener" class="tb-btn tb-wa">📲 Enviar Resumo p/ Contador (+55 11 99450-0277)</a>
    <button type="button" class="tb-btn tb-print" onclick="window.print()">🖨️ Salvar em PDF / Imprimir</button>
  </div>
  <div class="page">
    <div class="hdr">
      <div>
        <img src="${logoAbsUrl}" alt="AMPLIX" style="height:36px;width:auto;margin-bottom:4px;" />
        <div class="hdr-sub"><strong>${escHtml(uPdfFech.razaoSocial)}</strong>${uPdfFech.cnpj ? ' • CNPJ: ' + escHtml(uPdfFech.cnpj) : ''}${uPdfFech.endereco ? ' • ' + escHtml(uPdfFech.endereco) : ''}</div>
      </div>
      <div style="text-align:right;">
        <div class="hdr-title">FECHAMENTO MENSAL</div>
        <div style="font-size:13px;font-weight:800;color:#0284c7;">${escHtml(tituloMes)}</div>
        <div class="hdr-sub">Emitido em ${escHtml(emitidoEm)}</div>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi" style="border-color:#86efac;background:#f0fdf4;">
        <div class="kpi-lbl" style="color:#15803d;">Receita Recebida</div>
        <div class="kpi-val" style="color:#15803d;">${formatarMoedaBR(totalRecebido)}</div>
        <div class="kpi-sub">Pix: ${formatarMoedaBR(totPix)} • MP/Cartão: ${formatarMoedaBR(totMP)}</div>
      </div>
      <div class="kpi" style="border-color:#fde68a;background:#fffbeb;">
        <div class="kpi-lbl" style="color:#b45309;">A Receber (Mês)</div>
        <div class="kpi-val" style="color:#b45309;">${formatarMoedaBR(totalPendente)}</div>
        <div class="kpi-sub">${recPendArr.length} lançamento(s) pendente(s)</div>
      </div>
      <div class="kpi" style="border-color:#fecaca;background:#fef2f2;">
        <div class="kpi-lbl" style="color:#b91c1c;">Despesas do Mês</div>
        <div class="kpi-val" style="color:#b91c1c;">${formatarMoedaBR(totalDespesas)}</div>
        <div class="kpi-sub">${despArr.length} lançamento(s)</div>
      </div>
      <div class="kpi" style="border-color:#7dd3fc;background:#f0f9ff;">
        <div class="kpi-lbl" style="color:#0369a1;">Lucro Líquido</div>
        <div class="kpi-val" style="color:${lucroLiquido >= 0 ? '#0369a1' : '#b91c1c'};">${formatarMoedaBR(lucroLiquido)}</div>
        <div class="kpi-sub">Margem líquida: ${margemPct}%</div>
      </div>
    </div>

    <h2>1. Extrato Financeiro Detalhado (${finMes.length} lançamento(s))</h2>
    <table>
      <thead>
        <tr><th>Data</th><th>Cliente / Descrição</th><th>Tipo</th><th>Forma</th><th>Status</th><th style="text-align:right;">Valor</th></tr>
      </thead>
      <tbody>${linhasFinHtml}</tbody>
    </table>

    <h2>2. Controle Fiscal — Notas Fiscais do Mês (${nfEmitidas} anexada(s) • ${nfPendentes} pendente(s))</h2>
    <table>
      <thead>
        <tr><th>O.S.</th><th>Cliente</th><th>CPF / CNPJ</th><th>Data</th><th>Situação NF</th></tr>
      </thead>
      <tbody>${linhasNFHtml}</tbody>
    </table>

    <h2>3. Produtividade da Equipe Técnica (${osMes.length} O.S. no mês)</h2>
    <table>
      <thead>
        <tr><th>Técnico</th><th style="text-align:center;">Finalizadas</th><th style="text-align:center;">Em Andamento</th><th style="text-align:center;">Abertas</th><th style="text-align:center;">Total</th></tr>
      </thead>
      <tbody>${linhasTecHtml}</tbody>
    </table>

    <div class="ftr">
      <div>${escHtml(uPdfFech.nome)} • Documento Gerencial / Contábil</div>
      <div>${escHtml([uPdfFech.emailAtendimento, uPdfFech.whatsappAtendimento ? 'WhatsApp ' + uPdfFech.whatsappAtendimento : ''].filter(Boolean).join(' • '))}</div>
    </div>
  </div>
</body>
</html>`;

      const win = window.open('', '_blank', 'width=940,height=780');
      if (!win) {
        alert('⚠️ Permita pop-ups no navegador para abrir o PDF do Fechamento Mensal.');
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('FECHAMENTO_MENSAL_PDF', `Relatório gerado: ${tituloMes}`);
      }
    }

    /* ================= GRÁFICOS & INTELIGÊNCIA FINANCEIRA (BI EXECUTIVO SVG) ================= */
    let finBiMesesPeriodo = 6;

    function mudarPeriodoGraficosFin(meses, btnEl) {
      finBiMesesPeriodo = meses;
      document.querySelectorAll('#fin-panel-graficos .os-filter-btn').forEach(b => b.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');
      renderizarGraficosFinanceiros();
    }

    function renderizarGraficosFinanceiros() {
      const boxIns   = document.getElementById('fin-bi-insights');
      const boxEvol  = document.getElementById('fin-chart-evolucao');
      const boxForm  = document.getElementById('fin-chart-formas');
      const boxFunil = document.getElementById('fin-chart-funil');
      const boxTop   = document.getElementById('fin-chart-top-clientes');
      if (!boxIns || !boxEvol || !boxForm || !boxFunil || !boxTop) return;

      const fin = obterListaFinanceiro();
      const orcs = obterListaOrcamentos();
      const mesesNomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

      // 1. Insights Inteligentes
      const recPagas = fin.filter(f => f.tipo === 'receita' && f.status === 'pago');
      const totalRec = recPagas.reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalPend = fin.filter(f => f.tipo === 'receita' && f.status !== 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const totalDesp = fin.filter(f => f.tipo === 'despesa').reduce((s, f) => s + Number(f.valor || 0), 0);
      const lucroTot = totalRec - totalDesp;
      const margemPct = totalRec > 0 ? ((lucroTot / totalRec) * 100).toFixed(1) : '0.0';
      const ticketMedio = recPagas.length > 0 ? (totalRec / recPagas.length) : 0;

      const orcAprov = orcs.filter(o => o.status === 'aprovado');
      const taxaConv = orcs.length > 0 ? ((orcAprov.length / orcs.length) * 100).toFixed(1) : '0.0';

      // Crescimento Mês Atual x Anterior
      const hoje = new Date();
      const prefAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
      const dtAnt = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
      const prefAnt = `${dtAnt.getFullYear()}-${String(dtAnt.getMonth() + 1).padStart(2, '0')}`;
      const recAtual = recPagas.filter(f => String(f.data || '').startsWith(prefAtual)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const recAnt   = recPagas.filter(f => String(f.data || '').startsWith(prefAnt)).reduce((s, f) => s + Number(f.valor || 0), 0);
      let crescTxt = 'Primeiro mês ativo';
      let crescCor = '#0369a1';
      if (recAnt > 0) {
        const diffPct = (((recAtual - recAnt) / recAnt) * 100).toFixed(1);
        crescTxt = `${Number(diffPct) >= 0 ? '▲ +' : '▼ '}${diffPct}% vs mês ant.`;
        crescCor = Number(diffPct) >= 0 ? '#15803d' : '#b91c1c';
      }

      boxIns.innerHTML = `
        <div class="fin-bi-kpi" style="border-top:3px solid #16a34a;">
          <div class="fin-bi-kpi-lbl">Margem Líquida Real</div>
          <div class="fin-bi-kpi-val" style="color:${Number(margemPct) >= 0 ? '#15803d' : '#b91c1c'};">${margemPct}%</div>
          <div class="fin-bi-kpi-sub">Lucro: ${formatarMoedaBR(lucroTot)}</div>
        </div>
        <div class="fin-bi-kpi" style="border-top:3px solid #0284c7;">
          <div class="fin-bi-kpi-lbl">Ticket Médio Recebido</div>
          <div class="fin-bi-kpi-val" style="color:#0369a1;">${formatarMoedaBR(ticketMedio)}</div>
          <div class="fin-bi-kpi-sub">${recPagas.length} recebimento(s) pago(s)</div>
        </div>
        <div class="fin-bi-kpi" style="border-top:3px solid #8b5cf6;">
          <div class="fin-bi-kpi-lbl">Conversão de Orçamentos</div>
          <div class="fin-bi-kpi-val" style="color:#6d28d9;">${taxaConv}%</div>
          <div class="fin-bi-kpi-sub">${orcAprov.length} de ${orcs.length} aprovado(s)</div>
        </div>
        <div class="fin-bi-kpi" style="border-top:3px solid #f59e0b;">
          <div class="fin-bi-kpi-lbl">Faturamento Mês Atual</div>
          <div class="fin-bi-kpi-val" style="color:#0f172a;">${formatarMoedaBR(recAtual)}</div>
          <div class="fin-bi-kpi-sub" style="color:${crescCor};font-weight:700;">${crescTxt} • Pend: ${formatarMoedaBR(totalPend)}</div>
        </div>
      `;

      // 2. Gráfico 1: Evolução Mensal (Barras Receita x Despesa + Linha Lucro Líquido)
      const serie = [];
      for (let i = finBiMesesPeriodo - 1; i >= 0; i--) {
        const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const lbl = `${mesesNomes[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`;
        const rec = fin.filter(f => f.tipo === 'receita' && f.status === 'pago' && String(f.data || '').startsWith(ym)).reduce((s, f) => s + Number(f.valor || 0), 0);
        const desp = fin.filter(f => f.tipo === 'despesa' && String(f.data || '').startsWith(ym)).reduce((s, f) => s + Number(f.valor || 0), 0);
        serie.push({ ym, lbl, rec, desp, lucro: rec - desp });
      }
      const maxVal = Math.max(100, ...serie.map(s => Math.max(s.rec, s.desp, Math.abs(s.lucro))));
      const W = 760, H = 240, padL = 56, padR = 20, padT = 20, padB = 34;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const stepX = plotW / serie.length;
      const barW = Math.min(26, Math.max(10, stepX * 0.28));

      let gridSvg = '';
      for (let g = 0; g <= 4; g++) {
        const y = padT + (plotH * g) / 4;
        const valG = maxVal * (1 - g / 4);
        const fmtK = valG >= 1000 ? `R$ ${(valG / 1000).toFixed(1)}k` : `R$ ${Math.round(valG)}`;
        gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3" />`;
        gridSvg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b" font-weight="600">${fmtK}</text>`;
      }

      let barsSvg = '';
      const ptsLucro = [];
      serie.forEach((s, idx) => {
        const cx = padL + stepX * idx + stepX / 2;
        const hRec = (s.rec / maxVal) * plotH;
        const hDesp = (s.desp / maxVal) * plotH;
        const yRec = padT + plotH - hRec;
        const yDesp = padT + plotH - hDesp;
        const yLuc = padT + plotH - (Math.max(0, s.lucro) / maxVal) * plotH;
        ptsLucro.push({ x: cx, y: yLuc, s });

        barsSvg += `<rect x="${cx - barW - 2}" y="${yRec}" width="${barW}" height="${Math.max(2, hRec)}" rx="4" fill="url(#gradFinRec)"><title>${s.lbl} • Receitas: ${formatarMoedaBR(s.rec)}</title></rect>`;
        barsSvg += `<rect x="${cx + 2}" y="${yDesp}" width="${barW}" height="${Math.max(2, hDesp)}" rx="4" fill="url(#gradFinDesp)"><title>${s.lbl} • Despesas: ${formatarMoedaBR(s.desp)}</title></rect>`;
        barsSvg += `<text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="10.5" fill="#334155" font-weight="700">${s.lbl}</text>`;
      });

      const polyPts = ptsLucro.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const dotsSvg = ptsLucro.map(p =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#0284c7" stroke="#ffffff" stroke-width="2"><title>${p.s.lbl} • Lucro Líquido: ${formatarMoedaBR(p.s.lucro)}</title></circle>`
      ).join('');

      boxEvol.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;overflow:visible;">
          <defs>
            <linearGradient id="gradFinRec" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#22c55e"/><stop offset="100%" stop-color="#15803d"/></linearGradient>
            <linearGradient id="gradFinDesp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f87171"/><stop offset="100%" stop-color="#dc2626"/></linearGradient>
          </defs>
          ${gridSvg}
          ${barsSvg}
          <polyline fill="none" stroke="#0284c7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" points="${polyPts}" />
          ${dotsSvg}
        </svg>
      `;

      // 3. Gráfico 2: Donut SVG por Forma de Pagamento
      let vPix = 0, vMP = 0, vOutros = 0;
      recPagas.forEach(f => {
        const fm = String(f.forma || '').toLowerCase();
        const v = Number(f.valor || 0);
        if (fm.includes('pix')) vPix += v;
        else if (fm.includes('mercado') || fm.includes('cart')) vMP += v;
        else vOutros += v;
      });
      const fatias = [
        { nome: 'Pix', val: vPix, cor: '#16a34a' },
        { nome: 'Mercado Pago / Cartão', val: vMP, cor: '#0284c7' },
        { nome: 'Dinheiro / Outros', val: vOutros, cor: '#8b5cf6' }
      ];
      const totDonut = vPix + vMP + vOutros;
      const R = 56, C = 2 * Math.PI * R;
      let offset = 0;
      const segsSvg = totDonut > 0 ? fatias.filter(f => f.val > 0).map(f => {
        const len = (f.val / totDonut) * C;
        const el = `<circle cx="76" cy="76" r="${R}" fill="none" stroke="${f.cor}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 76 76)"><title>${f.nome}: ${formatarMoedaBR(f.val)}</title></circle>`;
        offset += len;
        return el;
      }).join('') : `<circle cx="76" cy="76" r="${R}" fill="none" stroke="#e2e8f0" stroke-width="20" />`;

      boxForm.innerHTML = `
        <div class="fin-bi-donut-wrap">
          <svg viewBox="0 0 152 152" style="width:148px;height:148px;flex-shrink:0;">
            ${segsSvg}
            <text x="76" y="72" text-anchor="middle" font-size="10" fill="#64748b" font-weight="700">RECEBIDO</text>
            <text x="76" y="88" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="900">${totDonut >= 1000 ? 'R$ ' + (totDonut / 1000).toFixed(1) + 'k' : formatarMoedaBR(totDonut)}</text>
          </svg>
          <div class="fin-bi-donut-leg">
            ${fatias.map(f => {
              const pct = totDonut > 0 ? ((f.val / totDonut) * 100).toFixed(1) : '0.0';
              return `
                <div class="fin-bi-leg-row">
                  <span style="display:flex;align-items:center;gap:6px;font-weight:700;color:#1e293b;">
                    <i style="width:10px;height:10px;border-radius:3px;background:${f.cor};display:inline-block;"></i>${f.nome}
                  </span>
                  <span style="font-weight:800;color:#0f172a;">${formatarMoedaBR(f.val)} <small style="color:#64748b;">(${pct}%)</small></span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      // 4. Gráfico 3: Funil de Conversão de Orçamentos
      const estagiosOrc = [
        { lbl: '🟢 Aprovados', itens: orcs.filter(o => o.status === 'aprovado'), cor: '#16a34a' },
        { lbl: '🟡 Em Aberto / Negociação', itens: orcs.filter(o => o.status !== 'aprovado' && o.status !== 'recusado'), cor: '#f59e0b' },
        { lbl: '🔴 Recusados', itens: orcs.filter(o => o.status === 'recusado'), cor: '#ef4444' }
      ];
      const valTotalOrcs = Math.max(1, orcs.reduce((s, o) => s + Number(o.total || o.valor || 0), 0));
      boxFunil.innerHTML = orcs.length > 0 ? estagiosOrc.map(st => {
        const soma = st.itens.reduce((s, o) => s + Number(o.total || o.valor || 0), 0);
        const pct = ((soma / valTotalOrcs) * 100).toFixed(1);
        return `
          <div class="fin-bi-bar-row">
            <div class="fin-bi-bar-meta">
              <span>${st.lbl} (${st.itens.length})</span>
              <span>${formatarMoedaBR(soma)} <small style="color:#64748b;">(${pct}%)</small></span>
            </div>
            <div class="fin-bi-bar-track">
              <div class="fin-bi-bar-fill" style="width:${Math.max(3, Number(pct))}%;background:${st.cor};"></div>
            </div>
          </div>
        `;
      }).join('') : `<div style="text-align:center;color:#64748b;padding:24px 0;font-size:0.82rem;">Nenhum orçamento cadastrado ainda.</div>`;

      // 5. Gráfico 4: Top 6 Clientes por Faturamento
      const mapaCli = {};
      recPagas.forEach(f => {
        const cli = String(f.cliente || f.desc || 'Cliente').trim();
        mapaCli[cli] = (mapaCli[cli] || 0) + Number(f.valor || 0);
      });
      const topCli = Object.entries(mapaCli).sort((a, b) => b[1] - a[1]).slice(0, 6);
      const maxCli = topCli.length > 0 ? Math.max(1, topCli[0][1]) : 1;
      const coresRank = ['#0284c7', '#16a34a', '#8b5cf6', '#f59e0b', '#0ea5e9', '#64748b'];
      boxTop.innerHTML = topCli.length > 0 ? topCli.map(([nome, val], idx) => {
        const pctMax = ((val / maxCli) * 100).toFixed(1);
        const pctTot = totalRec > 0 ? ((val / totalRec) * 100).toFixed(1) : '0.0';
        return `
          <div class="fin-bi-bar-row">
            <div class="fin-bi-bar-meta">
              <span><strong>#${idx + 1}</strong> ${escHtml(nome)}</span>
              <span>${formatarMoedaBR(val)} <small style="color:#64748b;">(${pctTot}% do caixa)</small></span>
            </div>
            <div class="fin-bi-bar-track">
              <div class="fin-bi-bar-fill" style="width:${Math.max(4, Number(pctMax))}%;background:${coresRank[idx % coresRank.length]};"></div>
            </div>
          </div>
        `;
      }).join('') : `<div style="text-align:center;color:#64748b;padding:20px 0;font-size:0.82rem;">Nenhum recebimento pago registrado ainda para gerar o ranking de clientes.</div>`;
    }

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
      const urlBase = isLocalLaudo ? 'https://klimatek.com.br/' : (window.location.origin + window.location.pathname);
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
              Este laudo está desbloqueado para visualização pública pelo link ou QR Code, <strong>sem as informações pessoais do cliente</strong>. Para ter acesso às informações pessoais, entre no site <strong>www.klimatek.com.br</strong> e acesse o <strong>Portal do Cliente</strong>.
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
                Se o laudo estiver desbloqueado, qualquer pessoa pode ver o laudo pelo link ou QR Code, <strong>mas sem as informações pessoais do cliente</strong>. Para ter acesso às informações pessoais, entre no site <strong>www.klimatek.com.br</strong> e acesse o <strong>Portal do Cliente</strong>.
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
      const urlPortalCliente = `https://klimatek.com.br/?portal_cliente=1${emailPortalQ}`;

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
        `Atenciosamente,\n*${nomeUnidadeMsg}*\nCanal Oficial: ${wppUnidadeMsg} • https://klimatek.com.br`;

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
      const uPdf = typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX Climatização', endereco: 'Itobi, SP', cnpj: '26.265.129/0001-15', whatsappAtendimento: '(11) 99869-5746', emailAtendimento: 'contato@klimatek.com.br' };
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

    function pedirProdutoLojaWhatsApp(prodId, comInstalacao) {
      const p = lojaCatalogoCompleto.find(x => x.id === prodId);
      if (!p) return;
      const precoFmt = formatarMoedaBR(p.preco);
      const tipoPedido = comInstalacao
        ? '🔧 *Quero o aparelho + Instalação Profissional AMPLIX*'
        : '📦 *Quero comprar o aparelho*';
      const msg =
        `Olá AMPLIX! Vim pela *Loja Oficial no site* e tenho interesse neste equipamento:\n\n` +
        `❄️ *${p.nome}*\n` +
        `• Marca: ${p.marca} | ${p.btu ? p.btu.toLocaleString('pt-BR') + ' BTUs' : 'Inverter'} | ${p.ciclo} | ${p.voltagem}\n` +
        `• Valor exibido na loja: *${precoFmt}*\n` +
        `• Modalidade: ${tipoPedido}\n\n` +
        `Pode me passar as condições de pagamento e prazo?`;
      window.open(`https://wa.me/5511998695746?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    // Carrega o catálogo da Loja automaticamente assim que a página iniciar
    window.addEventListener('DOMContentLoaded', () => {
      carregarCatalogoLoja();
    });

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
      const linkPortal = `https://klimatek.com.br/?portal_cliente=1${emailQ}`;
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
        `Atenciosamente,\nAMPLIX Climatização & Sistemas HVAC\nCanal Oficial: ${AMPLIX_WA_FORMATADO} • https://klimatek.com.br`;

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
              ${cellStr('Portal do Cliente • Emitido em ' + emitidoEm + ' • WhatsApp Oficial: +55 11 99869-5746 • klimatek.com.br', 'sSubBanner', 3)}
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
          ${cellStr('https://klimatek.com.br/?orc=' + encodeURIComponent(o.id || '') + '&pdf=1', st)}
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
          ${cellStr('https://klimatek.com.br/?nf=' + encodeURIComponent(o.id || ''), st)}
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
            <a href="https://klimatek.com.br/?nf=${encodeURIComponent(os.id)}" target="_blank" rel="noopener" class="btn-emitir" style="justify-content:center;text-decoration:none;padding:9px;font-size:0.82rem;background:linear-gradient(135deg,#16a34a,#15803d);">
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
              <a href="https://klimatek.com.br/?orc=${encodeURIComponent(orc.id)}&pdf=1" target="_blank" rel="noopener" class="crm-action-btn primary" style="flex:1;justify-content:center;text-decoration:none;padding:8px;font-size:0.78rem;">📄 Baixar PDF</a>
              ${!aprov ? `<a href="https://klimatek.com.br/?orc=${encodeURIComponent(orc.id)}" target="_blank" rel="noopener" class="crm-action-btn" style="flex:1;justify-content:center;text-decoration:none;padding:8px;font-size:0.78rem;background:#dcfce7;border-color:#16a34a;color:#15803d;font-weight:700;">✍️ Aprovar</a>` : ''}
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
          ? `<a href="https://klimatek.com.br/?nf=${encodeURIComponent(os.id)}" target="_blank" rel="noopener" class="crm-action-btn" style="padding:6px 12px;font-size:0.76rem;background:#dcfce7;border-color:#16a34a;color:#15803d;text-decoration:none;font-weight:700;">🧾 Baixar Nota Fiscal</a>`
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
          acaoHtml: `<a href="https://klimatek.com.br/?orc=${encodeURIComponent(orc.id)}&pdf=1" target="_blank" rel="noopener" class="crm-action-btn" style="padding:6px 12px;font-size:0.76rem;text-decoration:none;font-weight:700;">📄 Ver Proposta PDF</a>`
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
      const urlBaseCert = isLocCert ? 'https://klimatek.com.br/' : (window.location.origin + window.location.pathname);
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
        ? '🔒 Dados pessoais protegidos (LGPD) — Acesse www.klimatek.com.br → Portal do Cliente'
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

    /* ============================================================
       ORÇAMENTO COM APROVAÇÃO DIGITAL EM 1 CLIQUE + ASSINATURA NO CELULAR
    ============================================================ */
    let orcAprovacaoAtual = null;
    let orcSigPronto = false;
    let orcSigDesenhando = false;
    let orcSigTemTraco = false;

    async function publicarOrcamentoNuvem(o) {
      if (!o || !o.id) return false;
      const payload = {
        id: o.id,
        cliente: o.cliente || '',
        telefone: o.telefone || '',
        email: o.email || '',
        endereco: o.endereco || '',
        data: o.data || o.dataEmissao || obterHojeISO(),
        dataEmissao: o.dataEmissao || o.data || obterHojeISO(),
        validade: o.validade || '15 dias',
        pagamento: o.pagamento || o.condicao || 'Pix / Cartão',
        condicao: o.pagamento || o.condicao || 'Pix / Cartão',
        garantia: o.garantia || '90 dias com QR Code',
        desconto: Number(o.desconto || 0),
        total: Number(o.total || 0),
        obs: o.obs || '',
        itens: o.itens || [],
        status: o.status || 'pendente',
        assinaturaCliente: o.assinaturaCliente || '',
        aprovadoDigitalEm: o.aprovadoDigitalEm || '',
        preferenciaData: o.preferenciaData || '',
        preferenciaObs: o.preferenciaObs || '',
        unidadePerfil: o.unidadePerfil || (typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : null)
      };
      try {
        const hdrs = typeof obterHeadersNuvem === 'function' ? obterHeadersNuvem(true) : { 'Content-Type': 'application/json' };
        const res = await fetch('/api/cloud/orcamento-publico/publicar', {
          method: 'POST',
          headers: hdrs,
          body: JSON.stringify(payload)
        });
        return res.ok;
      } catch (e) {
        return false;
      }
    }

    async function buscarOrcamentoNuvem(orcId) {
      if (!orcId) return null;
      try {
        const res = await fetch(`/api/cloud/orcamento-publico?id=${encodeURIComponent(orcId)}`);
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && data.orcamento && data.orcamento.id) {
          return data.orcamento;
        }
      } catch (e) {}
      return null;
    }

    function gerarLinkAprovacaoOrcamento(o) {
      publicarOrcamentoNuvem(o);
      const isLocal = window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const base = isLocal ? 'https://klimatek.com.br/' : (window.location.origin + window.location.pathname);
      return `${base}?orc=${encodeURIComponent(o.id)}`;
    }

    function compartilharLinkAprovacaoOrcamento(orcId) {
      const o = obterListaOrcamentos().find(item => item.id === orcId);
      if (!o) return;
      const link = gerarLinkAprovacaoOrcamento(o);
      const linkPdf = `${link}&pdf=1`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).catch(() => {});
      }
      const tel = (o.telefone || '').replace(/\D/g, '');
      const msg = `Olá *${o.cliente}*! ❄️\n\nSegue o seu *Orçamento AMPLIX (${o.id})* no valor de *${formatarMoedaBR(o.total)}*.\n\n📄 *Ver / Baixar PDF do Orçamento:*\n${linkPdf}\n\n✍️ *Aprovar e assinar em 1 clique pelo celular (Pix ou Cartão):*\n${link}\n\nQualquer dúvida estou à disposição!`;
      if (confirm(`🔗 Link de Aprovação Digital copiado!\n\nDeseja enviar agora mesmo no WhatsApp de ${o.cliente} pelo canal oficial ${AMPLIX_WA_FORMATADO}?`)) {
        abrirWhatsAppOficialCliente(o.telefone, msg, `Aprovação Digital ${o.id}`);
      }
    }

    function inicializarCanvasSigOrcCliente() {
      const cv = document.getElementById('canvas-sig-orc-cli');
      if (!cv) return;
      const rect = cv.getBoundingClientRect();
      if (rect.width > 0) {
        cv.width = Math.round(rect.width);
        cv.height = Math.round(rect.height || 140);
      }
      if (orcSigPronto) return;
      orcSigPronto = true;

      const getPos = (ev) => {
        const r = cv.getBoundingClientRect();
        const pt = ev.touches ? ev.touches[0] : ev;
        return { x: pt.clientX - r.left, y: pt.clientY - r.top };
      };
      const start = (ev) => {
        ev.preventDefault();
        orcSigDesenhando = true;
        orcSigTemTraco = true;
        const p = getPos(ev);
        const ctx = cv.getContext('2d');
        ctx.strokeStyle = '#0b1324';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        const st = document.getElementById('orc-cli-sig-status');
        if (st) st.textContent = '✅ Assinatura capturada';
      };
      const move = (ev) => {
        if (!orcSigDesenhando) return;
        ev.preventDefault();
        const p = getPos(ev);
        const ctx = cv.getContext('2d');
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };
      const stop = () => { orcSigDesenhando = false; };

      cv.addEventListener('mousedown', start);
      cv.addEventListener('mousemove', move);
      window.addEventListener('mouseup', stop);
      cv.addEventListener('touchstart', start, { passive: false });
      cv.addEventListener('touchmove', move, { passive: false });
      cv.addEventListener('touchend', stop);
    }

    function limparSigOrcCliente() {
      const cv = document.getElementById('canvas-sig-orc-cli');
      if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
      orcSigTemTraco = false;
      const st = document.getElementById('orc-cli-sig-status');
      if (st) st.textContent = 'Assine no quadro acima para validar a aprovação';
    }

    function abrirTelaAprovacaoOrcamentoCliente(orc) {
      orcAprovacaoAtual = orc;
      const localMatch = obterListaOrcamentos().find(o => o.id === orc.id);
      const jaAprovado = (localMatch && localMatch.status === 'aprovado') || orc.status === 'aprovado';

      const tit = document.getElementById('orc-cli-titulo');
      const det = document.getElementById('orc-cli-detalhes');
      const frm = document.getElementById('orc-cli-form-aprovacao');
      const cnf = document.getElementById('orc-cli-confirmado');

      if (tit) tit.textContent = `Orçamento ${orc.id} — ${orc.cliente}`;
      if (det) {
        const linhas = (orc.itens || []).map(it => `
          <tr>
            <td><strong>${escHtml(it.desc)}</strong></td>
            <td style="text-align:center;">${it.qtd}</td>
            <td style="text-align:right;">${formatarMoedaBR(it.unit)}</td>
            <td style="text-align:right;font-weight:700;">${formatarMoedaBR(Number(it.qtd) * Number(it.unit))}</td>
          </tr>
        `).join('');

        const uOrc = orc.unidadePerfil || (typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX', cnpj: '26.265.129/0001-15', endereco: 'Itobi - SP', whatsappAtendimento: '(11) 99869-5746' });
        const empTxt = [uOrc.nome || 'AMPLIX', uOrc.cnpj ? 'CNPJ ' + uOrc.cnpj : ''].filter(Boolean).join(' • ');
        const endTelTxt = [uOrc.endereco || uOrc.cidade, uOrc.whatsappAtendimento].filter(Boolean).join(' • ');
        det.innerHTML = `
          <div class="orc-cli-meta">
            <div><span>Cliente</span><strong>${escHtml(orc.cliente)}</strong></div>
            <div><span>Validade</span><strong>${escHtml(orc.validade || '15 dias')}</strong></div>
            <div><span>Pagamento</span><strong>${escHtml(orc.condicao || 'A combinar')}</strong></div>
            <div><span>Unidade Emissora</span><strong>${escHtml(empTxt)}</strong>${endTelTxt ? `<div style="font-size:0.72rem;color:#64748b;margin-top:2px;">${escHtml(endTelTxt)}</div>` : ''}</div>
          </div>
          <div style="overflow-x:auto;">
            <table class="orc-cli-table">
              <thead><tr><th>Serviço / Item</th><th style="text-align:center;">Qtd</th><th style="text-align:right;">Unit.</th><th style="text-align:right;">Subtotal</th></tr></thead>
              <tbody>${linhas}</tbody>
            </table>
          </div>
          ${Number(orc.desconto || 0) > 0 ? `<div style="text-align:right;font-size:0.8rem;color:#15803d;margin-top:6px;">Desconto aplicado: -${formatarMoedaBR(orc.desconto)}</div>` : ''}
          <div class="orc-cli-total-bar">
            <span>TOTAL DO ORÇAMENTO</span>
            <strong>${formatarMoedaBR(orc.total)}</strong>
          </div>
          <div style="margin-top:8px;">
            <button type="button" class="crm-action-btn" style="width:100%;justify-content:center;padding:9px;font-weight:700;background:#f0f9ff;border-color:#7dd3fc;color:#0369a1;" onclick="imprimirOrcamentoPDF(orcAprovacaoAtual, false)">
              📄 Baixar / Imprimir PDF Oficial do Orçamento
            </button>
          </div>
          ${orc.obs ? `<div style="font-size:0.78rem;color:#475569;margin-top:8px;background:#f8fafc;padding:8px 10px;border-radius:8px;border:1px solid #e2e8f0;">📝 <strong>Observações:</strong> ${escHtml(orc.obs)}</div>` : ''}
        `;
      }

      if (jaAprovado) {
        if (frm) frm.style.display = 'none';
        if (cnf) {
          cnf.style.display = 'block';
          const sigSrc = (localMatch && localMatch.assinaturaCliente) || orc.assinaturaCliente || '';
          cnf.innerHTML = `
            <div class="orc-cli-approved-box">
              <div style="font-family:var(--font-heading);font-size:0.95rem;font-weight:900;color:#15803d;">✅ ORÇAMENTO APROVADO DIGITALMENTE!</div>
              <p style="font-size:0.82rem;color:#334155;margin:6px 0;">Sua autorização já foi registrada no sistema da AMPLIX e nossa equipe técnica está programando o seu atendimento.</p>
              ${sigSrc ? `<img src="${sigSrc}" alt="Assinatura" style="max-height:70px;margin:8px auto;display:block;border-bottom:1px solid #cbd5e1;" />` : ''}
            </div>
          `;
        }
      } else {
        if (frm) frm.style.display = 'block';
        if (cnf) cnf.style.display = 'none';
        limparSigOrcCliente();
      }

      abrirModal('modal-aprovar-orcamento-cliente');
      if (!jaAprovado) setTimeout(inicializarCanvasSigOrcCliente, 120);
    }

    async function marcarPagamentoClienteOS(osId, refId, formaLabel) {
      if (!osId && !refId) return false;
      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      try {
        if (typeof sincronizarDaNuvem === 'function') await sincronizarDaNuvem(false);
      } catch (e) {}
      const listaOS = obterListaOS();
      const os = listaOS.find(o => (osId && o.id === osId) || (refId && o.modelo === refId));
      if (os) {
        os.pagamentoRecebidoCliente = true;
        os.pagamentoFormaCliente = formaLabel || 'Pix / Cartão';
        os.avisouKlimatek = true;
        os.avisouKlimatekEm = agoraStr;
        salvarListaOS(listaOS);
        return true;
      }
      return false;
    }

    async function registrarAvisoClienteOS(osId) {
      if (!osId) return;
      await marcarPagamentoClienteOS(osId, '', 'Pix / Cliente Avisou no WhatsApp');
      const btn = document.getElementById('btn-avisar-klimatek-wa');
      if (btn) btn.textContent = '✅ AMPLIX Avisada! Abrindo WhatsApp...';
    }

    async function confirmarAprovacaoDigitalCliente() {
      if (!orcAprovacaoAtual) return;
      if (!orcSigTemTraco) {
        alert('Por favor, faça sua assinatura no quadro acima antes de aprovar o orçamento.');
        return;
      }

      const cv = document.getElementById('canvas-sig-orc-cli');
      const sigData = cv ? cv.toDataURL('image/png') : '';
      const prefData = document.getElementById('orc-cli-pref-data')?.value || obterHojeISO();
      const prefObs  = (document.getElementById('orc-cli-pref-obs')?.value || '').trim();
      const agoraStr = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

      const btnConf = document.querySelector('#orc-cli-form-aprovacao button[onclick*="confirmarAprovacaoDigitalCliente"]');
      const txtOrigBtn = btnConf ? btnConf.textContent : '';
      if (btnConf) { btnConf.disabled = true; btnConf.textContent = '⏳ Registrando aprovação na nuvem...'; }

      let osId = `OS-${new Date().getFullYear()}-${Math.floor(Math.random() * 899) + 100}`;
      let uPerf = orcAprovacaoAtual.unidadePerfil || (typeof obterCabecalhoUnidadePDF === 'function' ? obterCabecalhoUnidadePDF() : { nome: 'AMPLIX', whatsappAtendimento: '(11) 99869-5746' });
      let whatsappDestino = String(uPerf.whatsappAtendimento || '5511998695746').replace(/\D/g, '');
      if (whatsappDestino.length >= 10 && !whatsappDestino.startsWith('55')) whatsappDestino = '55' + whatsappDestino;
      if (!whatsappDestino) whatsappDestino = '5511998695746';

      // 1. Grava aprovação + assinatura + O.S. direto no servidor na unidade correta (Matriz ou Filial)
      try {
        const res = await fetch('/api/cloud/orcamento-publico/aprovar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: orcAprovacaoAtual.id,
            assinaturaCliente: sigData,
            preferenciaData: prefData,
            preferenciaObs: prefObs
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          if (data.osId) osId = data.osId;
          if (data.unidadePerfil) uPerf = data.unidadePerfil;
          if (data.whatsappDestino) whatsappDestino = data.whatsappDestino;
        }
      } catch (e) {
        console.warn('Falha ao aprovar via servidor:', e);
      } finally {
        if (btnConf) { btnConf.disabled = false; btnConf.textContent = txtOrigBtn; }
      }

      // 2. Atualiza cache local se o dispositivo estiver logado no ERP
      try {
        const listaOrc = obterListaOrcamentos();
        const idx = listaOrc.findIndex(o => o.id === orcAprovacaoAtual.id);
        if (idx !== -1) {
          listaOrc[idx] = { ...listaOrc[idx], status: 'aprovado', assinaturaCliente: sigData, aprovadoDigitalEm: agoraStr, preferenciaData: prefData, preferenciaObs: prefObs, osIdGerada: osId };
          localStorage.setItem('klimatek_orcamentos_db', JSON.stringify(listaOrc));
        }
      } catch (e) {}

      const nomeUnidade = uPerf.nome || 'AMPLIX';
      const frm = document.getElementById('orc-cli-form-aprovacao');
      const cnf = document.getElementById('orc-cli-confirmado');
      if (frm) frm.style.display = 'none';
      if (cnf) {
        const msgWa = encodeURIComponent(`Olá *${nomeUnidade}*! Acabei de aprovar e assinar digitalmente o Orçamento *${orcAprovacaoAtual.id}* (${formatarMoedaBR(orcAprovacaoAtual.total)})! O.S.: ${osId} • Melhor data: ${formatarDataBR(prefData)}. ${prefObs}`);
        const blocoPag = typeof renderizarBlocoPagamentoPixMP === 'function'
          ? renderizarBlocoPagamentoPixMP(orcAprovacaoAtual.id, Number(orcAprovacaoAtual.total || 0), orcAprovacaoAtual.cliente, osId)
          : '';
        cnf.style.display = 'block';
        cnf.innerHTML = `
          <div class="orc-cli-approved-box">
            <div style="font-family:var(--font-heading);font-size:1rem;font-weight:900;color:#15803d;">🎉 APROVAÇÃO CONFIRMADA COM SUCESSO!</div>
            <p style="font-size:0.84rem;color:#334155;margin:8px 0;">Ordem de Serviço <strong>${osId}</strong> gerada automaticamente no painel da unidade <strong>${escHtml(nomeUnidade)}</strong>!</p>
            ${sigData ? `<img src="${sigData}" alt="Assinatura" style="max-height:70px;margin:8px auto;display:block;border-bottom:1px solid #cbd5e1;" />` : ''}
            ${blocoPag}
            <a id="btn-avisar-klimatek-wa" href="https://wa.me/${whatsappDestino}?text=${msgWa}" target="_blank" rel="noopener" onclick="registrarAvisoClienteOS('${osId}')" class="btn-emitir" style="display:inline-flex;justify-content:center;width:100%;margin-top:12px;background:linear-gradient(135deg,#25d366,#16a34a);text-decoration:none;">
              💬 Avisar ${escHtml(nomeUnidade)} no WhatsApp Agora
            </a>
          </div>
        `;
      }
    }

    /* ============================================================
       PIX AUTOMÁTICO (PADRÃO BANCO CENTRAL EMV/BR CODE) + MERCADO PAGO
    ============================================================ */
    const PAGAMENTOS_PADRAO = {
      pixChave: '26265129000115',
      pixNome: 'AMPLIX CLIMATIZACAO',
      pixCidade: 'ITOBI',
      mpLink: '',
      mpParcelas: 12
    };

    function obterConfigPagamentos() {
      try {
        const cfg = JSON.parse(localStorage.getItem('klimatek_pagamentos_cfg') || 'null');
        return cfg && cfg.pixChave ? { ...PAGAMENTOS_PADRAO, ...cfg } : PAGAMENTOS_PADRAO;
      } catch (e) { return PAGAMENTOS_PADRAO; }
    }

    function abrirModalConfigPagamentos() {
      const cfg = obterConfigPagamentos();
      document.getElementById('cfg-pix-chave').value = cfg.pixChave || '';
      document.getElementById('cfg-pix-nome').value = cfg.pixNome || 'AMPLIX CLIMATIZACAO';
      document.getElementById('cfg-pix-cidade').value = cfg.pixCidade || 'ITOBI';
      document.getElementById('cfg-mp-link').value = cfg.mpLink || '';
      document.getElementById('cfg-mp-parcelas').value = String(cfg.mpParcelas || 12);
      abrirModal('modal-config-pagamentos');
    }

    function salvarConfigPagamentos(e) {
      e.preventDefault();
      const cfg = {
        pixChave: (document.getElementById('cfg-pix-chave').value || '').trim(),
        pixNome: (document.getElementById('cfg-pix-nome').value || 'AMPLIX CLIMATIZACAO').trim().toUpperCase().slice(0, 25),
        pixCidade: (document.getElementById('cfg-pix-cidade').value || 'ITOBI').trim().toUpperCase().slice(0, 15),
        mpLink: (document.getElementById('cfg-mp-link').value || '').trim(),
        mpParcelas: Number(document.getElementById('cfg-mp-parcelas').value || 12)
      };
      localStorage.setItem('klimatek_pagamentos_cfg', JSON.stringify(cfg));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_pagamentos_cfg', cfg);
      if (typeof registrarAuditoria === 'function') registrarAuditoria('CONFIG_PAGAMENTOS', `Pix: ${cfg.pixChave} | MP: ${cfg.mpLink ? 'Ativo' : 'Sob consulta'}`);
      fecharModal('modal-config-pagamentos');
      alert('✅ Configurações de Pix e Mercado Pago salvas e sincronizadas!');
    }

    function normalizarTextoPix(str, maxLen) {
      return String(str || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Za-z0-9 ]/g, '')
        .trim().toUpperCase().slice(0, maxLen) || 'AMPLIX';
    }

    function campoEMV(id, valor) {
      const s = String(valor || '');
      return id + String(s.length).padStart(2, '0') + s;
    }

    function crc16CCITT(str) {
      let crc = 0xFFFF;
      for (let i = 0; i < str.length; i++) {
        crc ^= str.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
          crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
          crc &= 0xFFFF;
        }
      }
      return crc.toString(16).toUpperCase().padStart(4, '0');
    }

    function gerarPayloadPixBRCode(valorNum, txidRef) {
      const cfg = obterConfigPagamentos();
      const chave = String(cfg.pixChave || '').trim();
      const nome = normalizarTextoPix(cfg.pixNome || 'AMPLIX CLIMATIZACAO', 25);
      const cidade = normalizarTextoPix(cfg.pixCidade || 'ITOBI', 15);
      const txid = String(txidRef || 'AMPLIX').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || 'AMPLIX';

      const mai = campoEMV('00', 'br.gov.bcb.pix') + campoEMV('01', chave);
      let payload =
        campoEMV('00', '01') +
        campoEMV('26', mai) +
        campoEMV('52', '0000') +
        campoEMV('53', '986');
      if (Number(valorNum) > 0) {
        payload += campoEMV('54', Number(valorNum).toFixed(2));
      }
      payload +=
        campoEMV('58', 'BR') +
        campoEMV('59', nome) +
        campoEMV('60', cidade) +
        campoEMV('62', campoEMV('05', txid)) +
        '6304';
      return payload + crc16CCITT(payload);
    }

    function copiarCodigoPix(codigo, btnEl, osId = '') {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(codigo).catch(() => {});
      }
      if (osId && typeof marcarPagamentoClienteOS === 'function') {
        marcarPagamentoClienteOS(osId, '', '🟢 Pix (Copia e Cola)');
      }
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✅ Código Pix Copiado!';
        setTimeout(() => { btnEl.textContent = orig; }, 2200);
      } else {
        alert('✅ Código Pix (Copia e Cola) copiado!');
      }
    }

    async function iniciarCheckoutMercadoPago(refId, valorNum, clienteNome, btnEl, osId = '') {
      const cfg = obterConfigPagamentos();
      const maxP = Number(cfg.mpParcelas || 12);
      const origTxt = btnEl ? btnEl.textContent : '💳 Parcelar no Cartão';
      if (btnEl) {
        btnEl.disabled = true;
        btnEl.textContent = '⏳ Abrindo Mercado Pago...';
      }

      try {
        const res = await fetch('/api/mp/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            refId: String(refId || 'AMPLIX'),
            osId: String(osId || ''),
            valor: Number(valorNum || 0),
            cliente: String(clienteNome || 'Cliente'),
            parcelas: maxP
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data && data.ok && data.init_point) {
          window.location.href = data.init_point;
          return;
        }
        if (cfg.mpLink) {
          window.open(cfg.mpLink, '_blank', 'noopener');
          return;
        }
      } catch (e) {
        if (cfg.mpLink) {
          window.open(cfg.mpLink, '_blank', 'noopener');
          return;
        }
      } finally {
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.textContent = origTxt;
        }
      }

      const waCardMsg = encodeURIComponent(`Olá AMPLIX! Quero parcelar no cartão (Mercado Pago) o orçamento/serviço *${refId}* no valor de *${formatarMoedaBR(valorNum)}*.`);
      window.open(`https://wa.me/${AMPLIX_WA_NUM_OFICIAL}?text=${waCardMsg}`, '_blank', 'noopener');
    }

    function renderizarBlocoPagamentoPixMP(refId, valorNum, clienteNome, osId = '') {
      const cfg = obterConfigPagamentos();
      const brcode = gerarPayloadPixBRCode(valorNum, refId);
      const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=6&data=${encodeURIComponent(brcode)}`;
      const maxP = Number(cfg.mpParcelas || 12);
      const parcelaEst = valorNum > 0 ? formatarMoedaBR(valorNum / maxP) : '';
      const safeRef = String(refId || 'AMPLIX').replace(/'/g, '');
      const safeCli = String(clienteNome || 'Cliente').replace(/'/g, '');
      const safeOs  = String(osId || '').replace(/'/g, '');

      return `
        <div class="pix-mp-card">
          <div class="pix-mp-head">💳 Pague Agora — Pix (Taxa Zero) ou Cartão Parcelado</div>
          <div class="pix-mp-grid">
            <div class="pix-qr-col">
              <img src="${qrImg}" alt="QR Code Pix AMPLIX" class="pix-qr-img" />
              <span style="font-size:0.7rem;color:#475569;font-weight:700;">Aponte a câmera do app do seu banco</span>
            </div>
            <div class="pix-actions-col">
              <div style="font-size:0.74rem;color:#334155;text-align:left;margin-bottom:6px;">
                <strong>Chave Pix:</strong> ${escHtml(cfg.pixChave)}<br/>
                <strong>Valor exato:</strong> <span style="color:#15803d;font-weight:800;">${formatarMoedaBR(valorNum)}</span>
              </div>
              <button type="button" class="pix-copy-btn" onclick="copiarCodigoPix('${brcode.replace(/'/g, '')}', this, '${safeOs}')">
                📋 Copiar Pix (Copia e Cola)
              </button>
              <button type="button" class="mp-card-btn" style="border:none;cursor:pointer;" onclick="iniciarCheckoutMercadoPago('${safeRef}', ${Number(valorNum || 0)}, '${safeCli}', this, '${safeOs}')">
                💳 Parcelar no Cartão
              </button>
              ${parcelaEst ? `<div style="font-size:0.7rem;color:#64748b;margin-top:4px;">Estimativa: até ${maxP}x de ${parcelaEst} no cartão</div>` : ''}
            </div>
          </div>
        </div>
      `;
    }

    function abrirModalCobrancaPix(refId, valorNum, clienteNome, telCliente) {
      const tit = document.getElementById('pix-cob-titulo');
      const val = document.getElementById('pix-cob-valor');
      const body = document.getElementById('pix-cob-body');
      if (tit) tit.textContent = `${refId} — ${clienteNome || 'Cliente'}`;
      if (val) val.textContent = formatarMoedaBR(valorNum || 0);
      if (body) {
        const brcode = gerarPayloadPixBRCode(valorNum, refId);
        const cfg = obterConfigPagamentos();
        const tel = String(telCliente || '').replace(/\D/g, '');
        const msgCob = `Olá *${clienteNome || 'Cliente'}*! ❄️\n\nSegue os dados para pagamento da *AMPLIX Climatização* (${refId}) no valor de *${formatarMoedaBR(valorNum)}*:\n\n🟢 *PIX COPIA E COLA (Taxa Zero):*\n${brcode}\n\n${cfg.mpLink ? `💳 *PARCELAR NO CARTÃO (Mercado Pago até ${cfg.mpParcelas}x):*\n${cfg.mpLink}\n\n` : `💳 *Quer parcelar em até ${cfg.mpParcelas}x no cartão?* Responda aqui que enviamos seu link do Mercado Pago!\n\n`}Obrigado pela preferência!`;
        const waUrl = montarUrlWhatsAppPadrao(telCliente, msgCob);

        body.innerHTML = renderizarBlocoPagamentoPixMP(refId, valorNum, clienteNome) + `
          <div style="font-size:0.72rem;font-weight:700;color:#15803d;text-align:center;margin-top:10px;">
            📲 Canal Oficial de Envio: <strong>${AMPLIX_WA_FORMATADO}</strong>
          </div>
          <a href="${waUrl}" target="_blank" rel="noopener" class="btn-emitir" style="display:inline-flex;justify-content:center;width:100%;margin-top:6px;background:linear-gradient(135deg,#25d366,#16a34a);text-decoration:none;">
            💬 Enviar Cobrança Pix + Cartão no WhatsApp
          </a>
        `;
      }
      abrirModal('modal-cobranca-pix');
    }

    /* ================= ASSISTENTE IA EXCLUSIVO DOS TÉCNICOS (API /api/ai/tecnico) ================= */
    let botTecnicoHistorico = [];
    let botTecnicoUsuarioAtual = '';

    function resetarEstadoBotTecnico() {
      botTecnicoHistorico = [];
      botTecnicoUsuarioAtual = '';
      const box = document.getElementById('bot-tec-mensagens');
      if (box) box.innerHTML = '';
    }

    function obterMinhasOSIsoladasTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return [];
      const userId = String(tecnicoLogado.usuario || '').toLowerCase();
      const nomeTec = String(tecnicoLogado.nome || '').toLowerCase();
      return obterListaOS().filter(o => {
        if (!o) return false;
        const tid = String(o.tecnicoId || '').toLowerCase();
        const tnome = String(o.tecnicoNome || o.tecnico || '').toLowerCase();
        return (userId && tid === userId) || (nomeTec && tnome === nomeTec);
      });
    }

    function montarContextoBotTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return null;
      const hojeISO = obterHojeISO();
      const agora = new Date();
      const diasSemana = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
      const minhasOS = obterMinhasOSIsoladasTecnico();

      // Sanitiza estritamente: ZERO telefone de cliente, ZERO valor financeiro, ZERO status de pagamento
      const osSanitizadas = minhasOS.map(o => ({
        id: o.id || '',
        cliente: o.cliente || '',
        endereco: o.endereco || 'Não informado',
        servico: o.tipoServ || o.servico || '',
        descricao: o.desc || o.observacoes || '',
        equipamento: [o.marca, o.modelo, o.tipoEq].filter(Boolean).join(' ') || o.equipamento || '',
        btus: o.btu || o.btus || '',
        prioridade: o.prioridade || 'normal',
        status: o.status || 'aberto',
        dataAgendada: o.dataAgendada || '',
        horaAgendada: o.horaAgendada || '',
        emTrajeto: Boolean(o.status === 'andamento' && !o.checkinHora),
        inicioAtendimentoEm: o.inicioAtendimentoEm || '',
        noLocalChegadaHora: o.checkinHora || '',
        foraDoServico: Boolean(o.foraDoServico),
        gpsEntradaRegistrado: Boolean(o.checkinGps && o.checkinGps.lat),
        gpsSaidaRegistrado: Boolean(o.checkoutGps && o.checkoutGps.lat),
        obsOrcamento: o.obsOrcamento || '',
        infoAdicionaisGerente: o.infoAdicionaisGerente || '',
        mensagensNaoLidasGerencia: Boolean(o.histNaoLidaTecnico || o.infoAdicionaisNaoLida),
        laudoEnviadoCentral: o.laudoStatusCentral || ''
      }));

      const pendentes = osSanitizadas
        .filter(o => o.status !== 'finalizado')
        .sort((a, b) => ((a.dataAgendada || '9999-99-99') + ' ' + (a.horaAgendada || '23:59')).localeCompare((b.dataAgendada || '9999-99-99') + ' ' + (b.horaAgendada || '23:59')));

      const agendaHoje = osSanitizadas.filter(o => (o.dataAgendada || '') === hojeISO);
      const emAndamento = pendentes.find(o => o.status === 'andamento');
      const proximaOS = emAndamento || pendentes[0] || null;

      const lembretes = [];
      pendentes.forEach(o => {
        if (o.prioridade === 'urgente') {
          lembretes.push(`URGENTE: ${o.id} (${o.cliente}) em ${o.dataAgendada || 'sem data'} ${o.horaAgendada || ''}`);
        }
        if (o.status === 'andamento' && !o.noLocalChegadaHora) {
          lembretes.push(`Check-in GPS pendente na ${o.id} (${o.cliente}) — clicar em "Cheguei no Serviço".`);
        }
        if (o.mensagensNaoLidasGerencia) {
          lembretes.push(`Nova mensagem da Gerência no Histórico da ${o.id} (${o.cliente}).`);
        }
        if (o.obsOrcamento) {
          lembretes.push(`Obs. do Orçamento na ${o.id} (${o.cliente}): ${o.obsOrcamento}`);
        }
        if (o.infoAdicionaisGerente) {
          lembretes.push(`Orientação da Gerência na ${o.id} (${o.cliente}): ${o.infoAdicionaisGerente}`);
        }
      });

      return {
        tecnico: {
          nome: tecnicoLogado.nome || '',
          titulo: tecnicoLogado.titulo || 'Técnico de Campo'
        },
        dataAtual: {
          iso: hojeISO,
          formatada: agora.toLocaleDateString('pt-BR'),
          diaSemana: diasSemana[agora.getDay()],
          horaAtual: agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        },
        resumo: {
          totalMinhasOS: osSanitizadas.length,
          pendentes: pendentes.length,
          agendadasHoje: agendaHoje.length,
          finalizadas: osSanitizadas.filter(o => o.status === 'finalizado').length
        },
        proximaOS,
        agendaHoje,
        osPendentesECalendario: pendentes.slice(0, 25),
        osFinalizadasRecentes: osSanitizadas.filter(o => o.status === 'finalizado').slice(0, 5),
        lembretesAutomaticos: lembretes.slice(0, 15)
      };
    }

    function adicionarMensagemBotTecnico(role, texto, isTemp) {
      const box = document.getElementById('bot-tec-mensagens');
      if (!box) return null;
      const div = document.createElement('div');
      div.className = 'bot-tec-msg ' + (role === 'user' ? 'user' : 'bot');
      if (isTemp) div.dataset.temp = '1';
      div.textContent = texto;
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
      return div;
    }

    function inicializarBotTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const ctx = montarContextoBotTecnico();
      if (!ctx) return;

      const tit = document.getElementById('bot-tec-nome-titulo');
      if (tit) tit.textContent = ctx.tecnico.nome || 'Técnico';

      const strip = document.getElementById('bot-tec-resumo-strip');
      if (strip) {
        const proxTxt = ctx.proximaOS
          ? `${ctx.proximaOS.id} • ${ctx.proximaOS.cliente}${ctx.proximaOS.horaAgendada ? ' (' + ctx.proximaOS.horaAgendada + ')' : ''}`
          : 'Nenhuma O.S. pendente';
        const hojeTxt = `${ctx.resumo.agendadasHoje} atendimento(s) hoje`;
        const lembTxt = `${ctx.lembretesAutomaticos.length} alerta(s) nas suas O.S.`;
        strip.innerHTML = `
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">📋 Próxima O.S.</div>
            <div class="bot-tec-kpi-val" title="${escHtml(proxTxt)}">${escHtml(proxTxt)}</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">📅 Agenda de Hoje</div>
            <div class="bot-tec-kpi-val">${escHtml(hojeTxt)}</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">🔔 Lembretes Ativos</div>
            <div class="bot-tec-kpi-val">${escHtml(lembTxt)}</div>
          </div>
        `;
      }

      const badge = document.getElementById('badge-bot-tec-lembretes');
      if (badge) {
        badge.textContent = ctx.lembretesAutomaticos.length > 0 ? String(ctx.lembretesAutomaticos.length) : 'IA';
      }

      const chaveUser = String(tecnicoLogado.usuario || tecnicoLogado.nome || '');
      const box = document.getElementById('bot-tec-mensagens');
      if (botTecnicoUsuarioAtual !== chaveUser || (box && box.children.length === 0)) {
        botTecnicoUsuarioAtual = chaveUser;
        botTecnicoHistorico = [];
        if (box) box.innerHTML = '';

        let saudacao = `Olá, ${ctx.tecnico.nome}! Sou seu Copiloto IA exclusivo de campo.\n`;
        if (ctx.proximaOS) {
          const dataFmt = ctx.proximaOS.dataAgendada ? ctx.proximaOS.dataAgendada.split('-').reverse().join('/') : 'sem data';
          saudacao += `\n📌 Sua próxima O.S.: ${ctx.proximaOS.id} — ${ctx.proximaOS.cliente} (${dataFmt}${ctx.proximaOS.horaAgendada ? ' às ' + ctx.proximaOS.horaAgendada : ''}).`;
          if (ctx.proximaOS.obsOrcamento) {
            saudacao += `\n⚠️ Lembrete da O.S.: ${ctx.proximaOS.obsOrcamento}`;
          }
        } else {
          saudacao += `\n✅ Você não tem nenhuma O.S. pendente no momento.`;
        }
        saudacao += `\n\nPode perguntar sobre sua agenda, próxima O.S. ou observações técnicas!`;
        adicionarMensagemBotTecnico('bot', saudacao, false);
      }
    }

    function reiniciarChatBotTecnico() {
      resetarEstadoBotTecnico();
      inicializarBotTecnico();
    }

    async function enviarPerguntaBotTecnico(textoForcado) {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const inp = document.getElementById('bot-tec-input');
      const btn = document.getElementById('bot-tec-btn-enviar');
      const pergunta = String(textoForcado || (inp ? inp.value : '') || '').trim();
      if (!pergunta) return;
      if (inp && !textoForcado) inp.value = '';

      adicionarMensagemBotTecnico('user', pergunta, false);
      const typingEl = adicionarMensagemBotTecnico('bot', '⏳ Consultando suas O.S. e calendário...', true);
      if (btn) btn.disabled = true;

      try {
        const contextoTecnico = montarContextoBotTecnico();
        const res = await fetch('/api/ai/tecnico', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pergunta,
            contextoTecnico,
            historico: botTecnicoHistorico.slice(-8)
          })
        });
        const data = await res.json().catch(() => ({}));
        if (typingEl) typingEl.remove();

        if (!res.ok || !data.ok) {
          const msgErr = data.notConfigured
            ? '⚙️ A API exclusiva dos técnicos (AI_TECNICO_API_KEY) ainda não foi configurada pela Gerência.'
            : ('⚠️ Não consegui responder agora: ' + (data.error || 'erro de conexão.'));
          adicionarMensagemBotTecnico('bot', msgErr, false);
          return;
        }

        const resp = String(data.resposta || '').trim();
        adicionarMensagemBotTecnico('bot', resp, false);
        botTecnicoHistorico.push({ role: 'user', texto: pergunta });
        botTecnicoHistorico.push({ role: 'bot', texto: resp });
        if (botTecnicoHistorico.length > 16) botTecnicoHistorico = botTecnicoHistorico.slice(-16);
      } catch (err) {
        if (typingEl) typingEl.remove();
        adicionarMensagemBotTecnico('bot', '⚠️ Sem conexão com o servidor da IA. Verifique sua internet e tente novamente.', false);
      } finally {
        if (btn) btn.disabled = false;
        if (inp) inp.focus();
      }
    }

    /* ================= IA EXECUTIVA EXCLUSIVA DA GERÊNCIA (API /api/ai/gerencia) ================= */
    let botGerenciaHistorico = [];

    function resetarEstadoBotGerencia() {
      botGerenciaHistorico = [];
      const box = document.getElementById('bot-ger-mensagens');
      if (box) box.innerHTML = '';
    }

    function buscarRegistrosRelevantesGerencia(pergunta, dados) {
      const qRaw = String(pergunta || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const stop = new Set(['qual','quais','como','esta','estao','para','sobre','tudo','todos','todas','esse','essa','isso','aqui','hoje','ontem','agora','quero','saber','fazer','onde','quando','quem','porque','mais','menos','muito','pouco','pelo','pela','pelos','pelas','com','sem','dos','das','nos','nas','uma','uns','umas','que','por','meu','minha','meus','minhas','nosso','nossa','gerente','sistema','klimatek','resumo','geral','executivo','quanto','quantos','quantas','total','valor','valores','lista','liste','mostre','mostrar']);
      const mesesMap = {
        janeiro: '-01-', fevereiro: '-02-', marco: '-03-', abril: '-04-', maio: '-05-', junho: '-06-',
        julho: '-07-', agosto: '-08-', setembro: '-09-', outubro: '-10-', novembro: '-11-', dezembro: '-12-'
      };
      const rawTokens = qRaw.split(/[^a-z0-9-]+/).filter(t => t.length >= 2 && !stop.has(t));
      const tokens = [];
      rawTokens.forEach(t => {
        if (mesesMap[t]) tokens.push(mesesMap[t]);
        else if (t.length >= 3 || /^\d+$/.test(t)) tokens.push(t);
      });
      const uniqTokens = [...new Set(tokens)].slice(0, 10);
      if (uniqTokens.length === 0) return null;

      // Pontuação por relevância: registros que batem em MAIS palavras-chave vêm sempre primeiro!
      const filtrarRanqueado = (arr, max) => {
        const scored = [];
        for (const obj of (arr || [])) {
          const txt = JSON.stringify(obj || {}).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          let score = 0;
          for (const tok of uniqTokens) {
            if (txt.includes(tok)) score++;
          }
          if (score > 0) scored.push({ obj, score });
        }
        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, max).map(s => s.obj);
      };

      const osMatch = filtrarRanqueado(dados.listaOS, 20).map(o => ({
        id: o.id, cliente: o.cliente, telefone: o.telefone || '', endereco: o.endereco || '',
        tecnico: o.tecnicoNome || o.tecnico || o.tecnicoId || '', data: o.dataAgendada || '', hora: o.horaAgendada || '',
        status: o.status, arquivada: Boolean(o.arquivada), prioridade: o.prioridade || 'normal', servico: o.tipoServ || o.servico || '',
        equipamento: [o.marca, o.modelo, o.btu].filter(Boolean).join(' ') || o.equipamento || '',
        valorFinal: Number(o.valorFinal || o.valor || 0),
        desconto: Number(o.descontoValor || 0),
        pagamentoConfirmado: Boolean(o.pagamentoOk || o.pagamentoAprovadoMP || o.pagamentoRecebidoCliente || o.pagamentoConfirmado),
        origemOrcamento: o.origemOrcamentoId || (String(o.modelo || '').startsWith('ORC-') ? o.modelo : ''),
        emitirNF: Boolean(o.emitirNF === true || o.emitirNF === 'sim'),
        nfAnexada: Boolean(o.nfArquivoNome || o.nfAnexoData || o.nfAnexoUrl),
        laudoStatusCentral: o.laudoStatusCentral || '',
        obsOrcamento: o.obsOrcamento || '',
        obsFinaisGerente: o.obsFinaisGerente || o.infoAdicionaisGerente || '',
        veiculo: [o.veiculoCarro, o.veiculoCor, o.veiculoPlaca].filter(Boolean).join(' / ')
      }));

      const crmMatch = filtrarRanqueado(dados.listaCRM, 15).map(c => ({
        nome: c.nome || '', telefone: c.telefone || '', email: c.email || '',
        documento: c.cpfCnpj || c.cpf || c.documento || '', tipo: c.tipoPessoa || c.tipo || '',
        estagio: c.statusFunil || c.estagio || c.status || '',
        origem: c.origem || '', endereco: c.endereco || '', obs: c.obs || ''
      }));

      const finMatch = filtrarRanqueado(dados.listaFin, 20).map(f => ({
        desc: f.desc || f.descricao || '', cliente: f.cliente || '', tipo: f.tipo,
        status: f.status, valor: Number(f.valor || 0), forma: f.forma || '', data: f.data || ''
      }));

      const orcMatch = filtrarRanqueado(dados.listaOrc, 15).map(o => ({
        id: o.id || '', cliente: o.cliente || '', valor: Number(o.total || o.valor || 0),
        desconto: Number(o.descontoValor || 0),
        status: o.status || '', data: o.dataEmissao || o.data || '', obs: o.obs || ''
      }));

      const laudosMatch = filtrarRanqueado(dados.listaLaudos, 12).map(l => ({
        id: l.numLaudo || l.id || '', cliente: l.cliente || '',
        equipamento: [l.marca, l.modelo, l.btu].filter(Boolean).join(' ') || l.equipamento || '',
        tecnico: l.tecnico || '', data: l.dataServStr || l.data || '',
        proxManut: l.pmocProxData || l.proxManut || '', garantia: l.dataFimFmt || l.garantia || ''
      }));

      const contratosMatch = filtrarRanqueado(dados.listaContratos, 10);
      const estoqueMatch = filtrarRanqueado(dados.listaEstoque, 10);

      const totalEncontrados = osMatch.length + crmMatch.length + finMatch.length + orcMatch.length + laudosMatch.length + contratosMatch.length + estoqueMatch.length;
      if (totalEncontrados === 0) return null;

      return {
        termosBuscados: uniqTokens,
        osEncontradas: osMatch,
        crmEncontrados: crmMatch,
        financeiroEncontrados: finMatch,
        orcamentosEncontrados: orcMatch,
        laudosEncontrados: laudosMatch,
        contratosEncontrados: contratosMatch,
        estoqueEncontrados: estoqueMatch
      };
    }

    function montarContextoBotGerencia(perguntaAtual) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return null;
      const hojeISO = obterHojeISO();
      const agora = new Date();
      const mesAtualPrefix = hojeISO.slice(0, 7);
      const dtMesAnt = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
      const mesAnteriorPrefix = `${dtMesAnt.getFullYear()}-${String(dtMesAnt.getMonth() + 1).padStart(2, '0')}`;
      const diasSemana = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

      const listaOS = typeof obterListaOS === 'function' ? obterListaOS() : [];
      const listaCRM = typeof obterListaCRM === 'function' ? obterListaCRM() : [];
      const listaFin = typeof obterListaFinanceiro === 'function' ? obterListaFinanceiro() : [];
      const listaOrc = typeof obterListaOrcamentos === 'function' ? obterListaOrcamentos() : [];
      const listaContratos = typeof obterListaContratosPMOC === 'function' ? obterListaContratosPMOC() : [];
      const listaEstoque = typeof obterListaEstoque === 'function' ? obterListaEstoque() : [];
      const listaEquipe = typeof obterListaTecnicos === 'function' ? obterListaTecnicos() : [];
      let listaLaudos = [];
      try {
        const dbL = JSON.parse(localStorage.getItem('klimatek_laudos_db') || '{}');
        listaLaudos = Object.keys(dbL).map(k => ({ id: k, ...(dbL[k] || {}) }));
      } catch (e) {}
      let listaAvaliacoes = [];
      try {
        listaAvaliacoes = typeof obterAvaliacoes === 'function' ? obterAvaliacoes() : JSON.parse(localStorage.getItem('klimatek_avaliacoes_db') || '[]');
      } catch (e) {}
      let listaAuditoria = [];
      try {
        listaAuditoria = JSON.parse(localStorage.getItem('klimatek_auditoria_db') || '[]');
      } catch (e) {}

      // 1. O.S. & Produtividade por Técnico (campos reais do ERP AMPLIX, separando ativas vs arquivadas)
      const osArquivadas = listaOS.filter(o => o.arquivada === true);
      const osVisiveis = listaOS.filter(o => o.arquivada !== true);
      const osAbertas = osVisiveis.filter(o => o.status === 'aberto');
      const osAndamento = osVisiveis.filter(o => o.status === 'andamento');
      const osFinalizadas = listaOS.filter(o => o.status === 'finalizado');
      const osHoje = osVisiveis.filter(o => (o.dataAgendada || '') === hojeISO);
      const osUrgentes = osVisiveis.filter(o => o.status !== 'finalizado' && o.prioridade === 'urgente');
      const osEmTrajeto = osVisiveis.filter(o => o.status === 'andamento' && !o.checkinHora);
      const osForaDoServico = osVisiveis.filter(o => o.foraDoServico === true && o.status !== 'finalizado');
      const osComMsgNaoLida = osVisiveis.filter(o => Boolean(o.msgNaoLidaGerente));
      const osAguardandoPgto = osVisiveis.filter(o => {
        const veioOrc = Boolean(o.origemOrcamentoId || String(o.modelo || '').startsWith('ORC-') || String(o.desc || '').includes('APROVADO DIGITALMENTE'));
        const estaPago = Boolean(o.pagamentoOk || o.pagamentoAprovadoMP || o.pagamentoRecebidoCliente || o.pagamentoConfirmado);
        return veioOrc && !estaPago;
      });
      const osNFPendente = listaOS.filter(o => (o.emitirNF === true || o.emitirNF === 'sim') && !o.nfArquivoNome && !o.nfAnexoData && !o.nfAnexoUrl);
      const osLaudosRevisao = listaOS.filter(o => o.laudoStatusCentral === 'pendente');

      const produtividadeTecnicos = {};
      listaOS.forEach(o => {
        const t = o.tecnicoNome || o.tecnico || o.tecnicoId || 'Sem técnico';
        if (!produtividadeTecnicos[t]) produtividadeTecnicos[t] = { abertas: 0, emAndamento: 0, finalizadas: 0, urgentes: 0, foraDoServico: 0 };
        if (o.status === 'finalizado') produtividadeTecnicos[t].finalizadas++;
        else if (o.status === 'andamento') produtividadeTecnicos[t].emAndamento++;
        else produtividadeTecnicos[t].abertas++;
        if (o.status !== 'finalizado' && o.prioridade === 'urgente') produtividadeTecnicos[t].urgentes++;
        if (o.status !== 'finalizado' && o.foraDoServico) produtividadeTecnicos[t].foraDoServico++;
      });

      // 2. Financeiro, Série Mensal (6 meses), Formas de Pagamento, Conversão de Orçamentos & Top Clientes
      const receitasPagasArr = listaFin.filter(f => f.tipo === 'receita' && f.status === 'pago');
      const recPagas = receitasPagasArr.reduce((s, f) => s + Number(f.valor || 0), 0);
      const recPendentes = listaFin.filter(f => f.tipo === 'receita' && f.status !== 'pago').reduce((s, f) => s + Number(f.valor || 0), 0);
      const despesasTot = listaFin.filter(f => f.tipo === 'despesa').reduce((s, f) => s + Number(f.valor || 0), 0);

      const recMesAtual = receitasPagasArr.filter(f => String(f.data || '').startsWith(mesAtualPrefix)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const recMesAnt = receitasPagasArr.filter(f => String(f.data || '').startsWith(mesAnteriorPrefix)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const despMesAtual = listaFin.filter(f => f.tipo === 'despesa' && String(f.data || '').startsWith(mesAtualPrefix)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const despMesAnt = listaFin.filter(f => f.tipo === 'despesa' && String(f.data || '').startsWith(mesAnteriorPrefix)).reduce((s, f) => s + Number(f.valor || 0), 0);
      const ticketMedio = receitasPagasArr.length > 0 ? (recPagas / receitasPagasArr.length) : 0;
      const variacaoRecMesPct = recMesAnt > 0 ? Number((((recMesAtual - recMesAnt) / recMesAnt) * 100).toFixed(1)) : null;

      // Série pré-calculada dos últimos 6 meses (zero erro de conta para a IA!)
      const historicoMensal6Meses = [];
      for (let i = 5; i >= 0; i--) {
        const dm = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
        const pref = `${dm.getFullYear()}-${String(dm.getMonth() + 1).padStart(2, '0')}`;
        const rM = receitasPagasArr.filter(f => String(f.data || '').startsWith(pref)).reduce((s, f) => s + Number(f.valor || 0), 0);
        const dM = listaFin.filter(f => f.tipo === 'despesa' && String(f.data || '').startsWith(pref)).reduce((s, f) => s + Number(f.valor || 0), 0);
        const osM = listaOS.filter(o => String(o.dataAgendada || '').startsWith(pref)).length;
        historicoMensal6Meses.push({
          mes: pref,
          receitaPaga: Number(rM.toFixed(2)),
          despesa: Number(dM.toFixed(2)),
          lucroLiquido: Number((rM - dM).toFixed(2)),
          qtdOS: osM
        });
      }

      // Formas de pagamento recebidas
      const receitasPorForma = {};
      receitasPagasArr.forEach(f => {
        const fm = String(f.forma || 'Não informada').trim();
        receitasPorForma[fm] = Number(((receitasPorForma[fm] || 0) + Number(f.valor || 0)).toFixed(2));
      });

      const fatPorCliente = {};
      receitasPagasArr.forEach(f => {
        const cli = f.cliente || f.desc || 'Cliente';
        fatPorCliente[cli] = (fatPorCliente[cli] || 0) + Number(f.valor || 0);
      });
      const topClientesFaturamento = Object.entries(fatPorCliente)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([cliente, totalPago]) => ({ cliente, totalPago: Number(totalPago.toFixed(2)) }));

      const orcAbertos = listaOrc.filter(o => o.status !== 'aprovado' && o.status !== 'recusado');
      const orcAprovados = listaOrc.filter(o => o.status === 'aprovado');
      const valorOrcAbertos = orcAbertos.reduce((s, o) => s + Number(o.total || o.valor || 0), 0);
      const taxaConversaoOrcPct = listaOrc.length > 0 ? Number(((orcAprovados.length / listaOrc.length) * 100).toFixed(1)) : 0;
      const totalDescontosOrc = listaOrc.reduce((s, o) => s + Number(o.descontoValor || 0), 0);
      const avisosPushRecentes = typeof obterAvisosPush === 'function' ? obterAvisosPush().slice(0, 8) : [];

      // 3. CRM & Radar de Retorno
      const crmPorEstagio = {};
      listaCRM.forEach(c => {
        const st = c.statusFunil || c.estagio || c.status || 'lead';
        crmPorEstagio[st] = (crmPorEstagio[st] || 0) + 1;
      });
      const retornoElegiveis = [];
      osFinalizadas.forEach(o => {
        const refDt = o.checkoutISO || o.dataFinalizacao || o.dataAgendada || '';
        if (!refDt) return;
        const d = new Date(refDt.length === 10 ? refDt + 'T12:00:00' : refDt);
        if (isNaN(d.getTime())) return;
        const dias = Math.floor((Date.now() - d.getTime()) / 86400000);
        if (dias >= 150) {
          retornoElegiveis.push({ cliente: o.cliente, telefone: o.telefone || '', servico: o.tipoServ || o.servico || '', diasSemManutencao: dias, osId: o.id });
        }
      });

      // 4. Laudos PMOC & Avaliações (NPS)
      const laudosVencendo = listaLaudos.filter(l => {
        const dtProx = l.pmocProxData || l.proxManut || '';
        if (!dtProx) return false;
        const d = new Date(dtProx.length === 10 ? dtProx + 'T12:00:00' : dtProx);
        if (isNaN(d.getTime())) return false;
        const diffDias = Math.floor((d.getTime() - Date.now()) / 86400000);
        return diffDias <= 30;
      }).slice(0, 15).map(l => ({ id: l.numLaudo || l.id, cliente: l.cliente || '', equipamento: [l.marca, l.btu].filter(Boolean).join(' ') || l.equipamento || '', proxManut: l.pmocProxData || l.proxManut || '' }));

      const notaMedia = listaAvaliacoes.length > 0
        ? Number((listaAvaliacoes.reduce((s, a) => s + Number(a.nota || 5), 0) / listaAvaliacoes.length).toFixed(2))
        : null;

      // 5. Contratos PMOC & Estoque
      const contratosAtivos = listaContratos.filter(c => c.status !== 'cancelado' && c.status !== 'inativo');
      const mrrContratos = contratosAtivos.reduce((s, c) => s + Number(c.valorMensal || c.valor || 0), 0);
      const estoqueBaixo = listaEstoque.filter(i => Number(i.qtd || i.quantidade || 0) <= Number(i.min || i.minimo || 2));

      // 6. Busca Direta em 100% do banco pela pergunta atual (zero ponto cego!)
      const buscaDireta = perguntaAtual
        ? buscarRegistrosRelevantesGerencia(perguntaAtual, { listaOS, listaCRM, listaFin, listaOrc, listaLaudos, listaContratos, listaEstoque })
        : null;

      return {
        gerente: tecnicoLogado.nome || 'Gerência',
        dataAtual: {
          iso: hojeISO,
          mesAtual: mesAtualPrefix,
          mesAnterior: mesAnteriorPrefix,
          formatada: agora.toLocaleDateString('pt-BR'),
          diaSemana: diasSemana[agora.getDay()],
          hora: agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        },
        resumoExecutivo: {
          osTotal: listaOS.length,
          osArquivadas: osArquivadas.length,
          osAbertas: osAbertas.length,
          osEmAndamento: osAndamento.length,
          osFinalizadas: osFinalizadas.length,
          osHoje: osHoje.length,
          osUrgentes: osUrgentes.length,
          osEmTrajeto: osEmTrajeto.length,
          osForaDoServico: osForaDoServico.length,
          osComMensagemNaoLida: osComMsgNaoLida.length,
          osAguardandoPagamento: osAguardandoPgto.length,
          osNFPendente: osNFPendente.length,
          osLaudosAguardandoRevisao: osLaudosRevisao.length,
          receitasPagasTotal: Number(recPagas.toFixed(2)),
          receitasPendentesTotal: Number(recPendentes.toFixed(2)),
          despesasTotal: Number(despesasTot.toFixed(2)),
          saldoLiquidoTotal: Number((recPagas - despesasTot).toFixed(2)),
          receitaMesAtual: Number(recMesAtual.toFixed(2)),
          receitaMesAnterior: Number(recMesAnt.toFixed(2)),
          variacaoReceitaMesPct: variacaoRecMesPct,
          despesaMesAtual: Number(despMesAtual.toFixed(2)),
          despesaMesAnterior: Number(despMesAnt.toFixed(2)),
          lucroMesAtual: Number((recMesAtual - despMesAtual).toFixed(2)),
          ticketMedio: Number(ticketMedio.toFixed(2)),
          orcamentosAbertos: orcAbertos.length,
          valorOrcamentosAbertos: Number(valorOrcAbertos.toFixed(2)),
          orcamentosAprovados: orcAprovados.length,
          taxaConversaoOrcamentosPct: taxaConversaoOrcPct,
          totalDescontosConcedidos: Number(totalDescontosOrc.toFixed(2)),
          crmTotal: listaCRM.length,
          crmPorEstagio,
          clientesRadarRetorno: retornoElegiveis.length,
          laudosPMOCTotal: listaLaudos.length,
          laudosVencendo30d: laudosVencendo.length,
          avaliacoesTotal: listaAvaliacoes.length,
          avaliacaoNotaMedia: notaMedia,
          contratosPMOCAtivos: contratosAtivos.length,
          receitaMensalContratosPMOC: Number(mrrContratos.toFixed(2)),
          estoqueTotalItens: listaEstoque.length,
          estoqueItensCriticos: estoqueBaixo.length,
          equipeTotal: listaEquipe.length
        },
        historicoMensal6Meses,
        receitasPorForma,
        buscaDireta,
        produtividadeTecnicos,
        topClientesFaturamento,
        osAtivasEProximas: listaOS.filter(o => o.status !== 'finalizado').slice(0, 30).map(o => ({
          id: o.id,
          cliente: o.cliente,
          telefone: o.telefone || '',
          tecnico: o.tecnicoNome || o.tecnico || o.tecnicoId || 'Não atribuído',
          data: o.dataAgendada || '',
          hora: o.horaAgendada || '',
          status: o.status,
          prioridade: o.prioridade || 'normal',
          servico: o.tipoServ || o.servico || '',
          emTrajeto: Boolean(o.status === 'andamento' && !o.checkinHora),
          foraDoServico: Boolean(o.foraDoServico),
          pagamentoConfirmado: Boolean(o.pagamentoOk || o.pagamentoAprovadoMP || o.pagamentoRecebidoCliente || o.pagamentoConfirmado),
          origemOrcamento: o.origemOrcamentoId || (String(o.modelo || '').startsWith('ORC-') ? o.modelo : ''),
          emitirNF: Boolean(o.emitirNF === true || o.emitirNF === 'sim'),
          nfAnexada: Boolean(o.nfArquivoNome || o.nfAnexoData || o.nfAnexoUrl),
          laudoStatusCentral: o.laudoStatusCentral || '',
          obsOrcamento: o.obsOrcamento || ''
        })),
        osLaudosRevisaoDetalhes: osLaudosRevisao.slice(0, 15).map(o => ({
          id: o.id, cliente: o.cliente, tecnico: o.laudoEnviadoPor || o.tecnicoNome || '', enviadoEm: o.laudoEnviadoEm || ''
        })),
        osAguardandoPagamentoDetalhes: osAguardandoPgto.slice(0, 15).map(o => ({
          id: o.id, cliente: o.cliente, telefone: o.telefone || '', orcamento: o.origemOrcamentoId || '', data: o.dataAgendada || ''
        })),
        osNFPendenteDetalhes: osNFPendente.slice(0, 15).map(o => ({
          id: o.id, cliente: o.cliente, data: o.dataAgendada || '', status: o.status
        })),
        financeiroPendentes: listaFin.filter(f => f.status !== 'pago').slice(0, 20).map(f => ({
          desc: f.desc || f.descricao || '', cliente: f.cliente || '', tipo: f.tipo, valor: Number(f.valor || 0), data: f.data || ''
        })),
        orcamentosRecentes: listaOrc.slice(0, 15).map(o => ({
          id: o.id || '', cliente: o.cliente || '', valor: Number(o.total || o.valor || 0), status: o.status || 'aberto', data: o.dataEmissao || o.data || ''
        })),
        crmRecentes: listaCRM.slice(0, 20).map(c => ({
          nome: c.nome || '', telefone: c.telefone || '', estagio: c.statusFunil || c.estagio || c.status || '', origem: c.origem || '', tipo: c.tipoPessoa || c.tipo || ''
        })),
        radarRetornoLista: retornoElegiveis.slice(0, 15),
        laudosVencendoLista: laudosVencendo,
        avaliacoesRecentes: listaAvaliacoes.slice(0, 10).map(a => ({
          cliente: a.cliente || '', tecnico: a.tecnico || '', nota: a.nota, comentario: a.comentario || '', data: a.data || ''
        })),
        contratosPMOCLista: contratosAtivos.slice(0, 15).map(c => ({
          cliente: c.cliente || '', plano: c.plano || c.periodicidade || '', valorMensal: Number(c.valorMensal || c.valor || 0), vencimento: c.vencimento || ''
        })),
        estoqueCriticoLista: estoqueBaixo.slice(0, 20).map(i => ({
          item: i.nome || i.item || '', qtd: Number(i.qtd || i.quantidade || 0), min: Number(i.min || i.minimo || 0), unidade: i.unidade || 'un'
        })),
        equipeLista: listaEquipe.map(t => ({
          nome: t.nome || '', cargo: t.cargo || '', titulo: t.titulo || ''
        })),
        avisosPushRecentes: avisosPushRecentes.map(p => ({
          publico: p.publico || 'tecnicos', destino: p.destinoNome || p.destino, titulo: p.titulo, enviadoEm: p.enviadoEm || '', lidos: p.lidoPor ? Object.keys(p.lidoPor).length : 0
        })),
        auditoriaRecente: listaAuditoria.slice(0, 10).map(a => ({
          acao: a.acao || '', detalhe: a.detalhe || '', usuario: a.usuario || '', data: a.dataHora || a.data || ''
        }))
      };
    }

    function formatarMarkdownSeguroIA(texto) {
      const compacto = String(texto || '').replace(/\n{3,}/g, '\n\n').trim();
      const seguro = escHtml(compacto);
      return seguro
        .replace(/^###\s+(.+)$/gm, '<div style="font-weight:800;color:#0b1324;font-size:0.9rem;margin:6px 0 2px;">$1</div>')
        .replace(/^##\s+(.+)$/gm, '<div style="font-weight:900;color:#0369a1;font-size:0.94rem;margin:7px 0 3px;">$1</div>')
        .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`\n]+)`/g, '<code style="background:#e2e8f0;padding:1px 5px;border-radius:4px;font-size:0.82em;">$1</code>')
        .replace(/\n/g, '<br>');
    }

    let botGerenciaMotorAtual = 'gemini';

    function selecionarMotorBotGerencia(motor) {
      botGerenciaMotorAtual = (motor === 'meta') ? 'meta' : 'gemini';
      const bGem = document.getElementById('bot-ger-eng-gemini');
      const bMet = document.getElementById('bot-ger-eng-meta');
      if (bGem) {
        bGem.style.background = botGerenciaMotorAtual === 'gemini' ? 'linear-gradient(135deg,#0ea5e9,#2563eb)' : 'transparent';
        bGem.style.color = botGerenciaMotorAtual === 'gemini' ? '#ffffff' : '#cbd5e1';
      }
      if (bMet) {
        bMet.style.background = botGerenciaMotorAtual === 'meta' ? 'linear-gradient(135deg,#7c3aed,#2563eb)' : 'transparent';
        bMet.style.color = botGerenciaMotorAtual === 'meta' ? '#ffffff' : '#cbd5e1';
      }
    }

    function adicionarMensagemBotGerencia(role, texto, isTemp, motorBadge) {
      const box = document.getElementById('bot-ger-mensagens');
      if (!box) return null;
      const div = document.createElement('div');
      div.className = 'bot-tec-msg ' + (role === 'user' ? 'user' : 'bot');
      if (isTemp) div.dataset.temp = '1';
      const txtEl = document.createElement('div');
      if (role === 'user' || isTemp) {
        txtEl.textContent = texto;
      } else {
        txtEl.innerHTML = formatarMarkdownSeguroIA(texto);
      }
      div.appendChild(txtEl);
      if (role !== 'user' && !isTemp) {
        const actions = document.createElement('div');
        actions.className = 'bot-ger-msg-actions';
        if (motorBadge) {
          const tag = document.createElement('span');
          tag.style.cssText = 'font-size:0.68rem;font-weight:800;color:#475569;background:#e2e8f0;padding:3px 8px;border-radius:999px;margin-right:auto;';
          tag.textContent = motorBadge;
          actions.appendChild(tag);
        }
        const btnCopy = document.createElement('button');
        btnCopy.type = 'button';
        btnCopy.className = 'bot-ger-copy-btn';
        btnCopy.textContent = '📋 Copiar';
        btnCopy.onclick = () => {
          const textoLimpo = String(texto || '').replace(/\*\*/g, '');
          navigator.clipboard?.writeText(textoLimpo).then(() => {
            btnCopy.textContent = '✅ Copiado!';
            setTimeout(() => { btnCopy.textContent = '📋 Copiar'; }, 1800);
          }).catch(() => {});
        };
        actions.appendChild(btnCopy);
        div.appendChild(actions);
      }
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
      return div;
    }

    function inicializarBotGerencia() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const ctx = montarContextoBotGerencia('');
      if (!ctx) return;

      const tit = document.getElementById('bot-ger-nome-titulo');
      if (tit) tit.textContent = ctx.gerente || 'Diretoria';

      const r = ctx.resumoExecutivo;
      const strip = document.getElementById('bot-ger-resumo-strip');
      if (strip) {
        strip.innerHTML = `
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">📋 O.S. Ativas</div>
            <div class="bot-tec-kpi-val">${r.osAbertas + r.osEmAndamento} ativa(s) • ${r.osHoje} hoje</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">💰 Financeiro</div>
            <div class="bot-tec-kpi-val">A receber: ${formatarMoedaBR(r.receitasPendentesTotal)}</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">🧾 Alertas NF &amp; Estoque</div>
            <div class="bot-tec-kpi-val">${r.osNFPendente} NF(s) • ${r.estoqueItensCriticos} estoque</div>
          </div>
          <div class="bot-tec-kpi">
            <div class="bot-tec-kpi-lbl">⭐ PMOC &amp; NPS</div>
            <div class="bot-tec-kpi-val">${r.laudosPMOCTotal} laudo(s)${r.avaliacaoNotaMedia ? ' • ★ ' + r.avaliacaoNotaMedia : ''}</div>
          </div>
        `;
      }

      const box = document.getElementById('bot-ger-mensagens');
      if (box && box.children.length === 0) {
        const saudacao =
          `Painel Executivo 360° pronto, ${ctx.gerente}!\n\n` +
          `• O.S.: ${r.osAbertas} abertas, ${r.osEmAndamento} em andamento (${r.osUrgentes} urgentes, ${r.osAguardandoPagamento} aguardando pagamento).\n` +
          `• Financeiro: ${formatarMoedaBR(r.receitasPagasTotal)} recebido | ${formatarMoedaBR(r.receitasPendentesTotal)} a receber | Mês atual: ${formatarMoedaBR(r.receitaMesAtual)}.\n` +
          `• Alertas: ${r.osNFPendente} NF(s) pendente(s), ${r.estoqueItensCriticos} item(ns) no estoque baixo, ${r.laudosVencendo30d} laudo(s) vencendo e ${r.clientesRadarRetorno} cliente(s) no Radar de Retorno.\n\n` +
          `Agora pesquiso em 100% do banco — pode perguntar sobre qualquer cliente, O.S., mês, técnico, laudo, avaliação ou pedir mensagens prontas de WhatsApp!`;
        adicionarMensagemBotGerencia('bot', saudacao, false);
      }
    }

    function reiniciarChatBotGerencia() {
      resetarEstadoBotGerencia();
      inicializarBotGerencia();
    }

    async function enviarPerguntaBotGerencia(textoForcado) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;
      const inp = document.getElementById('bot-ger-input');
      const btn = document.getElementById('bot-ger-btn-enviar');
      const pergunta = String(textoForcado || (inp ? inp.value : '') || '').trim();
      if (!pergunta) return;
      if (inp && !textoForcado) inp.value = '';

      adicionarMensagemBotGerencia('user', pergunta, false);
      const nomeMotor = botGerenciaMotorAtual === 'meta' ? '🤖 NICK' : '✨ Bella';
      const typingEl = adicionarMensagemBotGerencia('bot', `⏳ ${nomeMotor} varrendo 100% do ERP e analisando dados 360°...`, true);
      if (btn) btn.disabled = true;

      try {
        const contextoGerencia = montarContextoBotGerencia(pergunta);
        const res = await fetch('/api/ai/gerencia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pergunta,
            provedor: botGerenciaMotorAtual,
            contextoGerencia,
            historico: botGerenciaHistorico.slice(-8)
          })
        });
        const data = await res.json().catch(() => ({}));
        if (typingEl) typingEl.remove();

        if (!res.ok || !data.ok) {
          const msgErr = data.notConfigured
            ? ('⚙️ ' + (data.error || 'A chave desta IA ainda não foi configurada na Cloudflare.'))
            : ('⚠️ Não consegui concluir a análise agora: ' + (data.error || 'erro de conexão.'));
          adicionarMensagemBotGerencia('bot', msgErr, false);
          return;
        }

        const resp = String(data.resposta || '').trim();
        const badgeResp = data.provider === 'meta' ? '🤖 NICK' : '✨ Bella';
        adicionarMensagemBotGerencia('bot', resp, false, badgeResp);
        botGerenciaHistorico.push({ role: 'user', texto: pergunta });
        botGerenciaHistorico.push({ role: 'bot', texto: resp });
        if (botGerenciaHistorico.length > 16) botGerenciaHistorico = botGerenciaHistorico.slice(-16);
      } catch (err) {
        if (typingEl) typingEl.remove();
        adicionarMensagemBotGerencia('bot', '⚠️ Sem conexão com o servidor da IA Gerencial. Tente novamente.', false);
      } finally {
        if (btn) btn.disabled = false;
        if (inp) inp.focus();
      }
    }

    /* ================= ALERTAS SONOROS + NOTIFICAÇÃO PUSH EM TEMPO REAL (EXCLUSIVO GERENTE) ================= */
    let gerenteEventosSnapshot = null;
    let gerenteSomSilenciado = false;

    function tocarSomAlertaGerente(tipo) {
      if (gerenteSomSilenciado) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const notas = tipo === 'pagamento'
          ? [523.25, 659.25, 783.99]   // Dó-Mi-Sol (som de caixa/pagamento!)
          : (tipo === 'laudo' ? [587.33, 880] : [660, 784]); // Som suave para laudo / mensagem
        notas.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const t0 = ctx.currentTime + i * 0.11;
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.24);
        });
      } catch (e) {}
    }

    function dispararNotificacaoNativaGerente(titulo, corpo) {
      try {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(reg => {
            if (reg && typeof reg.showNotification === 'function') {
              reg.showNotification(titulo, {
                body: corpo,
                icon: 'imgamplix/logo-amplix.png',
                badge: 'imgamplix/logo-amplix.png',
                vibrate: [150, 80, 150]
              });
            } else {
              new Notification(titulo, { body: corpo });
            }
          }).catch(() => { try { new Notification(titulo, { body: corpo }); } catch (e) {} });
        } else {
          new Notification(titulo, { body: corpo });
        }
      } catch (e) {}
    }

    function exibirToastTempoRealGerente({ tipo, icone, titulo, corpo, osId, acaoLabel, acaoFn }) {
      let wrap = document.getElementById('gerente-realtime-toasts');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'gerente-realtime-toasts';
        wrap.className = 'ger-toast-stack';
        document.body.appendChild(wrap);
      }
      const card = document.createElement('div');
      card.className = `ger-toast-card ${tipo}`;
      card.innerHTML = `
        <div class="ger-toast-top">
          <div class="ger-toast-title">${icone} ${escHtml(titulo)}</div>
          <div style="display:flex;align-items:center;gap:4px;">
            <button type="button" class="ger-toast-mute" title="Silenciar/Ativar som nesta sessão" onclick="gerenteSomSilenciado=!gerenteSomSilenciado; this.textContent=gerenteSomSilenciado?'🔇':'🔊';">${gerenteSomSilenciado ? '🔇' : '🔊'}</button>
            <button type="button" class="ger-toast-close" onclick="this.closest('.ger-toast-card').remove()">✕</button>
          </div>
        </div>
        <div class="ger-toast-body">${escHtml(corpo)}</div>
        ${acaoLabel ? `<button type="button" class="ger-toast-btn">${escHtml(acaoLabel)}</button>` : ''}
      `;
      if (acaoLabel && typeof acaoFn === 'function') {
        const b = card.querySelector('.ger-toast-btn');
        if (b) b.onclick = () => { acaoFn(); card.remove(); };
      }
      wrap.prepend(card);
      setTimeout(() => { if (card.parentNode) card.remove(); }, 18000);
    }

    function verificarEventosTempoRealGerente(inicializarSomente) {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        gerenteEventosSnapshot = null;
        return;
      }
      const lista = obterListaOS();
      const atual = {
        pagos: new Set(),
        laudosPendentes: new Set(),
        msgsTecnico: new Map()
      };

      lista.forEach(o => {
        if (!o || !o.id) return;
        if (o.pagamentoAprovadoMP || o.pagamentoRecebidoCliente) atual.pagos.add(o.id);
        if (o.laudoStatusCentral === 'pendente') atual.laudosPendentes.add(o.id);
        const totalMsgsTec = Array.isArray(o.mensagensHistorico)
          ? o.mensagensHistorico.filter(m => m && m.cargo !== 'gerente').length
          : 0;
        atual.msgsTecnico.set(o.id, totalMsgsTec);
      });

      if (inicializarSomente || !gerenteEventosSnapshot) {
        gerenteEventosSnapshot = atual;
        return;
      }

      const prev = gerenteEventosSnapshot;
      lista.forEach(o => {
        if (!o || !o.id) return;

        // 1. Pagamento Aprovado (Mercado Pago / Pix)
        if (atual.pagos.has(o.id) && !prev.pagos.has(o.id)) {
          const tit = `💰 Pagamento Aprovado — ${o.id}`;
          const msg = `${o.cliente || 'Cliente'} teve o pagamento confirmado (${o.pagamentoFormaCliente || 'Mercado Pago / Pix'}).`;
          tocarSomAlertaGerente('pagamento');
          dispararNotificacaoNativaGerente(tit, msg);
          exibirToastTempoRealGerente({
            tipo: 'pagamento',
            icone: '💰',
            titulo: `Pagamento Confirmado (${o.id})`,
            corpo: msg,
            acaoLabel: 'Ver O.S.',
            acaoFn: () => { abrirModal('modal-portal'); trocarAbaPortal('os'); }
          });
        }

        // 2. Técnico Enviou Laudo para Revisão
        if (atual.laudosPendentes.has(o.id) && !prev.laudosPendentes.has(o.id)) {
          const tit = `📋 Laudo Enviado pelo Técnico — ${o.id}`;
          const msg = `${o.laudoEnviadoPor || o.tecnicoNome || 'Técnico'} enviou o laudo de ${o.cliente || 'Cliente'} para revisão.`;
          tocarSomAlertaGerente('laudo');
          dispararNotificacaoNativaGerente(tit, msg);
          exibirToastTempoRealGerente({
            tipo: 'laudo',
            icone: '📋',
            titulo: `Laudo p/ Revisão (${o.id})`,
            corpo: msg,
            acaoLabel: '🔍 Revisar Laudo',
            acaoFn: () => { abrirModal('modal-portal'); revisarLaudoCentralGerente(o.id); }
          });
        }

        // 3. Nova Mensagem do Técnico no Histórico da O.S.
        const nAtual = atual.msgsTecnico.get(o.id) || 0;
        const nPrev  = prev.msgsTecnico.get(o.id) || 0;
        if (nAtual > nPrev && o.histNaoLidaGerente) {
          const ultMsg = (o.mensagensHistorico || []).filter(m => m && m.cargo !== 'gerente').slice(-1)[0];
          const tit = `💬 Mensagem do Técnico — ${o.id}`;
          const msg = `${ultMsg?.autor || o.tecnicoNome || 'Técnico'} (${o.cliente || ''}): "${String(ultMsg?.texto || '').slice(0, 90)}"`;
          tocarSomAlertaGerente('mensagem');
          dispararNotificacaoNativaGerente(tit, msg);
          exibirToastTempoRealGerente({
            tipo: 'mensagem',
            icone: '💬',
            titulo: `Nova Msg na ${o.id}`,
            corpo: msg,
            acaoLabel: '📜 Abrir Histórico',
            acaoFn: () => { abrirModal('modal-portal'); abrirModalHistoricoOS(o.id); }
          });
        }
      });

      gerenteEventosSnapshot = atual;
    }

    /* ================= BOTÃO ATIVAR NOTIFICAÇÕES PUSH (GERENTE E TÉCNICOS) ================= */
    function atualizarEstadoBotaoPush() {
      const btnD = document.getElementById('btn-ativar-push-desktop');
      const btnM = document.getElementById('btn-ativar-push-mobile');
      const suporta = ('Notification' in window);
      const perm = suporta ? Notification.permission : 'unsupported';

      const aplicar = (el, isMob) => {
        if (!el) return;
        if (!suporta) {
          el.textContent = isMob ? '🔕 Push indisponível neste navegador' : '🔕 Sem Push';
          return;
        }
        if (perm === 'granted') {
          el.textContent = isMob ? '🔔 Notificações Ativas ✓ (Testar)' : '🔔 Push Ativo ✓';
          el.style.background = isMob ? 'rgba(22,163,74,0.22)' : '#dcfce7';
          el.style.borderColor = isMob ? 'rgba(34,197,94,0.5)' : '#22c55e';
          el.style.color = isMob ? '#86efac' : '#15803d';
        } else if (perm === 'denied') {
          el.textContent = isMob ? '🔕 Notificações Bloqueadas' : '🔕 Push Bloqueado';
          el.style.background = isMob ? 'rgba(239,68,68,0.18)' : '#fee2e2';
          el.style.borderColor = isMob ? 'rgba(239,68,68,0.45)' : '#ef4444';
          el.style.color = isMob ? '#fca5a5' : '#b91c1c';
        } else {
          el.textContent = isMob ? '🔔 Ativar Notificações Push' : '🔔 Ativar Notificações';
          el.style.background = isMob ? 'rgba(245,158,11,0.18)' : '#fffbeb';
          el.style.borderColor = isMob ? 'rgba(245,158,11,0.45)' : '#f59e0b';
          el.style.color = isMob ? '#fde68a' : '#92400e';
        }
      };
      aplicar(btnD, false);
      aplicar(btnM, true);
    }

    async function ativarNotificacoesPushUsuario() {
      if (!('Notification' in window)) {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        alert(isIOS
          ? '📱 No iPhone (iOS), primeiro instale o App na Tela de Início (Compartilhar → Adicionar à Tela de Início) e depois abra o App instalado para ativar as Notificações Push!'
          : 'ℹ️ Este navegador não suporta Notificações Push nativas. Recomendamos abrir pelo Google Chrome.');
        return;
      }

      if (Notification.permission === 'denied') {
        alert('🔕 As notificações foram bloqueadas anteriormente neste navegador.\n\nPara liberar: toque no ícone de cadeado/configurações ao lado de "klimatek.com.br" na barra de endereço → Permissões → Notificações → Permitir, e recarregue a página.');
        atualizarEstadoBotaoPush();
        return;
      }

      if (Notification.permission === 'granted') {
        tocarSomAlertaGerente('mensagem');
        const cargoTxt = (tecnicoLogado && tecnicoLogado.cargo === 'gerente') ? 'Gerência' : 'Técnico';
        dispararNotificacaoNativaGerente(`✅ AMPLIX (${cargoTxt})`, 'Notificações Push ativas e funcionando perfeitamente neste aparelho!');
        alert('✅ Notificações Push já estão ativas! Enviamos uma notificação de teste agora.');
        atualizarEstadoBotaoPush();
        return;
      }

      try {
        const perm = await Notification.requestPermission();
        atualizarEstadoBotaoPush();
        if (perm === 'granted') {
          tocarSomAlertaGerente('pagamento');
          const cargoTxt = (tecnicoLogado && tecnicoLogado.cargo === 'gerente') ? 'Gerência' : 'Técnico';
          dispararNotificacaoNativaGerente(`🔔 AMPLIX (${cargoTxt})`, 'Notificações Push ativadas com sucesso neste aparelho!');
          alert('✅ Notificações Push ativadas com sucesso!');
        } else {
          alert('ℹ️ Permissão não concedida. Você pode ativar a qualquer momento clicando novamente em "🔔 Ativar Notificações".');
        }
      } catch (e) {
        alert('⚠️ Não foi possível solicitar a permissão de notificação neste navegador.');
      }
    }

    let tecnicoMsgsSnapshot = null;

    function verificarMensagensTecnicoPush(inicializarSomente) {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') {
        tecnicoMsgsSnapshot = null;
        return;
      }
      const minhas = obterMinhasOSIsoladasTecnico();
      const mapaAtual = new Map();
      minhas.forEach(o => {
        const nGer = Array.isArray(o.mensagensHistorico)
          ? o.mensagensHistorico.filter(m => m && m.cargo === 'gerente').length
          : 0;
        const temInfo = Boolean(o.infoAdicionaisNaoLida && o.infoAdicionaisGerente) ? 1 : 0;
        mapaAtual.set(o.id, nGer + temInfo);
      });

      if (inicializarSomente || !tecnicoMsgsSnapshot) {
        tecnicoMsgsSnapshot = mapaAtual;
        return;
      }

      minhas.forEach(o => {
        const nAtual = mapaAtual.get(o.id) || 0;
        const nPrev  = tecnicoMsgsSnapshot.get(o.id) || 0;
        if (nAtual > nPrev && (o.histNaoLidaTecnico || o.infoAdicionaisNaoLida)) {
          const ultGer = (o.mensagensHistorico || []).filter(m => m && m.cargo === 'gerente').slice(-1)[0];
          const txt = ultGer ? ultGer.texto : (o.infoAdicionaisGerente || 'Nova orientação da Gerência.');
          dispararNotificacaoNativaGerente(`💬 Mensagem da Gerência — ${o.id}`, `${o.cliente || ''}: "${String(txt).slice(0, 90)}"`);
        }
      });

      tecnicoMsgsSnapshot = mapaAtual;
    }

    /* ================= CENTRAL DE MENSAGENS PUSH PERSONALIZADAS (GERENTE -> TODOS OU 1 TÉCNICO) ================= */
    const avisosPushExibidosSessao = new Set();

    function obterAvisosPush() {
      try {
        const arr = JSON.parse(localStorage.getItem('klimatek_push_avisos_db') || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function salvarAvisosPush(lista) {
      const limitada = (Array.isArray(lista) ? lista : []).slice(0, 50);
      localStorage.setItem('klimatek_push_avisos_db', JSON.stringify(limitada));
      if (typeof enviarChaveNuvem === 'function') enviarChaveNuvem('klimatek_push_avisos_db', limitada);
    }

    function selecionarPublicoPushGerente(publico) {
      const modo = (publico === 'clientes') ? 'clientes' : 'tecnicos';
      const inpPub = document.getElementById('push-ger-publico');
      if (inpPub) inpPub.value = modo;

      const btnTec = document.getElementById('push-ger-pub-tecnicos');
      const btnCli = document.getElementById('push-ger-pub-clientes');
      if (btnTec) btnTec.classList.toggle('active', modo === 'tecnicos');
      if (btnCli) btnCli.classList.toggle('active', modo === 'clientes');

      const lbl = document.getElementById('push-ger-destino-lbl');
      const sel = document.getElementById('push-ger-destino');
      const inpTit = document.getElementById('push-ger-titulo');
      const inpMsg = document.getElementById('push-ger-msg');

      if (modo === 'clientes') {
        if (lbl) lbl.textContent = 'Destinatário (Apenas Clientes) *';
        if (inpTit) inpTit.placeholder = 'Ex: Lembrete de Manutenção Preventiva / Laudo Disponível';
        if (inpMsg) inpMsg.placeholder = 'Escreva aqui a mensagem Push exclusiva para o Portal/App do Cliente...';
        if (sel) {
          const clientes = typeof obterListaCRM === 'function' ? obterListaCRM() : [];
          sel.innerHTML = `<option value="todos_clientes">👥 Todos os Clientes (${clientes.length})</option>` +
            clientes.map(c => {
              const info = c.email || c.telefone || c.id;
              return `<option value="cli:${escHtml(c.id)}" data-email="${escHtml(String(c.email || '').trim().toLowerCase())}">👤 ${escHtml(c.nome || info)} (${escHtml(info)})</option>`;
            }).join('');
        }
      } else {
        if (lbl) lbl.textContent = 'Destinatário (Equipe / Técnicos) *';
        if (inpTit) inpTit.placeholder = 'Ex: Aviso Importante • Alteração de Rota / Peça no Carro';
        if (inpMsg) inpMsg.placeholder = 'Escreva aqui a mensagem que será enviada por Push para o celular/PC do técnico...';
        if (sel) {
          const tecs = obterListaTecnicos().filter(t => t && t.ativo !== false && t.cargo !== 'gerente');
          sel.innerHTML = `<option value="todos">📢 Todos os Técnicos (${tecs.length})</option>` +
            tecs.map(t => `<option value="${escHtml(t.usuario)}">🔧 ${escHtml(t.nome)} (Exclusivo)</option>`).join('');
        }
      }
    }

    function abrirModalEnviarPushGerente() {
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') {
        alert('🔒 Apenas a Gerência pode enviar mensagens Push personalizadas.');
        return;
      }
      const form = document.getElementById('form-enviar-push-gerente');
      if (form) form.reset();
      selecionarPublicoPushGerente('tecnicos');
      renderizarHistoricoPushGerente();
      abrirModal('modal-enviar-push-gerente');
      setTimeout(() => document.getElementById('push-ger-titulo')?.focus(), 160);
    }

    function dispararAvisoPushGerente(e) {
      if (e) e.preventDefault();
      if (!tecnicoLogado || tecnicoLogado.cargo !== 'gerente') return;

      const publico = document.getElementById('push-ger-publico')?.value === 'clientes' ? 'clientes' : 'tecnicos';
      const sel = document.getElementById('push-ger-destino');
      const destino = sel ? sel.value : (publico === 'clientes' ? 'todos_clientes' : 'todos');
      const optSel = sel ? sel.options[sel.selectedIndex] : null;
      const destinoEmail = (optSel && optSel.dataset && optSel.dataset.email) ? optSel.dataset.email : '';
      let destinoNome = destino;
      if (destino === 'todos') destinoNome = 'Todos os Técnicos';
      else if (destino === 'todos_clientes') destinoNome = 'Todos os Clientes';
      else if (optSel) {
        destinoNome = optSel.textContent.replace(/^[👷🔧👤]\s*/, '').replace(/\s*\(Exclusivo\)$/, '').trim();
      }
      const prioridade = document.getElementById('push-ger-prioridade')?.value || 'normal';
      const titulo = (document.getElementById('push-ger-titulo')?.value || '').trim();
      const mensagem = (document.getElementById('push-ger-msg')?.value || '').trim();
      if (!titulo || !mensagem) return;

      const lista = obterAvisosPush();
      const agoraBR = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      const novoAviso = {
        id: 'PUSH-' + Date.now(),
        publico,
        destino,
        destinoNome,
        destinoEmail,
        prioridade,
        titulo,
        mensagem,
        enviadoPor: tecnicoLogado.nome || 'Gerência',
        enviadoEm: agoraBR,
        lidoPor: {}
      };
      lista.unshift(novoAviso);
      salvarAvisosPush(lista);

      if (typeof registrarAuditoria === 'function') {
        registrarAuditoria('PUSH_ENVIADO', `[${publico === 'clientes' ? 'CLIENTES' : 'TÉCNICOS'}] Para: ${destinoNome} — ${titulo}`);
      }

      document.getElementById('push-ger-titulo').value = '';
      document.getElementById('push-ger-msg').value = '';
      renderizarHistoricoPushGerente();
      alert(`🚀 Mensagem Push (${publico === 'clientes' ? 'Apenas Clientes' : 'Equipe Técnica'}) enviada para ${destinoNome}!\n\nAssim que o aparelho sincronizar, a notificação será entregue imediatamente.`);
    }

    function renderizarHistoricoPushGerente() {
      const box = document.getElementById('push-ger-historico');
      if (!box) return;
      const lista = obterAvisosPush().slice(0, 15);
      if (lista.length === 0) {
        box.innerHTML = `<div style="font-size:0.78rem;color:#64748b;text-align:center;padding:12px;">Nenhuma mensagem Push enviada ainda.</div>`;
        return;
      }
      box.innerHTML = lista.map(a => {
        const ehCli = a.publico === 'clientes' || String(a.destino || '') === 'todos_clientes' || String(a.destino || '').startsWith('cli:');
        const tagPub = ehCli
          ? `<span style="padding:2px 6px;border-radius:6px;background:#ede9fe;color:#6d28d9;font-size:0.65rem;font-weight:800;">👤 CLIENTES</span>`
          : `<span style="padding:2px 6px;border-radius:6px;background:#e0f2fe;color:#0369a1;font-size:0.65rem;font-weight:800;">🔧 TÉCNICOS</span>`;
        const lidos = a.lidoPor && typeof a.lidoPor === 'object' ? Object.values(a.lidoPor) : [];
        const lidosTxt = lidos.length > 0
          ? `✅ Lido por: ${lidos.map(l => `${escHtml(l.nome || '')} (${escHtml(l.dataHora || '')})`).join(', ')}`
          : '⏳ Aguardando leitura';
        return `
          <div style="padding:8px 10px;border-radius:9px;border:1px solid ${a.prioridade === 'urgente' ? '#fca5a5' : '#e2e8f0'};background:${a.prioridade === 'urgente' ? '#fef2f2' : '#f8fafc'};font-size:0.78rem;">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;font-weight:800;color:#0f172a;">
              <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">${tagPub} ${a.prioridade === 'urgente' ? '🚨' : '📢'} ${escHtml(a.titulo)}</span>
              <span style="font-size:0.7rem;color:#0369a1;">→ ${escHtml(a.destinoNome || a.destino)} • ${escHtml(a.enviadoEm || '')}</span>
            </div>
            <div style="color:#334155;margin-top:3px;white-space:pre-wrap;">${escHtml(a.mensagem)}</div>
            <div style="font-size:0.7rem;font-weight:700;color:${lidos.length > 0 ? '#15803d' : '#b45309'};margin-top:4px;">${lidosTxt}</div>
          </div>
        `;
      }).join('');
    }

    function confirmarLeituraAvisoPushTecnico(avisoId) {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const lista = obterAvisosPush();
      const alvo = lista.find(a => a && a.id === avisoId);
      if (!alvo) return;
      if (!alvo.lidoPor || typeof alvo.lidoPor !== 'object') alvo.lidoPor = {};
      const userKey = String(tecnicoLogado.usuario || '').toLowerCase();
      alvo.lidoPor[userKey] = {
        nome: tecnicoLogado.nome || userKey,
        dataHora: new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      };
      salvarAvisosPush(lista);
    }

    function verificarAvisosPushTecnico() {
      if (!tecnicoLogado || tecnicoLogado.cargo === 'gerente') return;
      const userKey = String(tecnicoLogado.usuario || '').toLowerCase();
      const avisos = obterAvisosPush();

      avisos.forEach(a => {
        if (!a || !a.id) return;
        const dest = String(a.destino || '').toLowerCase();
        // Isolamento estrito: avisos de CLIENTES nunca vão para técnicos!
        if (a.publico === 'clientes' || dest === 'todos_clientes' || dest.startsWith('cli:')) return;
        if (dest !== 'todos' && dest !== userKey) return;
        if (a.lidoPor && a.lidoPor[userKey]) return;
        if (avisosPushExibidosSessao.has(a.id)) return;
        avisosPushExibidosSessao.add(a.id);

        const icone = a.prioridade === 'urgente' ? '🚨' : '📢';
        const titNotif = `${icone} ${a.titulo} — Gerência AMPLIX`;
        const corpoNotif = `${a.mensagem}${dest === 'todos' ? '' : ' (Mensagem exclusiva para você)'}`;

        tocarSomAlertaGerente(a.prioridade === 'urgente' ? 'pagamento' : 'laudo');
        dispararNotificacaoNativaGerente(titNotif, corpoNotif);
        exibirToastTempoRealGerente({
          tipo: a.prioridade === 'urgente' ? 'laudo' : 'mensagem',
          icone,
          titulo: `${a.titulo}${dest === 'todos' ? ' (Equipe)' : ' (Só p/ você)'}`,
          corpo: `${a.mensagem} — ${a.enviadoPor || 'Gerência'} (${a.enviadoEm || ''})`,
          acaoLabel: '✓ Li e Entendi',
          acaoFn: () => confirmarLeituraAvisoPushTecnico(a.id)
        });
      });
    }

    /* ==================== PUSH EXCLUSIVO PARA CLIENTES (PORTAL / APP DO CLIENTE) ==================== */
    function atualizarBotaoPushCliente() {
      const btn = document.getElementById('btn-pcli-ativar-push');
      if (!btn) return;
      if (!('Notification' in window)) {
        btn.textContent = '🔔 Avisos na Tela';
        return;
      }
      if (Notification.permission === 'granted') {
        btn.textContent = '🔔 Push Ativo';
        btn.style.background = 'rgba(22,163,74,0.22)';
        btn.style.borderColor = 'rgba(74,222,128,0.55)';
        btn.style.color = '#bbf7d0';
      } else if (Notification.permission === 'denied') {
        btn.textContent = '🔕 Push Bloqueado';
        btn.style.background = 'rgba(220,38,38,0.2)';
        btn.style.borderColor = 'rgba(248,113,113,0.5)';
        btn.style.color = '#fecaca';
      } else {
        btn.textContent = '🔔 Ativar Push';
        btn.style.background = 'rgba(245,158,11,0.18)';
        btn.style.borderColor = 'rgba(251,191,36,0.5)';
        btn.style.color = '#fde68a';
      }
    }

    async function ativarNotificacoesPushCliente() {
      tocarSomAlertaGerente('laudo');
      if (!('Notification' in window)) {
        alert('ℹ️ Seu navegador não suporta Push nativo, mas você receberá avisos sonoros e visuais dentro do Portal do Cliente AMPLIX.');
        return;
      }
      if (Notification.permission === 'granted') {
        atualizarBotaoPushCliente();
        dispararNotificacaoNativaGerente('✅ Push AMPLIX Ativo!', 'Você receberá avisos exclusivos da AMPLIX sobre seus laudos, garantias e atendimentos.');
        return;
      }
      if (Notification.permission === 'denied') {
        atualizarBotaoPushCliente();
        alert('🔕 As notificações foram bloqueadas no navegador.\n\nToque no ícone de cadeado/configurações ao lado de klimatek.com.br → Permissões → Notificações → Permitir.');
        return;
      }
      try {
        const perm = await Notification.requestPermission();
        atualizarBotaoPushCliente();
        if (perm === 'granted') {
          dispararNotificacaoNativaGerente('✅ Notificações AMPLIX Ativadas!', 'Tudo pronto! Você será avisado sempre que a AMPLIX enviar um comunicado importante.');
        }
      } catch (e) {}
    }

    function confirmarLeituraAvisoPushCliente(avisoId) {
      const cli = (typeof portalClienteAtual !== 'undefined' && portalClienteAtual)
        ? portalClienteAtual
        : JSON.parse(localStorage.getItem('klimatek_cliente_sessao') || 'null');
      if (!cli) return;
      const lista = obterAvisosPush();
      const alvo = lista.find(a => a && a.id === avisoId);
      if (!alvo) return;
      if (!alvo.lidoPor || typeof alvo.lidoPor !== 'object') alvo.lidoPor = {};
      const cliKey = 'cli_' + String(cli.id || cli.email || cli.nome || 'cliente').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
      alvo.lidoPor[cliKey] = {
        nome: cli.nome || cli.email || 'Cliente',
        dataHora: new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      };
      salvarAvisosPush(lista);
    }

    function verificarAvisosPushCliente() {
      // Só entrega para clientes (nunca quando um técnico/gerente está no ERP sem ser cliente)
      if (typeof tecnicoLogado !== 'undefined' && tecnicoLogado) return;
      const cli = (typeof portalClienteAtual !== 'undefined' && portalClienteAtual)
        ? portalClienteAtual
        : JSON.parse(localStorage.getItem('klimatek_cliente_sessao') || 'null');
      if (!cli) return;

      const cliIdKey = 'cli:' + String(cli.id || '').trim().toLowerCase();
      const cliEmail = String(cli.email || '').trim().toLowerCase();
      const cliReadKey = 'cli_' + String(cli.id || cli.email || cli.nome || 'cliente').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
      const avisos = obterAvisosPush();

      avisos.forEach(a => {
        if (!a || !a.id) return;
        const dest = String(a.destino || '').trim().toLowerCase();
        // Isolamento estrito: SOMENTE avisos marcados como público 'clientes'!
        const ehParaClientes = a.publico === 'clientes' || dest === 'todos_clientes' || dest.startsWith('cli:');
        if (!ehParaClientes) return;

        const destEmail = String(a.destinoEmail || '').trim().toLowerCase();
        const corresponde = (dest === 'todos_clientes') || (cli.id && dest === cliIdKey) || (cliEmail && destEmail && destEmail === cliEmail);
        if (!corresponde) return;
        if (a.lidoPor && a.lidoPor[cliReadKey]) return;
        if (avisosPushExibidosSessao.has(a.id)) return;
        avisosPushExibidosSessao.add(a.id);

        const icone = a.prioridade === 'urgente' ? '🚨' : '📢';
        const titNotif = `${icone} ${a.titulo} — AMPLIX`;
        const corpoNotif = `${a.mensagem}${dest === 'todos_clientes' ? '' : ' (Mensagem exclusiva para você)'}`;

        tocarSomAlertaGerente(a.prioridade === 'urgente' ? 'pagamento' : 'laudo');
        dispararNotificacaoNativaGerente(titNotif, corpoNotif);
        exibirToastTempoRealGerente({
          tipo: a.prioridade === 'urgente' ? 'laudo' : 'mensagem',
          icone,
          titulo: `${a.titulo} • AMPLIX`,
          corpo: `${a.mensagem} (${a.enviadoEm || ''})`,
          acaoLabel: '✓ Li e Entendi',
          acaoFn: () => confirmarLeituraAvisoPushCliente(a.id)
        });
      });
    }
  