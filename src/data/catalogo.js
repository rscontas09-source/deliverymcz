// Catálogo inicial. Serve o modo demonstração e gera o seed do supabase/schema.sql (npm run sql).
// PREÇOS: os itens que aparecem nos prints de referência usam o preço do print;
// os marcados com EX são valores de EXEMPLO. Ajuste tudo no Painel Admin antes de vender.

export const CATEGORIAS = [
  { id: 'cerveja', nome: 'Cerveja Gelada', artes: [['longneck', '#8A3B12', '#C8102E', 'BRAHMA'], ['longneck', '#1E7A35', '#F3EBD3', 'STELLA']] },
  { id: 'vinhos', nome: 'Vinhos', artes: [['vinho', '#C9C46A', '#F7F4E8', 'BRANCO'], ['vinho', '#3A0F1E', '#F0E7D8', 'TINTO']] },
  { id: 'ofertas', nome: 'Ofertas', artes: [['oferta', '#FFC500', '#1D1D1B', '%']] },
  { id: 'destilados', nome: 'Destilados', artes: [['destilado', '#DCE9F2', '#1D4FA0', 'VODKA'], ['destilado', '#E3F0EA', '#C8102E', 'GIN']] },
  { id: 'zero-fit', nome: 'Zero e Fit', artes: [['lata', '#C8A951', '#FFFFFF', 'ZERO'], ['longneck', '#E9C846', '#1F4F9E', 'CERO']] },
  { id: 'refri-energ', nome: 'Refri e Energ', artes: [['lata', '#1F3F8F', '#D5DBE6', 'ENERG'], ['pet', '#A8621A', '#0F6B3A', 'GUARANÁ']] },
  { id: 'salgadinhos', nome: 'Salgadinhos', artes: [['saco', '#D9A300', '#5A3A12', 'JAPONÊS'], ['saco', '#A3161C', '#F28C1B', 'NACHO']] },
  { id: 'drinks', nome: 'Drinks Prontos', artes: [['longneck', '#E8EEF2', '#C8102E', 'ICE'], ['longneck', '#16379B', '#6FB7E9', 'BEATS']] },
  { id: 'chopp', nome: 'Chopp', artes: [['chopeira', '#B5121B', '#FFFFFF', 'CHOPP']] },
  { id: 'churrasco', nome: 'Churrasco', artes: [['espeto', '#8A4B1E', '#5B2A12', ''], ['carvao', '#B48A5A', '#1D1D1B', 'CARVÃO']] },
  { id: 'aguas-gelo', nome: 'Águas e Gelo', artes: [['agua', '#BFE3F5', '#1673B8', 'ÁGUA'], ['gelo', '#DDEBF3', '#2C7DB8', 'GELO']] },
  { id: 'chocolates', nome: 'Chocolates', artes: [['barra', '#1D3F94', '#FFFFFF', 'CHOCO']] },
  { id: 'sobremesas', nome: 'Sobremesas', artes: [['doce', '#F3C46B', '#8A3B12', '']] },
  { id: 'sorvetes', nome: 'Sorvetes', artes: [['pote', '#C8202B', '#F7E9CF', 'FLOCOS']] },
  { id: 'mercadinho', nome: 'Mercadinho', artes: [['caixa', '#E07A1F', '#FFFFFF', 'CAFÉ']] },
  { id: 'conveniencia', nome: 'Conveniência', artes: [['copo', '#D8DEE2', '#FFFFFF', '']] },
]

export const MARCAS_CERVEJA = [
  { nome: 'Retornáveis', fundo: '#2F7FE0', cor: '#fff', retornavel: true },
  { nome: 'Brahma', fundo: '#D9291C', cor: '#fff' },
  { nome: 'Antarctica', fundo: '#2450A8', cor: '#fff' },
  { nome: 'Skol', fundo: '#F7C52B', cor: '#1D1D1B' },
  { nome: 'Original', fundo: '#EFA93A', cor: '#7A1420' },
  { nome: 'Heineken', fundo: '#0B7A35', cor: '#fff' },
  { nome: 'Stella Artois', fundo: '#F1E9D6', cor: '#9C1420' },
  { nome: 'Corona', fundo: '#123A7A', cor: '#F5D24A' },
  { nome: 'Spaten', fundo: '#14573A', cor: '#fff' },
  { nome: 'Michelob Ultra', fundo: '#E9ECF1', cor: '#1D2F7A' },
  { nome: 'Budweiser', fundo: '#B5121B', cor: '#fff' },
]

