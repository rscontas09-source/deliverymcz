import { CREDITOS } from '../data/creditos.js'
import { SECOES } from '../data/catalogo.js'
import { ENTREGAS } from '../config.js'
import { useLoja } from '../lib/loja.jsx'
import { brl, taxaEntrega, urlImagem } from '../lib/util.js'
import { Foto, FotosCategoria, Logo } from '../components/Arte.jsx'
import { CardCategoria } from '../components/Modais.jsx'
import { Quantidade, Trilho } from '../components/Produto.jsx'
import { Icone } from '../components/ui.jsx'

export function Banner({ b, className = '' }) {
  const { ir } = useLoja()
  const url = urlImagem(b.imagem_url)
  const tocar = () => (b.id === 'cupom' ? ir({ t: 'sacola' }) : b.categoria && ir({ t: 'categoria', id: b.categoria }))
  return (
    <button onClick={tocar} style={{ background: b.cor }} className={`relative block w-full overflow-hidden rounded-3xl text-left ${b.formato === 'quadrado' ? 'aspect-square' : 'aspect-video'} ${className}`}>
      {url ? <img src={url} alt={b.titulo} className="h-full w-full object-cover" />
        : <span className="absolute inset-0 flex flex-col justify-center p-6 text-tinta"><b className="text-[26px] font-black italic leading-none">{b.titulo}</b>{b.subtitulo && <span className="mt-1.5">{b.subtitulo}</span>}</span>}
    </button>
  )
}

function Promo({ b }) {
  const { produtos, sacola, mudarQtd } = useLoja()
  const p = produtos.find((x) => x.id === b.produto_id), qtd = sacola[p?.id] ?? 0
  return (
    <div className="w-[270px] shrink-0 snap-center">
      <Banner b={b} />
      {p && (qtd ? <Quantidade produto={p} qtd={qtd} className="mt-2 !rounded-full px-3" />
        : <button className="btn mt-2 !min-h-[46px]" onClick={() => mudarQtd(p.id, 1)}><Icone n="mais" className="h-5 w-5" />Adicionar · {brl(p.preco)}</button>)}
    </div>
  )
}

export default function Home() {
  const { produtos, categorias, banners, estado, ir, setModal, bairro, cupom } = useLoja()
  // promoção de produto pausado some sozinha
  const ativos = banners.filter((b) => b.ativo && (b.id !== 'cupom' || cupom) && (!b.produto_id || produtos.some((p) => p.id === b.produto_id && p.disponivel)) && (!b.categoria || categorias.some((c) => c.id === b.categoria)))
  const largos = ativos.filter((b) => b.formato !== 'quadrado'), quadrados = ativos.filter((b) => b.formato === 'quadrado')
  return (
    <>
      <div className="px-4 pt-1">
        <button onClick={() => ir({ t: 'busca' })} className="flex h-[52px] w-full items-center gap-3 rounded-full bg-fundo px-5 text-tinta-3"><Icone n="busca" />Busque por <span className="text-tinta">produtos</span></button>
        {bairro && <p className="mt-3 flex items-center gap-2 text-sm text-tinta-2"><Icone n="moto" className="h-5 w-5" /><span><b>{bairro.nome}</b>: entrega a partir de {brl(taxaEntrega('rapida', bairro))}, {ENTREGAS.rapida.prazo}</span></p>}
        <div className="mt-3 grid grid-cols-2 gap-2.5">{categorias.slice(0, 2).map((c) => <CardCategoria key={c.id} c={c} />)}</div>
      </div>
      <div className="rolagem mt-3 gap-2.5 px-4">
        {categorias.slice(2).map((c) => (
          <button key={c.id} onClick={() => ir({ t: 'categoria', id: c.id })} className="w-[84px] shrink-0">
            <span className="flex h-[76px] items-center justify-center overflow-hidden rounded-[20px] bg-fundo"><FotosCategoria c={c} className="h-[64px] w-[50px]" junta="-ml-3" /></span>
            <span className="mt-1.5 block text-[13px] font-semibold leading-tight">{c.nome}</span>
          </button>))}
      </div>
      {/* atalhos que grudam no topo ao rolar */}
      <div className="rolagem sticky top-[116px] z-30 mt-3 gap-2 bg-white px-4 py-2">
        <button onClick={() => setModal('categorias')} className="flex h-11 shrink-0 items-center gap-2 rounded-2xl border border-linha bg-white px-3.5 text-[15px] font-medium shadow-chip"><Icone n="grade" className="h-5 w-5" />Categorias</button>
        {categorias.slice(0, 6).map((c) => <button key={c.id} onClick={() => ir({ t: 'categoria', id: c.id })} className="flex h-11 shrink-0 items-center gap-1 rounded-2xl border border-linha bg-white pl-1.5 pr-3.5 text-[15px] shadow-chip">{c.fotos[0] && <Foto produto={c.fotos[0]} className="h-8 w-8" />}{c.nome}</button>)}
      </div>
      {largos.length > 0 && <div className="rolagem mt-2 snap-x snap-mandatory gap-3 px-4">{largos.map((b) => <Banner key={b.id} b={b} className={`shrink-0 snap-center ${largos.length > 1 ? '!w-[92%]' : ''}`} />)}</div>}
      {quadrados.length > 0 && <section className="mt-6"><h2 className="mb-2.5 px-4 text-[21px] font-semibold text-tinta-2">Promoções do Pastelão</h2><div className="rolagem snap-x snap-mandatory gap-3 px-4 pb-1">{quadrados.map((b) => <Promo key={b.id} b={b} />)}</div></section>}
      {estado === 'carregando' && <div className="grid grid-cols-3 gap-3 p-4" aria-label="Carregando">{[...Array(6)].map((_, i) => <div key={i} className="aspect-square animate-pulse rounded-[22px] bg-fundo" />)}</div>}
      {SECOES.map((s) => {
        const l = produtos.filter((p) => p.secoes.includes(s.id))
        return l.length > 0 && (
          <section key={s.id} className="mt-7">
            <button onClick={() => ir({ t: 'categoria', id: s.cat })} className="mb-2.5 flex w-full items-center justify-between px-4 text-left"><h2 className="text-[21px] font-semibold text-tinta-2">{s.nome}</h2><Icone n="direita" className="h-5 w-5 text-tinta-2" /></button>
            <Trilho produtos={l} />
          </section>)
      })}
      <Logo className="mt-10 h-36" />
      <p className="mt-4 px-6 text-center text-[13px] text-tinta-3">Beba com moderação. Venda proibida para menores de 18 anos.<br />Imagens ilustrativas.</p>
      <details className="mx-6 mt-2 text-center text-[13px] text-tinta-3"><summary className="cursor-pointer py-2 underline">Créditos das fotos</summary>
        <p>Fotos destes produtos: colaboradores do <a className="underline" href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>, licença <a className="underline" href="https://creativecommons.org/licenses/by-sa/3.0/deed.pt" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>, com fundo recortado.</p>
        <ul className="mt-2">{produtos.filter((p) => CREDITOS[p.id] && p.imagem_url === `img/${p.id}.webp`).map((p) => <li key={p.id}><a className="inline-block py-1 underline" href={`https://world.openfoodfacts.org/product/${CREDITOS[p.id]}`} target="_blank" rel="noreferrer">{p.nome}</a></li>)}</ul>
        <p className="mt-2">Brownie: <a className="underline" href="https://commons.wikimedia.org/wiki/File:Chocolatebrownie.JPG" target="_blank" rel="noreferrer">usuário Ɱ, Wikimedia Commons</a>, CC BY-SA 3.0, com fundo recortado.</p></details>
    </>
  )
}
