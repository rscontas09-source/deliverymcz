import { useState } from 'react'
import { urlImagem } from '../lib/util.js'

// Ilustrações próprias (SVG) usadas enquanto o produto não tem foto real.
// arte = [tipo, corPrincipal, corRótulo, texto]
const claro = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150
}
const T = ({ x = 50, y, w = 24, t, fundo, max = 9 }) => t ? (
  <text x={x} y={y} textAnchor="middle" fontWeight="800" fontSize={Math.min(max, (w * 1.5) / t.length)}
    fill={claro(fundo) ? '#1D1D1B' : '#fff'}>{t}</text>
) : null
const Brilho = (p) => <rect rx="1.5" fill="#fff" opacity=".35" {...p} />

const F = {
  longneck: (c, r, t) => <>
    <rect x="44.5" y="6" width="11" height="6" rx="2" fill={r} />
    <path d="M45.5 12h9v18c0 8 7 9 7 19v41c0 3-2 5-5 5H43.500c-3 0-5-2-5-5V49c0-10 7-11 7-19Z" fill={c} />
    <rect x="45.5" y="20" width="9" height="9" fill={r} />
    <rect x="38.5" y="55" width="23" height="24" fill={r} /><T y="69.5" t={t} fundo={r} />
    <Brilho x="41.5" y="50" width="2.5" height="38" /></>,
  garrafinha: (c, r, t) => <>
    <rect x="43.5" y="10" width="13" height="6" rx="2" fill="#C9A45C" />
    <path d="M45 16h10v14c0 6 9 8 9 19v41c0 3-2 5-5 5H41c-3 0-5-2-5-5V49c0-11 9-13 9-19Z" fill={c} />
    <ellipse cx="50" cy="66" rx="13" ry="12" fill={r} /><T y="68.5" t={t} fundo={r} w={22} />
    <Brilho x="39" y="50" width="2.5" height="38" /></>,
  garrafa: (c, r, t) => <>
    <rect x="44" y="3" width="12" height="6" rx="2" fill="#D9C08A" />
    <path d="M45 9h10v20c0 8 8 10 8 21v41c0 3-2 5-5 5H42c-3 0-5-2-5-5V50c0-11 8-13 8-21Z" fill={c} />
    <rect x="37" y="54" width="26" height="28" fill={r} /><T y="70.5" t={t} fundo={r} w={25} />
    <Brilho x="40" y="50" width="2.5" height="42" /></>,
  lata: (c, r, t) => <>
    <path d="M37 14q13-5 26 0l2 6H35Z" fill="#C6CBCF" />
    <path d="M35 20h30v66H35Z" fill={c} /><path d="M35 86h30l-3 6q-12 3-24 0Z" fill="#B4BABF" />
    <path d="M35 40q15 8 30 0v28q-15 8-30 0Z" fill={r} /><T y="59" t={t} fundo={r} w={27} />
    <Brilho x="38" y="22" width="3" height="62" /></>,
  pack: (c, r, t) => <>
    <path d="M6 40 30 24l58 4 6 12v32L72 84 8 74Z" fill={c} />
    <g fill="#fff" opacity=".2">{[26, 42, 58, 74].map((x) => <ellipse key={x} cx={x} cy="33" rx="7" ry="3.5" />)}</g>
    <path d="M62 27l14 1 2 14-2 41-14-2V42Z" fill={r} />
    <path d="M6 40 62 43l16 0 16-3" stroke="#fff" strokeOpacity=".3" fill="none" />
    <text x="35" y="63" textAnchor="middle" fontWeight="900" fontSize={Math.min(12, 76 / t.length)} fill={claro(c) ? '#B5122F' : '#fff'} transform="rotate(3 35 63)">{t}</text>
    <text x="70" y="58" textAnchor="middle" fontWeight="900" fontSize="5" fill={claro(r) ? '#7A1420' : '#fff'}>PACK</text>
    <text x="70" y="66" textAnchor="middle" fontWeight="900" fontSize="7" fill={claro(r) ? '#7A1420' : '#fff'}>12</text></>,
  pet: (c, r, t) => <>
    <rect x="44" y="3" width="12" height="7" rx="2" fill={r} />
    <path d="M45 10h10c0 8 12 12 12 24v14c0 4-2 5-2 9s2 6 2 10v20c0 5-3 9-6 9-3 0-3-2-5.5-2S52 96 50 96s-3-2-5.5-2S42 96 39 96c-3 0-6-4-6-9V67c0-4 2-6 2-10s-2-5-2-9V34c0-12 12-16 12-24Z" fill={c} />
    <rect x="33" y="40" width="34" height="22" fill={r} /><T y="54" t={t} fundo={r} w={32} />
    <Brilho x="37" y="30" width="3" height="58" /></>,
  agua: (c, r, t) => <>
    <rect x="44" y="6" width="12" height="7" rx="2" fill={r} />
    <path d="M45 13h10c0 7 9 9 9 18v12l-2 4 2 4v36c0 4-3 7-6 7H42c-3 0-6-3-6-7V51l2-4-2-4V31c0-9 9-11 9-18Z" fill={c} stroke={r} strokeOpacity=".25" />
    <g stroke={r} strokeOpacity=".3" fill="none"><path d="M36 74q14 4 28 0M36 81q14 4 28 0" /></g>
    <rect x="36" y="33" width="28" height="20" fill={r} /><T y="46" t={t} fundo={r} w={27} />
    <Brilho x="39" y="55" width="3" height="34" opacity=".7" /></>,
  vinho: (c, r, t) => <>
    <rect x="44.5" y="3" width="11" height="20" rx="2" fill={claro(c) ? '#C9A227' : '#7C1420'} />
    <path d="M45.5 22h9v10c0 5 9 6 9 16v43c0 3-2 5-5 5h-17c-3 0-5-2-5-5V48c0-10 9-11 9-16Z" fill={c} />
    <rect x="36.5" y="56" width="27" height="26" fill={r} /><T y="71" t={t} fundo={r} w={25} />
    <Brilho x="39.5" y="48" width="2.5" height="44" /></>,
  destilado: (c, r, t) => <>
    <rect x="43" y="5" width="14" height="11" rx="2" fill={r} />
    <path d="M45 16h10v8c0 5 13 4 13 14v52c0 3-2 5-5 5H37c-3 0-5-2-5-5V38c0-10 13-9 13-14Z" fill={c} stroke="#1D1D1B" strokeOpacity=".12" />
    <rect x="35" y="48" width="30" height="30" rx="2" fill={r} /><T y="66" t={t} fundo={r} w={28} />
    <Brilho x="35" y="36" width="3" height="54" opacity=".6" /></>,
  saco: (c, r, t) => <>
    <path d="M24 10h52l-3 40 4 40H23l4-40Z" fill={c} />
    <path d="M24 10h52l-.5 6h-51ZM23.5 84h53l.5 6H23Z" fill="#000" opacity=".15" />
    <path d="M29 36 71 28v24l-42 8Z" fill={r} />
    <text x="50" y="47.5" textAnchor="middle" fontWeight="900" fontSize={Math.min(12, 58 / t.length)} fill={claro(r) ? '#1D1D1B' : '#fff'} transform="rotate(-10 50 44)">{t}</text>
    <g fill={claro(c) ? '#E9B44C' : '#F28C1B'} stroke="#000" strokeOpacity=".15"><path d="M38 66l14 0-7 13ZM52 78l6-13 8 11Z" /></g>
    <Brilho x="30" y="18" width="3" height="60" opacity=".25" /></>,
  gelo: (c, r, t) => <>
    <path d="M24 10h52l-3 40 5 41H22l5-41Z" fill={c} stroke="#A9C3D2" />
    <g fill="#fff" stroke="#A9C3D2" strokeWidth=".8">{[[58, 22, 12], [64, 40, -15], [57, 56, 20], [66, 68, 8], [56, 76, -20], [62, 30, 40]].map(([x, y, a]) =>
      <rect key={x + y} x={x} y={y} width="11" height="11" rx="2.5" transform={`rotate(${a} ${x + 5} ${y + 5})`} />)}</g>
    <path d="M26 16h26v70H24l3-36Z" fill={r} />
    <text transform="translate(44 67) rotate(-90)" fontWeight="900" fontSize="15" fill="#fff">{t}</text>
    <path d="M24.5 82l8-9 5 5 5-7 9.5 11v4H24Z" fill="#fff" /></>,
  carvao: (c, r, t) => <>
    <path d="M25 14l6-5h38l6 5 3 78H22Z" fill={c} /><path d="M25 14h50l.5 8h-51Z" fill="#000" opacity=".15" />
    <path d="M50 28c2 8 11 10 11 20a11 11 0 0 1-22 0c0-5 3-7 4-11 3 2 4 4 4 6 3-4 4-9 3-15Z" fill="#D9421C" />
    <path d="M50 44c1 4 5 5 5 9a5 5 0 0 1-10 0c0-3 4-5 5-9Z" fill="#FFC500" />
    <text x="50" y="76" textAnchor="middle" fontWeight="900" fontSize="10" fill={r}>{t}</text></>,
  chopeira: (c, r, t) => <>
    <rect x="22" y="34" width="56" height="62" rx="5" fill={c} /><rect x="22" y="34" width="56" height="6" rx="3" fill="#000" opacity=".2" />
    <rect x="47" y="4" width="6" height="16" rx="3" fill="#1D1D1B" /><rect x="45" y="19" width="10" height="16" rx="2" fill="#AEB5BA" />
    <path d="M45 24h-9v6h5" stroke="#AEB5BA" strokeWidth="4" fill="none" />
    <rect x="31" y="47" width="38" height="15" rx="2" fill={r} /><T y="58" t={t} fundo={r} w={36} max={11} />
    <path d="M42 68h16l-2 23H44Z" fill="#F2B21B" /><path d="M41 66q9-5 18 0v6H41Z" fill="#fff" /></>,
  caixa: (c, r, t) => <>
    <path d="M18 36 58 26l26 10v38L46 88 18 76Z" fill={c} />
    <path d="M18 36 58 26l26 10-38 11Z" fill="#fff" opacity=".25" /><path d="M46 47 84 36v38L46 88Z" fill="#000" opacity=".16" />
    <text x="0" y="0" textAnchor="middle" fontWeight="900" fontSize={Math.min(12, 54 / t.length)} fill={claro(c) ? '#1D1D1B' : r} transform="translate(65 67) skewY(-17)">{t}</text></>,
  barra: (c, r, t) => <g transform="rotate(-18 50 50)">
    <path d="M12 36l4 3-4 3 4 3-4 3 4 3-4 3 4 3-4 3v4h76v-4l-4-3 4-3-4-3 4-3-4-3 4-3-4-3 4-3Z" fill={c} />
    <text x="42" y="56" textAnchor="middle" fontWeight="900" fontSize={Math.min(20, 66 / t.length)} fill={r}>{t}</text>
    <rect x="66" y="42" width="14" height="16" rx="1" fill="#6B3416" /><path d="M66 50h14M73 42v16" stroke="#4A210C" /></g>,
  pote: (c, r, t) => <>
    <rect x="16" y="30" width="68" height="9" rx="4" fill={c} /><path d="M20 39h60l-5 40q-1 5-6 5H31q-5 0-6-5Z" fill={c} />
    <path d="M20 39h60l-.5 4h-59Z" fill="#000" opacity=".15" />
    <circle cx="62" cy="61" r="13" fill={r} /><g fill="#5B2A12"><circle cx="58" cy="57" r="1.5" /><circle cx="66" cy="60" r="1.5" /><circle cx="61" cy="66" r="1.5" /></g>
    <text x="37" y="64" textAnchor="middle" fontWeight="900" fontSize={Math.min(8, 40 / t.length)} fill={claro(c) ? '#1D1D1B' : '#fff'}>{t}</text></>,
  sacola: (c, r) => <>
    <g><circle cx="38" cy="23" r="6" fill="#B5121B" /><rect x="46" y="8" width="8" height="24" rx="3" fill="#1E7A35" /><circle cx="63" cy="22" r="6" fill="#E9C846" /></g>
    <path d="M22 28h50l8-4 2 60-10 9H24Z" fill={c} /><path d="M72 28l8-4 2 60-10 9Z" fill="#000" opacity=".12" />
    <path d="M36 42V24h22v18" stroke={r} strokeWidth="4" fill="none" />
    <g transform="translate(29 48) scale(.36)"><Pastel c={r} o={c} /></g></>,
  espeto: (c, r) => <>{[24, 44, 64].map((x, i) => <g key={x} transform={`rotate(20 ${x} 50)`}>
    <rect x={x} y="8" width="2.5" height="86" rx="1" fill="#D9B37A" />
    {[20, 36, 52].map((y, j) => <rect key={y} x={x - 6} y={y} width="15" height="14" rx="4" fill={(i + j) % 2 ? r : c} />)}</g>)}</>,
  doce: (c, r) => <>
    <ellipse cx="50" cy="80" rx="38" ry="7" fill="#DDE1E3" /><path d="M26 44h48l6 34H20Z" fill={c} />
    <path d="M26 44q24-12 48 0l2 9q-5 6-9 0-5 8-10 0-5 9-11 0-4 7-9 0-6 6-13 0Z" fill={r} /></>,
  copo: (c, r) => <>{[0, 8, 16].map((d) => <path key={d} d={`M${28 + d / 2} ${16 + d}h${44 - d}l-6 ${66 - d}H${34 + d / 4}Z`} fill={d === 8 ? c : r} stroke="#AEB5BA" />)}
    <rect x="26" y="13" width="48" height="5" rx="2.5" fill={c} stroke="#AEB5BA" /></>,
  oferta: (c, r) => <>
    <path d="M22 50 64 20l14 46-50 4Z" fill={c} stroke={r} strokeWidth="5" strokeLinejoin="round" />
    <ellipse cx="71" cy="43" rx="9" ry="24" transform="rotate(-17 71 43)" fill="#E5A900" stroke={r} strokeWidth="5" />
    <path d="M34 70l5 20h9l-4-21" fill={r} /><text x="43" y="57" textAnchor="middle" fontWeight="900" fontSize="20" fill={r}>%</text></>,
}

