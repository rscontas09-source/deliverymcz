import { useState } from 'react'
import { AVISO_INDISPONIVEL, AVISO_PAGAMENTO, ENTREGAS, PAGAMENTOS } from '../config.js'
import { criarPedido } from '../lib/backend.js'
import { useLoja } from '../lib/loja.jsx'
import { brl, cent, memoria, taxaEntrega, urlImagem } from '../lib/util.js'
import { Arte, Foto } from '../components/Arte.jsx'
import { CardProduto, Quantidade, Trilho } from '../components/Produto.jsx'
import { Icone, Janela, Vazio } from '../components/ui.jsx'
import { Radio } from './Categoria.jsx'

let upsellVisto = false // uma vez por visita

const Titulo = ({ children }) => <h2 className="mb-3 text-lg font-bold">{children}</h2>
function Opcao({ on, aoTocar, icone, titulo, sub, direita, turbo, parado }) {
  return (
    <button role="radio" aria-checked={on} disabled={parado} onClick={aoTocar} className={`flex min-h-[70px] w-full items-center gap-3.5 rounded-3xl border px-4 py-2.5 text-left ${parado ? 'bg-fundo' : 'bg-white'} ${on ? 'border-tinta ring-1 ring-tinta' : turbo ? 'border-marca-escuro' : 'border-[#CDD0CD]'}`}>
      <Icone n={icone} className={`h-7 w-7 ${turbo ? 'text-marca' : ''}`} cheio={turbo} />
      <span className="flex-1 leading-snug"><span className="text-tinta-2">{titulo}</span>{sub && <b className="block font-semibold">{sub}</b>}</span>
      {direita}{!parado && <Radio on={on} />}
    </button>
  )
}

