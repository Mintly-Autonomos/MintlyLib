import {
  canCreateOrder,
  canManageOrders,
  canMarkPaid,
  canSeeAllOrders,
  canStartCheckout,
  mercadoPagoConnectSchema,
  ORDER_PAID_LABEL,
  ORDER_PAID_METHODS,
  nextOrderStatuses,
  operationLoginSchema,
  orderCreateSchema,
  orderTotal,
} from './order'

describe('pedidos (fase 2, parte 8a)', () => {
  it('o que cada aparelho pode fazer: a mesa nunca marca como pago', () => {
    expect(canMarkPaid('table')).toBe(false)
    expect(canMarkPaid('waiter')).toBe(false)
    expect(canMarkPaid('kitchen')).toBe(false)
    expect(canMarkPaid('cashier')).toBe(true)
    expect(canCreateOrder('kitchen')).toBe(false)
    expect(canCreateOrder('table')).toBe(true)
    expect(canSeeAllOrders('table')).toBe(false)
    expect(canSeeAllOrders('waiter')).toBe(true)
    expect(canManageOrders('waiter')).toBe(false)
    expect(canManageOrders('kitchen')).toBe(true)
  })

  it('pagamento na mesa (8b): mesa, garçom e caixa geram o link; a forma mercadopago não é escolha do caixa', () => {
    expect(canStartCheckout('table')).toBe(true)
    expect(canStartCheckout('waiter')).toBe(true)
    expect(canStartCheckout('cashier')).toBe(true)
    expect(canStartCheckout('kitchen')).toBe(false)
    expect(ORDER_PAID_METHODS).toEqual(['cash', 'debit', 'credit', 'pix', 'mercadopago'])
    expect(ORDER_PAID_LABEL.mercadopago).toBe('Mercado Pago')
    expect(ORDER_PAID_LABEL.pix).toBe('Pix')
  })

  it('conexão do Mercado Pago pede code e state', () => {
    expect(mercadoPagoConnectSchema.safeParse({ code: 'TG-1', state: 'abc' }).success).toBe(true)
    expect(mercadoPagoConnectSchema.safeParse({ code: '', state: 'abc' }).success).toBe(false)
    expect(mercadoPagoConnectSchema.safeParse({ code: 'TG-1' }).success).toBe(false)
  })

  it('status seguintes', () => {
    expect(nextOrderStatuses('received')).toEqual(['preparing', 'cancelled'])
    expect(nextOrderStatuses('preparing')).toEqual(['ready', 'received', 'cancelled'])
    expect(nextOrderStatuses('ready')).toEqual(['preparing', 'cancelled'])
    expect(nextOrderStatuses('cancelled')).toEqual([])
  })

  it('total com 2 casas', () => {
    expect(orderTotal([{ unitPrice: 12.5, qty: 3 }, { unitPrice: 8.9, qty: 1 }])).toBe(46.4)
    expect(orderTotal([{ unitPrice: 0.1, qty: 3 }])).toBe(0.3)
  })

  it('PIN tem 6 números e o pedido precisa de prato', () => {
    expect(operationLoginSchema.safeParse({ restaurantCode: 'RST-ABC234', pin: '12345' }).success).toBe(false)
    expect(operationLoginSchema.safeParse({ restaurantCode: 'RST-ABC234', pin: '123456' }).success).toBe(true)
    expect(orderCreateSchema.safeParse({ items: [] }).success).toBe(false)
    expect(orderCreateSchema.safeParse({ items: [{ menuItemId: 'm1', qty: 0 }] }).success).toBe(false)
    expect(orderCreateSchema.safeParse({ table: '4', items: [{ menuItemId: 'm1', qty: 2, note: 'sem cebola' }] }).success).toBe(true)
  })
})
