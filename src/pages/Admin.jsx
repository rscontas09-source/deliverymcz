import { useCallback, useEffect, useRef, useState } from 'react'
import { ENTREGAS, PAGAMENTOS, STATUS } from '../config.js'
import { CATEGORIAS, SECOES } from '../data/catalogo.js'
import * as api from '../lib/backend.js'
import { useLoja } from '../lib/loja.jsx'
import { aguardaPagamento, brl, hora, sem, urlImagem } from '../lib/util.js'
import { Foto } from '../components/Arte.jsx'
import { Chave, Icone, Janela, Vazio } from '../components/ui.jsx'

const num = (t) => { const n = Number(String(t).trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return t === '' || !Number.isFinite(n) ? null : n }
const txt = (v) => (v == null ? '' : String(v).replace('.', ','))

function ModalSupabase({ aoFechar }) {
  const [url, setUrl] = useState(api.config.url), [key, setKey] = useState(api.config.key), [erro, setErro] = useState('')
  const grava = (u, k) => { try { api.salvarConfig(u.trim(), k.trim()); location.reload() } catch (e) { setErro(e.message) } }
  return (
    <Janela titulo="Configuração Supabase" aoFechar={aoFechar}>
      {api.configDoEnv ? <p className="rounded-2xl bg-marca-claro p-3">As chaves vieram do <b>.env</b> do build e valem para todos os clientes. Para trocar, mude as variáveis e publique de novo.</p> : <>
        <p className="mb-4 rounded-2xl bg-marca-claro p-3 text-sm">Salvo <b>só neste aparelho</b>, bom para testar. Para os clientes usarem, configure as variáveis no GitHub (passo a passo no README).</p>
        <label className="block"><span className="rotulo">Project URL</span><input className="campo" inputMode="url" autoCapitalize="off" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxxx.supabase.co" /></label>
        <label className="mt-3 block"><span className="rotulo">Anon Key</span><input className="campo" autoCapitalize="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="eyJ… ou sb_publishable_…" /></label>
        {erro && <p role="alert" className="mt-3 font-semibold text-[#B42318]">{erro}</p>}
        <button className="btn mt-5" onClick={() => grava(url, key)}>Salvar e conectar</button>
        {api.config.url && <button className="btn-borda mt-3" onClick={() => grava('', '')}>Desconectar</button>}</>}
    </Janela>
  )
}

function bipe() {
  try {
    const c = new AudioContext(), g = c.createGain(); g.connect(c.destination); g.gain.value = 0.2
    ;[0, 0.22].forEach((t) => { const o = c.createOscillator(); o.frequency.value = 880; o.connect(g); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.14) })
    setTimeout(() => c.close(), 800)
  } catch { /* navegador bloqueou o som */ }
}

