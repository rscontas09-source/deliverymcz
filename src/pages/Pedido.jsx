import { useCallback, useEffect, useState } from 'react'
import { ENTREGAS, LOJA, PAGAMENTOS, STATUS } from '../config.js'
import { atualizarPedido, buscarPedido, consultarPagamento, demo, escutar, pagar } from '../lib/backend.js'
import { useLoja } from '../lib/loja.jsx'
import { aguardaPagamento, brl, hora } from '../lib/util.js'
import { Icone, Vazio } from '../components/ui.jsx'

function Pagamento({ pedido, atualizar }) {
  const { avisar } = useLoja()
  const [d, setD] = useState(null)
  const [erro, setErro] = useState('')
  const pix = pedido.pagamento === 'mp_pix'
  const iniciar = useCallback(async () => {
    setErro(''); setD(null)
    try { const r = await pagar(pedido.id); r.status === 'aprovado' ? atualizar() : setD(r) } catch (e) { setErro(e.message) }
  }, [pedido.id]) // eslint-disable-line
  useEffect(() => { if (!demo) iniciar() }, [iniciar])
  useEffect(() => {
    if (demo) return
    const f = () => consultarPagamento(pedido.id).then((r) => r.status !== pedido.pagamento_status && atualizar()).catch(() => {})
    f()
    const t = setInterval(() => document.visibilityState === 'visible' && f(), 6000)
    return () => clearInterval(t)
  }, [pedido.id, pedido.pagamento_status]) // eslint-disable-line

  if (demo) return (
    <div className="cartao text-center"><h2 className="text-lg font-bold">{pix ? 'Pix' : 'Cartão'} · {brl(pedido.total)}</h2>
      <p className="my-3 text-tinta-2">O {pix ? 'QR Code' : 'checkout'} do Mercado Pago aparece aqui quando o Supabase e a Edge Function estiverem configurados.</p>
      <button className="btn" onClick={async () => { await atualizarPedido(pedido.id, { pagamento_status: 'aprovado' }); atualizar() }}>Simular pagamento aprovado</button></div>
  )
  return (
    <div className="cartao text-center">
      <h2 className="text-lg font-bold">{pix ? 'Pague com Pix' : 'Pague com cartão'}: {brl(pedido.total)}</h2>
      {pedido.pagamento_status === 'recusado' && <p className="mt-2 font-semibold text-[#B42318]">O último pagamento foi recusado. Tente de novo.</p>}
      {erro ? <><p role="alert" className="my-3 text-[#B42318]">{erro}</p><button className="btn" onClick={iniciar}>Tentar de novo</button></>
        : !d ? <p className="my-6 text-tinta-3">Preparando pagamento…</p>
        : pix ? <>
          {d.qr_base64 && <img src={`data:image/png;base64,${d.qr_base64}`} alt="QR Code Pix" className="mx-auto my-3 h-52 w-52" />}
          <button className="btn" onClick={() => navigator.clipboard.writeText(d.qr_code).then(() => avisar('Código Pix copiado'), () => avisar('Não deu para copiar. Selecione o código abaixo.'))}>Copiar código Pix</button>
          <p className="mt-3 select-all break-all rounded-2xl bg-fundo p-3 text-left text-xs text-tinta-2">{d.qr_code}</p>
          <p className="mt-3 text-sm text-tinta-2">Pague até {hora(d.expira_em)}. A confirmação aparece aqui sozinha.</p></>
        : <><p className="my-3 text-tinta-2">Você vai para a página segura do Mercado Pago e volta para acompanhar o pedido.</p><a className="btn" href={d.checkout_url}>Ir para o pagamento</a></>}
    </div>
  )
}

export default function Pedido({ id }) {
  const { ir, conta, setModal } = useLoja()
  const [p, setP] = useState(undefined)
  const atualizar = useCallback(() => buscarPedido(id).then(setP).catch(() => setP((x) => x ?? null)), [id])
  useEffect(() => {
    atualizar()
    const fim = escutar('pedidos', atualizar)
    const v = () => document.visibilityState === 'visible' && atualizar()
    document.addEventListener('visibilitychange', v)
    return () => { fim(); document.removeEventListener('visibilitychange', v) }
  }, [atualizar, conta])
  if (p === undefined) return <p className="p-10 text-center text-tinta-3">Carregando…</p>
  if (!p) return <Vazio titulo="Pedido não encontrado" texto={conta ? '' : 'Entre na sua conta para ver o pedido.'}><button className="btn" onClick={() => (conta ? ir({ t: 'home' }) : setModal('conta'))}>{conta ? 'Ver cardápio' : 'Entrar'}</button></Vazio>

  const espera = aguardaPagamento(p)
  const passos = [['novo', 'Pedido recebido'], ['em_preparo', 'Em preparo'], ['saiu_entrega', 'Saiu para entrega'], ['entregue', 'Entregue']]
  const atual = passos.findIndex(([k]) => k === p.status)
  return (
    <div className="space-y-4 px-4 pt-3">
      <div className="rounded-3xl bg-marca p-5"><p className="font-medium">Pedido #{p.numero}</p>
        <h1 className="text-[26px] font-bold leading-tight">{p.status === 'cancelado' ? 'Pedido cancelado' : espera ? 'Falta só o pagamento' : p.status === 'novo' ? 'Pedido recebido!' : passos[atual][1]}</h1>
        {!espera && !['cancelado', 'entregue'].includes(p.status) && <p className="mt-1">{ENTREGAS[p.entrega]?.nome} · {ENTREGAS[p.entrega]?.prazo}</p>}</div>
      {p.pagamento_status === 'estornado' && <p className="cartao font-semibold">O pagamento deste pedido foi estornado.</p>}
      {espera && <Pagamento pedido={p} atualizar={atualizar} />}
      {!espera && p.status !== 'cancelado' && <ol className="cartao space-y-4">{passos.map(([k, n], i) => (
        <li key={k} aria-current={i === atual ? 'step' : undefined} className={`flex items-center gap-3 ${i > atual ? 'text-tinta-3' : 'font-semibold'}`}><span className={`grid h-8 w-8 place-items-center rounded-full ${i <= atual ? 'bg-marca' : 'bg-fundo'}`}>{i <= atual ? <Icone n="certo" className="h-5 w-5" /> : i + 1}</span>{n}</li>))}</ol>}
      <div className="cartao"><h2 className="mb-2 text-lg font-bold">Itens</h2>
        <ul className="space-y-1.5 text-tinta-2">{p.pedido_itens.map((i) => <li key={i.produto_id} className="flex justify-between gap-3"><span>{i.quantidade}× {i.nome}</span><span className="whitespace-nowrap">{brl(i.total)}</span></li>)}</ul>
        <dl className="mt-3 space-y-1 border-t border-linha pt-3"><div className="flex justify-between"><dt>Entrega</dt><dd>{p.taxa_entrega - p.desconto_entrega > 0 ? brl(p.taxa_entrega - p.desconto_entrega) : 'Grátis'}</dd></div><div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{brl(p.total)}</dd></div></dl>
        <p className="mt-2 text-sm text-tinta-2">{PAGAMENTOS[p.pagamento].nome}{p.troco_para && `, troco para ${brl(p.troco_para)}`}</p></div>
      {LOJA.whatsapp && <a className="btn-borda" target="_blank" rel="noreferrer" href={`https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(`Oi! Sobre o pedido #${p.numero}`)}`}>Falar com a loja no WhatsApp</a>}
      <button className="btn-borda" onClick={() => ir({ t: 'home' })}>Voltar ao cardápio</button>
    </div>
  )
}
