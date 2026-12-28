// Edge Function create-payment: Pix e Cartão via Mercado Pago
//
//   supabase secrets set MP_ACCESS_TOKEN=APP_USR-...
//   supabase functions deploy create-payment --no-verify-jwt
//
// Chamadas do app (com o JWT do cliente):
//   { acao: 'pagar',  pedido_id, url_retorno }  -> Pix: QR + copia e cola | Cartão: link do checkout MP
//   { acao: 'status', pedido_id }               -> consulta o MP e atualiza o pedido
// Webhook do Mercado Pago: esta mesma URL com ?webhook=1 (já vai em notification_url).
//
// O valor cobrado sai SEMPRE do pedido no banco, nunca do navegador.
import { createClient } from 'npm:@supabase/supabase-js@2'

const URL_SB = Deno.env.get('SUPABASE_URL')!
const MP_TOKEN = Deno.env.get('MP_ACCESS_TOKEN') ?? ''
const MP_API = 'https://api.mercadopago.com'
const db = createClient(URL_SB, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

class Erro extends Error {
  constructor(msg: string, public status = 400) { super(msg) }
}

// deno-lint-ignore no-explicit-any
type Obj = Record<string, any>

async function mp(caminho: string, corpo?: Obj, idem?: string): Promise<Obj> {
  const r = await fetch(MP_API + caminho, {
    method: corpo ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${MP_TOKEN}`,
      'Content-Type': 'application/json',
      ...(idem ? { 'X-Idempotency-Key': idem } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  })
  const dados = await r.json().catch(() => ({}))
  if (!r.ok) {
    console.error('Mercado Pago', r.status, caminho, JSON.stringify(dados))
    throw new Erro('O Mercado Pago recusou a operação. Tente de novo ou escolha outra forma de pagamento.', 502)
  }
  return dados
}

const SITUACAO: Record<string, string> = {
  approved: 'aprovado', rejected: 'recusado', cancelled: 'recusado', refunded: 'estornado', charged_back: 'estornado',
}

async function aplicar(pedido: Obj, pag: Obj): Promise<string> {
  let novo = SITUACAO[pag.status] ?? 'pendente'
  if (novo === 'aprovado' && (pag.currency_id !== 'BRL' || Number(pag.transaction_amount) + 0.001 < Number(pedido.total))) {
    console.error('Valor divergente', pedido.id, pag.id)
    novo = 'pendente'
  }
  const atual = pedido.pagamento_status
  // uma tentativa recusada não derruba um pagamento já aprovado
  if (atual === 'aprovado' && !(novo === 'estornado' && String(pag.id) === pedido.mp_payment_id)) return atual
  if (atual === 'estornado' || novo === atual) return atual
  const { error } = await db.from('pedidos')
    .update({ pagamento_status: novo, mp_payment_id: String(pag.id) }).eq('id', pedido.id)
  if (error) throw new Erro(error.message, 500)
  return novo
}

async function buscarPedido(id: unknown): Promise<Obj> {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) throw new Erro('Pedido inválido')
  const { data } = await db.from('pedidos').select('*').eq('id', id).maybeSingle()
  if (!data) throw new Erro('Pedido não encontrado', 404)
  return data
}

async function webhook(req: Request, url: URL) {
  const corpo = await req.json().catch(() => ({}))
  const tipo = corpo.type ?? url.searchParams.get('type') ?? url.searchParams.get('topic')
  const id = String(corpo.data?.id ?? url.searchParams.get('data.id') ?? url.searchParams.get('id') ?? '')
  // Aviso falso não faz nada: o que vale é a consulta ao MP feita com o nosso token.
  if (tipo !== 'payment' || !/^\d+$/.test(id)) return json({ ok: true })
  const pag = await mp(`/v1/payments/${id}`)
  if (pag.external_reference) await aplicar(await buscarPedido(pag.external_reference), pag)
  return json({ ok: true })
}

const validade = 35 * 60_000 // o MP exige no mínimo 30 minutos para o Pix
const isoBrasil = (ms: number) => new Date(ms - 3 * 3600_000).toISOString().replace('Z', '-03:00')

// Quem compra sem cadastro não tem e-mail, mas o Pix do MP exige um: vai um endereço do pedido no domínio da loja.
const temEmail = (p: Obj) => !!p.email && !p.email.endsWith('@cliente.invalid')
const emailPix = (p: Obj) => temEmail(p) ? p.email : `pedido-${p.numero}@pastelaodelivery.netlify.app`

async function pagar(pedido: Obj, urlRetorno: unknown) {
  if (pedido.status === 'cancelado') throw new Erro('Este pedido foi cancelado')
  if (pedido.pagamento_status === 'aprovado') return { status: 'aprovado' }
  const expira = new Date(pedido.criado_em).getTime() + validade
  if (Date.now() > expira) throw new Erro('O prazo para pagar este pedido acabou. Faça um novo pedido.')

  const titulo = `Pedido #${pedido.numero} - O Pastelão Bebidas`
  const notification_url = `${URL_SB}/functions/v1/create-payment?webhook=1`

  if (pedido.pagamento === 'mp_pix') {
    // mesma chave = mesmo Pix, então recarregar a tela não gera cobrança dupla
    const pag = await mp('/v1/payments', {
      transaction_amount: Number(pedido.total),
      description: titulo,
      payment_method_id: 'pix',
      payer: { email: emailPix(pedido), first_name: pedido.nome },
      external_reference: pedido.id,
      date_of_expiration: isoBrasil(expira),
      notification_url,
    }, `pix-${pedido.id}`)
    await db.from('pedidos').update({ mp_payment_id: String(pag.id) }).eq('id', pedido.id)
    const t = pag.point_of_interaction?.transaction_data ?? {}
    if (!t.qr_code) throw new Erro('O Mercado Pago não devolveu o código Pix', 502)
    return { status: 'pendente', qr_code: t.qr_code, qr_base64: t.qr_code_base64, expira_em: new Date(expira).toISOString() }
  }

  if (pedido.pagamento === 'mp_cartao') {
    let volta: URL
    try { volta = new URL(String(urlRetorno)) } catch { throw new Erro('URL de retorno inválida') }
    if (!/^https?:$/.test(volta.protocol)) throw new Erro('URL de retorno inválida')
    volta.hash = ''
    volta.search = `?pedido=${pedido.id}`
    // Checkout Pro: o cartão é digitado na página do Mercado Pago, nunca passa pelo app.
    const pref = await mp('/checkout/preferences', {
      items: [{ id: pedido.id, title: titulo, quantity: 1, currency_id: 'BRL', unit_price: Number(pedido.total) }],
      payer: { ...(temEmail(pedido) ? { email: pedido.email } : {}), name: pedido.nome },
      external_reference: pedido.id,
      back_urls: { success: volta.href, pending: volta.href, failure: volta.href },
      ...(volta.protocol === 'https:' ? { auto_return: 'approved' } : {}),
      payment_methods: {
        installments: 12,
        default_installments: pedido.parcelas,
        excluded_payment_types: [{ id: 'ticket' }, { id: 'bank_transfer' }, { id: 'atm' }, { id: 'debit_card' }],
      },
      expires: true,
      expiration_date_to: isoBrasil(expira),
      notification_url,
    })
    return { status: 'pendente', checkout_url: pref.init_point }
  }
  throw new Erro('Este pedido é pago na entrega')
}

async function consultar(pedido: Obj) {
  if (pedido.pagamento_status !== 'pendente' && pedido.pagamento_status !== 'recusado') return { status: pedido.pagamento_status }
  const { results = [] } = await mp(`/v1/payments/search?external_reference=${pedido.id}&sort=date_created&criteria=desc`)
  const pag = results.find((x: Obj) => x.status === 'approved') ?? results[0]
  return { status: pag ? await aplicar(pedido, pag) : pedido.pagamento_status }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    if (req.method !== 'POST') throw new Erro('Use POST', 405)
    if (!MP_TOKEN) throw new Erro('Configure o secret MP_ACCESS_TOKEN na Edge Function', 500)
    const url = new URL(req.url)
    if (url.searchParams.has('webhook')) return await webhook(req, url)

    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data: { user } } = await db.auth.getUser(jwt)
    if (!user) throw new Erro('Entre na sua conta para pagar', 401)
    const corpo = await req.json().catch(() => ({}))
    const pedido = await buscarPedido(corpo.pedido_id)
    if (pedido.usuario_id !== user.id) throw new Erro('Pedido não encontrado', 404)
    return json(corpo.acao === 'status' ? await consultar(pedido) : await pagar(pedido, corpo.url_retorno))
  } catch (e) {
    if (e instanceof Erro) return json({ erro: e.message }, e.status)
    console.error(e)
    return json({ erro: 'Erro inesperado ao processar o pagamento' }, 500)
  }
})
