import { Sapphire } from '@ascendance-hub/sapphire-core'
import type { Infer } from '@ascendance-hub/sapphire-core'

const s = new Sapphire()

/**
 * Pedidos (fase 2, parte 8a). Os aparelhos do salão e da cozinha entram com o código do restaurante e um PIN, num
 * login próprio (`operation_accesses`, outro "tenant" de token): a v1 não conhece esses usuários. O pedido segue
 * recebido → em preparo → pronto; a baixa de estoque acontece no "em preparo" e o "pago" (só o caixa marca) gera a
 * venda nas Movimentações, sem baixar o estoque de novo.
 */
export const OPERATION_ROLES = ['table', 'waiter', 'kitchen', 'cashier'] as const
export type OperationRole = typeof OPERATION_ROLES[number]

export const OPERATION_ROLE_LABEL: Record<OperationRole, string> = {
  table: 'Mesa',
  waiter: 'Garçom',
  kitchen: 'Cozinha',
  cashier: 'Caixa',
}

export const ORDER_STATUSES = ['received', 'preparing', 'ready', 'cancelled'] as const
export type OrderStatus = typeof ORDER_STATUSES[number]

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  received: 'Recebido',
  preparing: 'Em preparo',
  ready: 'Pronto',
  cancelled: 'Cancelado',
}

/** Formas de pagamento no caixa (as mesmas das Movimentações). */
export const ORDER_PAYMENT_METHODS = ['cash', 'debit', 'credit', 'pix'] as const
export type OrderPaymentMethod = typeof ORDER_PAYMENT_METHODS[number]

export const ORDER_PAYMENT_LABEL: Record<OrderPaymentMethod, string> = {
  cash: 'Dinheiro',
  debit: 'Débito',
  credit: 'Crédito',
  pix: 'Pix',
}

/** PIN dos aparelhos: 6 dígitos. */
export const OPERATION_PIN_LENGTH = 6
/** De quanto em quanto tempo o aparelho consulta os pedidos (a API da Vercel não segura conexão longa). */
export const ORDER_POLL_SECONDS = 5
export const ORDER_ITEMS_MAX = 60
export const ORDER_NOTE_MAX = 140

// ── O que cada tipo de aparelho pode fazer ───────────────────────────────────

/** Fazer pedido: mesa (só a própria), garçom e caixa. */
export const canCreateOrder = (role: OperationRole): boolean => role !== 'kitchen'
/** Ver os pedidos do dia de todo mundo (a mesa vê só os seus). */
export const canSeeAllOrders = (role: OperationRole): boolean => role !== 'table'
/** Mudar o status, editar qualquer pedido e chamar o aparelho que fez o pedido. */
export const canManageOrders = (role: OperationRole): boolean => role === 'kitchen' || role === 'cashier'
/** Marcar como pago: só o caixa. A mesa nunca. */
export const canMarkPaid = (role: OperationRole): boolean => role === 'cashier'

/** Próximos status possíveis a partir de um status (para a fila da cozinha e do caixa). */
export function nextOrderStatuses (status: OrderStatus): OrderStatus[] {
  switch (status) {
    case 'received': return ['preparing', 'cancelled']
    case 'preparing': return ['ready', 'received', 'cancelled']
    case 'ready': return ['preparing', 'cancelled']
    case 'cancelled': return []
  }
}

/** Total do pedido em reais, com 2 casas. */
export function orderTotal (items: Array<{ unitPrice: number, qty: number }>): number {
  return Math.round(items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0) * 100) / 100
}

// ── Schemas ─────────────────────────────────────────────────────────────────

export const operationAccessCreateSchema = s.object({
  role: s.type().enum([...OPERATION_ROLES]),
  name: s.string().min(1, { message: 'Dê um nome para o aparelho.' }).max(40),
  /** Nome da mesa (só para o tipo mesa). */
  table: s.string().max(20).optional(),
})
export type OperationAccessCreateRequest = Infer<typeof operationAccessCreateSchema>

export const operationLoginSchema = s.object({
  restaurantCode: s.string().min(3, { message: 'Informe o código do restaurante.' }),
  pin: s.string().regex(/^\d{6}$/, { message: 'O PIN tem 6 números.' }),
})
export type OperationLoginRequest = Infer<typeof operationLoginSchema>

