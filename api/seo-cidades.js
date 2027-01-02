// =========================================================================
// AMPLIX — Motor de SEO Local Programático (/ar-condicionado/<cidade-uf> e /sitemap.xml)
// Gera páginas locais 100% SSR (HTML instantâneo, Schema.org HVACBusiness + FAQPage)
// para todas as cidades atendidas pela Matriz e Filiais AMPLIX!
// =========================================================================

const FB_BASE = 'https://klimatek-pro-default-rtdb.firebaseio.com/klimatek_cloud';
const WA_CENTRAL = '5511998695746';
const WA_FILIAL_SJRP = '5519971081700';

const CIDADES_FILIAL_SJRP_SET = new Set([
  'itobi-sp',
  'casa-branca-sp',
  'sao-sebastiao-da-grama-sp',
  'santa-cruz-das-palmeiras-sp',
  'tambau-sp',
  'sao-jose-do-rio-pardo-sp',
  'arceburgo-mg',
  'guaxupe-mg',
  'guaranesia-mg',
  'tapiratiba-sp',
  'caconde-sp',
  'porto-ferreira-sp',
  'divinolandia-sp'
]);

export const CIDADES_PADRAO_AMPLIX = [
  'São João da Boa Vista - SP',
  'Poços de Caldas - MG',
  'Águas da Prata - SP',
  'Mogi Guaçu - SP',
  'Mogi Mirim - SP',
  'Aguaí - SP',
  'Andradas - MG',
  'Espírito Santo do Pinhal - SP',
  'Santo Antônio do Jardim - SP',
  'Estiva Gerbi - SP',
  'Pirassununga - SP',
  'Holambra - SP',
  'Itapira - SP',
  'Águas de Lindóia - SP',
  'Mococa - SP',
  'Vargem Grande do Sul - SP',
  'Itobi - SP',
  'Casa Branca - SP',
  'São Sebastião da Grama - SP',
  'Santa Cruz das Palmeiras - SP',
  'Tambaú - SP',
  'São José do Rio Pardo - SP',
  'Arceburgo - MG',
  'Guaxupé - MG',
  'Guaranésia - MG',
  'Tapiratiba - SP',
  'Caconde - SP',
  'Porto Ferreira - SP',
  'Divinolândia - SP'
];

