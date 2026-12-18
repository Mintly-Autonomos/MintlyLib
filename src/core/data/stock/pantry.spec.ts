import { coverageDays, formatIncrease, pantryCardText, priceIncrease, suggestPurchase } from './pantry'
import { formatStockQty, StockUnit } from './stock-unit'

describe('Despensa: regras', () => {
  it('sugere compra para cobrir 7 dias e ficar no mínimo', () => {
    // 100 g/dia, 300 g em estoque, mínimo 500 g: precisa 700 + 500 − 300 = 900 g
    expect(suggestPurchase({ qtyOnHand: 300, minQty: 500, dailyUse: 100 })).toEqual({ suggestQty: 900, daysLeft: 3 })
  })

  it('não sugere quando o estoque cobre a semana e está acima do mínimo', () => {
    expect(suggestPurchase({ qtyOnHand: 2000, minQty: 500, dailyUse: 100 })).toBeNull()
  })

  it('sem uso, só o mínimo manda', () => {
    expect(suggestPurchase({ qtyOnHand: 100, minQty: 500, dailyUse: 0 })).toEqual({ suggestQty: 400, daysLeft: null })
    expect(suggestPurchase({ qtyOnHand: 0, dailyUse: 0 })).toBeNull()
  })

  it('aumento de preço contra a média das anteriores', () => {
    expect(priceIncrease(0.055, [0.05, 0.05])).toBe(0.1)
    expect(priceIncrease(0.05, [])).toBeNull()
    expect(priceIncrease(0, [0.05])).toBeNull()
  })

  it('giro em dias', () => {
    expect(coverageDays(600, 900, 30)).toBe(20)
    expect(coverageDays(600, 0)).toBeNull()
  })

  it('texto de cada card, com e sem itens', () => {
    const fmt = (q: number, u: StockUnit) => formatStockQty(q, u)
    expect(pantryCardText({ kind: 'buyThisWeek', items: [] }, fmt).title).toBe('Nada urgente para comprar')
    const buy = pantryCardText({
      kind: 'buyThisWeek',
      items: [{ stockItemId: 'a', name: 'Mussarela', unit: StockUnit.Gram, qtyOnHand: 300, minQty: 500, dailyUse: 100, daysLeft: 3, suggestQty: 900, estimatedCost: 40.5 }],
    }, fmt)
    expect(buy.title).toBe('1 insumo para comprar esta semana')
    expect(buy.description).toContain('Mussarela: dura mais 3 dias')
    expect(buy.description).toContain('R$ 40,50')
    const exp = pantryCardText({
      kind: 'useBeforeExpiry',
      items: [{ lotId: 'l', stockItemId: 'a', name: 'Tomate', unit: StockUnit.Gram, qtyRemaining: 1000, expiresAt: '2026-12-18', daysLeft: 1, value: 8, dishes: ['Pizza', 'Salada'] }],
    }, fmt)
    expect(exp.description).toContain('vence amanhã')
    expect(exp.description).toContain('Pizza e Salada')
    const price = pantryCardText({
      kind: 'priceUp',
      items: [{ stockItemId: 'a', name: 'Óleo', unit: StockUnit.Milliliter, lastUnitCost: 0.011, previousUnitCost: 0.01, increase: 0.1 }],
    }, fmt)
    expect(price.title).toBe('Óleo ficou 10% mais caro')
    expect(formatIncrease(0.1111)).toBe('11,1%')
    expect(pantryCardText({ kind: 'wasteMonth', value: 0, prevValue: 0, items: [] }, fmt).title).toBe('Sem desperdício no mês')
  })
})
