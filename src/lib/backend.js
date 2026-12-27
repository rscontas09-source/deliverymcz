// Uma única porta para os dados: Supabase quando configurado, localStorage no modo demonstração.
import { createClient } from '@supabase/supabase-js'
import { PRODUTOS, BAIRROS, BANNERS } from '../data/catalogo.js'
import { ADMIN_HASH } from '../config.js'
import { aguardaPagamento, cent, contaComoVenda, memoria, taxaEntrega, unitario } from './util.js'

const env = { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY }
const sha256 = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('')

export const configDoEnv = !!(env.url && env.key)
export const config = configDoEnv ? env : memoria.ler('supabase', { url: '', key: '' })

export let sb = null
try { if (config.url && config.key) sb = createClient(config.url, config.key) } catch (e) { console.error(e) }
export const demo = !sb

export function salvarConfig(url, key) {
  if (!url && !key) return memoria.gravar('supabase', null)
  if (!/^https?:\/\/[^\s/]+/.test(url)) throw new Error('A Project URL deve começar com https://')
  if (key.startsWith('sb_secret_') || papelDaChave(key) === 'service_role')
    throw new Error('Essa é a chave SECRETA. Use a anon / publishable key.')
  if (key.length < 20) throw new Error('Cole a Anon Key completa')
  memoria.gravar('supabase', { url: url.replace(/\/+$/, ''), key })
}
function papelDaChave(key) {
  try { return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role } catch { return null }
}

const ok = ({ data, error }) => {
  if (error) throw new Error(error.message || 'Falha de conexão. Tente de novo.')
  return data
}

// ---------- catálogo ----------
export async function carregarCatalogo() {
  if (demo) {
    const mud = memoria.ler('demo:produtos', {})
    const extras = Object.values(mud).filter((m) => !PRODUTOS.some((p) => p.id === m.id))
    const bai = memoria.ler('demo:bairros', {})
    const ban = memoria.ler('demo:banners', {})
    return {
      produtos: [...PRODUTOS.map((p) => ({ ...p, ...mud[p.id] })), ...extras],
      bairros: BAIRROS.map((b) => ({ ...b, ...bai[b.id] })),
      banners: BANNERS.map((b) => ({ ...b, ...ban[b.id] })),
      pagamentoOnline: memoria.ler('demo:ajustes', {}).pagamento_online?.ativo ?? false,
    }
  }
  const [produtos, bairros, banners, ajustes] = await Promise.all(
    ['produtos', 'bairros_taxas', 'banners', 'ajustes'].map(async (t) => ok(await sb.from(t).select('*').order(t === 'ajustes' ? 'id' : 'ordem')))
  )
  return { produtos, bairros, banners, pagamentoOnline: ajustes.some((a) => a.id === 'pagamento_online' && a.ativo) }
}

const TABELA_DEMO = { produtos: 'demo:produtos', bairros_taxas: 'demo:bairros', banners: 'demo:banners', ajustes: 'demo:ajustes' }
export async function alterar(tabela, id, mudanca) {
  if (demo) {
    const k = TABELA_DEMO[tabela], m = memoria.ler(k, {})
    m[id] = { ...m[id], ...mudanca }
    return memoria.gravar(k, m)
  }
  const linhas = ok(await sb.from(tabela).update(mudanca).eq('id', id).select('id'))
  if (!linhas.length) throw new Error('Sem permissão para alterar')
}
export async function criarProduto(p) {
  if (demo) {
    const m = memoria.ler(TABELA_DEMO.produtos, {})
    m[p.id] = p
    return memoria.gravar(TABELA_DEMO.produtos, m)
  }
  ok(await sb.from('produtos').insert(p))
}
export async function enviarImagem(id, arquivo) {
  if (demo) throw new Error('Envio de foto só com Supabase conectado. Por enquanto, cole a URL.')
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[arquivo.type]
  if (!ext) throw new Error('Use PNG, JPG ou WebP')
  const caminho = `produtos/${id}-${Date.now()}.${ext}`
  ok(await sb.storage.from('pastelao-assets').upload(caminho, arquivo, { contentType: arquivo.type }))
  return sb.storage.from('pastelao-assets').getPublicUrl(caminho).data.publicUrl
}

