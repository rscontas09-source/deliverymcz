import { useEffect, useRef, useState } from 'react'
import { ATALHOS, responder } from '../lib/assistente.js'
import { listarPedidos } from '../lib/backend.js'
import { useLoja } from '../lib/loja.jsx'
import { brl } from '../lib/util.js'
import { Foto } from './Arte.jsx'
import { Quantidade } from './Produto.jsx'
import { Icone, Janela } from './ui.jsx'

const OI = { texto: 'Oi! Sou o assistente automático do Pastelão. Posso ajudar com produtos, frete, pagamento e seu pedido.' }

function Item({ p }) {
  const { sacola, mudarQtd } = useLoja()
  const qtd = sacola[p.id] ?? 0
  return (
    <li className="flex items-center gap-2.5 py-2"><span className="h-12 w-12 shrink-0 rounded-xl bg-white p-1"><Foto produto={p} className="h-full w-full" /></span>
      <span className="min-w-0 flex-1 leading-tight"><span className="line-clamp-2 text-sm">{p.nome}</span><b className="text-sm">{brl(p.preco)}</b></span>
      {qtd ? <Quantidade produto={p} qtd={qtd} /> : <button aria-label={`Adicionar ${p.nome} pelo chat`} onClick={() => mudarQtd(p.id, 1)} className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-marca"><Icone n="mais" className="h-5 w-5" /></button>}
    </li>
  )
}

export default function Chat({ aoFechar }) {
  const { produtos, bairros, bairro, cupom, pagamentoOnline, conta, ir } = useLoja()
  const [msgs, setMsgs] = useState([OI]), [texto, setTexto] = useState(''), [ocupado, setOcupado] = useState(false)
  const fim = useRef(null)
  useEffect(() => { if (msgs.length > 1) fim.current?.scrollIntoView({ block: 'end' }) }, [msgs])

  async function mandar(t) {
    const q = t.trim()
    if (!q || ocupado) return
    setTexto(''); setOcupado(true); setMsgs((m) => [...m, { eu: true, texto: q }])
    let r
    try { r = await responder(q, { produtos, bairros, bairro, cupom, pagamentoOnline, buscarPedidos: async () => (conta ? listarPedidos({ usuario: conta.id }) : []) }) }
    catch (e) { console.error(e); r = { texto: 'Não consegui consultar agora. Tente de novo em instantes.' } }
    setMsgs((m) => [...m, r]); setOcupado(false)
  }

  return (
    <Janela titulo="Ajuda do Pastelão" aoFechar={aoFechar} rodape={
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); mandar(texto) }}>
        <input aria-label="Sua mensagem" maxLength={200} enterKeyHint="send" placeholder="Escreva sua dúvida" className="campo min-w-0 flex-1 !rounded-full" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button aria-label="Enviar" disabled={!texto.trim()} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-marca disabled:opacity-50"><Icone n="direita" /></button></form>}>
      <div role="log" aria-live="polite" className="flex h-[46dvh] flex-col gap-2.5 overflow-y-auto">
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-[15px] leading-snug ${m.eu ? 'self-end bg-marca' : 'self-start bg-fundo'}`}>{m.texto}
            {m.produtos && <ul className="mt-1 divide-y divide-linha">{m.produtos.map((p) => <Item key={p.id} p={p} />)}</ul>}
            {m.ir && <button onClick={() => { aoFechar(); ir(m.ir) }} className="mt-2 block h-11 w-full rounded-full bg-tinta px-4 font-semibold text-white">{m.botao}</button>}
            {m.link && <a href={m.link} target="_blank" rel="noreferrer" className="mt-2 grid h-11 place-items-center rounded-full bg-tinta px-4 font-semibold text-white">Abrir WhatsApp</a>}
          </div>))}
        <span ref={fim} />
      </div>
      <div className="rolagem -mx-5 mt-3 gap-2 px-5">{ATALHOS.map((a) => <button key={a} onClick={() => mandar(a)} className="h-11 shrink-0 rounded-full border border-linha bg-white px-4 text-sm font-medium">{a}</button>)}</div>
    </Janela>
  )
}
