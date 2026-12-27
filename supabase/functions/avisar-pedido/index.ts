// Edge Function avisar-pedido: manda o pedido novo para o Telegram da loja.
// Secrets: TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID. Quem chama é o banco (trigger ao_avisar_pedido).
//
// Recebe só { id }. Os dados saem do banco e cada pedido é avisado uma única vez, então a
// chamada não precisa de senha: repetir ou inventar um id não faz nada.
// A mensagem não leva nome, telefone nem rua do cliente.
import { createClient } from 'npm:@supabase/supabase-js@2'

const TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? ''
const CHAT = Deno.env.get('TELEGRAM_CHAT_ID') ?? ''
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const resp = (corpo: unknown, status = 200) => Response.json(corpo, { status })
const brl = (v: unknown) => 'R$ ' + Number(v).toFixed(2).replace('.', ',')
const ENTREGA: Record<string, string> = { turbo: '⚡ Turbo (até 15 min)', rapida: '🛵 Rápida (25 a 35 min)' }
const PAGAMENTO: Record<string, string> = {
  mp_pix: 'Pix (pago)', mp_cartao: 'Cartão no app (pago)', entrega_dinheiro: 'Dinheiro na entrega', entrega_maquininha: 'Maquininha na entrega',
}

async function enviar(text: string): Promise<boolean> {
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, 1500 * i))
    try {
      const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: CHAT, text }),
      })
      if (r.ok) return true
      console.error('Telegram', r.status, (await r.json().catch(() => ({}))).description)
    } catch { console.error('Telegram sem resposta') } // sem o erro completo: a URL contém o token
  }
  return false
}

Deno.serve(async (req) => {
  const { id } = await req.json().catch(() => ({}))
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return resp({ erro: 'Pedido inválido' }, 400)
  if (!TOKEN || !CHAT) return resp({ erro: 'Configure TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID' }, 503)

  // marca antes de enviar: duas chamadas juntas não duplicam o aviso
  const { data: p, error } = await db.from('pedidos').update({ avisado_em: new Date().toISOString() })
    .eq('id', id).eq('status', 'novo').is('avisado_em', null)
    .or('pagamento.in.(entrega_dinheiro,entrega_maquininha),pagamento_status.eq.aprovado')
    .select('numero, total, entrega, pagamento, troco_para, bairro_id').maybeSingle()
  if (error) { console.error(error.message); return resp({ erro: 'Falha ao ler o pedido' }, 500) }
  if (!p) return resp({ ok: true, enviado: false })

  const [{ data: bairro }, { data: itens }] = await Promise.all([
    db.from('bairros_taxas').select('nome').eq('id', p.bairro_id).maybeSingle(),
    db.from('pedido_itens').select('nome, quantidade').eq('pedido_id', id).order('id'),
  ])
  const lista = (itens ?? []).slice(0, 30).map((i) => `• ${i.quantidade}x ${i.nome}`)
  if ((itens?.length ?? 0) > 30) lista.push('• e mais itens no Admin')
  const ok = await enviar([
    `🔔 PEDIDO NOVO #${p.numero}`, ENTREGA[p.entrega] ?? p.entrega, `📍 ${bairro?.nome ?? 'Bairro não informado'}`, '',
    ...lista, '', `Total: ${brl(p.total)}`,
    PAGAMENTO[p.pagamento] + (p.troco_para ? ` (troco para ${brl(p.troco_para)})` : ''), '', 'Abra o Admin para ver o endereço.',
  ].join('\n'))
  if (!ok) await db.from('pedidos').update({ avisado_em: null }).eq('id', id)
  return resp({ ok, enviado: ok }, ok ? 200 : 502)
})
