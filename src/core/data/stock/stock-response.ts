import type { Infer } from '@ascendance-hub/sapphire-core'
import type { StockUnit } from './stock-unit'
import type { StockItem, StockMove, StockPurchase } from './stock-entity'
import type {
  stockItemInsertSchema,
  stockItemUpdateSchema,
} from './stock-item-schema'
import type { stockPurchaseInsertSchema, stockPurchaseItemInputSchema } from './stock-purchase-schema'
import type { stockAdjustmentInsertSchema } from './stock-move-schema'

export type StockItemInsertRequest = Infer<typeof stockItemInsertSchema>
export type StockItemUpdateRequest = Infer<typeof stockItemUpdateSchema>
export type StockPurchaseItemRequest = Infer<typeof stockPurchaseItemInputSchema>
export type StockPurchaseInsertRequest = Infer<typeof stockPurchaseInsertSchema>
export type StockAdjustmentRequest = Infer<typeof stockAdjustmentInsertSchema>

export interface StockActionResult {
  message: string
}

/** Resposta de POST /stock/purchases: a compra e, quando lançada, a saída em Movimentações. */
export interface StockPurchaseResult {
  purchase: StockPurchase
  movementId?: string
}

/** Resposta de POST /stock/adjustments. */
export interface StockAdjustmentResult {
  move: StockMove
  item: StockItem
}

/** Lote vencendo ou vencido (GET /stock/alerts). */
export interface StockLotAlert {
  lotId: string
  stockItemId: string
  name: string
  unit: StockUnit
  qtyRemaining: number
  expiresAt: string | Date
  /** 0 = vence hoje; negativo = venceu há N dias. */
  daysLeft: number
  /** Quanto o lote vale a custo (o que se perde se vencer). */
  value: number
}

/** Insumo abaixo do estoque mínimo (GET /stock/alerts). */
export interface StockLowAlert {
  stockItemId: string
  name: string
  unit: StockUnit
  qtyOnHand: number
  minQty: number
}

/** GET /stock/alerts. */
export interface StockAlerts {
  alertDays: number
  expiring: StockLotAlert[]
  expired: StockLotAlert[]
  lowStock: StockLowAlert[]
}

/** Filtro de GET /stock/items. */
export interface StockItemFilter {
  name?: string
  group?: string
  status?: string
  page?: number
  size?: number
}

/** Filtro de GET /stock/purchases. */
export interface StockPurchaseFilter {
  stockItemId?: string
  from?: string
  to?: string
  page?: number
  size?: number
}