export const orderItemInputSchema = s.object({
  menuItemId: s.string().min(1),
  qty: s.number().int().min(1).max(99),
  note: s.string().max(ORDER_NOTE_MAX).optional(),
})
export type OrderItemInput = Infer<typeof orderItemInputSchema>

export const orderCreateSchema = s.object({
  /** Mesa: o aparelho de mesa sempre usa a própria (o que vier aqui é ignorado). */
  table: s.string().max(20).optional(),
  items: s.array(orderItemInputSchema).min(1, { message: 'Escolha pelo menos um prato.' }).max(ORDER_ITEMS_MAX),
  note: s.string().max(ORDER_NOTE_MAX).optional(),
})
export type OrderCreateRequest = Infer<typeof orderCreateSchema>

export const orderItemsUpdateSchema = s.object({
  items: s.array(orderItemInputSchema).min(1, { message: 'O pedido precisa de pelo menos um prato. Para tirar tudo, cancele o pedido.' }).max(ORDER_ITEMS_MAX),
})
export type OrderItemsUpdateRequest = Infer<typeof orderItemsUpdateSchema>

export const orderStatusSchema = s.object({
  status: s.type().enum([...ORDER_STATUSES]),
})
export type OrderStatusRequest = Infer<typeof orderStatusSchema>

export const orderCallSchema = s.object({
  message: s.string().min(1, { message: 'Escreva a mensagem.' }).max(ORDER_NOTE_MAX),
})
export type OrderCallRequest = Infer<typeof orderCallSchema>

export const orderPaySchema = s.object({
  method: s.type().enum([...ORDER_PAYMENT_METHODS]),
})
export type OrderPayRequest = Infer<typeof orderPaySchema>

export const operationSettingsSchema = s.object({
  accountId: s.string().min(1, { message: 'Escolha a conta que recebe.' }),
  categoryId: s.string().min(1, { message: 'Escolha a categoria das vendas.' }),
})
export type OperationSettingsRequest = Infer<typeof operationSettingsSchema>

// ── Respostas ───────────────────────────────────────────────────────────────

export interface OperationAccessPublic {
  id: string
  role: OperationRole
  name: string
  table: string | null
  active: boolean
  createdAt: Date
  lastSeenAt: Date | null
}

/** Criar o aparelho ou gerar PIN novo: o PIN aparece só nesta resposta. */
export interface OperationAccessWithPin {
  access: OperationAccessPublic
  pin: string
}

export interface OperationSettings {
  accountId: string
  categoryId: string
}

/** GET /restaurants/me/operation — o que o dono vê em Minha conta. */
export interface RestaurantOperationView {
  /** Código do restaurante (o mesmo da contabilidade): o aparelho entra com ele e o PIN. */
  code: string
  accesses: OperationAccessPublic[]
  settings: OperationSettings | null
}

export interface OperationSession {
  id: string
  role: OperationRole
  name: string
  table: string | null
  restaurant: { id: string, name: string }
}

export interface OperationLoginResult {
  accessToken: string
  refreshToken: string
  access: OperationSession
}

export interface OperationMenuItem {
  id: string
  name: string
  price: number
  category: string | null
  hasPhoto: boolean
}

export interface OrderItem {
  menuItemId: string
  name: string
  unitPrice: number
  qty: number
  note: string | null
}

export interface OrderCall {
  id: string
  message: string
  at: Date
  byName: string
  readAt: Date | null
}

export interface Order {
  id: string
  /** Número do dia (recomeça todo dia, no fuso de São Paulo). */
  number: number
  day: string
  table: string | null
  status: OrderStatus
  items: OrderItem[]
  total: number
  note: string | null
  createdBy: { accessId: string, role: OperationRole, name: string }
  createdAt: Date
  updatedAt: Date
  paid: { method: OrderPaymentMethod, at: Date, byName: string, movementId: string } | null
  calls: OrderCall[]
}

/** Chamada para este aparelho (sininho), com o pedido de onde veio. */
export interface OperationCall extends OrderCall {
  orderId: string
  orderNumber: number
  table: string | null
}
