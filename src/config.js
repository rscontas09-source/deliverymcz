export const LOJA = {
  nome: 'O Pastelão Bebidas 24hrs',
  // Só números com DDI+DDD, ex.: 5582999999999. Mostra o botão de WhatsApp no pedido.
  whatsapp: '',
}

// Só decide o que a tela mostra. Quem protege os dados é o RLS em supabase/schema.sql.
// SHA-256 do e-mail do admin, para o e-mail não ficar exposto no código público do site.
export const ADMIN_HASH = '56f24da73b852e9aa6dc1c5c7b61db723d1137b6868c5ee7d76c3da954c9b545'

export const ENTREGAS = {
  turbo: { nome: 'Turbo', prazo: 'Até 15 minutos', preco: 13.49 },
  rapida: { nome: 'Rápida', prazo: '25 a 35 minutos', preco: 9.49 },
}

export const PAGAMENTOS = {
  mp_pix: { nome: 'Pix', curto: 'Pix', online: true },
  mp_cartao: { nome: 'Cartão de crédito', curto: 'Cartão online', online: true },
  entrega_dinheiro: { nome: 'Dinheiro na entrega', curto: 'Dinheiro', online: false },
  entrega_maquininha: { nome: 'Maquininha na entrega', curto: 'Maquininha', online: false },
}

export const STATUS = {
  novo: { nome: 'Novo', acao: 'Iniciar preparo', proximo: 'em_preparo' },
  em_preparo: { nome: 'Em preparo', acao: 'Saiu para entrega', proximo: 'saiu_entrega' },
  saiu_entrega: { nome: 'Saiu para entrega', acao: 'Marcar entregue', proximo: 'entregue' },
  entregue: { nome: 'Entregue' },
  cancelado: { nome: 'Cancelado' },
}

export const AVISO_PAGAMENTO = 'Indisponível no momento'
export const AVISO_INDISPONIVEL = 'Indisponível no momento devido à alta demanda.'
