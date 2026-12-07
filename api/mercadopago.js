export async function handleMercadoPago(request, env, url) {
  // Health / configuration status (never exposes secret)
  if (url.pathname === '/api/mp/status' && request.method === 'GET') {
    return Response.json(
      { configured: Boolean(env && env.MP_ACCESS_TOKEN) },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Create Mercado Pago Checkout Pro preference with exact quote amount
  if (url.pathname === '/api/mp/checkout' && request.method === 'POST') {
    if (!env || !env.MP_ACCESS_TOKEN) {
      return Response.json(
        { ok: false, notConfigured: true, error: 'MP_ACCESS_TOKEN não configurado na Cloudflare.' },
        { status: 503 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, error: 'JSON inválido.' }, { status: 400 });
    }

    const refId = String(body.refId || 'KLIMATEK').slice(0, 64).trim();
    const osId = String(body.osId || '').slice(0, 64).trim();
    const cliente = String(body.cliente || 'Cliente').slice(0, 80).trim();
    const valor = Number(body.valor);
    const parcelas = Math.min(12, Math.max(1, parseInt(body.parcelas, 10) || 12));

    if (!Number.isFinite(valor) || valor <= 0 || valor > 500000) {
      return Response.json({ ok: false, error: 'Valor inválido para cobrança.' }, { status: 400 });
    }

    const origin = url.origin;
    const osQuery = osId ? `&os=${encodeURIComponent(osId)}` : '';
    const prefPayload = {
      items: [
        {
          id: refId,
          title: `KLIMATEK Climatização — ${refId}`,
          description: `Proposta / Serviço KLIMATEK (${cliente})`,
          quantity: 1,
          currency_id: 'BRL',
          unit_price: Number(valor.toFixed(2))
        }
      ],
      external_reference: osId || refId,
      payment_methods: {
        installments: parcelas
      },
      back_urls: {
        success: `${origin}/?mp_status=approved&ref=${encodeURIComponent(refId)}${osQuery}`,
        pending: `${origin}/?mp_status=pending&ref=${encodeURIComponent(refId)}${osQuery}`,
        failure: `${origin}/?mp_status=failure&ref=${encodeURIComponent(refId)}${osQuery}`
      },
      notification_url: `${origin}/api/mp/webhook`,
      auto_return: 'approved',
      statement_descriptor: 'KLIMATEK HVAC'
    };

    try {
      const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.MP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(prefPayload)
      });

      const mpData = await mpRes.json();
      if (!mpRes.ok || !mpData.init_point) {
        console.error(JSON.stringify({ event: 'mp_checkout_error', status: mpRes.status, refId, message: mpData.message || 'unknown' }));
        return Response.json(
          { ok: false, error: mpData.message || 'Não foi possível criar o checkout no Mercado Pago.' },
          { status: 502 }
        );
      }

      console.log(JSON.stringify({ event: 'mp_checkout_created', refId, valor: Number(valor.toFixed(2)), prefId: mpData.id }));
      return Response.json({
        ok: true,
        id: mpData.id,
        init_point: mpData.init_point
      });
    } catch (err) {
      console.error(JSON.stringify({ event: 'mp_checkout_exception', refId, error: String(err) }));
      return Response.json({ ok: false, error: 'Falha de comunicação com o Mercado Pago.' }, { status: 502 });
    }
  }

  // ==================== WEBHOOK AUTOMÁTICO MERCADO PAGO (BAIXA 100% AUTOMÁTICA) ====================
  if (url.pathname === '/api/mp/webhook') {
    if (request.method === 'GET') {
      return Response.json({ ok: true, webhook: 'KLIMATEK Mercado Pago Webhook Active' });
    }
    if (request.method === 'POST') {
      if (!env || !env.MP_ACCESS_TOKEN) {
        return Response.json({ ok: false, error: 'MP_ACCESS_TOKEN ausente' }, { status: 503 });
      }

      let payload = {};
      try { payload = await request.json(); } catch {}

      const topic = String(payload.type || payload.topic || url.searchParams.get('topic') || url.searchParams.get('type') || '').toLowerCase();
      const paymentId = String(payload?.data?.id || payload?.id || url.searchParams.get('data.id') || url.searchParams.get('id') || '').trim();

      if (!paymentId || (topic && !topic.includes('payment'))) {
        return Response.json({ ok: true, ignored: true, topic, paymentId });
      }

      try {
        // 1. Confirma o pagamento diretamente na API oficial do Mercado Pago (impede falsificação)
        const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
          headers: { 'Authorization': `Bearer ${env.MP_ACCESS_TOKEN}` }
        });
        if (!mpRes.ok) {
          console.error(JSON.stringify({ event: 'mp_webhook_fetch_failed', paymentId, status: mpRes.status }));
          return Response.json({ ok: true, note: 'payment_not_found' });
        }

        const pay = await mpRes.json();
        const status = String(pay.status || '').toLowerCase();
        const extRef = String(pay.external_reference || '').trim();
        const valorPago = Number(pay.transaction_amount || 0);
        const parcelas = Number(pay.installments || 1);
        const metodo = String(pay.payment_type_id || pay.payment_method_id || 'cartao');

        console.log(JSON.stringify({ event: 'mp_webhook_verified', paymentId, status, extRef, valorPago, parcelas, metodo }));

        if (status === 'approved' && extRef) {
          const FB_BASE = 'https://klimatek-pro-default-rtdb.firebaseio.com/klimatek_cloud';
          const VPS_BASE = 'https://fotos.klimatek.com.br/klimatek_cloud';
          const agoraBR = new Date().toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
          });
          const hojeISO = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
          const formaDesc = metodo === 'bank_transfer'
            ? '🟢 Pix Mercado Pago (Aprovado Automático)'
            : `💳 Cartão Mercado Pago (${parcelas}x • Aprovado Automático)`;

          // 2. Atualiza a Ordem de Serviço no Firebase + Hostinger (muda de VERMELHO -> VERDE!)
          let clienteNomeEncontrado = '';
          try {
            const osRes = await fetch(`${FB_BASE}/klimatek_os_db.json`);
            const listaOS = osRes.ok ? await osRes.json() : null;
            if (Array.isArray(listaOS)) {
              const osAlvo = listaOS.find(o => o && (o.id === extRef || o.modelo === extRef));
              if (osAlvo) {
                clienteNomeEncontrado = osAlvo.cliente || '';
                osAlvo.pagamentoRecebidoCliente = true;
                osAlvo.pagamentoAprovadoMP = true;
                osAlvo.pagamentoMPId = String(paymentId);
                osAlvo.pagamentoFormaCliente = formaDesc;
                osAlvo.avisouKlimatek = true;
                osAlvo.avisouKlimatekEm = agoraBR;

                const bodyOS = JSON.stringify(listaOS);
                await fetch(`${FB_BASE}/klimatek_os_db.json`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: bodyOS
                });
                if (env.VPS_API_KEY) {
                  await fetch(`${VPS_BASE}/klimatek_os_db.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', 'X-KlimaTek-Key': env.VPS_API_KEY },
                    body: bodyOS
                  }).catch(() => {});
                }
              }
            }
          } catch (errOS) {
            console.error(JSON.stringify({ event: 'mp_webhook_os_err', error: String(errOS) }));
          }

          // 3. Dá baixa automática como PAGO no Financeiro (Firebase + Hostinger)
          try {
            const finRes = await fetch(`${FB_BASE}/klimatek_financeiro_db.json`);
            const listaFin = finRes.ok ? await finRes.json() : [];
            const fins = Array.isArray(listaFin) ? listaFin : [];
            const jaExisteMP = fins.some(f => f && String(f.mpPaymentId || '') === String(paymentId));
            if (!jaExisteMP) {
              const finPendente = fins.find(f =>
                f && f.tipo === 'receita' && f.status !== 'pago' &&
                (f.refOrcId === extRef || (f.desc && String(f.desc).includes(extRef)))
              );
              if (finPendente) {
                finPendente.status = 'pago';
                finPendente.forma = `Mercado Pago (${parcelas}x)`;
                finPendente.data = hojeISO;
                finPendente.mpPaymentId = String(paymentId);
              } else {
                fins.unshift({
                  id: 'FIN-MP-' + paymentId,
                  refOrcId: extRef,
                  mpPaymentId: String(paymentId),
                  tipo: 'receita',
                  status: 'pago',
                  desc: `Pagamento Automático Mercado Pago — ${extRef}`,
                  cliente: clienteNomeEncontrado || extRef,
                  valor: valorPago,
                  forma: `Mercado Pago (${parcelas}x)`,
                  data: hojeISO
                });
              }
              const bodyFin = JSON.stringify(fins);
              await fetch(`${FB_BASE}/klimatek_financeiro_db.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: bodyFin
              });
              if (env.VPS_API_KEY) {
                await fetch(`${VPS_BASE}/klimatek_financeiro_db.json`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json', 'X-KlimaTek-Key': env.VPS_API_KEY },
                  body: bodyFin
                }).catch(() => {});
              }
            }
          } catch (errFin) {
            console.error(JSON.stringify({ event: 'mp_webhook_fin_err', error: String(errFin) }));
          }

          // 4. Salva registro de auditoria do Webhook
          await fetch(`${FB_BASE}/mp_webhooks_log/${encodeURIComponent(paymentId)}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paymentId, status, extRef, valorPago, parcelas, metodo, processadoEm: agoraBR })
          }).catch(() => {});
        }

        return Response.json({ ok: true, processed: true, paymentId, status });
      } catch (err) {
        console.error(JSON.stringify({ event: 'mp_webhook_exception', error: String(err) }));
        return Response.json({ ok: true, error: 'handled' });
      }
    }
  }

  return null;
}
