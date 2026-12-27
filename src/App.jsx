import { lazy, Suspense, useState } from 'react'
import { demo } from './lib/backend.js'
import { useLoja } from './lib/loja.jsx'
import { brl, memoria } from './lib/util.js'
import Entrada from './components/Entrada.jsx'
import { ModalCategorias, ModalConta, ModalEquipe, ModalEndereco } from './components/Modais.jsx'
import { Icone, Vazio } from './components/ui.jsx'
import Home from './pages/Home.jsx'
import Categoria from './pages/Categoria.jsx'
import Sacola from './pages/Sacola.jsx'
import Pedido from './pages/Pedido.jsx'
const Chat = lazy(() => import('./components/Chat.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
const Socio = lazy(() => import('./pages/Socio.jsx'))

const ABAS = [['home', 'Cardápio'], ['sacola', 'Sacola'], ['admin', 'Admin'], ['socio', 'Sócio']]

function Topo() {
  const { tela, ir, setModal, endereco, bairro, qtdTotal } = useLoja()
  const ativa = ['categoria', 'busca'].includes(tela.t) ? 'home' : tela.t === 'pedido' ? 'sacola' : tela.t
  const texto = !bairro ? 'Escolha seu bairro' : endereco.rua ? `${endereco.rua}, ${endereco.numero}` : bairro.nome
  return (
    <header className="sticky top-0 z-40 bg-white pb-2" style={{ paddingTop: 'max(10px, env(safe-area-inset-top))' }}>
      <div className="flex items-center gap-2 px-4">
        <button aria-label="Minha conta" onClick={() => setModal('conta')} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-marca"><Icone n="pessoa" /></button>
        <button onClick={() => setModal('endereco')} className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 font-semibold">
          <span className="truncate">{texto}</span><Icone n="baixo" className="h-5 w-5 text-laranja" /></button>
        <button aria-label="Buscar" onClick={() => ir({ t: 'busca' })} className="grid h-11 w-11 shrink-0 place-items-center text-tinta-2"><Icone n="busca" /></button>
      </div>
      <nav aria-label="Principal" className="mx-4 mt-2 grid grid-cols-4 rounded-full bg-fundo p-1">
        {ABAS.map(([id, nome]) => (
          <button key={id} aria-current={ativa === id ? 'page' : undefined} onClick={() => ativa === id && tela.t === id ? scrollTo({ top: 0, behavior: 'smooth' }) : ir({ t: id })}
            className={`relative h-10 rounded-full text-[14px] font-semibold transition ${ativa === id ? 'bg-marca text-tinta shadow-sm' : 'text-tinta-2'}`}>
            {nome}{id === 'sacola' && qtdTotal > 0 && <span className="ml-1 inline-grid h-5 min-w-5 place-items-center rounded-full bg-tinta px-1 text-[11px] text-white">{qtdTotal}</span>}
          </button>))}
      </nav>
    </header>
  )
}

export default function App() {
  const { tela, ir, modal, setModal, estado, recarregar, aviso, qtdTotal, subtotal, contaPronta } = useLoja()
  const [entrou, setEntrou] = useState(() => !!memoria.ler('maior18') && (memoria.ler('entrou') || tela.t === 'pedido'))
  if (!contaPronta) return <div className="app !bg-marca" />
  if (!entrou) return <Entrada aoConcluir={() => { memoria.gravar('entrou', true); setEntrou(true) }} />

  const loja = ['home', 'categoria', 'busca'].includes(tela.t)
  const Pagina = { home: Home, categoria: Categoria, busca: Categoria, sacola: Sacola, pedido: Pedido, admin: Admin, socio: Socio }[tela.t] ?? Home
  return (
    <div className="app">
      <Topo />
      {demo && <p className="bg-tinta px-4 py-1.5 text-center text-[13px] text-white">Modo demonstração: pedidos ficam só neste aparelho</p>}
      <main className={loja && qtdTotal ? 'pb-24' : 'pb-8'}>
        {estado === 'erro' && tela.t !== 'admin'
          ? <Vazio icone="neve" titulo="Não deu para carregar o cardápio" texto="Confira sua internet e tente de novo."><button className="btn" onClick={recarregar}>Tentar de novo</button></Vazio>
          : <Suspense fallback={<p className="p-8 text-center text-tinta-3">Carregando…</p>}><Pagina key={tela.t + (tela.id ?? '')} {...tela} /></Suspense>}
      </main>
      {loja && qtdTotal > 0 && (
        <button onClick={() => ir({ t: 'sacola' })} className="fixo bg-marca shadow-[0_-4px_16px_rgba(0,0,0,.1)]">
          <span className="flex h-[60px] items-center justify-between px-6 font-bold"><span>VER SACOLA ({qtdTotal})</span><span>{brl(subtotal)}</span></span>
        </button>
      )}
      {loja && <button onClick={() => setModal('chat')} aria-label="Ajuda" className={`fixed left-4 z-30 flex h-12 items-center gap-1.5 rounded-full bg-tinta px-4 font-semibold text-white shadow-xl min-[480px]:left-[calc(50%-224px)] ${qtdTotal ? 'acima-sacola' : 'acima-selo'}`}><Icone n="chat" className="h-5 w-5" />Ajuda</button>}
      {modal === 'chat' && <Suspense fallback={null}><Chat aoFechar={() => setModal(null)} /></Suspense>}
      {modal === 'endereco' && <ModalEndereco />}
      {modal === 'categorias' && <ModalCategorias />}
      {modal === 'conta' && <ModalConta />}
      {modal === 'equipe' && <ModalEquipe />}
      {aviso && <div key={aviso.k} role="status" className="pointer-events-none fixed bottom-24 left-1/2 z-[60] w-max max-w-[90vw] -translate-x-1/2 animate-surge rounded-2xl bg-tinta px-5 py-3 text-center text-[15px] font-medium text-white shadow-xl">{aviso.texto}</div>}
    </div>
  )
}
