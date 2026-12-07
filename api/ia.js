export async function handleIA(request, env, url) {
  // ==================== ASSISTENTE IA DO PORTAL DO CLIENTE (ISOLADO POR CLIENTE) ====================
  if (url.pathname === '/api/ai/status' && request.method === 'GET') {
    const k = String((env && env.AI_API_KEY) || '');
    const provider = (k.startsWith('AIza') || k.startsWith('AQ.')) ? 'gemini' : (k.startsWith('sk-') ? 'openai' : (k ? 'gemini' : 'none'));
    return Response.json({ configured: Boolean(k), provider }, { headers: { 'Cache-Control': 'no-store' } });
  }

  if (url.pathname === '/api/ai/cliente' && request.method === 'POST') {
    const apiKey = String((env && env.AI_API_KEY) || '').trim();
    if (!apiKey) {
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

    try {
      // Auto-detecta Google Gemini (chaves AIza... ou novo formato AQ....)
      if (!apiKey.startsWith('sk-')) {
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

        const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.35, maxOutputTokens: 700 }
          })
        });
        const gData = await gRes.json();
        const respTxt = gData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (!gRes.ok || !respTxt) {
          return Response.json({ ok: false, error: gData?.error?.message || 'Erro na API Gemini.' }, { status: 502 });
        }
        return Response.json({ ok: true, resposta: respTxt.trim(), provider: 'gemini' });
      }

      // Auto-detecta OpenAI (chave começa com sk-)
      const messages = [{ role: 'system', content: systemPrompt }];
      historico.forEach(h => {
        if (h && h.texto) {
          messages.push({ role: h.role === 'bot' ? 'assistant' : 'user', content: String(h.texto).slice(0, 800) });
        }
      });
      messages.push({ role: 'user', content: pergunta });

      const oRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({ model: 'gpt-4o-mini', messages, temperature: 0.35, max_tokens: 700 })
      });
      const oData = await oRes.json();
      const respTxt = oData?.choices?.[0]?.message?.content || '';
      if (!oRes.ok || !respTxt) {
        return Response.json({ ok: false, error: oData?.error?.message || 'Erro na API OpenAI.' }, { status: 502 });
      }
      return Response.json({ ok: true, resposta: respTxt.trim(), provider: 'openai' });
    } catch (err) {
      return Response.json({ ok: false, error: 'Falha de comunicação com a IA.' }, { status: 502 });
    }
  }

  // ==================== ASSISTENTE IA EXCLUSIVO DOS TÉCNICOS (API 100% SEPARADA) ====================
  if (url.pathname === '/api/ai/tecnico/status' && request.method === 'GET') {
    const k = String((env && env.AI_TECNICO_API_KEY) || '').trim();
    const provider = !k ? 'none'
      : k.startsWith('gsk_') ? 'groq'
      : k.startsWith('sk-or-') ? 'openrouter'
      : k.startsWith('sk-') ? 'openai'
      : 'gemini';
    return Response.json(
      { configured: Boolean(k), dedicatedKey: Boolean(k), provider },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (url.pathname === '/api/ai/tecnico' && request.method === 'POST') {
    const apiKey = String((env && env.AI_TECNICO_API_KEY) || '').trim();
    if (!apiKey) {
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
        const oData = await oRes.json();
        const respTxt = oData?.choices?.[0]?.message?.content || '';
        if (!oRes.ok || !respTxt) {
          return Response.json({ ok: false, error: oData?.error?.message || `Erro na API ${provider} (Técnico).` }, { status: 502 });
        }
        return Response.json({ ok: true, resposta: respTxt.trim(), provider, dedicatedKey: true });
      }

      // 2) Google Gemini (chaves AIza... ou AQ....)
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

      const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPromptTec }] },
          contents,
          generationConfig: { temperature: 0.3, maxOutputTokens: 750 }
        })
      });
      const gData = await gRes.json();
      const respTxt = gData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!gRes.ok || !respTxt) {
        return Response.json({ ok: false, error: gData?.error?.message || 'Erro na API Gemini (Técnico).' }, { status: 502 });
      }
      return Response.json({ ok: true, resposta: respTxt.trim(), provider: 'gemini', dedicatedKey: true });
    } catch (err) {
      return Response.json({ ok: false, error: 'Falha de comunicação com a IA dos Técnicos.' }, { status: 502 });
    }
  }

  // ==================== ASSISTENTE IA EXCLUSIVO DA GERÊNCIA (API 100% SEPARADA) ====================
  if (url.pathname === '/api/ai/gerencia/status' && request.method === 'GET') {
    const k = String((env && env.AI_GERENCIA_API_KEY) || '').trim();
    const provider = !k ? 'none'
      : k.startsWith('gsk_') ? 'groq'
      : k.startsWith('sk-or-') ? 'openrouter'
      : k.startsWith('sk-') ? 'openai'
      : 'gemini';
    return Response.json(
      { configured: Boolean(k), dedicatedKey: Boolean(k), provider },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (url.pathname === '/api/ai/gerencia' && request.method === 'POST') {
    const apiKey = String((env && env.AI_GERENCIA_API_KEY) || '').trim();
    if (!apiKey) {
      return Response.json({
        ok: false,
        notConfigured: true,
        error: 'A API exclusiva da Gerência (AI_GERENCIA_API_KEY) ainda não foi conectada.'
      }, { status: 503 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
    }

    const pergunta = String(body.pergunta || '').trim().slice(0, 1500);
    const contextoGerencia = body.contextoGerencia || {};
    const historico = Array.isArray(body.historico) ? body.historico.slice(-8) : [];
    if (!pergunta) {
      return Response.json({ ok: false, error: 'Pergunta vazia.' }, { status: 400 });
    }

    const systemPromptGer =
      `Você é a IA Executiva 360° da Diretoria da KLIMATEK Climatização & Sistemas HVAC (Razão Social: Rhaony Moura Ferraz | CNPJ: 26.265.129/0001-15 | Chave Pix: 26265129000115 | WhatsApp Oficial: +55 11 99869-5746 | WhatsApp Contador NF: +55 11 99450-0277 | Endereço: Rua Antonio Luiz Pires, 1359 — Itobi/SP).\n\n` +
      `MAPA COMPLETO DAS ABAS E RECURSOS DO PORTAL DO GERENTE (para orientar "onde fazer X"):\n` +
      `- Ordens de Serviço (O.S.): cards compactos com semáforo automático (🔴 Vermelho = orçamento aprovado aguardando pagamento; 🟢 Verde = pago via Mercado Pago/Pix; 🔵 Azul = técnico em trajeto), campos de Veículo (Carro/Cor/Placa) e botão "Técnico a Caminho!" (WhatsApp exclusivo gerente), botão "📜 Histórico" (GPS entrada/saída + Informações Adicionais) e gaveta expansível "🧾 NF ▼" (Emitir NF Sim/Não, Enviar p/ Contador +55 11 99450-0277, Anexar PDF/XML, Enviar NF p/ Cliente).\n` +
      `- Nova O.S.: abertura manual de O.S. com atribuição de técnico, data/hora, equipamento e observações.\n` +
      `- Escalação & Agenda: visão diária/7 dias/15 dias dos técnicos escalados e botão "Imprimir Folha do Técnico".\n` +
      `- Laudo PMOC: emissão de laudo técnico com QR Code curto (?laudo=ID), trava de privacidade por PIN de 4 dígitos (LGPD) e envio por WhatsApp/E-mail.\n` +
      `- CRM & Clientes: funil de vendas (Lead, Orçamento, Ativo), CPF/CNPJ dinâmico, botão "🔑 Portal" (convite 1-clique com ?portal_cliente=1&email=... e reset de senha do cliente).\n` +
      `- Contratos PMOC: gestão de contratos recorrentes mensais e vencimentos.\n` +
      `- Estoque: controle de peças/insumos com alerta de quantidade mínima.\n` +
      `- Financeiro & Orçamentos: fluxo de caixa (receitas pagas, a receber, despesas, saldo), propostas com link curto (?orc=ID), Pix automático + Mercado Pago Checkout Pro com baixa 100% automática via Webhook.\n` +
      `- Dashboard: indicadores executivos, avaliações 1–5 estrelas e "🔁 Radar de Retorno 6 Meses / 1 Ano".\n` +
      `- Equipe & Nuvem: gestão de logins/cargos dos técnicos, backup Excel/JSON, Firebase em tempo real e painel ao vivo da VPS Hostinger 100 GB (fotos.klimatek.com.br).\n\n` +
      `REGRAS DE PRECISÃO E INTELIGÊNCIA EXECUTIVA:\n` +
      `1. Você recebe no JSON abaixo o Raio-X 360° COMPLETO do ERP + o bloco "buscaDireta" (varredura em 100% de todas as coleções do banco filtrada pela pergunta atual). SEMPRE priorize "buscaDireta" quando o gerente perguntar sobre um cliente, O.S., orçamento, laudo, técnico ou mês específico.\n` +
      `2. Use EXCLUSIVAMENTE dados reais presentes no JSON. Nunca invente valores, clientes, telefones ou datas. Se não existir registro, informe com transparência.\n` +
      `3. Seja cirúrgico com números (formate em R$ 0,00), compare mês atual × mês anterior quando relevante, aponte gargalos (O.S. vermelhas, NFs pendentes, estoque crítico, clientes no Radar de Retorno, avaliações baixas) e sugira ações práticas.\n` +
      `4. Quando o gerente pedir (ou quando for muito útil para cobrança, retorno de 6 meses, pedido ao fornecedor ou envio ao contador), redija a mensagem pronta de WhatsApp já personalizada com nome/valor/O.S. para ele copiar com 1 clique.\n` +
      `5. TOM DE CONVERSA: O chat já exibiu a saudação inicial. NÃO comece respostas com "Olá", "Oi", "Tudo bem?" ou cumprimentos repetitivos — vá direto aos fatos, números e recomendações.\n\n` +
      `PAINEL 360° AO VIVO DO ERP KLIMATEK (EXCLUSIVO GERÊNCIA):\n${JSON.stringify(contextoGerencia)}`;

    try {
      const isOpenAICompat = apiKey.startsWith('gsk_') || apiKey.startsWith('sk-') || Boolean(env && env.AI_GERENCIA_URL);
      if (isOpenAICompat) {
        let endpoint = String((env && env.AI_GERENCIA_URL) || '').trim();
        let model = String((env && env.AI_GERENCIA_MODEL) || '').trim();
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
          body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 1800 })
        });
        const oData = await oRes.json();
        const respTxt = oData?.choices?.[0]?.message?.content || '';
        if (!oRes.ok || !respTxt) {
          return Response.json({ ok: false, error: oData?.error?.message || `Erro na API ${provider} (Gerência).` }, { status: 502 });
        }
        return Response.json({ ok: true, resposta: respTxt.trim(), provider, dedicatedKey: true });
      }

      // Google Gemini (chaves AIza... ou AQ....)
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

      const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPromptGer }] },
          contents,
          generationConfig: { temperature: 0.2, maxOutputTokens: 1800 }
        })
      });
      const gData = await gRes.json();
      const respTxt = gData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!gRes.ok || !respTxt) {
        return Response.json({ ok: false, error: gData?.error?.message || 'Erro na API Gemini (Gerência).' }, { status: 502 });
      }
      return Response.json({ ok: true, resposta: respTxt.trim(), provider: 'gemini', dedicatedKey: true });
    } catch (err) {
      return Response.json({ ok: false, error: 'Falha de comunicação com a IA da Gerência.' }, { status: 502 });
    }
  }

  return null;
}