// Seções horizontais da home, na ordem de exibição.
export const SECOES = [
  { id: 'recomendados', nome: 'Recomendados para você', cat: 'cerveja' },
  { id: 'energeticos', nome: 'Energético para você', cat: 'refri-energ' },
  { id: 'refris', nome: 'Refris e sucos para você', cat: 'refri-energ' },
  { id: 'novidades', nome: 'Novidades em cervejas!', cat: 'cerveja' },
  { id: 'packs', nome: 'Packs econômicos', cat: 'cerveja' },
  { id: 'retornaveis', nome: 'Retornáveis no precinho', cat: 'cerveja' },
  { id: 'destilados', nome: 'Destilados selecionados', cat: 'destilados' },
  { id: 'vinhos', nome: 'Festival de vinhos', cat: 'vinhos' },
  { id: 'snacks', nome: 'Snacks e chocolates', cat: 'salgadinhos' },
  { id: 'drinks', nome: 'Drinks prontos pro seu rolê', cat: 'drinks' },
]

// p(id, nome, categorias, marca, volume_ml, preco, arte, extras)
let ordem = 0
const p = (id, nome, categorias, marca, volume_ml, preco, arte, x = {}) => ({
  id, nome, categorias: categorias.split(' '), marca, volume_ml: volume_ml || null, unidades: x.un || 1,
  preco, preco_de: x.de || null, promo_qtd: x.promo?.[0] || null, promo_preco: x.promo?.[1] || null,
  arte, imagem_url: x.img ? `img/${x.img}.webp` : null, disponivel: x.disponivel ?? true, retornavel: !!x.ret,
  secoes: x.s ? x.s.split(' ') : [], upsell: !!x.up, ordem: ++ordem,
})

