// Assistente automático do app: respostas por regra, com os dados reais da loja. Não usa IA nem serviço pago.
import { AVISO_PAGAMENTO, ENTREGAS, LOJA, STATUS } from '../config.js'
import { aguardaPagamento, brl, sem, taxaEntrega } from './util.js'

export const ATALHOS = ['Onde está meu pedido?', 'Frete e prazo', 'Formas de pagamento', 'Cupom', 'Tem cerveja gelada?', 'Falar com a loja']

const tem = (t, ...ps) => ps.some((p) => new RegExp(`(^|[^a-z0-9])${p}`).test(t))
// palavras que não ajudam a achar produto
const FORA = new Set('a o as os um uma uns de do da dos das e em no na com sem para pra por que qual quais tem tens tinha voce voces vcs vc ai la me eu quero queria gostaria preciso ver comprar pedir vende vendem quanto custa valor preco precos oi ola bom boa dia tarde noite gelada gelado geladas bebida bebidas algum alguma mais favor'.split(' '))
const chave = (w) => (w.length > 4 ? w.replace(/s$/, '') : w)

export function acharProdutos(texto, produtos) {
  const ws = sem(texto).replace(/(sem|zero|0) alcool/g, 'zero').split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !FORA.has(w)).map(chave)
  if (!ws.length) return []
  // "sem álcool" e "zero" só mostram o que é zero no nome: categoria não basta
  const zero = ws.includes('zero')
  return produtos.filter((p) => p.disponivel && (!zero || /zero|cero|0[.,]0|sugarfree|sem acucar/.test(sem(p.nome))))
    .map((p) => { const alvo = sem(`${p.nome} ${p.marca ?? ''} ${p.categorias.join(' ')}`).split(/[^a-z0-9]+/); return { p, n: ws.filter((w) => alvo.some((a) => a.startsWith(w))).length } })
    .filter((x) => x.n >= Math.ceil(ws.length / 2)).sort((a, b) => b.n - a.n || a.p.ordem - b.p.ordem).slice(0, 4).map((x) => x.p)
}

const fretes = (b) => Object.values(ENTREGAS).map((e, i) => `${e.nome}: ${brl(taxaEntrega(Object.keys(ENTREGAS)[i], b))} (${e.prazo.toLowerCase()})`).join('\n')

// ctx: { produtos, bairros, bairro, cupom, pagamentoOnline, buscarPedidos }
// devolve { texto, produtos?, ir?, botao? }
export async function responder(pergunta, ctx) {
  const t = sem(pergunta)

  if (tem(t, 'menor de', 'menor idade', '1[0-7] anos', 'sou de menor')) return { texto: 'Só vendemos para maiores de 18 anos.' }

  if (tem(t, 'cancel', 'troca\\b', 'trocar', 'devol', 'reclam', 'errad', 'quebrad', 'estorn', 'reembols', 'problema', 'demor', 'atras'))
    return falarComLoja('Sinto muito por isso! Eu sou automático e não consigo mexer em pedido.')

  if (tem(t, 'onde esta', 'meu pedido', 'cade', 'status', 'acompanh', 'saiu', 'chega')) {
    const l = await ctx.buscarPedidos()
    if (!l.length) return { texto: 'Não achei pedido feito neste aparelho. O pedido só aparece no celular em que foi feito.' }
    const p = l[0]
    return { texto: `Pedido #${p.numero}: ${aguardaPagamento(p) ? 'aguardando pagamento' : STATUS[p.status].nome.toLowerCase()}. Total ${brl(p.total)}.`, ir: { t: 'pedido', id: p.id }, botao: 'Ver pedido' }
  }
  if (tem(t, 'atendente', 'humano', 'pessoa', 'falar com', 'telefone', 'whats', 'zap', 'contato', 'ligar')) return falarComLoja('')

  if (tem(t, 'cupom', 'desconto', 'gratis', 'promoc', 'oferta')) return {
    texto: ctx.cupom ? 'Sua 1ª compra tem entrega grátis! O cupom entra sozinho na sacola e vale uma vez por telefone.' : 'O cupom de entrega grátis é só da 1ª compra. Mas tem ofertas no cardápio!',
    ir: { t: 'categoria', id: 'ofertas' }, botao: 'Ver ofertas' }

  if (tem(t, 'pix', 'cartao', 'credito', 'debito', 'dinheiro', 'troco', 'maquin', 'pagar', 'pagamento', 'parcel')) return {
    texto: `Na entrega: dinheiro (levamos troco) ou maquininha, no débito ou crédito.\nPix e cartão no app: ${ctx.pagamentoOnline ? 'disponíveis na sacola, com Mercado Pago.' : AVISO_PAGAMENTO.toLowerCase() + '.'}` }

  const b = ctx.bairros.find((x) => t.includes(sem(x.nome)))
  if (b) return { texto: b.ativo ? `Entregamos em ${b.nome}!\n${fretes(b)}` : `No momento não estamos entregando em ${b.nome}.` }
  if (tem(t, 'frete', 'entrega', 'taxa', 'prazo', 'tempo', 'bairro', 'atende', 'entregam', 'regiao', 'demora')) {
    const nomes = ctx.bairros.filter((x) => x.ativo).map((x) => x.nome).join(', ')
    return { texto: `${ctx.bairro ? `Para ${ctx.bairro.nome}:` : 'Fretes:'}\n${fretes(ctx.bairro)}\n\nEntregamos só nestes bairros: ${nomes}.` }
  }
  if (tem(t, 'retir', 'buscar ai', 'balcao')) return { texto: 'Por enquanto é só entrega, sem retirada no local.' }
  if (tem(t, 'horario', 'aberto', 'abre', 'fecha', 'funciona', '24', 'madrugada', 'domingo', 'feriado')) return { texto: 'Atendemos 24 horas, todos os dias.' }
  if (tem(t, 'cadastro', 'conta', 'senha', 'login')) return { texto: 'Não precisa de cadastro. É só colocar nome, telefone e endereço na sacola.' }
  if (tem(t, 'como (faco|compro|peco|funciona)', 'fazer pedido')) return { texto: '1. Escolha no cardápio\n2. Abra a sacola\n3. Informe endereço, nome e telefone\n4. Escolha o pagamento e toque em Fazer pedido' }

  const achados = acharProdutos(pergunta, ctx.produtos)
  if (achados.length) return { texto: 'Temos sim! Toque em + para colocar na sacola:', produtos: achados }

  if (tem(t, 'oi\\b', 'ola\\b', 'bom dia', 'boa tarde', 'boa noite', 'opa', 'eai', 'e ai')) return { texto: 'Oi! Me diga o que você procura ou escolha uma opção abaixo.' }
  if (tem(t, 'obrigad', 'valeu', 'brigad', 'tchau')) return { texto: 'Eu que agradeço! Beba com moderação. 💛' }
  return { texto: 'Não achei isso por aqui. Tente o nome de uma bebida ou de um bairro, ou escolha uma opção abaixo.' }
}

function falarComLoja(antes) {
  const texto = LOJA.whatsapp ? 'Fale com a equipe pelo WhatsApp.'
    : 'Ainda não temos atendimento por mensagem com uma pessoa. Se precisar, a loja liga para o telefone que você informou no pedido.'
  return { texto: [antes, texto].filter(Boolean).join(' '), link: LOJA.whatsapp ? `https://wa.me/${LOJA.whatsapp}` : null }
}