const FILAS = [['novo', 'Novos'], ['em_preparo', 'Em preparo'], ['saiu_entrega', 'Na rua'], ['entregue', 'Entregues'], ['espera', 'Falta pagar'], ['cancelado', 'Cancelados']]
function Pedidos() {
  const { avisar } = useLoja()
  const [lista, setLista] = useState(null)
  const [fila, setFila] = useState('novo')
  const [ocupado, setOcupado] = useState(null)
  const [confirma, setConfirma] = useState(null)
  const vistos = useRef(null)
  const carregar = useCallback(async () => {
    try {
      const l = await api.listarPedidos()
      const novos = new Set(l.filter((p) => p.status === 'novo' && !aguardaPagamento(p)).map((p) => p.id))
      if (vistos.current && [...novos].some((id) => !vistos.current.has(id))) { bipe(); avisar('Chegou pedido novo!') }
      vistos.current = novos; setLista(l)
    } catch (e) { avisar(e.message); setLista((x) => x ?? []) }
  }, [avisar])
  useEffect(() => {
    carregar()
    const fim = api.escutar('pedidos', carregar)
    const t = setInterval(carregar, 30000) // reserva, caso o tempo real caia
    return () => { fim(); clearInterval(t) }
  }, [carregar])
  if (!lista) return <p className="p-8 text-center text-tinta-3">Carregando…</p>
  const filaDe = (p) => (aguardaPagamento(p) ? 'espera' : p.status)
  const visiveis = lista.filter((p) => filaDe(p) === fila)
  if (['novo', 'em_preparo'].includes(fila)) visiveis.reverse() // mais antigo primeiro
  const muda = async (p, m) => { setOcupado(p.id); try { await api.atualizarPedido(p.id, m); await carregar() } catch (e) { avisar(e.message) } finally { setOcupado(null); setConfirma(null) } }
  return (
    <>
      <div className="rolagem gap-2 px-4 pb-3">{FILAS.map(([k, n]) => { const q = lista.filter((p) => filaDe(p) === k).length
        return <button key={k} aria-pressed={fila === k} onClick={() => setFila(k)} className={`h-11 shrink-0 rounded-full border px-4 text-[15px] ${fila === k ? 'border-tinta bg-tinta font-semibold text-white' : 'border-[#CDD0CD]'}`}>{n} ({q})</button> })}</div>
      {!visiveis.length ? <Vazio titulo="Nenhum pedido aqui" texto="Pedidos novos aparecem sozinhos, com som." /> :
        <ul className="space-y-3 px-4">{visiveis.map((p) => { const e = p.endereco, s = STATUS[p.status]; return (
          <li key={p.id} className="cartao">
            <div className="flex items-start justify-between gap-2"><div><h3 className="text-lg font-bold leading-tight">#{p.numero} · {p.nome}</h3><p className="text-sm text-tinta-3">{hora(p.criado_em)} · <a className="underline" href={`tel:${p.telefone}`}>{p.telefone}</a></p></div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${p.entrega === 'turbo' ? 'bg-marca' : 'bg-fundo'}`}>{ENTREGAS[p.entrega]?.nome}</span></div>
            <ul className="my-3 space-y-0.5">{p.pedido_itens.map((i) => <li key={i.produto_id}><b>{i.quantidade}×</b> {i.nome}</li>)}</ul>
            {e && <p className="flex gap-2 text-[15px] text-tinta-2"><Icone n="pino" className="h-5 w-5" /><span>{e.rua}, {e.numero}{e.complemento && ` - ${e.complemento}`}, {e.bairro}{e.referencia && <><br />Ref.: {e.referencia}</>}</span></p>}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-linha pt-3"><span className="text-[15px]">{PAGAMENTOS[p.pagamento].nome}{p.pagamento === 'mp_cartao' && ` ${p.parcelas}x`}<b className={`block text-sm ${p.pagamento_status === 'aprovado' ? 'text-oferta' : 'text-laranja'}`}>{p.pagamento_status === 'aprovado' ? 'Pago' : p.pagamento_status === 'estornado' ? 'Estornado' : p.pagamento_status === 'recusado' ? 'Recusado' : PAGAMENTOS[p.pagamento].online ? 'Aguardando pagamento' : p.troco_para ? `Levar ${brl(p.troco_para - p.total)} de troco` : 'Cobrar na entrega'}</b></span><b className="text-xl">{brl(p.total)}</b></div>
            {s.proximo && <div className="mt-3 flex gap-2">
              <button disabled={ocupado === p.id} onClick={() => setConfirma(p)} className="h-12 rounded-full border border-[#A5A8A5] px-4 font-semibold">Cancelar</button>
              {aguardaPagamento(p) ? <button disabled={ocupado === p.id} className="btn !min-h-12 !px-3" onClick={() => muda(p, { pagamento_status: 'aprovado' })}>Marcar como pago</button>
                : <button disabled={ocupado === p.id} className="btn !min-h-12 !px-3" onClick={() => muda(p, { status: s.proximo })}>{s.acao}</button>}</div>}
          </li>)})}</ul>}
      {confirma && <Janela centro titulo={`Cancelar o pedido #${confirma.numero}?`} aoFechar={() => setConfirma(null)}>
        {confirma.pagamento.startsWith('mp_') && confirma.pagamento_status === 'aprovado' && <p className="mb-4">Este pedido já foi pago. O estorno precisa ser feito por você no painel do Mercado Pago.</p>}
        <button className="btn" onClick={() => muda(confirma, { status: 'cancelado' })}>Sim, cancelar pedido</button><button className="btn-borda mt-3" onClick={() => setConfirma(null)}>Voltar</button></Janela>}
    </>
  )
}