export default function Sacola() {
  const L = useLoja()
  const { itens, produtos, sacola, mudarQtd, subtotal, qtdTotal, conta, cupom, bairro, endereco, setModal, ir, avisar, pagamentoOnline } = L
  const extras = produtos.filter((p) => p.upsell && p.disponivel)
  const [upsell, setUpsell] = useState(() => !upsellVisto && qtdTotal > 0 && extras.length > 0)
  const [entrega, setEntrega] = useState('rapida')
  const [escolha, setPag] = useState('mp_pix')
  const pag = !pagamentoOnline && escolha?.startsWith('mp_') ? null : escolha
  const [parcelas, setParcelas] = useState(1)
  const [semTroco, setSemTroco] = useState(false)
  const [troco, setTroco] = useState('')
  const [contato, setContato] = useState(() => memoria.ler('contato', { nome: '', telefone: '' }))
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  if (!itens.length) return <Vazio titulo="Sua sacola está vazia" texto="Bora escolher algo gelado?"><button className="btn" onClick={() => ir({ t: 'home' })}>Ver cardápio</button></Vazio>

  const sacooler = produtos.find((p) => p.id === 'sacooler' && p.disponivel)
  const taxa = taxaEntrega(entrega, bairro)
  const desc = conta && cupom ? taxa : 0
  const total = (cent(subtotal) + cent(taxa) - cent(desc)) / 100
  const valorTroco = Number(troco.replace(/\./g, '').replace(',', '.')) || 0
  const fecharUpsell = () => { upsellVisto = true; setUpsell(false) }

  async function finalizar() {
    setErro('')
    if (!conta) return setModal('conta')
    if (itens.some((i) => !i.produto.disponivel)) return setErro('Remova os itens indisponíveis para continuar')
    if (!bairro || !endereco?.rua || !endereco?.numero) { avisar('Complete o endereço de entrega'); return setModal('endereco') }
    if (contato.nome.trim().length < 2) return setErro('Informe seu nome')
    const tel = contato.telefone.replace(/\D/g, '')
    if (tel.length < 10 || tel.length > 13) return setErro('Informe um WhatsApp com DDD')
    if (!pag) return setErro('Escolha a forma de pagamento')
    if (pag === 'entrega_dinheiro' && !semTroco && cent(valorTroco) < cent(total)) return setErro('Informe com quanto vai pagar ou marque que não precisa de troco')
    setOcupado(true)
    try {
      memoria.gravar('contato', contato)
      const { bairro_id, ...e } = endereco
      const p = await criarPedido({
        itens: itens.map((i) => ({ produto_id: i.produto.id, quantidade: i.qtd })), entrega,
        bairro_id, endereco: { ...e, bairro: bairro.nome },
        nome: contato.nome.trim(), telefone: tel, pagamento: pag, parcelas: pag === 'mp_cartao' ? parcelas : 1,
        troco_para: pag === 'entrega_dinheiro' && !semTroco ? valorTroco : null,
      }, conta)
      L.setSacola({}); L.verCupom(); upsellVisto = false
      ir({ t: 'pedido', id: p.id })
    } catch (x) { setErro(x.message); L.recarregar() } finally { setOcupado(false) }
  }

  return (
    <>
      <h1 className="sr-only">Sacola</h1>
      {!conta && <button onClick={() => setModal('conta')} className="h-14 w-full border-b border-linha text-tinta-3"><b className="text-laranja">Entre</b> para finalizar a compra</button>}
      <section className="px-4 pt-4">
        <p className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-[#D4EDF2] bg-[#E9F8FB] font-semibold text-[#0F6B80]"><Icone n="neve" className="h-5 w-5" />Suas bebidas já vão geladinhas!</p>
        <ul className="divide-y divide-linha">{itens.map(({ produto: p, qtd, unit, total }) => (
          <li key={p.id} className="flex gap-3.5 py-4">
            <div className="h-20 w-20 shrink-0 rounded-[20px] bg-fundo p-2"><Foto produto={p} className={`h-full w-full ${p.disponivel ? '' : 'opacity-35 grayscale'}`} /></div>
            <div className="min-w-0 flex-1">
              <div className="flex gap-2"><h3 className="flex-1 text-[15.5px] leading-snug">{p.nome}</h3><button aria-label={`Excluir ${p.nome}`} onClick={() => mudarQtd(p.id, 0)} className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center text-tinta-3"><Icone n="lixo" className="h-5 w-5" /></button></div>
              {p.disponivel ? <div className="mt-1 flex items-center justify-between gap-2"><span className="text-[17px] font-bold">{brl(total)}{qtd > 1 && <small className="block text-[12.5px] font-normal text-tinta-3">{qtd} × {brl(unit)}</small>}</span><Quantidade produto={p} qtd={qtd} className="w-32" /></div>
                : <p className="text-sm font-semibold text-laranja">{AVISO_INDISPONIVEL}</p>}
            </div>
          </li>))}</ul>
        <button onClick={() => ir({ t: 'home' })} className="h-12 w-full font-semibold text-tinta-3">Adicionar mais itens</button>
      </section>

      {sacooler && !sacola.sacooler && <><div className="faixa" /><div className="px-4 py-4"><div className="relative flex min-h-[130px] items-center rounded-3xl bg-[#0077B0] pl-[124px] pr-4 text-white">
        {urlImagem(sacooler.imagem_url) ? <img src={sacooler.imagem_url} alt="" className="absolute left-2 top-1/2 h-[112px] w-[112px] -translate-y-1/2 object-contain" /> : <Arte arte={sacooler.arte} className="absolute -bottom-3 left-2 h-[132px]" />}
        <div className="flex-1 py-4"><h2 className="text-lg font-bold leading-tight">{sacooler.nome}</h2><p className="text-[15px] leading-tight">Sua bebida gelada por mais tempo!</p><p className="mt-1.5 text-lg font-bold">{brl(sacooler.preco)} <small className="font-normal">/un</small></p></div>
        <button aria-label="Adicionar Sacooler com gelo" onClick={() => mudarQtd('sacooler', 1)} className="grid h-11 w-11 shrink-0 place-items-center self-end rounded-2xl bg-marca text-tinta mb-4"><Icone n="mais" className="h-5 w-5" /></button></div></div></>}
      {extras.length > 0 && <><div className="faixa" /><section className="py-4"><h2 className="mb-3 px-4 text-[21px] font-semibold text-tinta-2">Que tal pedir também?</h2><Trilho produtos={extras} /></section></>}

      <div className="faixa" />
      <section className="px-4 py-5"><Titulo>Opções de entrega</Titulo>
        <div role="radiogroup" aria-label="Opções de entrega" className="space-y-3">{Object.entries(ENTREGAS).map(([k, o]) => {
          const v = taxaEntrega(k, bairro)
          return <Opcao key={k} on={entrega === k} turbo={k === 'turbo'} aoTocar={() => { setEntrega(k); setErro('') }} icone={{ turbo: 'raio', rapida: 'moto' }[k]} titulo={o.nome} sub={o.prazo}
            direita={<b className="font-semibold">{brl(v)}</b>} />
        })}</div>
      </section>
      <div className="faixa" /><section className="px-4 py-5"><Titulo>Endereço de entrega</Titulo>
        <button onClick={() => setModal('endereco')} className="flex w-full items-center gap-4 text-left"><Icone n="pino" className="h-7 w-7" />
          <span className="flex-1 leading-snug text-tinta-2">{bairro && endereco?.rua ? <><b>{endereco.favorito || 'Sua localização'}</b><br />{endereco.rua}, {endereco.numero}{endereco.complemento && ` - ${endereco.complemento}`}<br />{bairro.nome}, Maceió - AL</> : <span className="font-semibold text-laranja">{bairro ? `${bairro.nome}: falta a rua e o número` : 'Informe onde vamos entregar'}</span>}</span>
          <span className="font-semibold text-laranja">{endereco?.rua ? 'Trocar' : 'Preencher'}</span></button></section>

      <div className="faixa" />
      <section className="px-4 py-5"><Titulo>Seus dados</Titulo>
        <label className="block"><span className="rotulo">Nome</span><input className="campo" autoComplete="name" value={contato.nome} onChange={(e) => { setContato({ ...contato, nome: e.target.value }); setErro('') }} /></label>
        <label className="mt-3 block"><span className="rotulo">WhatsApp</span><input className="campo" type="tel" autoComplete="tel" placeholder="(82) 90000-0000" value={contato.telefone} onChange={(e) => { setContato({ ...contato, telefone: e.target.value }); setErro('') }} /></label>
      </section>
      <div className="faixa" />
      <section className="px-4 py-5"><Titulo>Cupons</Titulo>
        {!cupom ? <p className="text-tinta-3">Nenhum cupom disponível.</p> : <div className="flex items-center gap-3 rounded-3xl border border-dashed border-oferta bg-[#EFF8F3] p-4"><Icone n="cupom" className="h-7 w-7 text-oferta" />
          <span className="flex-1 leading-snug"><b>Entrega grátis na 1ª compra</b><span className="block text-sm text-tinta-2">{!conta ? 'Entre com seu e-mail para ativar' : 'Cupom ativado'}</span></span>
          {conta ? <Icone n="certo" className="h-6 w-6 text-oferta" /> : <button onClick={() => setModal('conta')} className="h-11 rounded-full bg-marca px-5 font-semibold">Ativar</button>}</div>}
      </section>

      <div className="faixa" />
      <section className="px-4 py-5"><Titulo>Forma de pagamento</Titulo>
        <div role="radiogroup" aria-label="Forma de pagamento">
          <p className="mb-2 text-sm font-semibold text-tinta-3">Pagar agora com Mercado Pago</p>
          <div className="space-y-3">
            <Opcao on={pag === 'mp_pix'} aoTocar={() => { setPag('mp_pix'); setErro('') }} icone="pix" titulo="Pix" parado={!pagamentoOnline} sub={pagamentoOnline ? 'Aprovação na hora' : AVISO_PAGAMENTO} />
            <Opcao on={pag === 'mp_cartao'} aoTocar={() => { setPag('mp_cartao'); setErro('') }} icone="cartao" titulo="Cartão de crédito" parado={!pagamentoOnline} sub={pagamentoOnline ? 'De 1x até 12x' : AVISO_PAGAMENTO} />
            {pag === 'mp_cartao' && <div className="rounded-2xl bg-fundo p-4"><label><span className="rotulo">Parcelas</span><select className="campo" value={parcelas} onChange={(e) => setParcelas(+e.target.value)}>{[...Array(12)].map((_, i) => <option key={i} value={i + 1}>{i + 1}x{i === 0 ? ` de ${brl(total)}` : ''}</option>)}</select></label>
              <p className="mt-2 text-sm text-tinta-2">Você digita o cartão na página segura do Mercado Pago, que mostra o valor de cada parcela e os juros, se houver.</p></div>}
          </div>
          <p className="mb-2 mt-5 text-sm font-semibold text-tinta-3">Pagar na entrega</p>
          <div className="space-y-3">
            <Opcao on={pag === 'entrega_dinheiro'} aoTocar={() => { setPag('entrega_dinheiro'); setErro('') }} icone="dinheiro" titulo="Dinheiro" />
            {pag === 'entrega_dinheiro' && <div className="rounded-2xl bg-fundo p-4"><label><span className="rotulo">Troco para quanto?</span><input className="campo disabled:opacity-50" inputMode="decimal" placeholder="Ex.: 100,00" disabled={semTroco} value={troco} onChange={(e) => { setTroco(e.target.value.replace(/[^\d.,]/g, '')); setErro('') }} /></label>
              {!semTroco && cent(valorTroco) > cent(total) && <p className="mt-2 text-sm font-semibold text-oferta">Seu troco: {brl(valorTroco - total)}</p>}
              <label className="mt-2 flex h-11 items-center gap-2.5"><input type="checkbox" className="h-6 w-6 accent-tinta" checked={semTroco} onChange={(e) => { setSemTroco(e.target.checked); setErro('') }} />Não preciso de troco</label></div>}
            <Opcao on={pag === 'entrega_maquininha'} aoTocar={() => { setPag('entrega_maquininha'); setErro('') }} icone="maquina" titulo="Maquininha" sub="Débito ou crédito" />
          </div>
        </div>
      </section>

      <div className="faixa" />
      <section className="px-4 pb-32 pt-5"><Titulo>Resumo de valores</Titulo>
        <dl className="space-y-2 text-tinta-2">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{brl(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>{ENTREGAS[entrega].nome}</dt><dd>{taxa ? brl(taxa) : 'Grátis'}</dd></div>
          {desc > 0 && <div className="flex justify-between font-semibold text-oferta"><dt>Cupom entrega grátis</dt><dd>- {brl(desc)}</dd></div>}
          <div className="flex justify-between pt-1 text-lg font-bold text-tinta"><dt>Total</dt><dd>{brl(total)}</dd></div>
        </dl>
      </section>
      <div className="fixo border-t border-linha bg-white"><div className="px-4 py-3">
        {erro && <p role="alert" className="mb-2 text-center text-sm font-semibold text-[#B42318]">{erro}</p>}
        <button className="btn !justify-between" disabled={ocupado || !qtdTotal} onClick={finalizar}><span>{ocupado ? 'Enviando…' : conta ? 'Fazer pedido' : 'Entrar e continuar'}</span><span>{brl(total)}</span></button></div></div>

      {upsell && <Janela titulo="Vai mais alguma coisinha?" aoFechar={fecharUpsell} rodape={<button className="btn-borda" onClick={fecharUpsell}>{extras.some((p) => sacola[p.id]) ? 'Continuar' : 'Agora não'}</button>}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 min-[380px]:grid-cols-3">{extras.map((p) => <CardProduto key={p.id} produto={p} />)}</div></Janela>}
    </>
  )
}
