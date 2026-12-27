import { useCallback, useEffect, useState } from 'react'
import { PAGAMENTOS } from '../config.js'
import { escutar, vendas } from '../lib/backend.js'
import { useLoja } from '../lib/loja.jsx'
import { brl, dia } from '../lib/util.js'
import { Vazio } from '../components/ui.jsx'

// ordem e cores fixas por forma de pagamento (validadas para daltonismo)
const CORES = { mp_pix: '#1BAF7A', mp_cartao: '#2A78D6', entrega_dinheiro: '#EDA100', entrega_maquininha: '#4A3AA7' }
const DIA = 86400000
const soma = (l) => l.reduce((s, v) => s + Number(v.total), 0)

function Barras({ lista }) {
  const [sel, setSel] = useState(6)
  const dias = [...Array(7)].map((_, i) => { const t = Date.now() - (6 - i) * DIA, k = dia(t), v = lista.filter((x) => dia(x.criado_em) === k)
    return { k, nome: i === 6 ? 'Hoje' : new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'America/Maceio' }).replace('.', ''), total: soma(v), n: v.length } })
  const max = Math.max(...dias.map((d) => d.total), 1), s = dias[sel]
  return (
    <section className="cartao"><h2 className="text-lg font-bold">Faturamento, últimos 7 dias</h2>
      <p className="text-tinta-2" aria-live="polite">{s.nome}: <b className="text-tinta">{brl(s.total)}</b> em {s.n} {s.n === 1 ? 'pedido' : 'pedidos'}</p>
      <div className="mt-4 grid h-40 grid-cols-7 border-b border-[#CDD0CD]">{dias.map((d, i) => (
        <button key={d.k} onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} aria-label={`${d.nome}: ${brl(d.total)}, ${d.n} pedidos`} className="flex h-full items-end justify-center"><span className={`w-6 rounded-t ${i === sel ? 'bg-marca-escuro' : 'bg-marca'}`} style={{ height: d.total ? `${Math.max(2, (d.total / max) * 100)}%` : 0 }} /></button>))}</div>
      <div className="mt-1.5 grid grid-cols-7 text-center text-[13px] text-tinta-3">{dias.map((d, i) => <span key={d.k} className={i === sel ? 'font-bold text-tinta' : ''}>{d.nome}</span>)}</div></section>
  )
}

function Pizza({ lista, titulo }) {
  const [sel, setSel] = useState(null)
  const total = soma(lista), R = 38, C = 2 * Math.PI * R
  const fatias = Object.keys(CORES).map((k) => { const v = lista.filter((x) => x.pagamento === k); return { k, nome: PAGAMENTOS[k].curto, total: soma(v), n: v.length } })
  let ini = 0
  const f = fatias.find((x) => x.k === sel)
  return (
    <section className="cartao"><h2 className="text-lg font-bold">Formas de pagamento</h2><p className="text-tinta-2">{titulo}</p>
      {!total ? <p className="py-8 text-center text-tinta-3">Sem vendas no período.</p> : <div className="mt-3 flex items-center gap-4">
        <svg viewBox="0 0 100 100" className="h-32 w-32 shrink-0" role="img" aria-label="Participação de cada forma de pagamento; os valores estão na lista ao lado">
          <g transform="rotate(-90 50 50)">{fatias.filter((x) => x.total).map((x, _i, a) => { const t = (x.total / total) * C, el = <circle key={x.k} cx="50" cy="50" r={R} fill="none" stroke={CORES[x.k]} strokeWidth={sel === x.k ? 20 : 16} strokeDasharray={`${a.length > 1 ? Math.max(t - 2, .5) : t} ${C}`} strokeDashoffset={-ini} onMouseEnter={() => setSel(x.k)} onMouseLeave={() => setSel(null)} />; ini += t; return el })}</g>
          <text x="50" y="54" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D1D1B">{f ? `${Math.round((f.total / total) * 100)}%` : `${lista.length} ped.`}</text></svg>
        <ul className="flex-1 space-y-2">{fatias.map((x) => <li key={x.k} className="flex items-center gap-2 text-[14.5px]" onMouseEnter={() => setSel(x.k)} onMouseLeave={() => setSel(null)}><span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: CORES[x.k] }} /><span className="flex-1 leading-tight">{x.nome}<small className="block text-[13px] text-tinta-3">{Math.round((x.total / total) * 100)}% · {x.n} ped.</small></span><b>{brl(x.total)}</b></li>)}</ul></div>}</section>
  )
}

export default function Socio() {
  const { papel, conta, setModal } = useLoja()
  const [lista, setLista] = useState(null), [erro, setErro] = useState(''), [periodo, setPeriodo] = useState(1)
  const pode = papel === 'admin' || papel === 'socio'
  const ler = useCallback(() => vendas(new Date(Date.now() - 7 * DIA)).then((l) => { setLista(l); setErro('') }).catch((e) => setErro(e.message)), [])
  useEffect(() => {
    if (!pode) return
    ler()
    const fim = escutar('pedidos', ler), t = setInterval(ler, 30000) // sócio não recebe os pedidos em tempo real (dados de cliente)
    return () => { fim(); clearInterval(t) }
  }, [pode, ler])
  if (!pode) return <Vazio icone="cadeado" titulo="Área do sócio" texto={conta?.email ? 'Peça ao administrador para liberar este e-mail.' : 'Entre com o e-mail liberado pelo administrador.'}><button className="btn" onClick={() => setModal('equipe')}>{conta ? 'Entrar com e-mail' : 'Entrar com e-mail'}</button></Vazio>
  if (erro) return <Vazio titulo="Não deu para carregar as vendas" texto={erro}><button className="btn" onClick={ler}>Tentar de novo</button></Vazio>
  if (!lista) return <p className="p-8 text-center text-tinta-3">Carregando…</p>
  const hoje = lista.filter((v) => dia(v.criado_em) === dia()), t = soma(hoje)
  const desde = dia(Date.now() - (periodo - 1) * DIA)
  return (
    <div className="space-y-4 px-4 pt-2"><div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Painel do Sócio</h1><span className="rounded-full bg-fundo px-3 py-1 text-sm text-tinta-2">Somente leitura</span></div>
      <section className="rounded-3xl bg-marca p-5"><p className="font-medium">Vendas de hoje</p><p className="text-[38px] font-bold leading-tight">{brl(t)}</p>
        <div className="mt-3 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-white/70 p-3"><p className="text-sm">Pedidos</p><p className="text-2xl font-bold">{hoje.length}</p></div><div className="rounded-2xl bg-white/70 p-3"><p className="text-sm">Ticket médio</p><p className="text-2xl font-bold">{brl(hoje.length ? t / hoje.length : 0)}</p></div></div></section>
      <Barras lista={lista} />
      <div className="grid grid-cols-2 rounded-full bg-fundo p-1">{[[1, 'Hoje'], [7, '7 dias']].map(([n, r]) => <button key={n} aria-pressed={periodo === n} onClick={() => setPeriodo(n)} className={`h-10 rounded-full font-semibold ${periodo === n ? 'bg-white shadow-sm' : 'text-tinta-2'}`}>{r}</button>)}</div>
      <Pizza lista={lista.filter((v) => dia(v.criado_em) >= desde)} titulo={periodo === 1 ? 'Hoje' : 'Últimos 7 dias'} />
      <p className="text-sm text-tinta-3">Conta pedidos não cancelados. Pix e cartão online entram só depois de aprovados.</p></div>
  )
}
