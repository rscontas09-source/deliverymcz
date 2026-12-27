import { useEffect, useState } from 'react'
import { confirmarCodigo, demo, entrar } from '../lib/backend.js'
import { useLoja } from '../lib/loja.jsx'
import { memoria } from '../lib/util.js'
import { Arte, Foto, Logo } from './Arte.jsx'
import { Icone, Janela } from './ui.jsx'

const FILEIRAS = [
  ['spaten-355', 'beats-senses-269', 'brutal-fruit-275', 'guarana-zero-2l', 'heineken-330', 'redbull-250'],
  ['gelo-3kg', 'combo-red-monster', 'sacooler', 'bis-100', 'pepsi-black-2l', 'brahma-350-pack12', 'doritos-120'],
  ['chivas-12-750', 'absolut-1l', 'reservado-cab-750', 'amendoim-japones', 'kibon-flocos', 'corona-330'],
]

export function Ticket() {
  return (
    <div className="relative -rotate-3 bg-white px-9 pb-4 pt-5 text-center font-black italic leading-[.9] [mask:radial-gradient(circle_11px_at_0_50%,#0000_98%,#000)_left/51%_100%_no-repeat,radial-gradient(circle_11px_at_100%_50%,#0000_98%,#000)_right/51%_100%_no-repeat]">
      <span className="absolute left-7 top-0 bg-tinta px-2 py-0.5 text-[12px] leading-tight text-white">CUPOM</span>
      <span className="block text-[25px]">ENTREGA</span><span className="block text-[34px]">GRÁTIS</span>
      <span className="absolute bottom-0 right-5 bg-tinta px-2 py-0.5 text-[10px] leading-tight text-white">NA 1ª COMPRA</span>
    </div>
  )
}

// Etapa única de login: e-mail -> (com Supabase) código ou link recebido por e-mail
export function FormLogin({ aoEntrar }) {
  const { setConta } = useLoja()
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const valido = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())

  async function enviar(e) {
    e.preventDefault()
    if (!valido && !enviado) return setErro(email ? 'Confira o e-mail digitado' : 'E-mail não pode ficar vazio')
    setErro(''); setOcupado(true)
    const m = email.trim().toLowerCase()
    try {
      if (enviado) { await confirmarCodigo(m, codigo.trim()); aoEntrar?.() }
      else {
        const conta = await entrar(m)
        if (conta) { setConta(conta); aoEntrar?.() } else setEnviado(true)
      }
    } catch (x) {
      setErro(/rate|seconds/i.test(x.message) ? 'Muitas tentativas. Aguarde um minuto e tente de novo.'
        : enviado ? 'Código inválido ou vencido' : 'Não deu para enviar o e-mail. Tente de novo.')
      console.error(x)
    } finally { setOcupado(false) }
  }

  return (
    <form onSubmit={enviar} noValidate>
      {!enviado ? <>
        <label className="sr-only" htmlFor="email">E-mail</label>
        <input id="email" type="email" inputMode="email" autoComplete="email" placeholder="E-mail" value={email} aria-invalid={!!erro}
          onChange={(e) => { setEmail(e.target.value); setErro('') }} className={`campo h-14 ${erro ? '!border-[#B42318]' : ''}`} />
      </> : <>
        <p className="mb-3 text-center">Enviamos um e-mail para <b className="break-all">{email}</b>. Toque no link ou digite o código.</p>
        <label className="sr-only" htmlFor="codigo">Código</label>
        <input id="codigo" inputMode="numeric" autoComplete="one-time-code" placeholder="Código" value={codigo}
          onChange={(e) => { setCodigo(e.target.value.replace(/\D/g, '')); setErro('') }} className="campo h-14 text-center tracking-[.3em]" />
      </>}
      {erro && <p role="alert" className="mt-2 rounded-xl bg-white px-3 py-1.5 text-sm font-semibold text-[#B42318]">{erro}</p>}
      <button className="btn mt-3 !bg-tinta !text-white disabled:!bg-[#E5E5E5] disabled:!text-[#6F6F6C]" disabled={ocupado || (enviado ? codigo.length < 6 : !email)}>
        {ocupado ? 'Aguarde…' : enviado ? 'CONFIRMAR CÓDIGO' : 'CONTINUAR COM E-MAIL'}
      </button>
      {enviado && <button type="button" onClick={() => { setEnviado(false); setCodigo(''); setErro('') }} className="mt-1 h-11 w-full text-sm font-semibold underline">Usar outro e-mail</button>}
      {demo && <p className="mt-2 text-center text-[13px] text-tinta-2">Modo demonstração: entra sem confirmar o e-mail.</p>}
    </form>
  )
}