export const PRODUTOS = [
  // Cervejas: packs (prints)
  p('brahma-350-pack12', 'Brahma 350ml - Pack Econômico (12 unidades)', 'cerveja', 'Brahma', 350, 45.49, ['pack', '#A3161C', '#C9A45C', 'BRAHMA'], { un: 12, s: 'packs', img: 'brahma-350-pack12' }),
  p('brahma-473-pack12', 'Brahma 473ml - Pack Econômico (12 unidades)', 'cerveja', 'Brahma', 473, 57.49, ['pack', '#A3161C', '#C9A45C', 'BRAHMA'], { un: 12, s: 'packs' }),
  p('skol-350-pack12', 'Skol 350ml - Pack Econômico (12 unidades)', 'cerveja', 'Skol', 350, 44.29, ['pack', '#F2C318', '#B5122F', 'SKOL'], { un: 12, s: 'packs', img: 'skol-350-pack12' }),
  p('antarctica-350-pack12', 'Antarctica 350ml - Pack Econômico (12 unidades)', 'cerveja', 'Antarctica', 350, 43.99, ['pack', '#2450A8', '#E8EDF6', 'ANTARCTICA'], { un: 12, s: 'packs', img: 'antarctica-350-pack12' }), // EX
  // Cervejas: unidades (prints)
  p('original-300-ret', 'Original 300ml | Apenas o Líquido', 'cerveja', 'Original', 300, 3.44, ['garrafinha', '#8F4310', '#F2D9A0', 'ORIGINAL'], { promo: [19, 3.04], ret: 1, s: 'recomendados retornaveis' }),
  p('michelob-350', 'Michelob Ultra Lager 350ml', 'cerveja zero-fit', 'Michelob Ultra', 350, 5.69, ['lata', '#E4E7EC', '#1D2F7A', 'ULTRA'], { promo: [17, 5.19], s: 'recomendados', img: 'michelob-350' }),
  p('stella-pure-330', 'Stella Pure Gold 330ml', 'cerveja zero-fit', 'Stella Artois', 330, 7.89, ['longneck', '#1E7A35', '#F3EBD3', 'STELLA'], { promo: [17, 7.3], s: 'recomendados novidades' }),
  p('corona-cero-330', 'Corona Cero Sunbrew 330ml', 'cerveja zero-fit', 'Corona', 330, 7.99, ['longneck', '#E9C846', '#3E86CC', 'CERO'], { promo: [10, 7.39], s: 'novidades', img: 'corona-cero-330' }),
  p('heineken-330', 'Heineken 330ml', 'cerveja', 'Heineken', 330, 7.75, ['longneck', '#157A3A', '#E9F3EA', 'HEINEKEN'], { de: 7.99, s: 'novidades', img: 'heineken-330' }),
  p('spaten-355', 'Spaten 355ml', 'cerveja', 'Spaten', 355, 6.49, ['longneck', '#2E7D3E', '#F1EEE2', 'SPATEN'], { promo: [10, 6], s: 'novidades recomendados', img: 'spaten-355' }),
  p('michelob-330', 'Michelob Ultra Lager 330ml', 'cerveja zero-fit', 'Michelob Ultra', 330, 6.99, ['longneck', '#97521A', '#F4F5F8', 'ULTRA'], { promo: [10, 6.47], s: 'novidades', img: 'michelob-330' }),
  p('corona-330', 'Cerveja Corona Extra 330ml', 'cerveja', 'Corona', 330, 7.39, ['longneck', '#E3B62E', '#16356F', 'CORONA'], { promo: [10, 6.79], s: 'recomendados novidades', img: 'corona-330' }),
  p('skol-300-ret', 'Skol 300ml | Apenas o Líquido', 'cerveja', 'Skol', 300, 3.25, ['garrafinha', '#A8641A', '#F2C318', 'SKOL'], { promo: [21, 2.95], ret: 1, s: 'retornaveis' }),
  p('original-600-ret', 'Original 600ml | Apenas o Líquido', 'cerveja', 'Original', 600, 8.49, ['garrafa', '#8F4310', '#F2D9A0', 'ORIGINAL'], { ret: 1, s: 'retornaveis', img: 'original-600-ret' }),
  p('skol-1l-ret', 'Skol 1L | Apenas o Líquido', 'cerveja', 'Skol', 1000, 7.79, ['garrafa', '#A8641A', '#F2C318', 'SKOL'], { ret: 1, s: 'retornaveis' }),
  p('budweiser-350', 'Budweiser 350ml', 'cerveja', 'Budweiser', 350, 4.99, ['lata', '#B5121B', '#FFFFFF', 'BUD'], { promo: [12, 4.59] }), // EX
  p('heineken-zero-330', 'Heineken 0.0% 330ml', 'cerveja zero-fit', 'Heineken', 330, 7.99, ['longneck', '#157A3A', '#3F87D6', '0.0'], { s: 'novidades', img: 'heineken-zero-330' }), // EX
  // Energéticos (EX)
  p('redbull-250', 'Red Bull Energy Drink 250ml', 'refri-energ', 'Red Bull', 250, 10.99, ['lata', '#1F3F8F', '#D5DBE6', 'RED BULL'], { promo: [4, 9.99], s: 'energeticos', up: 1, img: 'redbull-250' }),
  p('redbull-zero-250', 'Red Bull Sugarfree 250ml', 'refri-energ zero-fit', 'Red Bull', 250, 10.99, ['lata', '#9CC4E4', '#D5DBE6', 'RED BULL'], { s: 'energeticos', img: 'redbull-zero-250' }),
  p('monster-473', 'Monster Energy 473ml', 'refri-energ', 'Monster', 473, 11.49, ['lata', '#1B1B1B', '#7ED321', 'MONSTER'], { de: 12.49, s: 'energeticos', img: 'monster-473' }),
  p('fusion-250', 'Fusion Energy Drink 250ml', 'refri-energ', 'Fusion', 250, 6.99, ['lata', '#C9A227', '#1B1B1B', 'FUSION'], { s: 'energeticos' }),
  // Refris e sucos
  p('h2oh-limoneto-350', 'H2OH Limoneto 350ml', 'refri-energ zero-fit', 'H2OH', 350, 3.59, ['lata', '#A7DCC4', '#1F4F9E', 'H2OH'], { s: 'refris' }),
  p('guarana-zero-2l', 'Guaraná Antarctica Zero 2L', 'refri-energ zero-fit', 'Antarctica', 2000, 9.09, ['pet', '#A8621A', '#123B2A', 'GUARANÁ'], { s: 'refris', up: 1, img: 'guarana-zero-2l' }),
  p('pepsi-black-2l', 'Pepsi Black 2L', 'refri-energ zero-fit', 'Pepsi', 2000, 8.99, ['pet', '#3A0D12', '#1D1D1B', 'PEPSI'], { promo: [2, 8.79], s: 'refris', img: 'pepsi-black-2l' }),
  p('coca-2l', 'Coca-Cola Original 2L', 'refri-energ', 'Coca-Cola', 2000, 12.99, ['pet', '#3A1410', '#D9141E', 'COCA'], { s: 'refris', img: 'coca-2l' }), // EX
  p('suco-uva-1l', 'Suco de Uva Integral Orgânico Aurora 1L', 'refri-energ', 'Aurora', 1000, 14.9, ['garrafa', '#4B1745', '#F0E6F2', 'UVA'], { s: 'refris', img: 'suco-uva-1l' }), // EX
  // Destilados
  p('combo-red-monster', 'Combo Whisky Red Label + 4 Monster Energy 473ml', 'destilados ofertas', 'Johnnie Walker', null, 139.9, ['destilado', '#B9721B', '#B5121B', 'COMBO'], { s: 'recomendados destilados', img: 'combo-red-monster' }),
  p('chivas-12-750', 'Whisky Chivas Regal 12 anos 750ml', 'destilados', 'Chivas', 750, 157.13, ['destilado', '#B9721B', '#7C1420', 'WHISKY'], { de: 174.59, s: 'destilados', img: 'chivas-12-750' }),
  p('absolut-1l', 'Vodka Absolut Original 1L', 'destilados', 'Absolut', 1000, 113.66, ['destilado', '#DCE9F2', '#1D4FA0', 'VODKA'], { de: 126.29, s: 'destilados', img: 'absolut-1l' }),
  p('beefeater-750', 'Gin Beefeater London Dry 750ml', 'destilados', 'Beefeater', 750, 117.89, ['destilado', '#E3F0EA', '#C8102E', 'GIN'], { de: 130.99, s: 'destilados', img: 'beefeater-750' }),
  p('smirnoff-998', 'Vodka Smirnoff 998ml', 'destilados', 'Smirnoff', 998, 44.9, ['destilado', '#EEF2F4', '#B5121B', 'VODKA'], { s: 'destilados', img: 'smirnoff-998' }), // EX
  p('cachaca-965', 'Cachaça Pitú 965ml', 'destilados', 'Pitú', 965, 14.9, ['destilado', '#E6EFEF', '#C8102E', 'CACHAÇA']), // EX
  // Vinhos
  p('casillero-chard-750', 'Vinho Branco Chardonnay Casillero del Diablo 750ml', 'vinhos', 'Casillero del Diablo', 750, 57.79, ['vinho', '#C9C46A', '#F7F4E8', 'BRANCO'], { s: 'vinhos' }),
  p('felino-malbec-750', 'Vinho Tinto Malbec Felino 750ml', 'vinhos', 'Felino', 750, 187.81, ['vinho', '#1F1418', '#ECECEC', 'MALBEC'], { de: 197.69, s: 'vinhos' }),
  p('reservado-cab-750', 'Vinho Tinto Cabernet Sauvignon Reservado 750ml', 'vinhos', 'Concha y Toro', 750, 47.42, ['vinho', '#3A0F1E', '#F0E7D8', 'TINTO'], { de: 55.79, s: 'vinhos' }),
  // Drinks prontos (EX)
  p('beats-senses-269', 'Beats Senses 269ml', 'drinks', 'Beats', 269, 5.99, ['lata', '#16379B', '#6FB7E9', 'BEATS'], { promo: [6, 5.49], s: 'drinks', img: 'beats-senses-269' }),
  p('beats-red-269', 'Beats Red Mix 269ml', 'drinks', 'Beats', 269, 5.99, ['lata', '#B5122F', '#F08A9B', 'BEATS'], { promo: [6, 5.49], s: 'drinks', img: 'beats-red-269' }),
  p('smirnoff-ice-275', 'Smirnoff Ice 275ml', 'drinks', 'Smirnoff', 275, 8.99, ['longneck', '#E8EEF2', '#C8102E', 'ICE'], { promo: [6, 8.49], s: 'drinks', img: 'smirnoff-ice-275' }),
  p('brutal-fruit-275', 'Brutal Fruit Spritzer 275ml', 'drinks', 'Brutal Fruit', 275, 8.49, ['longneck', '#F29C92', '#FFFFFF', 'BRUTAL'], { s: 'drinks' }),
  // Chopp (EX)
  p('chopp-brahma-30l', 'Chopp Brahma 30L + Chopeira Retornável', 'chopp', 'Brahma', 30000, 489, ['chopeira', '#B5121B', '#FFFFFF', '30L'], { img: 'chopp-brahma-30l' }),
  p('chopp-brahma-50l', 'Chopp Brahma 50L + Chopeira Retornável', 'chopp', 'Brahma', 50000, 749, ['chopeira', '#B5121B', '#FFFFFF', '50L'], { img: 'chopp-brahma-50l' }),
  // Salgadinhos
  p('lays-70', 'Lays Clássica 70g', 'salgadinhos', 'Lays', null, 10.54, ['saco', '#F5C400', '#C8102E', 'BATATA'], { de: 11.09, s: 'snacks', up: 1, img: 'lays-70' }),
  p('doritos-120', 'Doritos Queijo Nacho 120g', 'salgadinhos', 'Doritos', null, 15.67, ['saco', '#A3161C', '#F28C1B', 'NACHO'], { de: 16.49, s: 'snacks', up: 1 }),
  p('doritos-75', 'Doritos Queijo Nacho 75g', 'salgadinhos', 'Doritos', null, 10.44, ['saco', '#A3161C', '#F28C1B', 'NACHO'], { de: 10.99, s: 'snacks', img: 'doritos-75' }),
  p('amendoim-japones', 'Amendoim Japonês Elma Chips 145g', 'salgadinhos', 'Elma Chips', null, 9.99, ['saco', '#D9A300', '#5A3A12', 'JAPONÊS'], { up: 1, img: 'amendoim-japones' }), // EX
  // Churrasco (EX)
  p('carvao-3kg', 'Carvão Vegetal 3kg', 'churrasco', 'Carvão', null, 21.9, ['carvao', '#B48A5A', '#1D1D1B', 'CARVÃO'], { img: 'carvao-3kg' }),
  p('espetinho-carne', 'Espetinho de Carne (5 unidades)', 'churrasco', 'Churrasco', null, 34.9, ['espeto', '#8A4B1E', '#5B2A12', '']),
  p('sal-grosso-1kg', 'Sal Grosso para Churrasco Cisne 1kg', 'churrasco mercadinho', 'Cisne', null, 5.49, ['saco', '#E9EEF1', '#2C7DB8', 'SAL'], { img: 'sal-grosso-1kg' }),
  // Águas e gelo. As duas primeiras nascem INDISPONÍVEIS (regra de estoque).
  p('agua-indaia-500', 'Água Mineral Indaiá 500ml', 'aguas-gelo zero-fit', 'Indaiá', 500, 2.18, ['agua', '#D3E9F5', '#E0661C', 'INDAIÁ'], { de: 2.29, disponivel: false, up: 1 }),
  p('agua-minalba-510', 'Água Sem Gás Minalba 510ml', 'aguas-gelo zero-fit', 'Minalba', 510, 2.79, ['agua', '#BFE3F5', '#1673B8', 'MINALBA'], { disponivel: false, up: 1, img: 'agua-minalba-510' }),
  p('gelo-3kg', 'Saco de Gelo em Cubos - 3kg', 'aguas-gelo churrasco', 'Gelo', null, 10.93, ['gelo', '#DDEBF3', '#2C7DB8', 'GELO'], { de: 12.49, up: 1, img: 'gelo-3kg' }),
  p('sacooler', 'Sacooler com gelo', 'aguas-gelo conveniencia', 'O Pastelão', null, 6.99, ['sacola', '#FFC500', '#1D1D1B', 'PASTELÃO'], { img: 'sacooler' }),
  // Chocolates
  p('lacta-variedades', 'Chocolate Lacta Caixa de Variedades 250g', 'chocolates', 'Lacta', null, 21.56, ['caixa', '#1D3F94', '#FFFFFF', 'BOMBOM'], { de: 22.69, s: 'snacks', img: 'lacta-variedades' }),
  p('bis-100', 'Bis Lacta ao Leite 100g', 'chocolates', 'Lacta', null, 8.49, ['barra', '#1D3F94', '#FFFFFF', 'BIS'], { s: 'snacks', up: 1, img: 'bis-100' }), // EX
  // Sobremesas, sorvetes, mercadinho, conveniência (EX)
  p('pudim', 'Pudim de Leite Individual 120g', 'sobremesas', 'Casa', null, 9.9, ['doce', '#F3C46B', '#8A3B12', '']),
  p('brownie', 'Brownie de Chocolate 80g', 'sobremesas chocolates', 'Casa', null, 8.9, ['doce', '#5B2A12', '#2E1408', ''], { img: 'brownie' }),
  p('kibon-flocos', 'Sorvete Kibon Flocos 1,5L', 'sorvetes', 'Kibon', null, 29.9, ['pote', '#C8202B', '#F7E9CF', 'FLOCOS'], { img: 'kibon-flocos' }),
  p('kibon-napolitano', 'Sorvete Kibon Napolitano 1,5L', 'sorvetes', 'Kibon', null, 29.9, ['pote', '#E58CA5', '#F7E9CF', 'NAPOLIT.'], { img: 'kibon-napolitano' }),
  p('cafe-250', 'Café Melitta Extraforte 250g', 'mercadinho', 'Melitta', null, 16.9, ['caixa', '#7A1F16', '#F3D9A5', 'CAFÉ'], { img: 'cafe-250' }),
  p('leite-1l', 'Leite Integral Paulista 1L', 'mercadinho', 'Paulista', null, 6.49, ['caixa', '#2F7FE0', '#FFFFFF', 'LEITE'], { img: 'leite-1l' }),
  p('copo-300-50', 'Copo Descartável 300ml (50 unidades)', 'conveniencia', 'Descartáveis', null, 8.99, ['copo', '#D8DEE2', '#FFFFFF', ''], { img: 'copo-300-50' }),
  p('guardanapo', 'Guardanapo de Papel (50 folhas)', 'conveniencia mercadinho', 'Descartáveis', null, 3.99, ['caixa', '#EDEFF0', '#7FB2D9', 'PAPEL']),
]