function EditarProduto({ p, aoFechar }) {
  const { recarregar, avisar } = useLoja()
  const novo = !p.id
  const [f, setF] = useState({ nome: p.nome ?? '', marca: p.marca ?? '', categoria: p.categorias?.[0] ?? 'cerveja', preco: txt(p.preco), preco_de: txt(p.preco_de), promo_qtd: txt(p.promo_qtd), promo_preco: txt(p.promo_preco), unidades: txt(p.unidades ?? 1), volume_ml: txt(p.volume_ml), imagem_url: p.imagem_url ?? '', upsell: !!p.upsell, secao: '' })
  const [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false)
  const c = (k, rot, x = {}) => <label className="block"><span className="rotulo">{rot}</span><input className="campo" value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setErro('') }} {...x} /></label>
  const din = { inputMode: 'decimal', placeholder: '0,00' }
  async function salvar() {
    const d = { nome: f.nome.trim(), marca: f.marca.trim() || null, preco: num(f.preco), preco_de: num(f.preco_de), promo_qtd: num(f.promo_qtd), promo_preco: num(f.promo_preco), unidades: num(f.unidades) || 1, volume_ml: num(f.volume_ml), imagem_url: f.imagem_url.trim() || null, upsell: f.upsell }
    if (!d.nome) return setErro('Informe o nome')
    if (!(d.preco > 0)) return setErro('Informe o preço')
    if (d.preco_de && d.preco_de <= d.preco) return setErro('O preço "de" precisa ser maior que o preço')
    if (!d.promo_qtd !== !d.promo_preco) return setErro('Preencha quantidade e preço do "Leve + por -", ou deixe os dois vazios')
    if (d.promo_qtd && (d.promo_qtd < 2 || d.promo_preco >= d.preco)) return setErro('No "Leve + por -", use 2 ou mais unidades e um preço menor')
    if (d.imagem_url && !urlImagem(d.imagem_url)) return setErro('A URL da imagem deve começar com https://')
    setOcupado(true)
    try {
      if (novo) await api.criarProduto({ ...d, id: `${sem(d.nome).replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${Date.now().toString(36)}`, categorias: [f.categoria], secoes: f.secao ? [f.secao] : [], arte: CATEGORIAS.find((x) => x.id === f.categoria).artes[0], disponivel: true, retornavel: false, ordem: 999 })
      else await api.alterar('produtos', p.id, d)
      await recarregar(); avisar('Produto salvo'); aoFechar()
    } catch (e) { setErro(e.message) } finally { setOcupado(false) }
  }
  async function foto(e) {
    const a = e.target.files[0]; if (!a) return
    setOcupado(true); setErro('')
    try { const imagem_url = await api.enviarImagem(p.id ?? 'novo', a); setF((x) => ({ ...x, imagem_url })) } catch (x) { setErro(x.message) } finally { setOcupado(false) }
  }
  return (
    <Janela titulo={novo ? 'Novo produto' : 'Editar produto'} aoFechar={aoFechar} rodape={<>{erro && <p role="alert" className="mb-2 text-center text-sm font-semibold text-[#B42318]">{erro}</p>}<button className="btn" disabled={ocupado} onClick={salvar}>{ocupado ? 'Aguarde…' : 'Salvar'}</button></>}>
      <div className="space-y-4">
        <div className="mx-auto h-32 w-32 rounded-3xl bg-fundo p-3"><Foto key={f.imagem_url} produto={{ arte: p.arte ?? CATEGORIAS.find((x) => x.id === f.categoria).artes[0], imagem_url: f.imagem_url }} className="h-full w-full" /></div>
        {c('imagem_url', 'URL da imagem', { inputMode: 'url', placeholder: 'https://…', autoCapitalize: 'off' })}
        <label className="btn-borda !min-h-12 cursor-pointer focus-within:ring-2">Enviar foto do aparelho<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={foto} /></label>
        {c('nome', 'Nome')}{c('marca', 'Marca')}
        {novo && <><label className="block"><span className="rotulo">Categoria</span><select className="campo" value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{CATEGORIAS.filter((x) => x.id !== 'ofertas').map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>
          <label className="block"><span className="rotulo">Seção da home</span><select className="campo" value={f.secao} onChange={(e) => setF({ ...f, secao: e.target.value })}><option value="">Nenhuma</option>{SECOES.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label></>}
        <div className="grid grid-cols-2 gap-3">{c('preco', 'Preço (R$)', din)}{c('preco_de', 'Preço "de" (R$)', din)}{c('promo_qtd', 'Leve + (un.)', { inputMode: 'numeric' })}{c('promo_preco', 'por - (R$/un.)', din)}{c('unidades', 'Unid. no pack', { inputMode: 'numeric' })}{c('volume_ml', 'ml por unidade', { inputMode: 'numeric' })}</div>
        <label className="flex h-11 items-center gap-2.5"><input type="checkbox" className="h-6 w-6 accent-tinta" checked={f.upsell} onChange={(e) => setF({ ...f, upsell: e.target.checked })} />Mostrar em "Vai mais alguma coisinha?"</label>
      </div>
    </Janela>
  )
}

function Estoque() {
  const { todos: produtos, setCat, avisar } = useLoja()
  const [q, setQ] = useState(''), [edita, setEdita] = useState(null), [ocupado, setOcupado] = useState(null)
  const alterna = async (p, disponivel) => {
    setOcupado(p.id)
    try { await api.alterar('produtos', p.id, { disponivel }); setCat((c) => ({ ...c, produtos: c.produtos.map((x) => (x.id === p.id ? { ...x, disponivel } : x)) })) } catch (e) { avisar(e.message) } finally { setOcupado(null) }
  }
  const linha = (p) => (
    <li key={p.id} className="flex items-center gap-3 py-2.5"><button onClick={() => setEdita(p)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="h-14 w-14 shrink-0 rounded-2xl bg-fundo p-1.5"><Foto produto={p} className="h-full w-full" /></span>
      <span className="min-w-0 leading-snug"><span className="line-clamp-2 text-[15px]">{p.nome}</span><b className="text-sm">{brl(p.preco)}</b> <span className="text-sm text-laranja underline">Editar</span></span></button>
      <span className="flex flex-col items-center">{!urlImagem(p.imagem_url) && <span className="mb-1 rounded-full bg-[#FDECEA] px-2 text-[12px] font-semibold text-[#B42318]">Sem foto: oculto</span>}<Chave ligado={p.disponivel} ocupado={ocupado === p.id} rotulo={`${p.nome} disponível`} aoMudar={(v) => alterna(p, v)} /><span className={`mt-0.5 text-[12px] font-semibold ${p.disponivel ? 'text-oferta' : 'text-laranja'}`}>{p.disponivel ? 'À venda' : 'Pausado'}</span></span></li>)
  const aguas = produtos.filter((p) => p.id.startsWith('agua-'))
  const resto = produtos.filter((p) => !p.id.startsWith('agua-') && sem(`${p.nome} ${p.marca}`).includes(sem(q)))
  return (
    <div className="space-y-4 px-4">
      <section className="rounded-3xl border-2 border-marca bg-white px-4 py-3"><h2 className="text-lg font-bold">Águas</h2><p className="text-sm text-tinta-3">Ligou aqui, libera para os clientes na hora.</p><ul className="divide-y divide-linha">{aguas.map(linha)}</ul></section>
      <div className="flex gap-2"><input type="search" aria-label="Buscar no estoque" className="campo min-w-0 flex-1 !rounded-full" placeholder="Buscar produto" value={q} onChange={(e) => setQ(e.target.value)} /><button className="h-12 shrink-0 rounded-full bg-marca px-5 font-semibold" onClick={() => setEdita({})}>+ Novo</button></div>
      <ul className="divide-y divide-linha">{resto.map(linha)}</ul>
      {edita && <EditarProduto p={edita} aoFechar={() => setEdita(null)} />}
    </div>
  )
}
function Bairro({ b }) {
  const { recarregar, avisar } = useLoja()
  const [v, setV] = useState(txt(Number(b.adicional).toFixed(2)))
  const grava = async (m) => { try { await api.alterar('bairros_taxas', b.id, m); await recarregar(); avisar(`${b.nome} atualizado`) } catch (e) { avisar(e.message) } }
  return (
    <li className="flex items-center gap-3 py-2.5"><span className="flex-1">{b.nome}</span><span className="text-tinta-3">+ R$</span>
      <input aria-label={`Adicional de frete em ${b.nome}`} inputMode="decimal" className="campo !w-24 text-right" value={v} onChange={(e) => setV(e.target.value)} onBlur={() => { const n = num(v); if (n === null || n < 0) return setV(txt(Number(b.adicional).toFixed(2))); if (n !== Number(b.adicional)) grava({ adicional: n }) }} />
      <Chave ligado={b.ativo} rotulo={`Entregar em ${b.nome}`} aoMudar={(ativo) => grava({ ativo })} /></li>)
}

function Ajustes({ abrirSupabase }) {
  const { bairros, banners, pagamentoOnline, recarregar, avisar } = useLoja()
  const [socios, setSocios] = useState([]), [email, setEmail] = useState('')
  const ler = () => api.listarSocios().then(setSocios).catch((e) => avisar(e.message))
  useEffect(() => { ler() }, []) // eslint-disable-line
  const socio = async (m, on) => { try { await api.definirSocio(m.trim().toLowerCase(), on); setEmail(''); ler(); avisar(on ? 'Sócio liberado' : 'Acesso removido') } catch (e) { avisar(e.message) } }
  const online = async (ativo) => { try { await api.alterar('ajustes', 'pagamento_online', { ativo }); await recarregar(); avisar(ativo ? 'Pix e cartão liberados' : 'Pix e cartão pausados') } catch (e) { avisar(e.message) } }
  const banner = async (b, m) => { try { await api.alterar('banners', b.id, m); await recarregar(); avisar('Banner atualizado') } catch (e) { avisar(e.message) } }
  return (
    <div className="space-y-4 px-4">
      <section className="cartao"><h2 className="text-lg font-bold">Supabase</h2><p className="mb-3 text-tinta-2">{api.demo ? 'Desconectado: rodando em modo demonstração.' : 'Conectado.'}</p><button className="btn" onClick={abrirSupabase}>Configuração Supabase</button></section>
      <section className="cartao flex items-center gap-3"><div className="flex-1"><h2 className="text-lg font-bold">Pix e cartão no app</h2><p className="text-sm text-tinta-2">Ligue só depois de configurar o Mercado Pago. Desligado, o cliente vê “Indisponível no momento”.</p></div><Chave ligado={pagamentoOnline} rotulo="Pix e cartão no app" aoMudar={online} /></section>
      <section className="cartao"><h2 className="text-lg font-bold">Frete por bairro</h2><p className="text-sm text-tinta-2">Valor somado à Rápida ({brl(ENTREGAS.rapida.preco)}) e à Turbo ({brl(ENTREGAS.turbo.preco)}). Desligue para pausar a entrega no bairro.</p><ul className="divide-y divide-linha">{bairros.map((b) => <Bairro key={b.id} b={b} />)}</ul></section>
      <section className="cartao"><h2 className="text-lg font-bold">Banners</h2><ul className="divide-y divide-linha">{banners.map((b) => <li key={b.id} className="py-3"><div className="mb-2 flex items-center gap-3">{urlImagem(b.imagem_url) && <img src={b.imagem_url} alt="" loading="lazy" className="h-14 w-14 rounded-xl object-cover" />}<b className="flex-1 leading-tight">{b.titulo}</b><Chave ligado={b.ativo} rotulo={`Banner ${b.titulo}`} aoMudar={(ativo) => banner(b, { ativo })} /></div>
        <input aria-label={`URL da imagem do banner ${b.titulo}`} className="campo" placeholder="URL da imagem (https://…)" defaultValue={b.imagem_url ?? ''} onBlur={(e) => { const u = e.target.value.trim() || null; if (u === (b.imagem_url ?? null)) return; u && !urlImagem(u) ? avisar('A URL deve começar com https://') : banner(b, { imagem_url: u }) }} /></li>)}</ul></section>
      <section className="cartao"><h2 className="text-lg font-bold">Sócios</h2><p className="mb-3 text-sm text-tinta-2">Veem só os números de venda. A pessoa precisa ter entrado no app uma vez.</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (email.includes('@')) socio(email, true) }}><input type="email" aria-label="E-mail do sócio" className="campo min-w-0 flex-1" placeholder="E-mail do sócio" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="h-12 rounded-full bg-marca px-5 font-semibold">Liberar</button></form>
        <ul>{socios.map((s) => <li key={s} className="flex min-h-12 items-center justify-between gap-2"><span className="break-all">{s}</span><button className="h-11 font-semibold text-laranja" onClick={() => socio(s, false)}>Remover</button></li>)}</ul></section>
    </div>
  )
}

