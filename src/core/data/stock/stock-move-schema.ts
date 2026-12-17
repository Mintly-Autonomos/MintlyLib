import { Sapphire } from '@ascendance-hub/sapphire-core'
import { auditSchema } from '../common/audit'

const s = new Sapphire()

/** Tipo de entrada/saída do estoque (histórico em `stock_moves`). */
export enum StockMoveKind {
  /** Entrada por compra. */
  Purchase = 'purchase',
  /** Compra cancelada: os lotes dela saem. */
  PurchaseCancel = 'purchaseCancel',
  /** Saída pela venda de pratos (ficha técnica). */
  Sale = 'sale',
  /** Venda cancelada: o que saiu volta. */
  SaleCancel = 'saleCancel',
  /** Perda ou quebra. */
  Loss = 'loss',
  /** Descarte de lote vencido. */
  Expired = 'expired',
  /** Uso fora da ficha (refeição da equipe, teste de receita). */
  Consumption = 'consumption',
  /** Contagem de inventário: acerta o saldo para o que foi contado. */
  Count = 'count',
}

/** Ajustes que a pessoa lança à mão (os outros tipos o sistema gera). */
export const STOCK_ADJUSTMENT_KINDS = [StockMoveKind.Loss, StockMoveKind.Expired, StockMoveKind.Consumption, StockMoveKind.Count] as const
export type StockAdjustmentKind = typeof STOCK_ADJUSTMENT_KINDS[number]

export const STOCK_MOVE_KIND_LABEL: Record<StockMoveKind, string> = {
  [StockMoveKind.Purchase]: 'Compra',
  [StockMoveKind.PurchaseCancel]: 'Compra cancelada',
  [StockMoveKind.Sale]: 'Venda',
  [StockMoveKind.SaleCancel]: 'Venda cancelada',
  [StockMoveKind.Loss]: 'Perda ou quebra',
  [StockMoveKind.Expired]: 'Vencido descartado',
  [StockMoveKind.Consumption]: 'Consumo interno',
  [StockMoveKind.Count]: 'Contagem de estoque',
}

/**
 * Corpo de POST /stock/adjustments.
 * - perda, vencido, consumo: `qty` é QUANTO SAIU (unidade-base). Vencido com `lotId` descarta daquele lote.
 * - contagem: `qty` é QUANTO HÁ agora; o sistema lança a diferença.
 */
export const stockAdjustmentInsertSchema = s.object({
  stockItemId: s.string(),
  kind: s.type().enum(StockMoveKind),
  qty: s.number().min(0, { message: 'A quantidade não pode ser negativa.' }),
  lotId: s.string().optional(),
  note: s.string().max(200).optional(),
})

/** Pedaço de um lote consumido (ou devolvido) por uma movimentação. */
export const stockMoveLotSchema = s.object({
  lotId: s.string(),
  qty: s.number(),
  unitCost: s.number().min(0),
})

/** Entrada/saída do estoque (coleção `stock_moves`). `qty` e `value` com sinal: negativo = saiu. */
export const stockMoveSchema = s.object({
  restaurantId: s.string(),
  stockItemId: s.string(),
  kind: s.type().enum(StockMoveKind),
  qty: s.number(),
  /** Valor a custo (soma de qty × custo de cada lote). */
  value: s.number(),
  lots: s.array(stockMoveLotSchema),
  /** Compra, venda (movimentação) ou pedido que originou. */
  refId: s.string().optional(),
  /**
   * Venda que pediu mais do que havia no estoque: quanto faltou (unidade-base). A venda NÃO é barrada (o
   * restaurante vendeu de fato); o saldo fica em zero e o aviso aparece para a pessoa conferir ou contar.
   */
  missingQty: s.number().min(0).optional(),
  date: s.date().coerce(),
  note: s.string().max(200).optional(),
  audit: auditSchema,
})
