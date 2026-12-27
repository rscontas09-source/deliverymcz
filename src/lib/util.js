import { ENTREGAS } from '../config.js'

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const brl = (v) => fmt.format(Number(v) || 0).replace(/\u00a0/g, ' ')
export const cent = (v) => Math.round((Number(v) || 0) * 100)
export const sem = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const hora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Maceio' })
// aaaa-mm-dd no fuso de Maceió
export const dia = (d = Date.now()) => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'America/Maceio' })

export const temPromo = (p) => !!(p.promo_qtd && p.promo_preco)
export const unitario = (p, qtd) => Number(temPromo(p) && qtd >= p.promo_qtd ? p.promo_preco : p.preco)
export const desconto = (p) => {
  const [de, por] = temPromo(p) ? [p.preco, p.promo_preco] : [p.preco_de, p.preco]
  return de && Number(de) > Number(por) ? Math.round((1 - por / de) * 100) : 0
}
export const taxaEntrega = (entrega, bairro) =>
  (cent(ENTREGAS[entrega].preco) + cent(bairro?.adicional)) / 100

// foto enviada pelo admin (https) ou arquivo do próprio site (public/img)
export const urlImagem = (u) => (/^(https:\/\/|img\/[\w.-]+$)/.test(u ?? '') ? u : null)

// telefone só com dígitos e DDD, sem o 55; null se não for válido
export const limpaTelefone = (t) => {
  const n = String(t).replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  return /^[1-9]\d{9,10}$/.test(n) ? n : null
}
export const memoria = {
  ler(k, padrao = null) {
    try { return JSON.parse(localStorage.getItem('pastelao:' + k)) ?? padrao } catch { return padrao }
  },
  gravar(k, v) {
    try { v === null ? localStorage.removeItem('pastelao:' + k) : localStorage.setItem('pastelao:' + k, JSON.stringify(v)) } catch { /* sem storage */ }
  },
}

// pedido online ainda não pago não entra na fila de preparo
export const aguardaPagamento = (p) =>
  p.status === 'novo' && p.pagamento.startsWith('mp_') && p.pagamento_status !== 'aprovado'
export const contaComoVenda = (p) =>
  p.status !== 'cancelado' && (!p.pagamento.startsWith('mp_') || p.pagamento_status === 'aprovado')