export default function Admin() {
  const { papel, conta, setModal } = useLoja()
  const [aba, setAba] = useState('pedidos'), [cfg, setCfg] = useState(false)
  const modal = cfg && <ModalSupabase aoFechar={() => setCfg(false)} />
  if (papel !== 'admin') return <><Vazio icone="cadeado" titulo="Área do administrador" texto={conta?.email ? 'Esta conta não tem acesso ao painel.' : 'Entre com o e-mail do administrador.'}>
    <button className="btn" onClick={() => setModal('equipe')}>Entrar com e-mail</button>
    {/* sem isto, uma chave errada salva no aparelho trancaria o admin para fora */}
    {!api.configDoEnv && <button className="btn-borda" onClick={() => setCfg(true)}>Configuração Supabase</button>}</Vazio>{modal}</>
  return (
    <><div className="px-4 pb-3 pt-2"><h1 className="mb-3 text-2xl font-bold">Painel Admin</h1>
      <div className="grid grid-cols-3 border-b border-linha">{[['pedidos', 'Pedidos'], ['estoque', 'Estoque'], ['ajustes', 'Ajustes']].map(([k, n]) => <button key={k} aria-pressed={aba === k} onClick={() => setAba(k)} className={`h-12 border-b-[3px] font-semibold ${aba === k ? 'border-marca' : 'border-transparent text-tinta-3'}`}>{n}</button>)}</div></div>
      {aba === 'pedidos' ? <Pedidos /> : aba === 'estoque' ? <Estoque /> : <Ajustes abrirSupabase={() => setCfg(true)} />}{modal}</>
  )
}
