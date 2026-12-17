import { Sapphire } from '@ascendance-hub/sapphire-core'
import { RecordStatus } from '../common/status'
import { auditSchema } from '../common/audit'
import { StockUnit } from './stock-unit'

const s = new Sapphire()

/** Dias antes do vencimento em que o lote entra nos avisos (padrão; o restaurante pode mudar). */
export const STOCK_EXPIRY_ALERT_DAYS = 3

/**
 * Insumo do estoque (coleção `stock_items`, fase 2). Quantidades e custos na unidade-base (`unit`).
 * `qtyOnHand` e `avgUnitCost` são CACHE dos lotes abertos, recalculados pela API a cada entrada/saída: a fonte da
 * verdade são os lotes (`stock_lots`).
 */
export const stockItemSchema = s.object({
  restaurantId: s.string(),
  name: s.string().max(80),
  unit: s.type().enum(StockUnit),
  /** Grupo livre (Hortifrúti, Carnes, Bebidas, Embalagens…). */
  group: s.string().max(40).optional(),
  /** Abaixo disto (na unidade-base) o insumo entra no aviso "hora de comprar". 0 = sem aviso. */
  minQty: s.number().min(0).default(0),
  note: s.string().max(500).optional(),
  status: s.type().enum(RecordStatus),
  /** Saldo somado dos lotes abertos (unidade-base). */
  qtyOnHand: s.number().default(0),
  /** Custo médio por unidade-base dos lotes abertos, com frete rateado. */
  avgUnitCost: s.number().min(0).default(0),
  /** Custo por unidade-base da última compra (com frete). */
  lastUnitCost: s.number().min(0).optional(),
  lastPurchaseAt: s.date().coerce().optional(),
  audit: auditSchema,
})

/** Corpo de POST /stock/items. */
export const stockItemInsertSchema = s.object({
  name: s.string().min(1, { message: 'Informe o nome do insumo.' }).max(80, { message: 'O nome deve ter no máximo 80 caracteres.' }),
  unit: s.type().enum(StockUnit),
  group: s.string().max(40).optional(),
  minQty: s.number().min(0, { message: 'O estoque mínimo não pode ser negativo.' }).optional(),
  note: s.string().max(500).optional(),
})

/** Corpo de PATCH /stock/items/:id. A unidade não muda depois do cadastro (os lotes já estão nela). */
export const stockItemUpdateSchema = s.object({
  name: s.string().min(1, { message: 'Informe o nome do insumo.' }).max(80, { message: 'O nome deve ter no máximo 80 caracteres.' }),
  group: s.string().max(40),
  minQty: s.number().min(0, { message: 'O estoque mínimo não pode ser negativo.' }),
  note: s.string().max(500),
}).partial()
