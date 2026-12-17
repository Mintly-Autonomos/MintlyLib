import { Sapphire } from '@ascendance-hub/sapphire-core'
import { auditSchema } from '../common/audit'
import { PaymentMethod, MovementStatus } from '../financial/financial-movement-schema'
import { PurchaseUnit, StockUnit } from './stock-unit'

const s = new Sapphire()

/** Máximo de itens numa compra (uma nota de fornecedor grande). */
export const STOCK_PURCHASE_ITEMS_MAX = 60

export enum StockPurchaseStatus {
  Active = 'active',
  Cancelled = 'cancelled',
}

/** Item da compra, como o cliente ENVIA. */
export const stockPurchaseItemInputSchema = s.object({
  stockItemId: s.string(),
  /** Quantidade na unidade da compra (ex.: 10 kg). */
  qty: s.number().positive({ message: 'A quantidade comprada precisa ser maior que zero.' }),
  purchaseUnit: s.type().enum(PurchaseUnit),
  /** Valor gasto neste item (sem frete). O custo por unidade sai daqui: R$ 1.000 / 10 kg = R$ 100/kg. */
  total: s.number().min(0, { message: 'O valor não pode ser negativo.' }),
  /** Vencimento do lote. Ausente = não perecível (ou não informado). */
  expiresAt: s.date().coerce().optional(),
  note: s.string().max(200).optional(),
})

/**
 * Corpo de POST /stock/purchases. Frete e transporte são SEMPRE informados (0 quando não teve): a tela pergunta
 * os dois, e o dado alimenta a comparação de fornecedores. Os dois entram no custo dos lotes, rateados pelo valor.
 *
 * `registerMovement` (padrão true) lança a saída de dinheiro em Movimentações na mesma operação; false serve
 * para o estoque inicial (o que já estava na despensa antes do Mintly), que não é despesa nova.
 */
export const stockPurchaseInsertSchema = s.object({
  date: s.date().coerce(),
  supplierName: s.string().max(80).optional(),
  items: s.array(stockPurchaseItemInputSchema)
    .min(1, { message: 'Inclua pelo menos um item na compra.' })
    .max(STOCK_PURCHASE_ITEMS_MAX, { message: `No máximo ${STOCK_PURCHASE_ITEMS_MAX} itens por compra.` }),
  /** Frete cobrado pelo fornecedor (0 = sem frete). */
  freight: s.number().min(0, { message: 'O frete não pode ser negativo.' }),
  /** Transporte por conta do restaurante: aplicativo, combustível, carreto (0 = nenhum). */
  transportCost: s.number().min(0, { message: 'O transporte não pode ser negativo.' }),
  registerMovement: s.boolean().optional(),
  /** Obrigatórios quando `registerMovement` não é false: de onde saiu o dinheiro e em que categoria. */
  accountId: s.string().optional(),
  categoryId: s.string().optional(),
  subcategoryId: s.string().optional(),
  paymentMethod: s.type().enum(PaymentMethod).optional(),
  /** Pago agora (padrão) ou a pagar (boleto do fornecedor). */
  status: s.type().enum(MovementStatus).optional(),
  dueDate: s.date().coerce().optional(),
  note: s.string().max(500).optional(),
})

/** Item da compra como fica GUARDADO: cópia do insumo no dia e o custo calculado. */
export const stockPurchaseItemSchema = s.object({
  stockItemId: s.string(),
  name: s.string(),
  unit: s.type().enum(StockUnit),
  qty: s.number().positive(),
  purchaseUnit: s.type().enum(PurchaseUnit),
  /** Quantidade convertida para a unidade-base. */
  qtyBase: s.number().positive(),
  total: s.number().min(0),
  /** Frete + transporte que couberam a este item. */
  extraCost: s.number().min(0),
  unitCost: s.number().min(0),
  unitCostNoFreight: s.number().min(0),
  expiresAt: s.date().coerce().optional(),
  note: s.string().max(200).optional(),
  lotId: s.string(),
})

/** Compra de insumos (coleção `stock_purchases`). */
export const stockPurchaseSchema = s.object({
  restaurantId: s.string(),
  date: s.date().coerce(),
  supplierName: s.string().max(80).optional(),
  items: s.array(stockPurchaseItemSchema),
  itemsTotal: s.number().min(0),
  freight: s.number().min(0),
  transportCost: s.number().min(0),
  /** Itens + frete + transporte: o valor da saída em Movimentações. */
  total: s.number().min(0),
  /** Saída lançada em Movimentações. Ausente = estoque inicial (sem lançamento). */
  movementId: s.string().optional(),
  status: s.type().enum(StockPurchaseStatus),
  note: s.string().max(500).optional(),
  audit: auditSchema,
})
