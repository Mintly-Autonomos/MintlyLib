import { stockItemInsertSchema, stockItemSchema, stockItemUpdateSchema } from './stock-item-schema'
import { stockPurchaseInsertSchema } from './stock-purchase-schema'
import { stockAdjustmentInsertSchema, StockMoveKind } from './stock-move-schema'
import { PurchaseUnit, StockUnit } from './stock-unit'
import { RecordStatus } from '../common/status'

const at = new Date('2026-12-17T00:00:00.000Z')

describe('insumo', () => {
  it('aceita o cadastro mínimo e o documento completo', () => {
    expect(stockItemInsertSchema.safeParse({ name: 'Tomate', unit: StockUnit.Gram }).success).toBe(true)
    expect(stockItemSchema.safeParse({
      restaurantId: 'r1',
      name: 'Tomate',
      unit: StockUnit.Gram,
      status: RecordStatus.Active,
      qtyOnHand: 1000,
      avgUnitCost: 0.01,
      minQty: 500,
      audit: { createdAt: at, updatedAt: at },
    }).success).toBe(true)
  })

  it('recusa nome vazio, unidade desconhecida e mínimo negativo', () => {
    expect(stockItemInsertSchema.safeParse({ name: '', unit: StockUnit.Gram }).success).toBe(false)
    expect(stockItemInsertSchema.safeParse({ name: 'Tomate', unit: 'kg' }).success).toBe(false)
    expect(stockItemInsertSchema.safeParse({ name: 'Tomate', unit: StockUnit.Gram, minQty: -1 }).success).toBe(false)
  })

  it('edição não aceita trocar a unidade', () => {
    const r = stockItemUpdateSchema.safeParse({ unit: StockUnit.Unit })
    expect(r.success && (r.data as any).unit).toBeFalsy()
  })
})

describe('compra', () => {
  const compra = {
    date: '2026-12-17',
    supplierName: 'Ceasa',
    items: [{ stockItemId: 'i1', qty: 10, purchaseUnit: PurchaseUnit.Kg, total: 1000, expiresAt: '2026-12-24' }],
    freight: 30,
    transportCost: 0,
  }

  it('aceita a compra com frete e vencimento', () => {
    const r = stockPurchaseInsertSchema.safeParse(compra)
    expect(r.success).toBe(true)
    expect(r.success && r.data.items[0]?.expiresAt).toBeInstanceOf(Date)
  })

  it('frete e transporte são obrigatórios (0 quando não teve)', () => {
    const { freight, ...semFrete } = compra
    expect(freight).toBe(30)
    expect(stockPurchaseInsertSchema.safeParse(semFrete).success).toBe(false)
  })

  it('recusa compra sem itens e quantidade zero', () => {
    expect(stockPurchaseInsertSchema.safeParse({ ...compra, items: [] }).success).toBe(false)
    expect(stockPurchaseInsertSchema.safeParse({ ...compra, items: [{ ...compra.items[0], qty: 0 }] }).success).toBe(false)
  })
})

describe('ajuste', () => {
  it('aceita perda e contagem; recusa quantidade negativa', () => {
    expect(stockAdjustmentInsertSchema.safeParse({ stockItemId: 'i1', kind: StockMoveKind.Loss, qty: 200 }).success).toBe(true)
    expect(stockAdjustmentInsertSchema.safeParse({ stockItemId: 'i1', kind: StockMoveKind.Count, qty: 0 }).success).toBe(true)
    expect(stockAdjustmentInsertSchema.safeParse({ stockItemId: 'i1', kind: StockMoveKind.Loss, qty: -1 }).success).toBe(false)
  })
})