export function slugifyCidade(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizarWhatsApp(wpp) {
  const dig = String(wpp || '').replace(/\D/g, '');
  if (!dig) return WA_CENTRAL;
  return dig.startsWith('55') ? dig : '55' + dig;
}

function formatarWhatsAppBR(dig) {
  const d = String(dig || '').replace(/\D/g, '').replace(/^55/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return '(11) 99869-5746';
}

async function fbGetSafe(env, path) {
  const secret = (env && (env.FIREBASE_DB_SECRET || env.FIREBASE_AUTH_TOKEN)) || '';
  const auth = secret ? `?auth=${encodeURIComponent(secret)}` : '';
  try {
    const res = await fetch(`${FB_BASE}/${path}.json${auth}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function obterMapaCidadesComUnidades(env) {
  const mapa = new Map();
  CIDADES_PADRAO_AMPLIX.forEach(cid => {
    const slug = slugifyCidade(cid);
    const ehFilialSjrp = CIDADES_FILIAL_SJRP_SET.has(slug);
    mapa.set(slug, {
      cidadeCompleta: cid,
      slug,
      unidade: ehFilialSjrp ? 'AMPLIX São José do Rio Pardo' : 'AMPLIX Central — São João da Boa Vista',
      whatsapp: ehFilialSjrp ? WA_FILIAL_SJRP : WA_CENTRAL,
      isFilial: ehFilialSjrp
    });
  });

  try {
    const [matCfg, registry] = await Promise.all([
      fbGetSafe(env, 'amplix_matriz_config'),
      fbGetSafe(env, 'amplix_unidades_registry')
    ]);
    const matWpp = normalizarWhatsApp(matCfg?.whatsappAtendimento || matCfg?.telefone || WA_CENTRAL);
    const matNome = matCfg?.nome || 'AMPLIX Central — São João da Boa Vista';
    if (Array.isArray(matCfg?.cidadesCobertura)) {
      matCfg.cidadesCobertura.forEach(cid => {
        const limpo = String(cid || '').trim();
        if (!limpo) return;
        const slug = slugifyCidade(limpo);
        mapa.set(slug, {
          cidadeCompleta: limpo,
          slug,
          unidade: matNome,
          whatsapp: matWpp,
          isFilial: false
        });
      });
    }
    const listaReg = Array.isArray(registry)
      ? registry
      : (registry && typeof registry === 'object' ? Object.values(registry) : []);
    listaReg.forEach(u => {
      if (!u || u.ativa === false || !Array.isArray(u.cidadesCobertura)) return;
      const wppFallbackFil = u.id === 'filial-sao-jose-do-rio-pardo-sp' ? WA_FILIAL_SJRP : (u.telefone || WA_CENTRAL);
      const wpp = normalizarWhatsApp(u.whatsappAtendimento || wppFallbackFil);
      const uNome = u.nome || 'AMPLIX Filial';
      u.cidadesCobertura.forEach(cid => {
        const limpo = String(cid || '').trim();
        if (!limpo) return;
        const slug = slugifyCidade(limpo);
        mapa.set(slug, {
          cidadeCompleta: limpo,
          slug,
          unidade: uNome,
          whatsapp: wpp,
          isFilial: true
        });
      });
    });
  } catch {
    // Fallback já populado com as 29 cidades padrão
  }

  return mapa;
}

function separarCidadeUF(cidadeCompleta) {
  const parts = String(cidadeCompleta || '').split(/\s*[-/]\s*/);
  const nome = (parts[0] || cidadeCompleta || '').trim();
  const uf = (parts[1] || 'SP').trim().toUpperCase();
  return { nome, uf };
}

function renderizarPaginaCidadeHTML(item, todasCidades) {
  const { nome, uf } = separarCidadeUF(item.cidadeCompleta);
  const cidadeUF = `${nome} - ${uf}`;
  const canonical = `https://www.grupoamplix.com.br/ar-condicionado/${item.slug}`;
  const wppNum = item.whatsapp || WA_CENTRAL;
  const wppFmt = formatarWhatsAppBR(wppNum);
  const waMsg = (assunto) =>
    `https://wa.me/${encodeURIComponent(wppNum)}?text=${encodeURIComponent(
      `Olá AMPLIX! Estou em ${cidadeUF} e gostaria de um orçamento para ${assunto}.`
    )}`;

  const title = `Ar-Condicionado em ${cidadeUF} | Instalação, Manutenção e Limpeza — AMPLIX`;
  const desc = `Procurando empresa de ar-condicionado em ${cidadeUF}? A AMPLIX realiza instalação, manutenção preventiva e corretiva, limpeza e higienização bactericida e PMOC com garantia digital via QR Code. Atendimento rápido em ${nome}!`;

  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HVACBusiness',
        '@id': `${canonical}#business`,
        name: `AMPLIX Climatização — ${cidadeUF}`,
        url: canonical,
        image: 'https://www.grupoamplix.com.br/imgamplix/og-amplix.jpg',
        telephone: `+${wppNum}`,
        email: 'contato@grupoamplix.com.br',
        priceRange: '$$',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'São João da Boa Vista',
          addressRegion: 'SP',
          addressCountry: 'BR'
        },
        areaServed: {
          '@type': 'City',
          name: nome,
          containedInPlace: { '@type': 'State', name: uf }
        },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: `Serviços de Ar-Condicionado em ${cidadeUF}`,
          itemListElement: [
            { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `Instalação de Ar-Condicionado em ${cidadeUF}` } },
            { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `Manutenção de Ar-Condicionado em ${cidadeUF}` } },
            { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `Limpeza e Higienização de Ar-Condicionado em ${cidadeUF}` } },
            { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `Laudo Técnico e Contrato PMOC em ${cidadeUF}` } }
          ]
        }
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `A AMPLIX faz instalação e manutenção de ar-condicionado em ${nome}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Sim! Atendemos residências, comércios, clínicas e indústrias em ${cidadeUF} com equipe técnica certificada, vácuo digital, teste de estanqueidade e garantia registrada via QR Code.`
            }
          },
          {
            '@type': 'Question',
            name: `Como funciona a limpeza e higienização de ar-condicionado em ${nome}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Realizamos limpeza completa com bolsa coletora, desinfecção bactericida e fungicida da evaporadora, filtros, turbina e bandeja de dreno em ${cidadeUF}, eliminando mau cheiro, ácaros e reduzindo o consumo de energia.`
            }
          },
          {
            '@type': 'Question',
            name: `Quais marcas de ar-condicionado vocês atendem em ${cidadeUF}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Trabalhamos com todas as marcas: Daikin, LG, Samsung, Midea, Carrier, Gree, Fujitsu, Elgin, Consul, Electrolux, Philco, Hitachi, Trane, York, Mitsubishi Electric e TCL (Split Inverter, Multi-Split, Cassete, Piso-Teto e VRF).`
            }
          },
          {
            '@type': 'Question',
            name: `Vocês emitem Laudo Técnico e Contrato PMOC (ANVISA) em ${nome}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Sim! Emitimos Laudo Técnico PMOC conforme a Lei Federal 13.589/2018 com histórico digital, fotos Antes x Depois, assinatura digital e opção de monitoramento 24/7 para empresas em ${cidadeUF}.`
            }
          }
        ]
      }
    ]
  };

  const outrasLinks = todasCidades
    .filter(c => c.slug !== item.slug)
    .map(c => `<a class="pill" href="/ar-condicionado/${escHtml(c.slug)}">${escHtml(c.cidadeCompleta)}</a>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(desc)}" />
  <meta name="keywords" content="empresa de ar condicionado em ${escHtml(nome)}, ar condicionado ${escHtml(nome)}, manutenção de ar condicionado em ${escHtml(nome)}, limpeza de ar condicionado em ${escHtml(nome)}, higienização ar condicionado ${escHtml(nome)}, instalação de ar condicionado ${escHtml(nome)}, conserto ar condicionado ${escHtml(nome)}, PMOC ${escHtml(nome)}, AMPLIX" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${escHtml(canonical)}" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:site_name" content="AMPLIX Climatização & HVAC" />
  <meta property="og:url" content="${escHtml(canonical)}" />
  <meta property="og:title" content="${escHtml(title)}" />
  <meta property="og:description" content="${escHtml(desc)}" />
  <meta property="og:image" content="https://www.grupoamplix.com.br/imgamplix/og-amplix.jpg" />
  <link rel="icon" href="/favicon.ico?v=158" sizes="any" />
  <link rel="icon" type="image/png" sizes="192x192" href="/imgamplix/favicon-amplix-192.png?v=158" />
  <script type="application/ld+json">${JSON.stringify(schemaGraph)}</script>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:#f8fafc;color:#0f172a;line-height:1.6}
    .topbar{background:#0b1324;border-bottom:1px solid rgba(56,189,248,.22);padding:14px 20px;position:sticky;top:0;z-index:20}
    .topbar-in{max-width:1080px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .topbar img{height:38px;width:auto;display:block}
    .nav-links{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
    .nav-links a{color:#e2e8f0;text-decoration:none;font-size:.9rem;font-weight:600}
    .nav-links a:hover{color:#38bdf8}
    .btn-top{background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff!important;padding:9px 16px;border-radius:999px;font-weight:700}
    .hero{background:linear-gradient(135deg,#0b1324 0%,#102446 60%,#0e3a5f 100%);color:#fff;padding:56px 20px 64px}
    .wrap{max-width:1080px;margin:0 auto}
    .eyebrow{display:inline-block;background:rgba(56,189,248,.16);border:1px solid rgba(56,189,248,.4);color:#7dd3fc;font-size:.78rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:6px 14px;border-radius:999px;margin-bottom:16px}
    h1{font-size:clamp(1.75rem,4vw,2.7rem);line-height:1.18;font-weight:800;margin-bottom:16px;letter-spacing:-.02em}
    .lead{font-size:1.05rem;color:#cbd5e1;max-width:760px;margin-bottom:26px}
    .cta-row{display:flex;gap:12px;flex-wrap:wrap}
    .btn{display:inline-flex;align-items:center;gap:8px;padding:14px 24px;border-radius:12px;font-weight:800;text-decoration:none;font-size:.98rem;transition:transform .15s}
    .btn:hover{transform:translateY(-2px)}
    .btn-wa{background:#16a34a;color:#fff;box-shadow:0 8px 24px rgba(22,163,74,.35)}
    .btn-sec{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.25)}
    .trust{display:flex;gap:18px;flex-wrap:wrap;margin-top:24px;font-size:.86rem;color:#bae6fd;font-weight:600}
    section{padding:48px 20px}
    h2{font-size:clamp(1.35rem,2.6vw,1.9rem);color:#0b1324;margin-bottom:10px;font-weight:800}
    .sub{color:#475569;margin-bottom:28px;max-width:740px}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
    .card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;box-shadow:0 4px 14px rgba(15,23,42,.04);display:flex;flex-direction:column;gap:10px}
    .card h3{font-size:1.08rem;color:#0b1324;font-weight:800}
    .card p{font-size:.92rem;color:#475569;flex:1}
    .card a{color:#0369a1;font-weight:800;text-decoration:none;font-size:.9rem}
    .card a:hover{text-decoration:underline}
    .faq-list{display:grid;gap:14px}
    .faq{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:18px 20px}
    .faq h3{font-size:1rem;color:#0b1324;margin-bottom:6px;font-weight:800}
    .faq p{font-size:.92rem;color:#475569}
    .cities-box{background:#0b1324;color:#fff;padding:42px 20px}
    .cities-box h2{color:#fff}
    .cities-box .sub{color:#94a3b8}
    .pills{display:flex;flex-wrap:wrap;gap:8px}
    .pill{background:rgba(255,255,255,.07);border:1px solid rgba(148,163,184,.25);color:#e2e8f0;padding:7px 13px;border-radius:999px;font-size:.82rem;font-weight:600;text-decoration:none}
    .pill:hover{background:#0284c7;border-color:#38bdf8;color:#fff}
    footer{background:#060b16;color:#94a3b8;text-align:center;padding:22px 20px;font-size:.84rem}
    footer a{color:#38bdf8;text-decoration:none}
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-in">
      <a href="/" aria-label="Voltar para a página inicial da AMPLIX">
        <img src="/imgamplix/logo-amplix.webp" alt="AMPLIX Climatização" width="137" height="46" />
      </a>
      <nav class="nav-links" aria-label="Navegação principal">
        <a href="/">Início</a>
        <a href="/#servicos">Serviços</a>
        <a href="/#calculadora">Calculadora de BTUs</a>
        <a href="/loja">Loja Inverter</a>
        <a class="btn-top" href="${escHtml(waMsg('Orçamento de Ar-Condicionado'))}" target="_blank" rel="noopener">WhatsApp ${escHtml(wppFmt)}</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="hero">
      <div class="wrap">
        <span class="eyebrow">Atendimento Técnico Certificado • ${escHtml(cidadeUF)}</span>
        <h1>Empresa de Ar-Condicionado em ${escHtml(cidadeUF)}: Instalação, Manutenção e Limpeza</h1>
        <p class="lead">
          A <strong>AMPLIX Climatização</strong> atende residências, comércios, clínicas e indústrias em <strong>${escHtml(nome)} (${escHtml(uf)})</strong> com instalação profissional, manutenção preventiva e corretiva, limpeza e higienização bactericida e Laudo Técnico PMOC com garantia digital via QR Code.
        </p>
        <div class="cta-row">
          <a class="btn btn-wa" href="${escHtml(waMsg('Instalação, Manutenção ou Limpeza de Ar-Condicionado'))}" target="_blank" rel="noopener">
            💬 Pedir Orçamento no WhatsApp (${escHtml(wppFmt)})
          </a>
          <a class="btn btn-sec" href="/#calculadora">📐 Calcular BTUs Grátis</a>
        </div>
        <div class="trust">
          <span>✓ Atendimento em ${escHtml(cidadeUF)}</span>
          <span>✓ Todas as marcas (Split, Inverter, Cassete, Piso-Teto e VRF)</span>
          <span>✓ Laudo Digital com Fotos &amp; Garantia QR Code</span>
          <span>✓ Unidade Responsável: ${escHtml(item.unidade)}</span>
        </div>
      </div>
    </section>

    <section>
      <div class="wrap">
        <h2>Serviços de Ar-Condicionado em ${escHtml(cidadeUF)}</h2>
        <p class="sub">Engenharia HVAC completa com acabamento limpo, vácuo digital e emissão de laudo técnico com fotos Antes x Depois.</p>
        <div class="grid">
          <article class="card">
            <h3>❄️ Instalação de Ar-Condicionado em ${escHtml(nome)}</h3>
            <p>Instalação de Split Hi-Wall, Inverter, Multi-Split, Cassete e Piso-Teto seguindo rigorosamente o padrão dos fabricantes, com bomba de vácuo digital, teste de estanqueidade e garantia registrada.</p>
            <a href="${escHtml(waMsg('Instalação de Ar-Condicionado'))}" target="_blank" rel="noopener">Solicitar orçamento de instalação →</a>
          </article>
          <article class="card">
            <h3>🔧 Manutenção e Conserto de Ar-Condicionado</h3>
            <p>Seu ar-condicionado não gela, está pingando água ou apresentando código de erro em ${escHtml(nome)}? Diagnóstico técnico preciso, recarga de gás refrigerante, reparo de vazamentos e placas Inverter.</p>
            <a href="${escHtml(waMsg('Manutenção / Conserto de Ar-Condicionado'))}" target="_blank" rel="noopener">Chamar técnico para manutenção →</a>
          </article>
          <article class="card">
            <h3>🧼 Limpeza e Higienização Bactericida</h3>
            <p>Limpeza profunda com bolsa coletora sem sujeira no ambiente, eliminação de fungos, mofo, bactérias e mau odor. Melhora a qualidade do ar e reduz o consumo de energia elétrica.</p>
            <a href="${escHtml(waMsg('Limpeza e Higienização de Ar-Condicionado'))}" target="_blank" rel="noopener">Agendar limpeza completa →</a>
          </article>
          <article class="card">
            <h3>📋 Contratos PMOC &amp; Monitoramento 24/7</h3>
            <p>Regularização completa para empresas, clínicas, farmácias, escritórios e comércios em ${escHtml(cidadeUF)} conforme a Lei Federal 13.589/2018 (ANVISA), com laudos digitais e portal do cliente.</p>
            <a href="${escHtml(waMsg('Contrato PMOC ANVISA'))}" target="_blank" rel="noopener">Pedir proposta PMOC →</a>
          </article>
        </div>
      </div>
    </section>

    <section style="background:#fff;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0">
      <div class="wrap">
        <h2>Dúvidas Frequentes sobre Ar-Condicionado em ${escHtml(nome)}</h2>
        <p class="sub">Respostas rápidas sobre nosso atendimento técnico na região.</p>
        <div class="faq-list">
          <div class="faq">
            <h3>A AMPLIX atende manutenção e limpeza de ar-condicionado em ${escHtml(cidadeUF)}?</h3>
            <p>Sim! Nossa equipe técnica atende toda a cidade de ${escHtml(nome)} e região com agendamento ágil, ferramentas calibradas e emissão de laudo digital com fotos do serviço.</p>
          </div>
          <div class="faq">
            <h3>Quais marcas de ar-condicionado vocês instalam e consertam?</h3>
            <p>Trabalhamos com todas as marcas do mercado: Daikin, LG, Samsung, Midea, Carrier, Gree, Fujitsu, Elgin, Consul, Electrolux, Philco, Hitachi, Trane, York, Mitsubishi Electric e TCL.</p>
          </div>
          <div class="faq">
            <h3>Os serviços têm garantia e laudo técnico?</h3>
            <p>Sim! Todos os atendimentos em ${escHtml(cidadeUF)} contam com Laudo Técnico Digital, Termo de Garantia e Portal do Cliente exclusivo para acompanhar todo o histórico dos seus equipamentos.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="cities-box">
      <div class="wrap">
        <h2>Outras Cidades Atendidas pela Rede AMPLIX</h2>
        <p class="sub">Central em São João da Boa Vista - SP com cobertura regional em todo o interior de SP e Sul de MG.</p>
        <div class="pills">${outrasLinks}</div>
      </div>
    </section>
  </main>

  <footer>
    <p>© 2026 <strong>AMPLIX Climatização &amp; Sistemas HVAC</strong> • Central: São João da Boa Vista - SP • <a href="/">www.grupoamplix.com.br</a></p>
  </footer>
</body>
</html>`;
}

