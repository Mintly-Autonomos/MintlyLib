import { allocateExtraCosts, daysUntilExpiry, expiryState, itemUnitCosts, pickFefo, sortFefo, summarizeLots } from './stock-rules'
import { PurchaseUnit, StockUnit, displayUnitOf, formatStockQty, formatUnitCost, purchaseUnitsFor, toBaseQty } from './stock-unit'

describe('unidades', () => {
  it('converte a compra para a unidade-base', () => {
    expect(toBaseQty(10, PurchaseUnit.Kg, StockUnit.Gram)).toBe(10000)
    expect(toBaseQty(1.5, PurchaseUnit.L, StockUnit.Milliliter)).toBe(1500)
    expect(toBaseQty(250, PurchaseUnit.G, StockUnit.Gram)).toBe(250)
    expect(toBaseQty(12, PurchaseUnit.Un, StockUnit.Unit)).toBe(12)
  })

  it('recusa unidade que não combina com o insumo', () => {
    expect(toBaseQty(1, PurchaseUnit.Kg, StockUnit.Milliliter)).toBeNull()
    expect(toBaseQty(1, PurchaseUnit.Un, StockUnit.Gram)).toBeNull()
  })

  it('lista as unidades de compra por base e a unidade de leitura', () => {
    expect(purchaseUnitsFor(StockUnit.Gram)).toEqual([PurchaseUnit.Kg, PurchaseUnit.G])
    expect(purchaseUnitsFor(StockUnit.Unit)).toEqual([PurchaseUnit.Un])
    expect(displayUnitOf(StockUnit.Gram)).toEqual({ unit: 'kg', factor: 1000 })
    expect(displayUnitOf(StockUnit.Unit)).toEqual({ unit: 'un', factor: 1 })
  })
})

describe('exibição (custo sempre com 2 casas)', () => {
  it('quantidade legível', () => {
    expect(formatStockQty(10000, StockUnit.Gram)).toBe('10 kg')
    expect(formatStockQty(250, StockUnit.Gram)).toBe('250 g')
    expect(formatStockQty(1500, StockUnit.Milliliter)).toBe('1,5 L')
    expect(formatStockQty(12, StockUnit.Unit)).toBe('12 un')
  })

  it('custo por kg, L ou un com 2 casas', () => {
    expect(formatUnitCost(0.1, StockUnit.Gram).replace(/\s/g, ' ')).toBe('R$ 100,00/kg')
    expect(formatUnitCost(0.011111, StockUnit.Gram).replace(/\s/g, ' ')).toBe('R$ 11,11/kg')
    expect(formatUnitCost(0.333333, StockUnit.Unit).replace(/\s/g, ' ')).toBe('R$ 0,33/un')
  })
})

describe('custo da compra', () => {
  it('R$ 1.000 em 10 kg = R$ 100/kg (R$ 0,10/g)', () => {
    const qty = toBaseQty(10, PurchaseUnit.Kg, StockUnit.Gram) as number
    expect(itemUnitCosts(1000, 0, qty)).toEqual({ unitCost: 0.1, unitCostNoFreight: 0.1 })
  })

  it('rateia frete pelo valor e a soma fecha exatamente', () => {
    const shares = allocateExtraCosts([100, 200, 0.01], 10)
    expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(10, 10)
    expect(shares[1]).toBeGreaterThan(shares[0] as number)
  })

  it('sem valor nos itens, divide o frete igual', () => {
    expect(allocateExtraCosts([0, 0], 5)).toEqual([2.5, 2.5])
  })

  it('sem frete, nada a ratear', () => {
    expect(allocateExtraCosts([10, 20], 0)).toEqual([0, 0])
    expect(allocateExtraCosts([], 10)).toEqual([])
  })

  it('custo com frete e sem frete', () => {
    expect(itemUnitCosts(100, 20, 1000)).toEqual({ unitCost: 0.12, unitCostNoFreight: 0.1 })
  })
})

describe('FEFO', () => {
  const lots = [
    { _id: 'novo', qtyRemaining: 1000, unitCost: 0.012, expiresAt: '2026-12-30', receivedAt: '2026-12-15' },
    { _id: 'sem-validade', qtyRemaining: 500, unitCost: 0.01, expiresAt: null, receivedAt: '2026-12-01' },
    { _id: 'velho', qtyRemaining: 300, unitCost: 0.01, expiresAt: '2026-12-20', receivedAt: '2026-12-10' },
  ]

  it('consome primeiro o lote que vence primeiro; sem validade por último', () => {
    expect(sortFefo(lots).map((l) => l._id)).toEqual(['velho', 'novo', 'sem-validade'])
  })

  it('divide a saída entre lotes e calcula o valor a custo', () => {
    const pick = pickFefo(lots, 500)
    expect(pick.allocations).toEqual([
      { lotId: 'velho', qty: 300, unitCost: 0.01 },
      { lotId: 'novo', qty: 200, unitCost: 0.012 },
    ])
    expect(pick.missing).toBe(0)
    expect(pick.value).toBe(5.4)
  })

  it('informa o que faltou quando o estoque não basta', () => {
    expect(pickFefo(lots, 2000).missing).toBe(200)
  })

  it('saldo e custo médio ponderado', () => {
    expect(summarizeLots(lots)).toEqual({ qtyOnHand: 1800, avgUnitCost: 0.011111, value: 20 })
    expect(summarizeLots([])).toEqual({ qtyOnHand: 0, avgUnitCost: 0, value: 0 })
  })
})

describe('vencimento (dia de São Paulo)', () => {
  // 17/12 às 01:00 UTC ainda é 16/12 em São Paulo.
  const now = new Date('2026-12-17T01:00:00.000Z')

  it('conta os dias pelo calendário de São Paulo', () => {
    expect(daysUntilExpiry('2026-12-16T00:00:00.000Z', now)).toBe(0)
    expect(daysUntilExpiry('2026-12-19T00:00:00.000Z', now)).toBe(3)
    expect(daysUntilExpiry('2026-12-15T00:00:00.000Z', now)).toBe(-1)
  })

  it('vencido, vencendo ou ok', () => {
    expect(expiryState('2026-12-15', 3, now)).toBe('expired')
    expect(expiryState('2026-12-16', 3, now)).toBe('expiring')
    expect(expiryState('2026-12-19', 3, now)).toBe('expiring')
    expect(expiryState('2026-12-20', 3, now)).toBe('ok')
  })
})
