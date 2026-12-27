// Edge Function entrar-cliente: sessão para comprar sem cadastro.
// Cria um cliente sem e-mail real nem senha conhecida e devolve só a sessão dele.
// Pública de propósito (quem compra ainda não tem login); o limite por IP fica no banco.
//
//   supabase functions deploy entrar-cliente --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2'

const url = Deno.env.get('SUPABASE_URL')!, op = { auth: { persistSession: false, autoRefreshToken: false } }
const segredo = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const db = createClient(url, segredo, op)

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ erro: 'Método inválido' }, 405)
  try {
    const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'sem-ip'
    // guarda só um código do IP, nunca o IP
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(segredo + ip)))
    const { data: pode, error: e1 } = await db.rpc('registrar_entrada', { p_origem: [...h].map((b) => b.toString(16).padStart(2, '0')).join('') })
    if (e1) throw e1
    if (!pode) return json({ erro: 'Muitos acessos agora. Aguarde um pouco e tente de novo.' }, 429)

    const email = `${crypto.randomUUID()}@cliente.invalid`, password = crypto.randomUUID() + crypto.randomUUID().slice(0, 20)
    const { error: e2 } = await db.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { sem_cadastro: true } })
    if (e2) throw e2
    // cliente separado: entrar em `db` trocaria a chave de serviço pela do usuário
    const { data, error: e3 } = await createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, op).auth.signInWithPassword({ email, password })
    if (e3) throw e3
    return json({ access_token: data.session!.access_token, refresh_token: data.session!.refresh_token })
  } catch (e) {
    console.error(e)
    return json({ erro: 'Não deu para enviar o pedido agora. Tente de novo em instantes.' }, 500)
  }
})