export async function handleSeoCidades(request, env, url) {
  const p = url.pathname.toLowerCase();

  // 1) Sitemap XML dinâmico contendo site principal + seções + TODAS as cidades atendidas
  if (p === '/sitemap.xml') {
    const mapa = await obterMapaCidadesComUnidades(env);
    const hoje = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: 'https://www.grupoamplix.com.br/', priority: '1.0', freq: 'weekly' },
      { loc: 'https://www.grupoamplix.com.br/loja', priority: '0.9', freq: 'daily' },
      { loc: 'https://www.grupoamplix.com.br/locacao', priority: '0.9', freq: 'weekly' },
      { loc: 'https://www.grupoamplix.com.br/franquias', priority: '0.9', freq: 'weekly' },
      { loc: 'https://www.grupoamplix.com.br/cursos', priority: '0.9', freq: 'weekly' }
    ];
    mapa.forEach(item => {
      urls.push({
        loc: `https://www.grupoamplix.com.br/ar-condicionado/${item.slug}`,
        priority: '0.85',
        freq: 'weekly'
      });
    });
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls
        .map(
          u =>
            `  <url>\n` +
            `    <loc>${u.loc}</loc>\n` +
            `    <lastmod>${hoje}</lastmod>\n` +
            `    <changefreq>${u.freq}</changefreq>\n` +
            `    <priority>${u.priority}</priority>\n` +
            `  </url>`
        )
        .join('\n') +
      `\n</urlset>`;
    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=UTF-8',
        'Cache-Control': 'public, max-age=3600'
      }
    });
  }

  // 2) Páginas locais programáticas: /ar-condicionado/<slug>
  if (p.startsWith('/ar-condicionado/')) {
    const slugRaw = p.slice('/ar-condicionado/'.length).replace(/\/+$/, '');
    const slug = slugifyCidade(slugRaw);
    if (!slug) return null;
    const mapa = await obterMapaCidadesComUnidades(env);
    const item = mapa.get(slug);
    if (!item) {
      return Response.redirect('https://www.grupoamplix.com.br/', 302);
    }
    const html = renderizarPaginaCidadeHTML(item, Array.from(mapa.values()));
    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=UTF-8',
        'Cache-Control': 'public, max-age=600'
      }
    });
  }

  return null;
}