// Mascote: um pastel de óculos
export function Pastel({ c = '#1D1D1B', o = '#FFC500' }) {
  return <>
    <path d="M6 66C6 34 26 14 50 14s44 20 44 52c0 7-5 10-10 9-3 5-9 5-12 1-3 5-9 5-12 1-3 5-9 5-12 1-3 4-9 4-12-1-3 4-9 4-12-1-4 3-10 2-12-2-7 1-16-2-16-9Z" fill={c} />
    <path d="M22 44h56" stroke={o} strokeWidth="4" /><rect x="24" y="40" width="22" height="15" rx="7" fill={o} /><rect x="54" y="40" width="22" height="15" rx="7" fill={o} />
    <path d="M38 63q12 8 24 0" fill="none" stroke={o} strokeWidth="4" strokeLinecap="round" />
  </>
}

export const Logo = ({ className = 'h-40' }) => <img src="img/logo.webp" alt="O Pastelão Bebidas 24hrs" className={`mx-auto ${className}`} />

export function Arte({ arte, className = '' }) {
  const [tipo, c, r, t] = arte ?? []
  const f = F[tipo]
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {f ? f(c, r, t ?? '') : <g opacity=".25"><Pastel o="#F4F6F4" /></g>}
    </svg>
  )
}

export function Foto({ produto, className = '' }) {
  const url = urlImagem(produto.imagem_url)
  const [falhou, setFalhou] = useState(null)
  return url && falhou !== url
    ? <img src={url} alt="" loading="lazy" className={`rounded-xl object-contain mix-blend-multiply ${className}`} onError={() => setFalhou(url)} />
    : <Arte arte={produto.arte} className={className} />
}

// fotos reais dos produtos representam a categoria; o desenho é só reserva
export const FotosCategoria = ({ c, className = '', junta = '-ml-6' }) => (c.fotos.length
  ? c.fotos.map((p, i) => <Foto key={p.id} produto={p} className={`${className} ${i ? junta : ''}`} />)
  : <Arte arte={c.artes[0]} className={className} />)