export default function Entrada({ aoConcluir }) {
  const { produtos, conta } = useLoja()
  const [idade, setIdade] = useState(() => memoria.ler('maior18')) // null | true | false
  const [pular, setPular] = useState(false)
  useEffect(() => { if (conta && idade) aoConcluir() }, [conta, idade]) // eslint-disable-line

  if (idade === false) return (
    <main className="app flex flex-col items-center justify-center bg-marca px-8 text-center">
      <Logo /><h1 className="mt-8 text-2xl font-bold">Só para maiores de 18 anos</h1>
      <p className="mt-2">A venda de bebida alcoólica para menores é proibida por lei.</p>
      <button onClick={() => setIdade(null)} className="mt-6 h-11 font-semibold underline">Respondi errado</button>
    </main>
  )
  return (
    <main className="app flex flex-col overflow-hidden !bg-marca" style={{ paddingTop: 'max(20px, env(safe-area-inset-top))', paddingBottom: 'calc(24px + var(--selo, 0px))' }}>
      <div className="relative flex justify-center px-4 py-3"><Ticket />
        <button aria-label="Pular cadastro" onClick={() => setPular(true)} className="absolute right-4 top-6 grid h-11 w-11 place-items-center rounded-full border-2 border-tinta"><Icone n="fechar" className="h-5 w-5" /></button></div>
      <div className="relative mt-3 space-y-3.5" aria-hidden="true">
        {FILEIRAS.map((ids, i) => {
          const l = ids.map((id) => produtos.find((p) => p.id === id)).filter(Boolean)
          return <div key={i} className="flex w-max animate-desliza" style={{ animationDuration: `${44 + i * 8}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}>
            {[...l, ...l].map((p, j) => <div key={j} className="mr-3.5 h-[104px] w-[104px] rounded-[22px] bg-white p-3"><Foto produto={p} className="h-full w-full" /></div>)}</div>
        })}
        <div className="pointer-events-none absolute inset-x-0 -top-1 !mt-0 h-16 bg-gradient-to-b from-marca to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 -bottom-1 h-20 bg-gradient-to-t from-marca to-transparent" />
      </div>
      <div className="mt-auto px-4 pt-5 text-center">
        <Logo className="h-36" /><h1 className="mb-3 mt-3 text-lg font-bold">Entre ou crie sua conta!</h1>
        <FormLogin />
      </div>
      {idade === null && (
        <Janela titulo="Você tem 18 anos ou mais?" semX>
          <p className="pt-4 text-center text-lg text-tinta-3">Antes de continuar...</p>
          <h2 className="mb-5 mt-3 text-center text-xl font-bold">Você tem 18 anos ou mais?</h2>
          <button className="btn" onClick={() => { memoria.gravar('maior18', true); setIdade(true) }}>SIM</button>
          <button className="btn-borda mt-3" onClick={() => setIdade(false)}>NÃO</button>
        </Janela>
      )}
      {pular && (
        <Janela titulo="Tem certeza que quer pular?" centro semX aoFechar={() => setPular(false)}>
          <div className="mx-auto mb-3 mt-6 grid h-24 w-24 place-items-center rounded-full bg-marca-claro"><Arte arte={['oferta', '#FFC500', '#1D1D1B', '%']} className="h-16" /></div>
          <h2 className="text-center text-lg font-bold">Tem certeza que quer pular?</h2>
          <p className="mb-5 mt-3 text-center text-[17px]">Você só terá acesso ao cupom de entrega grátis se tiver uma conta.</p>
          <button className="btn" onClick={() => setPular(false)}>ENTRAR OU CADASTRAR</button>
          <button className="mt-2 h-12 w-full font-bold text-laranja" onClick={aoConcluir}>Continuar sem cadastro</button>
        </Janela>
      )}
    </main>
  )
}
