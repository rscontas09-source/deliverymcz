import { useEffect, useState } from 'react'
import { CATEGORIAS } from '../data/catalogo.js'
import { ENTREGAS, STATUS } from '../config.js'
import { listarPedidos, sair } from '../lib/backend.js'
import { useLoja } from '../lib/loja.jsx'
import { aguardaPagamento, brl, taxaEntrega } from '../lib/util.js'
import { Arte } from './Arte.jsx'
import { FormContato, FormLogin } from './Entrada.jsx'
import { Icone, Janela } from './ui.jsx'

export function CardCategoria({ c, className = 'h-[122px]' }) {
  const { ir } = useLoja()
  return (
    <button onClick={() => ir({ t: 'categoria', id: c.id })} className={`relative overflow-hidden rounded-[22px] bg-fundo text-left transition active:scale-[.98] ${className}`}>
      <span className="absolute left-4 top-3.5 z-10 text-[15px] font-semibold text-tinta">{c.nome}</span>
      <span className="absolute -bottom-3 right-2 flex">{c.artes.map((a, i) => <Arte key={i} arte={a} className={`h-[92px] w-[92px] ${i ? '-ml-11' : ''}`} />)}</span>
    </button>
  )
}

export function ModalCategorias() {
  const { setModal } = useLoja()
  return (
    <Janela titulo="Categorias" aoFechar={() => setModal(null)}>
      <div className="grid grid-cols-2 gap-3">{CATEGORIAS.map((c) => <CardCategoria key={c.id} c={c} />)}</div>
    </Janela>
  )
}

const FAVORITOS = [['Casa', 'casa'], ['Trabalho', 'mala'], ['Outro', 'pino']]
export function ModalEndereco() {
  const { setModal, bairros, endereco, setEndereco } = useLoja()
  const [f, setF] = useState({ bairro_id: '', rua: '', numero: '', complemento: '', referencia: '', favorito: '', ...endereco })
  const [erro, setErro] = useState('')
  const [semNumero, setSemNumero] = useState(f.numero === 'S/N')
  const muda = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErro('') }
  const bairro = bairros.find((b) => b.id === f.bairro_id)
  function salvar() {
    if (!bairro) return setErro('Escolha o bairro')
    // só o bairro já basta para navegar; a rua é exigida na hora de fechar o pedido
    if (f.rua.trim() && !semNumero && !f.numero.trim()) return setErro('Informe o número ou marque "Sem número"')
    setEndereco({ ...f, rua: f.rua.trim(), numero: semNumero ? 'S/N' : f.numero.trim() }); setModal(null)
  }
  return (
    <Janela titulo="Endereço pra entrega" aoFechar={() => setModal(null)} rodape={<>
      {erro && <p role="alert" className="mb-2 text-center text-sm font-semibold text-[#B42318]">{erro}</p>}
      <button className="btn !rounded-2xl" onClick={salvar}>Salvar endereço</button></>}>
      <fieldset><legend className="rotulo">Bairro <span className="font-normal text-tinta-3">(Parte Baixa de Maceió)</span></legend>
        <div className="flex flex-wrap gap-2">{bairros.map((b) => (
          <button key={b.id} type="button" disabled={!b.ativo} aria-pressed={b.id === f.bairro_id} onClick={() => { setF({ ...f, bairro_id: b.id }); setErro('') }}
            className={`h-11 rounded-full border px-4 text-[15px] disabled:text-tinta-3 disabled:line-through ${b.id === f.bairro_id ? 'border-tinta bg-marca font-semibold' : 'border-[#A5A8A5]'}`}>{b.nome}</button>))}</div>
      </fieldset>
      {bairro && <p className="mt-3 flex items-center gap-2 rounded-2xl bg-marca-claro px-3 py-2.5 text-sm"><Icone n="moto" className="h-5 w-5" />
        <span>{ENTREGAS.rapida.nome} {brl(taxaEntrega('rapida', bairro))} · {ENTREGAS.turbo.nome} {brl(taxaEntrega('turbo', bairro))}</span></p>}
      <label className="mt-4 block"><span className="rotulo">Rua ou avenida</span><input className="campo" value={f.rua} onChange={muda('rua')} autoComplete="address-line1" placeholder="Ex.: Av. Doutor Antônio Gouveia" /></label>
      <div className="mt-4 flex items-end gap-4">
        <label className="flex-1"><span className="rotulo">Número</span><input className="campo disabled:bg-fundo" value={semNumero ? '' : f.numero} disabled={semNumero} onChange={muda('numero')} inputMode="numeric" /></label>
        <label className="flex h-12 flex-1 items-center gap-2.5"><input type="checkbox" className="h-6 w-6 accent-tinta" checked={semNumero} onChange={(e) => { setSemNumero(e.target.checked); setErro('') }} />Sem número</label>
      </div>
      <label className="mt-4 block"><span className="rotulo">Complemento <span className="float-right font-normal text-tinta-3">Opcional</span></span><input className="campo" value={f.complemento} onChange={muda('complemento')} placeholder="Ex.: andar, bloco, apto, etc" /></label>
      <label className="mt-4 block"><span className="rotulo">Ponto de referência <span className="float-right font-normal text-tinta-3">Opcional</span></span><input className="campo" value={f.referencia} onChange={muda('referencia')} placeholder="Ex.: portão verde, ao lado da padaria" /></label>
      <p className="rotulo mt-4">Escolha como quer favoritar <span className="float-right font-normal text-tinta-3">Opcional</span></p>
      <div className="grid grid-cols-3 gap-2">{FAVORITOS.map(([n, i]) => (
        <button key={n} type="button" aria-pressed={f.favorito === n} onClick={() => setF({ ...f, favorito: f.favorito === n ? '' : n })} className={`flex h-11 items-center justify-center gap-1.5 rounded-full border text-[15px] ${f.favorito === n ? 'border-tinta bg-marca font-semibold' : 'border-[#A5A8A5]'}`}><Icone n={i} className="h-5 w-5" />{n}</button>))}</div>
    </Janela>
  )
}

