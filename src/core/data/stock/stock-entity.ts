import type { Infer } from '@ascendance-hub/sapphire-core'
import { Entity } from '../api/entity'
import { stockItemSchema } from './stock-item-schema'
import { stockLotSchema } from './stock-lot-schema'
import { stockPurchaseSchema } from './stock-purchase-schema'
import { stockMoveSchema } from './stock-move-schema'

export type StockItem = Infer<typeof stockItemSchema> & Entity
export type StockLot = Infer<typeof stockLotSchema> & Entity
export type StockPurchase = Infer<typeof stockPurchaseSchema> & Entity
export type StockMove = Infer<typeof stockMoveSchema> & Entity