// ---------- tempo real ----------
let canais = 0
export function escutar(tabela, aoMudar) {
  if (demo) {
    const f = (e) => (!e.key || e.key.startsWith('pastelao:demo:')) && aoMudar()
    addEventListener('storage', f)
    return () => removeEventListener('storage', f)
  }
  const canal = sb.channel(`${tabela}-${++canais}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: tabela }, aoMudar).subscribe()
  return () => sb.removeChannel(canal)
}

// ---------- conta ----------
export function aoMudarConta(cb) {
  if (demo) { cb(memoria.ler('demo:conta')); return () => {} }
  const { data } = sb.auth.onAuthStateChange((_e, s) =>
    cb(s?.user ? { id: s.user.id, email: emailReal(s.user.email) } : null))
  return () => data.subscription.unsubscribe()
}
export async function meuPapel(conta) {
  if (!conta) return 'cliente'
  if (demo) {
    if (!conta.email) return 'cliente'
    if (await sha256(conta.email) === ADMIN_HASH) return 'admin'
    return memoria.ler('demo:socios', []).includes(conta.email) ? 'socio' : 'cliente'
  }
  return ok(await sb.rpc('meu_papel'))
}
// Quem compra sem cadastro tem um e-mail interno, que nunca aparece na tela
const emailReal = (e) => (!e || e.endsWith('@cliente.invalid') ? '' : e)
// Cliente: só nome e telefone. A sessão guarda os pedidos neste aparelho.
export async function entrarCliente() {
  if (demo) {
    const conta = { id: 'demo:cliente', email: '' }
    memoria.gravar('demo:conta', conta)
    return conta
  }
  const falha = 'Não deu para enviar o pedido agora. Tente de novo em instantes.'
  const { data, error } = await sb.functions.invoke('entrar-cliente', { method: 'POST' })
  if (error) {
    console.error(error)
    throw new Error((await error.context?.json?.().catch(() => null))?.erro ?? falha)
  }
  const { data: s, error: e } = await sb.auth.setSession(data)
  if (e) { console.error(e); throw new Error(falha) }
  return { id: s.user.id, email: '' }
}
// Equipe (admin e sócio): devolve a conta (demo) ou null quando falta confirmar pelo e-mail
export async function entrar(email) {
  if (demo) {
    const conta = { id: 'demo:' + email, email }
    memoria.gravar('demo:conta', conta)
    return conta
  }
  ok(await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } }))
  return null
}
// Aceita o código, o link do e-mail ou o endereço da página aberta por ele.
// Assim a equipe entra mesmo sem a URL do site configurada no painel do Supabase.
export async function confirmarAcesso(email, texto) {
  let t = texto.trim()
  if (/^\d{6,8}$/.test(t)) return void ok(await sb.auth.verifyOtp({ email, token: t, type: 'email' }))
  if (/%3Ftoken|%26type/i.test(t)) try { t = decodeURIComponent(t) } catch { /* segue como veio */ }
  const pega = (n) => t.match(new RegExp(`[?&#]${n}=([^&#\\s]+)`))?.[1]
  const access_token = pega('access_token'), refresh_token = pega('refresh_token')
  if (access_token && refresh_token) return void ok(await sb.auth.setSession({ access_token, refresh_token }))
  const token_hash = pega('token_hash') ?? pega('token')
  if (!token_hash) throw new Error('LINK_INVALIDO')
  ok(await sb.auth.verifyOtp({ token_hash, type: pega('type') ?? 'email' }))
}
export async function sair() {
  if (demo) return memoria.gravar('demo:conta', null)
  await sb.auth.signOut()
}
export async function definirSocio(email, ativo) {
  if (demo) {
    const s = new Set(memoria.ler('demo:socios', []))
    ativo ? s.add(email) : s.delete(email)
    return memoria.gravar('demo:socios', [...s])
  }
  ok(await sb.rpc('definir_socio', { p_email: email, p_ativo: ativo }))
}
export async function listarSocios() {
  if (demo) return memoria.ler('demo:socios', [])
  return ok(await sb.from('perfis').select('email').eq('papel', 'socio').order('email')).map((x) => x.email)
}

// ---------- pedidos ----------
const pedidosDemo = () => memoria.ler('demo:pedidos', [])

export async function cupomDisponivel(conta) {
  if (!conta) return true // incentivo: vale para quem criar a conta agora
  if (demo) return !pedidosDemo().some((p) => p.usuario_id === conta.id && p.status !== 'cancelado' && !aguardaPagamento(p))
  return ok(await sb.rpc('cupom_disponivel'))
}

export async function criarPedido(dados, conta) {
  if (!demo) {
    const p = ok(await sb.rpc('criar_pedido', { p: dados }))
    return p
  }
  const { produtos, bairros, pagamentoOnline } = await carregarCatalogo()
  if (!pagamentoOnline && dados.pagamento.startsWith('mp_')) throw new Error('Pagamento online indisponível no momento. Escolha pagar na entrega.')
  const pedido_itens = dados.itens.map(({ produto_id, quantidade }) => {
    const p = produtos.find((x) => x.id === produto_id)
    if (!p?.disponivel) throw new Error(`${p?.nome ?? 'Produto'} está indisponível no momento`)
    const u = unitario(p, quantidade)
    return { produto_id, nome: p.nome, quantidade, preco_unitario: u, total: (cent(u) * quantidade) / 100 }
  })
  const subtotal = pedido_itens.reduce((s, i) => s + cent(i.total), 0) / 100
  const taxa = taxaEntrega(dados.entrega, bairros.find((b) => b.id === dados.bairro_id))
  const desc = await cupomDisponivel(conta) ? taxa : 0
  const todos = pedidosDemo()
  const pedido = {
    ...dados, itens: undefined, pedido_itens, id: 'demo-' + Date.now(), numero: 1001 + todos.length,
    usuario_id: conta.id, email: conta.email, subtotal, taxa_entrega: taxa, desconto_entrega: desc,
    total: (cent(subtotal) + cent(taxa) - cent(desc)) / 100, cupom: desc ? 'ENTREGA_GRATIS_1A' : null,
    pagamento_status: 'pendente', status: 'novo', criado_em: new Date().toISOString(),
  }
  memoria.gravar('demo:pedidos', [pedido, ...todos])
  return pedido
}

const COM_ITENS = '*, pedido_itens(*)'
export async function listarPedidos({ usuario } = {}) {
  if (demo) return pedidosDemo().filter((p) => !usuario || p.usuario_id === usuario)
  let q = sb.from('pedidos').select(COM_ITENS).order('criado_em', { ascending: false }).limit(200)
  if (usuario) q = q.eq('usuario_id', usuario)
  return ok(await q)
}
export async function buscarPedido(id) {
  if (demo) return pedidosDemo().find((p) => p.id === id) ?? null
  return ok(await sb.from('pedidos').select(COM_ITENS).eq('id', id).maybeSingle())
}
export async function atualizarPedido(id, mudanca) {
  if (demo) {
    return memoria.gravar('demo:pedidos', pedidosDemo().map((p) => {
      if (p.id !== id) return p
      const n = { ...p, ...mudanca }
      if (n.status === 'entregue' && !n.pagamento.startsWith('mp_')) n.pagamento_status = 'aprovado'
      return n
    }))
  }
  const l = ok(await sb.from('pedidos').update(mudanca).eq('id', id).select('id'))
  if (!l.length) throw new Error('Sem permissão para alterar o pedido')
}
export async function vendas(desde) {
  if (demo) return pedidosDemo().filter((p) => contaComoVenda(p) && new Date(p.criado_em) >= desde)
  return ok(await sb.rpc('vendas_socio', { p_desde: desde.toISOString() }))
}

// ---------- Mercado Pago (Edge Function) ----------
async function funcao(corpo) {
  const { data, error } = await sb.functions.invoke('create-payment', { body: corpo })
  if (error) {
    const j = await error.context?.json?.().catch(() => null)
    throw new Error(j?.erro ?? 'Pagamento online fora do ar agora. Tente de novo em instantes.')
  }
  return data
}
export const pagar = (pedido_id) => funcao({ acao: 'pagar', pedido_id, url_retorno: location.origin + location.pathname })
export const consultarPagamento = (pedido_id) => funcao({ acao: 'status', pedido_id })
