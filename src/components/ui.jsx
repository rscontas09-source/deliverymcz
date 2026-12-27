import { useEffect, useRef } from 'react'

const D = {
  voltar: 'M20 12H4m7-7-7 7 7 7', fechar: 'M5 5l14 14M19 5 5 19', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14',
  baixo: 'm6 9 6 6 6-6', direita: 'm9 5 7 7-7 7',
  lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  busca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5',
  pessoa: 'M12 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM5 14h14a7 7 0 0 1-14 0Z',
  grade: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  filtro: 'M3 8h6M15 8h6M3 16h3M12 16h9M12 5.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM9 13.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  ordem: 'M8 5v14m-4-4 4 4 4-4M16 19V5m-4 4 4-4 4 4',
  pino: 'M12 21s7-6.5 7-12A7 7 0 0 0 5 9c0 5.5 7 12 7 12ZM12 6.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  moto: 'M6 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM18 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM4 14V6h7v6M4 14h9l3-4V5h-2M16 10l3 6M8.5 18.500h7',
  loja: 'M4 10v10h16V10M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM12 14v3',
  casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', mala: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  neve: 'M12 3v18M4 7.500l16 9M20 7.500l-16 9M9 4l3 2.500L15 4M9 20l3-2.5 3 2.5',
  cadeado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', cartao: 'M3 6h18v12H3zM3 10h18M7 15h4',
  dinheiro: 'M3 7h18v10H3zM12 9.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM6 12h.01M18 12h.01',
  maquina: 'M7 3h10v18H7zM10 6h4v4h-4zM10 14h.01M14 14h.01M10 17.500h.01M14 17.500h.01',
  pix: 'M12 3l9 9-9 9-9-9zM8 8l4 4 4-4M8 16l4-4 4 4', cupom: 'M4 7h16v3.500a1.5 1.5 0 0 0 0 3V17H4v-3.500a1.5 1.5 0 0 0 0-3zM14 7v10',
  raio: 'M13 2 5 13h6l-1 9 9-12h-6z', certo: 'M5 13l4 4L19 7', sacola: 'M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2',
  chat: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',
  som: 'M5 9v6h4l5 4V5L9 9zM17 9a4 4 0 0 1 0 6',
}
export function Icone({ n, className = 'h-6 w-6', cheio }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill={cheio ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={D[n]} /></svg>
  )
}

export function Janela({ titulo, aoFechar, children, rodape, centro, semX }) {
  const ref = useRef(null)
  const fechar = useRef(aoFechar); fechar.current = aoFechar
  useEffect(() => {
    const antes = document.activeElement, rolagem = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    const f = (e) => {
      if (e.key === 'Escape') fechar.current?.()
      if (e.key !== 'Tab') return
      const f = [...ref.current.querySelectorAll('button:not(:disabled),input,select,a[href]')]
      if (!f.length) return
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === ref.current)) { e.preventDefault(); f.at(-1).focus() }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus() }
    }
    const el = ref.current
    el.addEventListener('keydown', f)
    return () => { el.removeEventListener('keydown', f); document.body.style.overflow = rolagem; antes?.focus?.() }
  }, [])
  return (
    <div className={`fixed inset-0 z-50 flex animate-surge justify-center bg-black/50 ${centro ? 'items-center p-6' : 'items-end'}`}
      onClick={(e) => e.target === e.currentTarget && aoFechar?.()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} style={centro ? undefined : { paddingBottom: 'var(--selo, 0px)' }}
        className={`relative flex max-h-[88dvh] w-full flex-col bg-white outline-none ${centro ? 'max-w-[400px] rounded-3xl' : 'max-w-[480px] animate-sobe rounded-t-[28px]'}`}>
        {!centro && <span className="mx-auto mt-2.5 h-1 w-14 shrink-0 rounded-full bg-[#D9DBD9]" />}
        {!semX && (
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-4">
            <h2 className="pt-1 text-[22px] font-bold leading-tight">{titulo}</h2>
            <button onClick={aoFechar} aria-label="Fechar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E9EBE9]"><Icone n="fechar" className="h-5 w-5" /></button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
        {rodape && <div className="shrink-0 px-5 pt-3 shadow-[0_-6px_16px_rgba(0,0,0,.06)]" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>{rodape}</div>}
      </div>
    </div>
  )
}

export function Chave({ ligado, aoMudar, rotulo, ocupado }) {
  return (
    <button role="switch" aria-checked={ligado} aria-label={rotulo} disabled={ocupado} onClick={() => aoMudar(!ligado)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition disabled:opacity-50 ${ligado ? 'bg-oferta' : 'bg-[#B9BDB9]'}`}>
      <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition ${ligado ? 'translate-x-6' : ''}`} />
    </button>
  )
}

export function Vazio({ icone = 'sacola', titulo, texto, children }) {
  return (
    <div className="flex flex-col items-center px-8 py-16 text-center">
      <span className="mb-4 grid h-20 w-20 place-items-center rounded-full bg-marca-claro"><Icone n={icone} className="h-9 w-9" /></span>
      <h2 className="text-xl font-bold">{titulo}</h2>
      {texto && <p className="mt-1.5 text-tinta-2">{texto}</p>}
      {children && <div className="mt-6 w-full max-w-xs space-y-3">{children}</div>}
    </div>
  )
}
