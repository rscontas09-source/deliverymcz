import { useState } from 'react'
import { confirmarAcesso, demo, entrar } from '../lib/backend.js'
import { useLoja } from '../lib/loja.jsx'
import { limpaTelefone, memoria } from '../lib/util.js'
import { Foto, Logo } from './Arte.jsx'
import { Icone, Janela } from './ui.jsx'


export function Ticket() {
  return (
    <div className="relative -rotate-3 bg-white px-9 pb-4 pt-5 text-center font-black italic leading-[.9] [mask:radial-gradient(circle_11px_at_0_50%,#0000_98%,#000)_left/51%_100%_no-repeat,radial-gradient(circle_11px_at_100%_50%,#0000_98%,#000)_right/51%_100%_no-repeat]">
      <span className="absolute left-7 top-0 bg-tinta px-2 py-0.5 text-[12px] leading-tight text-white">CUPOM</span>
      <span className="block text-[25px]">ENTREGA</span><span className="block text-[34px]">GRÁTIS</span>
      <span className="absolute bottom-0 right-5 bg-tinta px-2 py-0.5 text-[10px] leading-tight text-white">NA 1ª COMPRA</span>
    </div>
  )
}

// Cliente: nome e telefone, sem senha nem código
export function FormContato({ aoSalvar, botao = 'CONTINUAR' }) {
  const { contato, setContato } = useLoja()
  const [nome, setNome] = useState(contato.nome), [tel, setTel] = useState(contato.telefone), [erro, setErro] = useState('')
  const salvar = (e) => {
    e.preventDefault()
    if (nome.trim().length < 2) return setErro('Informe seu nome')
    if (!limpaTelefone(tel)) return setErro('Informe o telefone com DDD')
    setContato({ nome: nome.trim(), telefone: tel.trim() }); aoSalvar?.()
  }
  return (
    <form onSubmit={salvar} noValidate className="space-y-2.5">
      <input aria-label="Seu nome" autoComplete="name" placeholder="Seu nome" className="campo h-14" value={nome} onChange={(e) => { setNome(e.target.value); setErro('') }} />
      <input aria-label="Telefone com DDD" type="tel" autoComplete="tel" placeholder="Telefone com DDD" className="campo h-14" value={tel} onChange={(e) => { setTel(e.target.value); setErro('') }} />
      {erro && <p role="alert" className="rounded-xl bg-white px-3 py-1.5 text-sm font-semibold text-[#B42318]">{erro}</p>}
      <button className="btn-borda">{botao}</button>
    </form>
  )
}

// Login da equipe (admin e sócio): e-mail -> (com Supabase) código ou link recebido por e-mail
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
      if (enviado) { await confirmarAcesso(m, codigo); aoEntrar?.() }
      else {
        const conta = await entrar(m)
        if (conta) { setConta(conta); aoEntrar?.() } else setEnviado(true)
      }
    } catch (x) {
      setErro(/rate|seconds/i.test(x.message) ? 'Muitas tentativas. Aguarde um minuto e tente de novo.'
        : x.message === 'LINK_INVALIDO' ? 'Isso não é o link do e-mail. Copie o endereço inteiro.'
        : enviado ? 'Link vencido ou já usado. Peça outro e-mail.' : 'Não deu para enviar o e-mail. Tente de novo.')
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
        {email && <p className="mb-2">Enviamos um e-mail para <b className="break-all">{email}</b>.</p>}
        <ol className="mb-3 list-decimal space-y-1 pl-5"><li>Abra o e-mail e toque no link.</li><li>Se a página der erro, tudo bem: copie o endereço dela.</li><li>Volte aqui e cole.</li></ol>
        <label className="sr-only" htmlFor="codigo">Link do e-mail</label>
        <input id="codigo" autoComplete="one-time-code" autoCapitalize="none" spellCheck="false" placeholder="Cole o link aqui" value={codigo}
          onChange={(e) => { setCodigo(e.target.value); setErro('') }} className="campo h-14" />
      </>}
      {erro && <p role="alert" className="mt-2 rounded-xl bg-white px-3 py-1.5 text-sm font-semibold text-[#B42318]">{erro}</p>}
      <button className="btn mt-3 !bg-tinta !text-white disabled:!bg-[#E5E5E5] disabled:!text-[#6F6F6C]" disabled={ocupado || (enviado ? codigo.trim().length < 6 : !email)}>
        {ocupado ? 'Aguarde…' : enviado ? 'ENTRAR' : 'CONTINUAR COM E-MAIL'}
      </button>
      {!enviado && !demo && <button type="button" onClick={() => { setEnviado(true); setErro('') }} className="mt-1 h-11 w-full text-sm font-semibold underline">Já recebi o link</button>}
      {enviado && <button type="button" onClick={() => { setEnviado(false); setCodigo(''); setErro('') }} className="mt-1 h-11 w-full text-sm font-semibold underline">Pedir outro e-mail</button>}
      {demo && <p className="mt-2 text-center text-[13px] text-tinta-2">Modo demonstração: entra sem confirmar o e-mail.</p>}
    </form>
  )
}

export default function Entrada({ aoConcluir }) {
  const { produtos } = useLoja()
  const [idade, setIdade] = useState(() => memoria.ler('maior18')) // null | true | false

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
        <button aria-label="Pular cadastro" onClick={aoConcluir} className="absolute right-4 top-6 grid h-11 w-11 place-items-center rounded-full border-2 border-tinta"><Icone n="fechar" className="h-5 w-5" /></button></div>
      <div className="relative mt-3 space-y-3.5" aria-hidden="true">
        {[0, 1, 2].map((i) => {
          const l = produtos.filter((p, j) => p.disponivel && j % 3 === i).slice(0, 10)
          return <div key={i} className="flex w-max animate-desliza" style={{ animationDuration: `${44 + i * 8}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}>
            {[...l, ...l].map((p, j) => <div key={j} className="mr-3.5 h-[104px] w-[104px] rounded-[22px] bg-white p-3"><Foto produto={p} className="h-full w-full" /></div>)}</div>
        })}
        <div className="pointer-events-none absolute inset-x-0 -top-1 !mt-0 h-16 bg-gradient-to-b from-marca to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 -bottom-1 h-20 bg-gradient-to-t from-marca to-transparent" />
      </div>
      <div className="mt-auto px-4 pt-5 text-center">
        <Logo className="h-28" /><h1 className="mb-3 mt-3 text-lg font-bold">Bora pedir?</h1>
        <button className="btn !bg-tinta !text-white" onClick={aoConcluir}>VER CARDÁPIO SEM CADASTRO</button>
        <p className="mb-2 mt-4 text-sm font-semibold">Ou deixe seus dados prontos (opcional)</p>
        <FormContato aoSalvar={aoConcluir} botao="SALVAR E ENTRAR" />
      </div>
      {idade === null && (
        <Janela titulo="Você tem 18 anos ou mais?" semX>
          <p className="pt-4 text-center text-lg text-tinta-3">Antes de continuar...</p>
          <h2 className="mb-5 mt-3 text-center text-xl font-bold">Você tem 18 anos ou mais?</h2>
          <button className="btn" onClick={() => { memoria.gravar('maior18', true); setIdade(true) }}>SIM</button>
          <button className="btn-borda mt-3" onClick={() => setIdade(false)}>NÃO</button>
        </Janela>
      )}
    </main>
  )
}
