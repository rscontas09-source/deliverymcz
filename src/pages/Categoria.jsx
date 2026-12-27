import { useMemo, useState } from 'react'
import { CATEGORIAS, MARCAS_CERVEJA } from '../data/catalogo.js'
import { useLoja } from '../lib/loja.jsx'
import { desconto, sem } from '../lib/util.js'
import { Arte, Foto } from '../components/Arte.jsx'
import { CardProduto } from '../components/Produto.jsx'
import { Icone, Janela, Vazio } from '../components/ui.jsx'
import { Banner } from './Home.jsx'

const ORDENS = {
  relevantes: ['Mais relevantes', (a, b) => a.ordem - b.ordem],
  menor: ['Menor preço', (a, b) => a.preco - b.preco],
  maior: ['Maior preço', (a, b) => b.preco - a.preco],
  desconto: ['Maior desconto', (a, b) => desconto(b) - desconto(a)],
  nome: ['Nome (A a Z)', (a, b) => a.nome.localeCompare(b.nome, 'pt-BR')],
}

// Serve também à busca: sem id, filtra pelo texto digitado.
export default function Categoria({ id }) {
  const { produtos, banners, voltar, setModal } = useLoja()
  const cat = CATEGORIAS.find((c) => c.id === id)
  const [marca, setMarca] = useState(null)
  const [ordem, setOrdem] = useState('relevantes')
  const [so, setSo] = useState({ disponivel: false, oferta: false })
  const [sheet, setSheet] = useState(null)
  const [texto, setTexto] = useState('')

  const base = useMemo(() => {
    if (!cat) { const q = sem(texto.trim()).split(/\s+/); return texto.trim() ? produtos.filter((p) => q.every((t) => sem(`${p.nome} ${p.marca} ${p.categorias.join(' ')}`).includes(t))) : produtos }
    if (cat.id === 'ofertas') return produtos.filter((p) => desconto(p) > 0 || p.categorias.includes('ofertas'))
    return produtos.filter((p) => p.categorias.includes(cat.id))
  }, [cat, produtos, texto])
  const marcas = [...new Set(base.map((p) => p.marca).filter(Boolean))].sort()
  const lista = base
    .filter((p) => !marca || (marca === 'Retornáveis' ? p.retornavel : p.marca === marca))
    .filter((p) => (!so.disponivel || p.disponivel) && (!so.oferta || desconto(p) > 0))
    // indisponível vai para o fim
    .sort((a, b) => b.disponivel - a.disponivel || ORDENS[ordem][1](a, b))
  const nFiltros = (marca ? 1 : 0) + so.disponivel + so.oferta
  const banner = banners.find((b) => b.ativo && b.formato !== 'quadrado' && b.categoria === id)

  return (
    <>
      <div className="relative flex items-center gap-3 px-4 py-2">
        <button aria-label="Voltar" onClick={voltar} className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-fundo"><Icone n="voltar" /></button>
        {cat ? <button onClick={() => setModal('categorias')} className="mx-auto flex h-11 items-center gap-2 rounded-2xl bg-fundo pl-1.5 pr-3.5 text-[17px] font-semibold"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white">{base.some((p) => p.disponivel) ? <Foto produto={base.find((p) => p.disponivel)} className="h-7 w-7" /> : <Arte arte={cat.artes[0]} className="h-7" />}</span><h1>{cat.nome}</h1><Icone n="baixo" className="h-5 w-5" /></button>
          : <input autoFocus type="search" aria-label="Buscar produtos" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Busque por produtos" className="h-12 min-w-0 flex-1 rounded-full bg-fundo px-5" />}
        {cat && <span className="w-11 shrink-0" />}
      </div>
      <div className="grid grid-cols-2 divide-x divide-linha border-b border-linha pb-2">
        <button onClick={() => setSheet('filtro')} className="flex h-12 items-center justify-center gap-2.5 font-semibold">Filtrar{nFiltros > 0 && ` (${nFiltros})`}<Icone n="filtro" /></button>
        <button onClick={() => setSheet('ordem')} className="flex h-12 items-center justify-center gap-2.5 text-left"><Icone n="ordem" /><span className="leading-tight"><b className="font-semibold">Ordenar</b><span className="block text-[13px] text-tinta-3">{ORDENS[ordem][0]}</span></span></button>
      </div>
      {id === 'cerveja' && (
        <div className="rolagem gap-3 px-4 pt-3" role="group" aria-label="Filtrar por marca">{MARCAS_CERVEJA.filter((m) => (m.nome === 'Retornáveis' ? base.some((p) => p.retornavel) : marcas.includes(m.nome))).map((m) => (
          <button key={m.nome} aria-pressed={marca === m.nome} onClick={() => setMarca(marca === m.nome ? null : m.nome)} style={{ background: m.fundo, color: m.cor }}
            className={`h-[62px] w-[84px] shrink-0 rounded-2xl px-1 text-[11.5px] font-black uppercase leading-tight tracking-tight transition ${marca === m.nome ? 'ring-[3px] ring-inset ring-tinta' : marca ? 'opacity-50' : ''}`}>{m.nome}</button>))}</div>)}
      {banner && <div className="px-4 pt-4"><Banner b={banner} /></div>}
      {lista.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 pt-4">{lista.map((p) => <CardProduto key={p.id} produto={p} />)}</div>
        : <Vazio icone="busca" titulo="Nada por aqui" texto={cat ? 'Nenhum produto com esses filtros.' : 'Tente outro nome ou marca.'}>{nFiltros > 0 && <button className="btn" onClick={() => { setMarca(null); setSo({ disponivel: false, oferta: false }) }}>Limpar filtros</button>}</Vazio>}

      {sheet === 'ordem' && <Janela titulo="Ordenar" aoFechar={() => setSheet(null)}>{Object.entries(ORDENS).map(([k, [n]]) => (
        <button key={k} onClick={() => { setOrdem(k); setSheet(null) }} className="flex h-14 w-full items-center justify-between border-b border-linha text-left">{n}<Radio on={ordem === k} /></button>))}</Janela>}
      {sheet === 'filtro' && <Janela titulo="Filtrar" aoFechar={() => setSheet(null)} rodape={<button className="btn" onClick={() => setSheet(null)}>Ver {lista.length} {lista.length === 1 ? 'produto' : 'produtos'}</button>}>
        {[['disponivel', 'Só disponíveis agora'], ['oferta', 'Só com desconto']].map(([k, n]) => <label key={k} className="flex h-14 items-center justify-between border-b border-linha">{n}<input type="checkbox" className="h-6 w-6 accent-tinta" checked={so[k]} onChange={(e) => setSo({ ...so, [k]: e.target.checked })} /></label>)}
        <p className="rotulo mt-5">Marca</p>
        <div className="flex flex-wrap gap-2">{marcas.map((m) => <button key={m} aria-pressed={marca === m} onClick={() => setMarca(marca === m ? null : m)} className={`h-11 rounded-full border px-4 text-[15px] ${marca === m ? 'border-tinta bg-marca font-semibold' : 'border-[#A5A8A5]'}`}>{m}</button>)}</div>
      </Janela>}
    </>
  )
}

export const Radio = ({ on }) => <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${on ? 'border-tinta' : 'border-[#7E817E]'}`}>{on && <span className="h-3 w-3 rounded-full bg-tinta" />}</span>