// adicional = valor somado ao frete escolhido (Turbo/Rápida). Começa em zero: edite no Admin.
export const BAIRROS = ['Ponta Verde', 'Jatiúca', 'Pajuçara', 'Poço', 'Mangabeiras', 'Cruz das Almas', 'Jaraguá', 'Centro', 'Ponta da Terra']
  .map((nome, i) => ({
    id: nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ /g, '-'),
    nome, adicional: 0, ativo: true, ordem: i + 1,
  }))

// formato: 'largo' (16:9, topo da home e da categoria) | 'quadrado' (1:1, "Promoções do Pastelão")
// O toque leva à categoria; com produto_id, o card ganha o botão de adicionar.
// 'cupom' é especial: só aparece para quem ainda tem o cupom da 1ª compra.
const b = (id, titulo, formato, img, categoria, produto_id = null, ativo = true) => ({
  id, titulo, subtitulo: null, formato, categoria, produto_id, cor: '#FFC500', arte: null, imagem_url: `img/${img}.webp`, ativo,
})
export const BANNERS = [
  b('pastelao', 'Bebida gelada em minutos', 'largo', 'banner-pastelao', 'cerveja'),
  b('cupom', 'Cupom entrega grátis na 1ª compra', 'largo', 'banner-cupom', null),
  b('sacooler', 'Sacooler com gelo', 'largo', 'banner-sacooler', 'aguas-gelo'),
  // Pausado: a arte anuncia "a partir de R$ 3,99", com água (em falta) e isotônico (fora do catálogo).
  b('verao', 'Fim de ano: verão tá on', 'largo', 'banner-verao', 'aguas-gelo', null, false),
  b('p-combo', 'Combo pronto: whisky + 4 energéticos', 'quadrado', 'promo-combo', 'destilados', 'combo-red-monster'),
  b('p-destilados', 'Destilados 24h', 'quadrado', 'promo-destilados', 'destilados'),
  b('p-sacooler', 'Sacooler gelado', 'quadrado', 'promo-sacooler', 'aguas-gelo', 'sacooler'),
  b('p-turbo', 'Entrega Turbo em até 15 min', 'quadrado', 'promo-turbo', 'cerveja'),
].map((x, i) => ({ ...x, ordem: i + 1 }))
