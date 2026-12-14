// ==================== LOJA KLIMATEK — CATÁLOGO INVERTER AO VIVO (CACHE EDGE 15 MIN) ====================
const POLOAR_CATEGORIAS = {
  'inverter':    'https://www.poloar.com.br/api/catalog_system/pub/products/search/ar-condicionado/inverter',
  'piso-teto':   'https://www.poloar.com.br/api/catalog_system/pub/products/search/ar-condicionado/piso-teto',
  'cassete':     'https://www.poloar.com.br/api/catalog_system/pub/products/search/ar-condicionado/cassete',
  'multi-split': 'https://www.poloar.com.br/api/catalog_system/pub/products/search/ar-condicionado/multi-split'
};

function extrairBTU(nome) {
  const s = String(nome || '').replace(/\./g, '');
  const m = s.match(/(\d{4,5})\s*(?:btu|btus)/i);
  if (!m) return 0;
  const n = parseInt(m[1], 10);
  return isNaN(n) ? 0 : n;
}

function extrairCiclo(nome) {
  const low = String(nome || '').toLowerCase();
  if (low.includes('quente/frio') || low.includes('quente e frio') || low.includes('q/f')) return 'Quente/Frio';
  return 'Só Frio';
}

function extrairVoltagem(nome) {
  const s = String(nome || '');
  if (/220\s*v/i.test(s)) return '220V';
  if (/127\s*v|110\s*v/i.test(s)) return '127V';
  if (/bivolt/i.test(s)) return 'Bivolt';
  return '220V';
}

function normalizarProdutoVTEX(p) {
  if (!p || !p.productName) return null;
  const item = Array.isArray(p.items) ? p.items[0] : null;
  const seller = item && Array.isArray(item.sellers) ? (item.sellers.find(s => s && s.commertialOffer && s.commertialOffer.Price > 0) || item.sellers[0]) : null;
  const offer = seller && seller.commertialOffer ? seller.commertialOffer : null;
  const preco = offer ? Number(offer.Price || 0) : 0;
  const precoLista = offer ? Number(offer.ListPrice || 0) : 0;
  const estoque = offer ? Number(offer.AvailableQuantity || 0) : 0;
  const foto = item && Array.isArray(item.images) && item.images[0] ? item.images[0].imageUrl : '';
  if (preco <= 0 || estoque <= 0 || !foto) return null;

  const nome = String(p.productName || '').trim();
  const marca = String(p.brand || 'Inverter').trim();
  const btu = extrairBTU(nome);
  const ciclo = extrairCiclo(nome);
  const voltagem = extrairVoltagem(nome);
  const low = nome.toLowerCase();

  return {
    id: String(p.productId || item?.itemId || nome.slice(0, 20)),
    nome,
    marca,
    preco: Number(preco.toFixed(2)),
    precoLista: precoLista > preco ? Number(precoLista.toFixed(2)) : 0,
    descontoPct: precoLista > preco ? Math.round(((precoLista - preco) / precoLista) * 100) : 0,
    btu,
    ciclo,
    voltagem,
    wifi: low.includes('wi-fi') || low.includes('wifi'),
    gasR32: low.includes('r-32') || low.includes('r32'),
    foto
  };
}

async function buscarCatalogoPoloAr(categoria = 'inverter') {
  const baseUrl = POLOAR_CATEGORIAS[categoria] || POLOAR_CATEGORIAS.inverter;
  const ranges = categoria === 'inverter'
    ? [[0, 49], [50, 99]]
    : [[0, 49]];
  const reqs = ranges.map(([from, to]) =>
    fetch(`${baseUrl}?_from=${from}&_to=${to}&O=OrderByPriceASC`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json'
      }
    }).then(r => (r.ok || r.status === 206) ? r.json() : []).catch(() => [])
  );
  const resultados = await Promise.all(reqs);
  const vistos = new Set();
  const lista = [];
  for (const lote of resultados) {
    if (!Array.isArray(lote)) continue;
    for (const raw of lote) {
      const prod = normalizarProdutoVTEX(raw);
      if (prod && !vistos.has(prod.id)) {
        vistos.add(prod.id);
        lista.push(prod);
      }
    }
  }
  return lista;
}

export async function handleLoja(request, env, url) {
  if (url.pathname === '/api/loja/produtos' && request.method === 'GET') {
    try {
      const catReq = String(url.searchParams.get('categoria') || 'inverter').trim().toLowerCase();
      const categoria = POLOAR_CATEGORIAS[catReq] ? catReq : 'inverter';
      const cacheKey = new Request(`https://klimatek.com.br/__cache_loja_${categoria}_v2`, { method: 'GET' });
      const cache = caches.default;
      let catalogo = null;

      try {
        const cached = await cache.match(cacheKey);
        if (cached) {
          const parsed = await cached.json();
          if (parsed && Array.isArray(parsed.produtos) && parsed.produtos.length > 0) {
            catalogo = parsed;
          }
        }
      } catch {}

      if (!catalogo) {
        const produtos = await buscarCatalogoPoloAr(categoria);
        catalogo = {
          categoria,
          produtos,
          atualizadoEm: new Date().toISOString()
        };
        if (produtos.length > 0) {
          try {
            await cache.put(cacheKey, new Response(JSON.stringify(catalogo), {
              headers: {
                'Content-Type': 'application/json',
                'Cache-Control': 'public, max-age=900'
              }
            }));
          } catch {}
        }
      }

      const todos = catalogo.produtos || [];
      const marcasDisponiveis = [...new Set(todos.map(p => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      const btusDisponiveis = [...new Set(todos.map(p => p.btu).filter(b => b > 0))].sort((a, b) => a - b);

      // Filtros opcionais
      const q = String(url.searchParams.get('busca') || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const marca = String(url.searchParams.get('marca') || '').trim().toLowerCase();
      const ciclo = String(url.searchParams.get('ciclo') || '').trim().toLowerCase();
      const btuParam = String(url.searchParams.get('btu') || '').trim();
      const ordem = String(url.searchParams.get('ordem') || 'price_asc').trim();

      let filtrados = todos.filter(p => {
        if (marca && p.marca.toLowerCase() !== marca) return false;
        if (ciclo && p.ciclo.toLowerCase() !== ciclo) return false;
        if (btuParam) {
          if (btuParam === '30000+') {
            if (p.btu < 30000) return false;
          } else {
            const bNum = parseInt(btuParam, 10);
            if (!isNaN(bNum) && p.btu !== bNum) return false;
          }
        }
        if (q) {
          const alvo = `${p.nome} ${p.marca} ${p.btu} ${p.ciclo} ${p.voltagem}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (!alvo.includes(q)) return false;
        }
        return true;
      });

      if (ordem === 'price_desc') filtrados.sort((a, b) => b.preco - a.preco);
      else if (ordem === 'name_asc') filtrados.sort((a, b) => a.nome.localeCompare(b.nome));
      else filtrados.sort((a, b) => a.preco - b.preco);

      return Response.json({
        ok: true,
        total: filtrados.length,
        totalCatalogo: todos.length,
        atualizadoEm: catalogo.atualizadoEm,
        marcasDisponiveis,
        btusDisponiveis,
        produtos: filtrados
      }, {
        headers: {
          'Cache-Control': 'public, max-age=300'
        }
      });
    } catch (err) {
      return Response.json({ ok: false, error: 'Falha ao carregar catálogo da loja.' }, { status: 502 });
    }
  }

  return null;
}
