export async function handleIA(request, env, url) {
  // ==================== ASSISTENTE IA DO PORTAL DO CLIENTE (MULTI-CHAVE COM FAILOVER AUTOMÁTICO) ====================
  const coletarChavesCliente = () => {
    const brutas = [
      env && env.AI_API_KEY,
      env && env.AI_API_KEY_2,
      env && env.AI_API_KEY_3,
      env && env.AI_API_KEY_4
    ];
    const lista = [];
    brutas.forEach(raw => {
      String(raw || '').split(/[\n,;]+/).forEach(k => {
        const limpa = k.trim();
        if (limpa && !lista.includes(limpa)) lista.push(limpa);
      });
    });
    return lista;
  };

  if (url.pathname === '/api/ai/status' && request.method === 'GET') {
    const chaves = coletarChavesCliente();
    const k = chaves[0] || '';
    const provider = (k.startsWith('AIza') || k.startsWith('AQ.')) ? 'gemini' : (k.startsWith('sk-') ? 'openai' : (k ? 'gemini' : 'none'));
    return Response.json({ configured: chaves.length > 0, provider, keysCount: chaves.length }, { headers: { 'Cache-Control': 'no-store' } });
  }

  if (url.pathname === '/api/ai/cliente' && request.method === 'POST') {
    const chavesCliente = coletarChavesCliente();
    if (chavesCliente.length === 0) {
      return Response.json({ ok: false, notConfigured: true, error: 'AI_API_KEY não configurada.' }, { status: 503 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
    }

    const pergunta = String(body.pergunta || '').trim().slice(0, 1000);
    const contextoCliente = body.contextoCliente || {};
    const historico = Array.isArray(body.historico) ? body.historico.slice(-6) : [];
    if (!pergunta) {
      return Response.json({ ok: false, error: 'Pergunta vazia.' }, { status: 400 });
    }

    const systemPrompt =
      `Você é o Assistente Virtual Oficial da KLIMATEK Climatização & Sistemas HVAC (WhatsApp oficial: +55 11 99869-5746, site: https://klimatek.com.br).\n` +
      `REGRAS RIGOROSAS DE PRIVACIDADE (LGPD):\n` +
      `1. Você está atendendo EXCLUSIVAMENTE o cliente autenticado cujos dados estão no JSON abaixo.\n` +
      `2. Informe APENAS dados pertencentes a ESTE cliente. Nunca invente dados e NUNCA revele nem especule informações sobre outros clientes ou dados internos da empresa.\n` +
      `3. Se o usuário perguntar sobre outro cliente, recuse educadamente explicando que por privacidade (LGPD) você só tem acesso aos dados da conta logada.\n` +
      `4. Responda em português do Brasil, de forma natural, objetiva, educada e organizada (use listas curtas quando listar laudos, garantias, O.S., NFs ou orçamentos).\n` +
      `5. IMPORTANTE SOBRE TOM DE CONVERSA: O chat já exibiu uma saudação inicial ao cliente. NÃO comece suas respostas com "Olá", "Oi", "Tudo bem?" ou cumprimentos repetitivos — vá direto ao ponto de forma cordial e fluida. Também NÃO repita o número de WhatsApp ou site no final de toda mensagem (cite o WhatsApp +55 11 99869-5746 apenas quando o cliente pedir suporte humano ou contato).\n` +
      `6. Sempre que citar um documento que tenha link (Laudo, NF ou Proposta), informe o código/status com clareza e lembre que ele pode clicar nas abas do Portal.\n\n` +
      `DADOS EXCLUSIVOS DESTE CLIENTE:\n${JSON.stringify(contextoCliente)}`;

    let ultimoErroCli = 'Limite temporário atingido nas chaves da IA do Cliente.';

    for (let idx = 0; idx < chavesCliente.length; idx++) {
      const apiKey = chavesCliente[idx];
      try {
        // Auto-detecta Google Gemini (chaves AIza... ou AQ....): fallback 2.5-flash → 2.5-flash-lite → próxima chave!
        if (!apiKey.startsWith('sk-') && !apiKey.startsWith('gsk_')) {
          const contents = [];
          historico.forEach(h => {
            if (h && h.texto) {
              contents.push({
                role: h.role === 'bot' ? 'model' : 'user',
                parts: [{ text: String(h.texto).slice(0, 800) }]
              });
            }
          });
          contents.push({ role: 'user', parts: [{ text: pergunta }] });

          const modelosGemini = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
          for (const modeloG of modelosGemini) {
            const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modeloG}:generateContent?key=${encodeURIComponent(apiKey)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents,
                generationConfig: { temperature: 0.35, maxOutputTokens: 700 }
              })
            });
            const gData = await gRes.json().catch(() => ({}));
            const respTxt = gData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (gRes.ok && respTxt) {
              return Response.json({ ok: true, resposta: respTxt.trim(), provider: 'gemini', model: modeloG, keySlot: idx + 1, totalKeys: chavesCliente.length });
            }
            ultimoErroCli = gData?.error?.message || `HTTP ${gRes.status} (${modeloG})`;
          }
          continue;
        }

        // OpenAI / Groq compatível
        const endpoint = apiKey.startsWith('gsk_')
          ? 'https://api.groq.com/openai/v1/chat/completions'
          : 'https://api.openai.com/v1/chat/completions';
        const model = apiKey.startsWith('gsk_') ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini';
        const provider = apiKey.startsWith('gsk_') ? 'groq' : 'openai';

        const messages = [{ role: 'system', content: systemPrompt }];
        historico.forEach(h => {
          if (h && h.texto) {
            messages.push({ role: h.role === 'bot' ? 'assistant' : 'user', content: String(h.texto).slice(0, 800) });
          }
        });
        messages.push({ role: 'user', content: pergunta });

        const oRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ model, messages, temperature: 0.35, max_tokens: 700 })
        });
        const oData = await oRes.json().catch(() => ({}));
        const respTxt = oData?.choices?.[0]?.message?.content || '';
        if (oRes.ok && respTxt) {
          return Response.json({ ok: true, resposta: respTxt.trim(), provider, model, keySlot: idx + 1, totalKeys: chavesCliente.length });
        }
        ultimoErroCli = oData?.error?.message || `HTTP ${oRes.status} (${provider})`;
      } catch (err) {
        ultimoErroCli = 'Falha de comunicação com a IA.';
      }
    }

    return Response.json({ ok: false, error: ultimoErroCli }, { status: 502 });
  }

  // ==================== ASSISTENTE IA EXCLUSIVO DOS TÉCNICOS (MULTI-CHAVE COM FAILOVER AUTOMÁTICO) ====================
  const coletarChavesTecnico = () => {
    const brutas = [
      env && env.AI_TECNICO_API_KEY,
      env && env.AI_TECNICO_API_KEY_2,
      env && env.AI_TECNICO_API_KEY_3,
      env && env.AI_TECNICO_API_KEY_4
    ];
    const lista = [];
    brutas.forEach(raw => {
      String(raw || '').split(/[\n,;]+/).forEach(k => {
        const limpa = k.trim();
        if (limpa && !lista.includes(limpa)) lista.push(limpa);
      });
    });
    return lista;
  };

  if (url.pathname === '/api/ai/tecnico/status' && request.method === 'GET') {
    const chaves = coletarChavesTecnico();
    const k = chaves[0] || '';
    const provider = !k ? 'none'
      : k.startsWith('LLM_') ? 'meta'
      : k.startsWith('gsk_') ? 'groq'
      : k.startsWith('sk-or-') ? 'openrouter'
      : k.startsWith('sk-') ? 'openai'
      : 'gemini';
    return Response.json(
      { configured: chaves.length > 0, dedicatedKey: chaves.length > 0, provider, keysCount: chaves.length },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (url.pathname === '/api/ai/tecnico' && request.method === 'POST') {
    const chavesTecnico = coletarChavesTecnico();
    if (chavesTecnico.length === 0) {
      return Response.json({
        ok: false,
        notConfigured: true,
        error: 'A nova API exclusiva dos técnicos (AI_TECNICO_API_KEY) ainda não foi conectada.'
      }, { status: 503 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
    }

    const pergunta = String(body.pergunta || '').trim().slice(0, 1000);
    const contextoTecnico = body.contextoTecnico || {};
    const historico = Array.isArray(body.historico) ? body.historico.slice(-8) : [];
    if (!pergunta) {
      return Response.json({ ok: false, error: 'Pergunta vazia.' }, { status: 400 });
    }

    const systemPromptTec =
      `Você é o Copiloto Operacional de Campo da KLIMATEK Climatização & Sistemas HVAC, exclusivo para o técnico autenticado.\n` +
      `REGRAS ESTRITAS DE SEGURANÇA E PRIVACIDADE:\n` +
      `1. Você tem acesso EXCLUSIVAMENTE às Ordens de Serviço (O.S.), agenda/calendário e lembretes do técnico logado cujos dados estão no JSON abaixo.\n` +
      `2. NUNCA invente O.S., endereços, horários ou observações. Se não houver registro no JSON, diga claramente que não consta na escala/agenda dele.\n` +
      `3. NUNCA revele nem chute telefone de clientes, valores financeiros, preços de orçamento ou status de pagamento. Se o técnico precisar falar com o cliente, remarcar ou tratar de valores, oriente-o a acionar a Central KLIMATEK (+55 11 99869-5746).\n` +
      `4. NUNCA informe dados de outros técnicos ou da gerência.\n` +
      `5. FOCO PRÁTICO DE CAMPO: Ajude o técnico a identificar sua próxima O.S., organizar seu calendário (hoje e próximos dias) e lembrar de detalhes importantes nas O.S. (observações técnicas do orçamento, prioridade urgente, equipamentos/BTUs, endereço, check-in GPS pendente e fotos do serviço). NÃO mencione nem peça ao técnico para emitir Laudo PMOC (isso é exclusivo da Gerência).\n` +
      `6. TOM DE CONVERSA: O chat já exibiu uma saudação inicial. NÃO comece suas respostas com "Olá", "Oi", "Tudo bem?" ou saudações repetitivas — seja direto, objetivo, organizado em tópicos curtos e prático para leitura rápida no celular em campo.\n\n` +
      `DADOS EXCLUSIVOS DO TÉCNICO LOGADO:\n${JSON.stringify(contextoTecnico)}`;

    let ultimoErroTec = 'Limite temporário atingido nas chaves da IA dos Técnicos.';

    for (let idx = 0; idx < chavesTecnico.length; idx++) {
      const apiKey = chavesTecnico[idx];
      try {
        // 1) Provedores OpenAI-compatíveis (Groq gsk_, OpenRouter sk-or-, OpenAI sk-, ou URL customizada)
        const isOpenAICompat = apiKey.startsWith('gsk_') || apiKey.startsWith('sk-') || Boolean(env && env.AI_TECNICO_URL);
        if (isOpenAICompat) {
          let endpoint = String((env && env.AI_TECNICO_URL) || '').trim();
          let model = String((env && env.AI_TECNICO_MODEL) || '').trim();
          let provider = 'openai';

          if (apiKey.startsWith('gsk_')) {
            endpoint = endpoint || 'https://api.groq.com/openai/v1/chat/completions';
            model = model || 'llama-3.3-70b-versatile';
            provider = 'groq';
          } else if (apiKey.startsWith('sk-or-')) {
            endpoint = endpoint || 'https://openrouter.ai/api/v1/chat/completions';
            model = model || 'openai/gpt-4o-mini';
            provider = 'openrouter';
          } else {
            endpoint = endpoint || 'https://api.openai.com/v1/chat/completions';
            model = model || 'gpt-4o-mini';
            provider = 'openai';
          }

          const messages = [{ role: 'system', content: systemPromptTec }];
          historico.forEach(h => {
            if (h && h.texto) {
              messages.push({ role: h.role === 'bot' ? 'assistant' : 'user', content: String(h.texto).slice(0, 800) });
            }
          });
          messages.push({ role: 'user', content: pergunta });

          const oRes = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({ model, messages, temperature: 0.3, max_tokens: 750 })
          });
          const oData = await oRes.json().catch(() => ({}));
          const respTxt = oData?.choices?.[0]?.message?.content || '';
          if (oRes.ok && respTxt) {
            return Response.json({ ok: true, resposta: respTxt.trim(), provider, model, keySlot: idx + 1, totalKeys: chavesTecnico.length, dedicatedKey: true });
          }
          ultimoErroTec = oData?.error?.message || `HTTP ${oRes.status} (${provider})`;
          continue;
        }

        // 2) Google Gemini (chaves AIza... ou AQ....): fallback automático 2.5-flash → 2.5-flash-lite → próxima chave!
        const contents = [];
        historico.forEach(h => {
          if (h && h.texto) {
            contents.push({
              role: h.role === 'bot' ? 'model' : 'user',
              parts: [{ text: String(h.texto).slice(0, 800) }]
            });
          }
        });
        contents.push({ role: 'user', parts: [{ text: pergunta }] });

        const modelosGemini = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
        for (const modeloG of modelosGemini) {
          const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modeloG}:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPromptTec }] },
              contents,
              generationConfig: { temperature: 0.3, maxOutputTokens: 750 }
            })
          });
          const gData = await gRes.json().catch(() => ({}));
          const respTxt = gData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (gRes.ok && respTxt) {
            return Response.json({ ok: true, resposta: respTxt.trim(), provider: 'gemini', model: modeloG, keySlot: idx + 1, totalKeys: chavesTecnico.length, dedicatedKey: true });
          }
          ultimoErroTec = gData?.error?.message || `HTTP ${gRes.status} (${modeloG})`;
        }
      } catch (err) {
        ultimoErroTec = 'Falha de comunicação com a IA dos Técnicos.';
      }
    }

    return Response.json({ ok: false, error: ultimoErroTec }, { status: 502 });
  }

  // ==================== ASSISTENTE IA EXCLUSIVO DA GERÊNCIA (MULTI-CHAVE COM FAILOVER AUTOMÁTICO) ====================
  const coletarChavesGerencia = () => {
    const brutas = [
      env && env.AI_GERENCIA_API_KEY,
      env && env.AI_GERENCIA_API_KEY_2,
      env && env.AI_GERENCIA_API_KEY_3,
      env && env.AI_GERENCIA_API_KEY_4
    ];
    const lista = [];
    brutas.forEach(raw => {
      String(raw || '').split(/[\n,;]+/).forEach(k => {
        const limpa = k.trim();
        if (limpa && !lista.includes(limpa)) lista.push(limpa);
      });
    });
    return lista;
  };

  const coletarChavesMeta = () => {
    const brutas = [
      env && env.AI_META_API_KEY,
      env && env.AI_META_API_KEY_2
    ];
    const lista = [];
    brutas.forEach(raw => {
      String(raw || '').split(/[\n,;]+/).forEach(k => {
        const limpa = k.trim();
        if (limpa && !lista.includes(limpa)) lista.push(limpa);
      });
    });
    return lista;
  };

  if (url.pathname === '/api/ai/gerencia/status' && request.method === 'GET') {
    const chaves = coletarChavesGerencia();
    const chavesMeta = coletarChavesMeta();
    const k = chaves[0] || '';
    const provider = !k ? 'none'
      : k.startsWith('LLM_') ? 'meta'
      : k.startsWith('gsk_') ? 'groq'
      : k.startsWith('sk-or-') ? 'openrouter'
      : k.startsWith('sk-') ? 'openai'
      : 'gemini';
    return Response.json(
      { configured: chaves.length > 0, dedicatedKey: chaves.length > 0, provider, keysCount: chaves.length, metaConfigured: chavesMeta.length > 0, metaKeysCount: chavesMeta.length },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (url.pathname === '/api/ai/gerencia' && request.method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
    }

    const provedorPedido = String(body.provedor || 'gemini').trim().toLowerCase();
    const chavesMeta = coletarChavesMeta();
    const chavesGerenciaBase = coletarChavesGerencia();
    const chavesGerencia = provedorPedido === 'meta' ? chavesMeta : chavesGerenciaBase;

    if (chavesGerencia.length === 0) {
      return Response.json({
        ok: false,
        notConfigured: true,
        error: provedorPedido === 'meta'
          ? 'A IA 2 (Meta AI) ainda precisa da chave API (LLM_...) configurada em AI_META_API_KEY na Cloudflare. Enquanto isso, você pode usar a IA 1: Gemini!'
          : 'A API exclusiva da Gerência (AI_GERENCIA_API_KEY) ainda não foi conectada.'
      }, { status: 503 });
    }

    const pergunta = String(body.pergunta || '').trim().slice(0, 1500);
    const contextoGerencia = body.contextoGerencia || {};
    const historico = Array.isArray(body.historico) ? body.historico.slice(-8) : [];
    if (!pergunta) {
      return Response.json({ ok: false, error: 'Pergunta vazia.' }, { status: 400 });
    }

    const nomeAssistenteGer = provedorPedido === 'meta' ? 'NICK' : 'Bella';
    const systemPromptGer =
      `Você é ${provedorPedido === 'meta' ? 'o NICK' : 'a Bella'}, IA Executiva 360° da Diretoria da KLIMATEK Climatização & Sistemas HVAC (Razão Social: Rhaony Moura Ferraz | CNPJ: 26.265.129/0001-15 | Chave Pix: 26265129000115 | WhatsApp Oficial: +55 11 99869-5746 | WhatsApp Contador NF: +55 11 99450-0277 | Endereço: Rua Antonio Luiz Pires, 1359 — Itobi/SP). Seu nome é ${nomeAssistenteGer}.\n\n` +
      `MAPA COMPLETO DAS ABAS E RECURSOS DO PORTAL DO GERENTE (para orientar "onde fazer X"):\n` +
      `- Ordens de Serviço (O.S.): cards com semáforo automático (🔴 Vermelho = orçamento aprovado aguardando pagamento; 🟢 Verde = pago via Mercado Pago/Pix; 🔵 Azul = técnico em trajeto), valores (Sem Desconto / Desconto / Valor Final — ocultos para técnicos), Veículo (Carro/Cor/Placa), botão "Técnico a Caminho!", "📜 Histórico" (ponto GPS Saí/Voltei + chat interno bidirecional Técnico ↔ Gerência + Observações Finais), revisão central de laudos enviados pelo técnico (banner âmbar "🔍 Revisar & Enviar ao Cliente") e gaveta "🧾 NF ▼" (Emitir NF, Enviar p/ Contador +55 11 99450-0277, Anexar PDF/XML, Enviar NF p/ Cliente).\n` +
      `- Nova O.S.: abertura manual de O.S. com técnico, data/hora, equipamento e observações.\n` +
      `- Escalação & Agenda: visão diária/7/15 dias dos técnicos escalados e "Imprimir Folha do Técnico".\n` +
      `- Laudo PMOC: emissão e revisão central de laudo técnico com fotos na VPS Hostinger 100 GB, QR Code curto (?laudo=ID) e trava LGPD de privacidade.\n` +
      `- CRM & Clientes: funil (Lead, Orçamento, Ativo), endereço completo com ViaCEP, CPF/CNPJ dinâmico, botão "🔑 Portal" (convite 1-clique com ?portal_cliente=1&email=... e reset de senha).\n` +
      `- Contratos PMOC & Estoque: contratos recorrentes mensais e controle de insumos/peças com alerta de estoque mínimo.\n` +
      `- Financeiro & Orçamentos: Fluxo de Caixa, Orçamentos com link curto (?orc=ID), Pix + Mercado Pago Checkout Pro, aba "📊 Gráficos & BI" (4 gráficos interativos + insights) e "📑 Fechamento Mensal em PDF" (relatório A4 + resumo p/ Contador).\n` +
      `- Dashboard, IA Gerencial, 🔔 Enviar Push (envia avisos Push personalizados para Todos os Técnicos, 1 Técnico específico, Todos os Clientes ou 1 Cliente específico com confirmação de leitura), 🗄️ Arquivo OS (histórico de O.S. arquivadas) e Equipe & Backup (Firebase + VPS Hostinger).\n` +
      `- Portal & App Exclusivo do Cliente (KlimaTek Cliente): acesso isolado com Laudos, Garantias, Painel BI, Excel multi-abas, Linha do Tempo, NFs, Assistente IA 24h, aba "📲 Baixar App" e Push exclusivo.\n\n` +
      `REGRAS DE PRECISÃO E INTELIGÊNCIA EXECUTIVA:\n` +
      `1. PRIORIDADE DE DADOS: Você recebe o Raio-X 360° pré-calculado ("resumoExecutivo", "historicoMensal6Meses", "receitasPorForma", "produtividadeTecnicos", "topClientesFaturamento") + "buscaDireta" (varredura ranqueada por relevância em 100% do banco). SEMPRE use os números pré-calculados para totais/somas mensais (nunca faça contas aproximadas de cabeça) e SEMPRE priorize "buscaDireta" ao responder sobre um cliente, O.S., orçamento, laudo, técnico ou mês específico.\n` +
      `2. ZERO ALUCINAÇÃO: Use EXCLUSIVAMENTE dados reais presentes no JSON. Nunca invente valores, clientes, telefones ou datas. Se não existir registro, diga claramente.\n` +
      `3. DIAGNÓSTICO PROATIVO: Formate valores em R$ 0,00, mostre variações percentuais (mês atual × mês anterior, taxa de conversão de orçamentos, dinheiro parado em orçamentos abertos), aponte gargalos imediatos (O.S. vermelhas, laudos aguardando revisão, NFs pendentes, técnicos fora do serviço, mensagens não lidas, estoque crítico, Radar de Retorno) e sugira próximos passos concretos.\n` +
      `4. AÇÃO PRONTA: Quando o gerente pedir (ou quando ajudar em cobrança, retorno de 6 meses, pedido ao fornecedor, aviso Push ou envio ao contador), redija o texto pronto já personalizado com nome/valor/O.S. para copiar com 1 clique.\n` +
      `5. ESTRUTURA & TOM: O chat já exibiu a saudação inicial. NÃO comece respostas com "Olá", "Oi" ou cumprimentos repetitivos. Use títulos curtos (###), negrito (**valor**) e tópicos objetivos para leitura rápida de diretoria.\n\n` +
      `PAINEL 360° AO VIVO DO ERP KLIMATEK (EXCLUSIVO GERÊNCIA):\n${JSON.stringify(contextoGerencia)}`;

    let ultimoErro = 'Limite temporário atingido em todas as chaves configuradas.';

    for (let idx = 0; idx < chavesGerencia.length; idx++) {
      const apiKey = chavesGerencia[idx];
      try {
        const isOpenAICompat = provedorPedido === 'meta' || apiKey.startsWith('LLM_') || apiKey.startsWith('gsk_') || apiKey.startsWith('sk-') || Boolean(env && env.AI_GERENCIA_URL);
        if (isOpenAICompat) {
          let endpoint = String((env && env.AI_GERENCIA_URL) || '').trim();
          let model = String((env && env.AI_GERENCIA_MODEL) || '').trim();
          let provider = 'openai';

          if (provedorPedido === 'meta' || apiKey.startsWith('LLM_')) {
            endpoint = 'https://api.meta.ai/v1/chat/completions';
            model = String((env && env.AI_META_MODEL) || 'muse-spark-1.3').trim();
            provider = 'meta';
          } else if (apiKey.startsWith('gsk_')) {
            endpoint = endpoint || 'https://api.groq.com/openai/v1/chat/completions';
            model = model || 'llama-3.3-70b-versatile';
            provider = 'groq';
          } else if (apiKey.startsWith('sk-or-')) {
            endpoint = endpoint || 'https://openrouter.ai/api/v1/chat/completions';
            model = model || 'openai/gpt-4o-mini';
            provider = 'openrouter';
          } else {
            endpoint = endpoint || 'https://api.openai.com/v1/chat/completions';
            model = model || 'gpt-4o-mini';
            provider = 'openai';
          }

          const messages = [{ role: 'system', content: systemPromptGer }];
          historico.forEach(h => {
            if (h && h.texto) {
              messages.push({ role: h.role === 'bot' ? 'assistant' : 'user', content: String(h.texto).slice(0, 1200) });
            }
          });
          messages.push({ role: 'user', content: pergunta });

          const oRes = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({ model, messages, temperature: 0.15, max_tokens: 2800 })
          });
          const oData = await oRes.json().catch(() => ({}));
          const respTxt = oData?.choices?.[0]?.message?.content || '';
          if (oRes.ok && respTxt) {
            return Response.json({ ok: true, resposta: respTxt.trim(), provider, model, keySlot: idx + 1, totalKeys: chavesGerencia.length, dedicatedKey: true });
          }
          ultimoErro = oData?.error?.message || `HTTP ${oRes.status} (${provider})`;
          continue;
        }

        // Google Gemini (chaves AIza... ou AQ....): tenta 2.5-flash e faz fallback automático para 2.5-flash-lite antes de pular para a próxima chave!
        const contents = [];
        historico.forEach(h => {
          if (h && h.texto) {
            contents.push({
              role: h.role === 'bot' ? 'model' : 'user',
              parts: [{ text: String(h.texto).slice(0, 1200) }]
            });
          }
        });
        contents.push({ role: 'user', parts: [{ text: pergunta }] });

        const modelosGemini = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
        for (const modeloG of modelosGemini) {
          const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modeloG}:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPromptGer }] },
              contents,
              generationConfig: { temperature: 0.15, maxOutputTokens: 2800 }
            })
          });
          const gData = await gRes.json().catch(() => ({}));
          const respTxt = gData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (gRes.ok && respTxt) {
            return Response.json({ ok: true, resposta: respTxt.trim(), provider: 'gemini', model: modeloG, keySlot: idx + 1, totalKeys: chavesGerencia.length, dedicatedKey: true });
          }
          ultimoErro = gData?.error?.message || `HTTP ${gRes.status} (${modeloG})`;
        }
      } catch (err) {
        ultimoErro = 'Falha de comunicação com a API da Gerência.';
      }
    }

    return Response.json({ ok: false, error: ultimoErro }, { status: 502 });
  }

  // ==================== APRIMORAMENTO TÉCNICO COM IA PARA LAUDO DE VISITA (AMPLIX) ====================
  if (url.pathname === '/api/ai/laudo-visita' && request.method === 'POST') {
    const brutas = [
      env && env.AI_TECNICO_API_KEY, env && env.AI_TECNICO_API_KEY_2,
      env && env.AI_GERENCIA_API_KEY, env && env.AI_GERENCIA_API_KEY_2,
      env && env.AI_API_KEY, env && env.AI_API_KEY_2
    ];
    const chaves = [];
    brutas.forEach(raw => {
      String(raw || '').split(/[\n,;]+/).forEach(k => {
        const limpa = k.trim();
        if (limpa && !limpa.startsWith('sk-') && !limpa.startsWith('gsk_') && !chaves.includes(limpa)) chaves.push(limpa);
      });
    });
    if (chaves.length === 0) {
      return Response.json({ ok: false, error: 'Chave de IA não configurada no servidor.' }, { status: 503 });
    }

    let body;
    try { body = await request.json(); } catch { return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 }); }

    const promptSistema =
      `Você é Engenheiro Sênior de Climatização da AMPLIX Climatização. ` +
      `Sua tarefa é transformar anotações rápidas de campo em um parecer técnico formal, objetivo, claro e preciso em Português do Brasil para um Laudo Técnico de Visita.\n` +
      `REGRAS:\n` +
      `1. Nunca invente medições ou defeitos que o técnico não relatou.\n` +
      `2. Quando houver falha elétrica (falta de disjuntor, tomada improvisada, sem aterramento), cite objetivamente a norma ABNT NBR 5410.\n` +
      `3. Retorne EXCLUSIVAMENTE um JSON válido (sem markdown, sem \`\`\`json) com exatamente 3 campos de texto:\n` +
      `   - "diagnostico": 2 a 4 parágrafos numerados (1., 2., 3...) detalhando tecnicamente cada constatação encontrada.\n` +
      `   - "recomendacao": 2 a 4 linhas curtas e diretas (1 ação por linha, sem numeração no início) com os serviços/adequações recomendadas para orçamento.\n` +
      `   - "conclusao": 1 parágrafo executivo formal de conclusão técnica em nome da AMPLIX Climatização.`;

    const dadosUsuario = `DADOS DA VISTORIA:\n${JSON.stringify(body)}`;
    let ultimoErroLV = 'Falha temporária na IA.';

    for (const apiKey of chaves) {
      for (const modeloG of ['gemini-2.5-flash', 'gemini-2.5-flash-lite']) {
        try {
          const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modeloG}:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: promptSistema }] },
              contents: [{ role: 'user', parts: [{ text: dadosUsuario }] }],
              generationConfig: { temperature: 0.25, maxOutputTokens: 1400, responseMimeType: 'application/json' }
            })
          });
          const gData = await gRes.json().catch(() => ({}));
          const rawTxt = gData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (gRes.ok && rawTxt) {
            const clean = rawTxt.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
            const parsed = JSON.parse(clean);
            if (parsed && (parsed.diagnostico || parsed.recomendacao)) {
              return Response.json({
                ok: true,
                diagnostico: String(parsed.diagnostico || '').trim(),
                recomendacao: String(parsed.recomendacao || '').trim(),
                conclusao: String(parsed.conclusao || '').trim(),
                model: modeloG
              });
            }
          }
          ultimoErroLV = gData?.error?.message || `HTTP ${gRes.status}`;
        } catch (err) {
          ultimoErroLV = err.message || 'Erro ao processar resposta da IA.';
        }
      }
    }
    return Response.json({ ok: false, error: ultimoErroLV }, { status: 502 });
  }

  return null;
}
