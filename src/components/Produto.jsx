import { AVISO_INDISPONIVEL } from '../config.js'
import { useLoja } from '../lib/loja.jsx'
import { brl, desconto, temPromo } from '../lib/util.js'
import { Foto } from './Arte.jsx'
import { Icone } from './ui.jsx'

const Selo = ({ children }) => <span className="whitespace-nowrap rounded-full bg-oferta px-1.5 py-0.5 text-[12px] font-bold text-white">{children}</span>

export function Quantidade({ produto, qtd, className = '' }) {
  const { mudarQtd } = useLoja()
  return (
    <div className={`flex items-center justify-between rounded-2xl border border-linha bg-white ${className}`}>
      <button aria-label={qtd === 1 ? `Remover ${produto.nome}` : `Diminuir ${produto.nome}`} onClick={() => mudarQtd(produto.id, qtd - 1)} className="grid h-11 w-10 place-items-center">
        <Icone n={qtd === 1 ? 'lixo' : 'menos'} className="h-5 w-5" /></button>
      <span className="min-w-6 text-center font-semibold" aria-live="polite">{qtd}</span>
      <button aria-label={`Aumentar ${produto.nome}`} onClick={() => mudarQtd(produto.id, qtd + 1)} className="grid h-11 w-10 place-items-center"><Icone n="mais" className="h-5 w-5" /></button>
    </div>
  )
}

export function Preco({ p }) {
  const d = desconto(p), pack = p.unidades > 1
  if (temPromo(p)) return (
    <div>
      <div className="font-bold leading-tight text-oferta"><span className="text-[17px]">{brl(p.promo_preco)}</span><span className="text-[12px]">/un. {p.promo_qtd} un</span></div>
      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[12.5px] font-medium text-tinta-3">1un. {brl(p.preco)} {d > 0 && <Selo>-{d}%</Selo>}</div>
    </div>
  )
  return (
    <div>
      <div className={`font-bold leading-tight ${pack ? 'text-oferta' : ''}`}><span className="text-[17px]">{brl(p.preco)}</span>{pack && <span className="text-[13px]">/pack</span>}</div>
      {d > 0 && <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[12.5px] text-tinta-3"><s>{brl(p.preco_de)}</s> <Selo>-{d}%</Selo></div>}
      {pack && <div className="text-[13px] font-semibold text-oferta">1un. {brl(p.preco / p.unidades)}</div>}
      {pack && p.volume_ml && <div className="text-[13px] text-tinta-3">{brl(p.preco / ((p.volume_ml * p.unidades) / 1000))} / litro</div>}
    </div>
  )
}

export function CardProduto({ produto: p, className = '' }) {
  const { sacola, mudarQtd } = useLoja()
  const qtd = p.disponivel ? sacola[p.id] ?? 0 : 0
  return (
    <article className={`flex flex-col ${className}`}>
      <div className="relative aspect-square rounded-[22px] bg-fundo p-3">
        <Foto produto={p} className={`h-full w-full ${p.disponivel ? '' : 'opacity-35 grayscale'}`} />
        {p.disponivel && temPromo(p) && <span className="absolute left-1.5 top-1.5 whitespace-nowrap rounded-full bg-oferta px-2 py-0.5 text-[12px] font-bold text-white">Leve + por -</span>}
        {p.disponivel && p.retornavel && <span className="absolute bottom-2 left-2 grid h-7 w-7 place-items-center rounded-full bg-oferta text-white" title="Embalagem retornável">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Retornável"><path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5" /></svg></span>}
        {!p.disponivel ? null : qtd > 0
          ? <Quantidade produto={p} qtd={qtd} className="absolute inset-x-1.5 bottom-1.5" />
          : <button aria-label={`Adicionar ${p.nome}`} onClick={() => mudarQtd(p.id, 1)} className="absolute bottom-1.5 right-1.5 grid h-11 w-11 place-items-center rounded-2xl bg-marca transition active:scale-90"><Icone n="mais" className="h-5 w-5" /></button>}
      </div>
      <div className={`mt-2 ${p.disponivel ? '' : 'opacity-60'}`}><Preco p={p} /></div>
      <h3 className="mt-1.5 line-clamp-3 text-[14.5px] leading-snug text-tinta-2">{p.nome}</h3>
      {p.unidades > 1 && <p className="mt-1 text-[12.5px] font-semibold text-tinta-2">Pack com {p.unidades} unidades</p>}
      {!p.disponivel && <p className="mt-1 text-[12.5px] font-semibold leading-snug text-laranja">{AVISO_INDISPONIVEL}</p>}
    </article>
  )
}

export const Trilho = ({ produtos }) => (
  <div className="rolagem gap-3 px-4 pb-1">
    {produtos.map((p) => <CardProduto key={p.id} produto={p} className="w-[132px] shrink-0" />)}
  </div>
)