export function ModalConta() {
  const { conta, setConta, setModal, ir, cupom, avisar } = useLoja()
  const [lista, setLista] = useState(null)
  useEffect(() => { if (conta) listarPedidos({ usuario: conta.id }).then(setLista).catch(() => setLista([])); else setLista([]) }, [conta])
  const equipe = !!conta?.email
  return (
    <Janela titulo="Minha conta" aoFechar={() => setModal(null)}>
      {equipe ? <p className="break-all text-tinta-2">{conta.email}</p> : <>
        {cupom && <p className="mb-4 flex items-center gap-2 rounded-2xl bg-marca-claro p-3 font-medium"><Icone n="cupom" />Entrega grátis na 1ª compra</p>}
        <FormContato botao="SALVAR" aoSalvar={() => { setModal(null); avisar('Dados salvos') }} /></>}
      <h3 className="mb-2 mt-5 text-lg font-bold">Meus pedidos</h3>
      {lista === null ? <p className="text-tinta-3">Carregando…</p> : !lista.length ? <p className="text-tinta-3">Você ainda não fez nenhum pedido.</p> :
        <ul className="space-y-2">{lista.map((p) => (
          <li key={p.id}><button onClick={() => ir({ t: 'pedido', id: p.id })} className="flex w-full items-center justify-between rounded-2xl border border-linha p-3.5 text-left">
            <span><b>Pedido #{p.numero}</b><span className="block text-sm text-tinta-3">{new Date(p.criado_em).toLocaleDateString('pt-BR')} · {aguardaPagamento(p) ? 'Aguardando pagamento' : STATUS[p.status].nome}</span></span>
            <span className="flex items-center gap-1 font-semibold">{brl(p.total)}<Icone n="direita" className="h-5 w-5" /></span></button></li>))}</ul>}
      {equipe ? <button className="btn-borda mt-6" onClick={async () => { await sair(); setConta(null); setModal(null) }}>Sair da conta</button> : <>
        <p className="mt-3 text-sm text-tinta-3">Seus pedidos ficam guardados só neste aparelho.</p>
        <button className="mt-3 h-11 w-full text-sm font-semibold underline" onClick={() => setModal('equipe')}>Sou da equipe da loja</button></>}
    </Janela>
  )
}

export function ModalEquipe() {
  const { setModal } = useLoja()
  return (
    <Janela titulo="Acesso da equipe" aoFechar={() => setModal(null)}>
      <p className="mb-4 text-tinta-2">Só para administrador e sócio. Entre com o e-mail liberado.</p>
      <FormLogin aoEntrar={() => setModal(null)} />
    </Janela>
  )
}
