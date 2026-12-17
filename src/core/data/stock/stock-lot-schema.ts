import { Sapphire } from '@ascendance-hub/sapphire-core'
import { auditSchema } from '../common/audit'

const s = new Sapphire()

/**
 * Lote (coleção `stock_lots`): cada item de uma compra vira um lote, com o próprio vencimento e custo. Assim o
 * tomate comprado dia 1 avisa que está vencendo enquanto o comprado dia 10 segue válido. A saída consome em FEFO
 * (vence primeiro, sai primeiro). Lote com `qtyRemaining` 0 fica guardado como histórico.
 */
export const stockLotSchema = s.object({
  restaurantId: s.string(),
  stockItemId: s.string(),
  /** Compra que criou o lote. Ausente em lote de ajuste (ex.: contagem acima do saldo). */
  purchaseId: s.string().optional(),
  qtyInitial: s.number().min(0),
  qtyRemaining: s.number().min(0),
  /** Custo por unidade-base com frete e transporte rateados. */
  unitCost: s.number().min(0),
  /** Custo por unidade-base só do produto (sem frete): base das comparações de preço entre fornecedores. */
  unitCostNoFreight: s.number().min(0),
  expiresAt: s.date().coerce().optional(),
  receivedAt: s.date().coerce(),
  supplierName: s.string().max(80).optional(),
  audit: auditSchema,
})
