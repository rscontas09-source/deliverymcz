import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as api from './backend.js'
import { CATEGORIAS } from '../data/catalogo.js'
import { cent, desconto, memoria, unitario, urlImagem } from './util.js'

const Ctx = createContext(null)
export const useLoja = () => useContext(Ctx)

const retorno = new URLSearchParams(location.search).get('pedido')

export function LojaProvider({ children }) {
  const [cat, setCat] = useState({ produtos: [], bairros: [], banners: [], pagamentoOnline: false })
  const [estado, setEstado] = useState('carregando') // carregando | pronto | erro
  const [conta, setConta] = useState(null)
  const [contaPronta, setContaPronta] = useState(false)
  const [papel, setPapel] = useState('cliente')
  const [cupom, setCupom] = useState(true)
  const [sacola, setSacola] = useState(() => memoria.ler('sacola', {}))
  const [contato, setContato] = useState(() => memoria.ler('contato', { nome: '', telefone: '' }))
  const [endereco, setEndereco] = useState(() => memoria.ler('endereco'))
  const [tela, setTela] = useState(() => (retorno ? { t: 'pedido', id: retorno } : { t: 'home' }))
  const [modal, setModal] = useState(null) // endereco | categorias | conta | equipe
  const [aviso, setAviso] = useState(null)

  const avisar = useCallback((texto) => setAviso({ texto, k: Date.now() }), [])
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 3500)
    return () => clearTimeout(t)
  }, [aviso])

  // Telas entram no histórico: o "voltar" do celular volta de tela em vez de fechar o app.
  const ir = useCallback((nova) => {
    history.pushState({ tela: nova }, '')
    setTela(nova); setModal(null); scrollTo(0, 0)
  }, [])
  const voltar = useCallback(() => (history.state?.tela ? history.back() : setTela({ t: 'home' })), [])
  useEffect(() => {
    if (retorno) history.replaceState(null, '', location.pathname)
    const f = (e) => { setTela(e.state?.tela ?? { t: 'home' }); setModal(null) }
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])

  const recarregar = useCallback(async () => {
    try { setCat(await api.carregarCatalogo()); setEstado('pronto') }
    catch (e) { console.error(e); setEstado((s) => (s === 'pronto' ? s : 'erro')) }
  }, [])
  useEffect(() => {
    recarregar()
    const fins = [api.escutar('produtos', recarregar), api.escutar('bairros_taxas', recarregar), api.escutar('ajustes', recarregar)]
    // o celular derruba o tempo real em segundo plano: atualiza ao voltar
    const v = () => document.visibilityState === 'visible' && recarregar()
    document.addEventListener('visibilitychange', v)
    return () => { fins.forEach((f) => f()); document.removeEventListener('visibilitychange', v) }
  }, [recarregar])

  useEffect(() => api.aoMudarConta((c) => {
    setConta((a) => (a?.id === c?.id ? a : c)); setContaPronta(true)
  }), [])
  // sem internet o Supabase demora a responder: não segura a tela de abertura
  useEffect(() => { const t = setTimeout(() => setContaPronta(true), 4000); return () => clearTimeout(t) }, [])
  const verCupom = useCallback((quem = conta) => api.cupomDisponivel(quem).then(setCupom).catch(() => setCupom(false)), [conta])
  useEffect(() => {
    let vivo = true
    setPapel('cliente')
    // fora do callback do auth: chamar o Supabase lá dentro trava a sessão
    api.meuPapel(conta).then((p) => vivo && setPapel(p)).catch(console.error)
    verCupom()
    return () => { vivo = false }
  }, [conta, verCupom])

  useEffect(() => memoria.gravar('sacola', sacola), [sacola])
  useEffect(() => memoria.gravar('endereco', endereco), [endereco])
  useEffect(() => memoria.gravar('contato', contato), [contato])

  // sem foto não aparece para o cliente; o Admin continua vendo tudo em cat.produtos
  const produtos = useMemo(() => cat.produtos.filter((p) => urlImagem(p.imagem_url)), [cat.produtos])
  const categorias = useMemo(() => CATEGORIAS.map((c) => {
    const l = produtos.filter((p) => p.categorias.includes(c.id) || (c.id === 'ofertas' && desconto(p) > 0))
    return { ...c, total: l.length, fotos: l.filter((p) => p.disponivel).slice(0, 2) }
  }).filter((c) => c.total), [produtos])
  const porId = useMemo(() => Object.fromEntries(produtos.map((p) => [p.id, p])), [produtos])
  const ref = useRef(porId); ref.current = porId
  const mudarQtd = useCallback((id, qtd) => setSacola((s) => {
    const n = { ...s }
    if (qtd > 0 && ref.current[id]?.disponivel) n[id] = Math.min(qtd, 200)
    else delete n[id]
    return n
  }), [])

  const itens = useMemo(() => Object.entries(sacola).filter(([id]) => porId[id]).map(([id, qtd]) => {
    const produto = porId[id], unit = unitario(produto, qtd)
    return { produto, qtd, unit, total: (cent(unit) * qtd) / 100 }
  }), [sacola, porId])
  const validos = itens.filter((i) => i.produto.disponivel)
  const subtotal = validos.reduce((s, i) => s + cent(i.total), 0) / 100
  const qtdTotal = validos.reduce((s, i) => s + i.qtd, 0)
  const bairro = cat.bairros.find((b) => b.id === endereco?.bairro_id && b.ativo) ?? null

  const valor = {
    ...cat, produtos, todos: cat.produtos, categorias, setCat, estado, recarregar, conta, setConta, contaPronta, papel, cupom, verCupom, contato, setContato, sacola, setSacola, mudarQtd, itens,
    subtotal, qtdTotal, endereco, setEndereco, bairro, tela, ir, voltar, modal, setModal, aviso, avisar,
  }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
