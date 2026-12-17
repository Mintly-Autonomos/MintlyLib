import { roundMoney, roundQty, roundUnitCost } from './stock-unit'

/**
 * Regras puras do estoque, iguais na API (que grava) e no web (que mostra a prévia antes de salvar).
 */

/**
 * Rateia frete + transporte entre os itens da compra, proporcional ao valor de cada um (o item caro carrega mais
 * frete). Se todos os itens valem 0 (brinde, troca), divide igual. A soma das partes fecha EXATAMENTE no extra:
 * a sobra do arredondamento vai para o último item com valor.
 */
export function allocateExtraCosts (totals: number[], extra: number): number[] {
  if (totals.length === 0) return []
  const value = roundMoney(Math.max(0, extra))
  if (value === 0) return totals.map(() => 0)
  const sum = totals.reduce((a, b) => a + Math.max(0, b), 0)
  const weights = sum > 0 ? totals.map((t) => Math.max(0, t) / sum) : totals.map(() => 1 / totals.length)
  const shares = weights.map((w) => roundMoney(value * w))
  const diff = roundMoney(value - shares.reduce((a, b) => a + b, 0))
  if (diff !== 0) {
    let idx = weights.length - 1
    while (idx > 0 && (weights[idx] ?? 0) === 0) idx--
    shares[idx] = roundMoney((shares[idx] ?? 0) + diff)
  }
  return shares
}

/** Custo por unidade-base de um item: com e sem a parte de frete/transporte. */
export function itemUnitCosts (total: number, extraShare: number, qtyBase: number): { unitCost: number; unitCostNoFreight: number } {
  if (qtyBase <= 0) return { unitCost: 0, unitCostNoFreight: 0 }
  return {
    unitCost: roundUnitCost((total + extraShare) / qtyBase),
    unitCostNoFreight: roundUnitCost(total / qtyBase),
  }
}

/** O mínimo de um lote que o FEFO precisa conhecer. */
export interface FefoLot {
  _id: string
  qtyRemaining: number
  unitCost: number
  expiresAt?: Date | string | null
  receivedAt: Date | string
}

const time = (d: Date | string | null | undefined): number | null => (d == null ? null : new Date(d).getTime())

/**
 * Ordem de consumo FEFO: vence primeiro, sai primeiro. Lote sem vencimento vai para o fim (não tem pressa); entre
 * iguais, o que chegou antes sai antes.
 */
export function sortFefo<T extends FefoLot> (lots: T[]): T[] {
  return [...lots].sort((a, b) => {
    const ea = time(a.expiresAt)
    const eb = time(b.expiresAt)
    if (ea !== eb) {
      if (ea == null) return 1
      if (eb == null) return -1
      return ea - eb
    }
    return (time(a.receivedAt) ?? 0) - (time(b.receivedAt) ?? 0)
  })
}

export interface FefoPick {
  /** Quanto sai de cada lote, na ordem FEFO. */
  allocations: Array<{ lotId: string; qty: number; unitCost: number }>
  /** O que faltou (o estoque não tinha tudo). A saída acontece mesmo assim: o saldo do sistema só fica sem lote. */
  missing: number
  /** Valor a custo do que saiu dos lotes. */
  value: number
}

/** Escolhe de quais lotes sai `qty` (unidade-base), em FEFO. Não muda os lotes recebidos. */
export function pickFefo (lots: FefoLot[], qty: number): FefoPick {
  let remaining = roundQty(Math.max(0, qty))
  const allocations: FefoPick['allocations'] = []
  let value = 0
  for (const lot of sortFefo(lots.filter((l) => l.qtyRemaining > 0))) {
    if (remaining <= 0) break
    const take = roundQty(Math.min(lot.qtyRemaining, remaining))
    allocations.push({ lotId: lot._id, qty: take, unitCost: lot.unitCost })
    value += take * lot.unitCost
    remaining = roundQty(remaining - take)
  }
  return { allocations, missing: remaining, value: roundMoney(value) }
}

/** Saldo e custo médio ponderado dos lotes abertos. */
export function summarizeLots (lots: Array<Pick<FefoLot, 'qtyRemaining' | 'unitCost'>>): { qtyOnHand: number; avgUnitCost: number; value: number } {
  let qty = 0
  let value = 0
  for (const l of lots) {
    if (l.qtyRemaining <= 0) continue
    qty += l.qtyRemaining
    value += l.qtyRemaining * l.unitCost
  }
  return {
    qtyOnHand: roundQty(qty),
    avgUnitCost: qty > 0 ? roundUnitCost(value / qty) : 0,
    value: roundMoney(value),
  }
}

const DAY_MS = 24 * 60 * 60 * 1000
/** O Brasil não tem horário de verão desde 2019: São Paulo é UTC-3 o ano todo. */
const SAO_PAULO_OFFSET_MS = 3 * 60 * 60 * 1000

/** Dia (UTC 00:00) de hoje em São Paulo. */
function todaySaoPaulo (now: Date): number {
  const local = new Date(now.getTime() - SAO_PAULO_OFFSET_MS)
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())
}

/**
 * Dias até o vencimento, contando por dia do calendário em São Paulo: 0 = vence hoje, negativo = já venceu.
 * O vencimento é uma data sem hora (gravada como 00:00 UTC do dia).
 */
export function daysUntilExpiry (expiresAt: Date | string, now: Date = new Date()): number {
  const e = new Date(expiresAt)
  const day = Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate())
  return Math.round((day - todaySaoPaulo(now)) / DAY_MS)
}

export type ExpiryState = 'expired' | 'expiring' | 'ok'

/** Situação do vencimento: vencido (antes de hoje), vencendo (até `alertDays` dias) ou ok. */
export function expiryState (expiresAt: Date | string, alertDays: number, now: Date = new Date()): ExpiryState {
  const d = daysUntilExpiry(expiresAt, now)
  if (d < 0) return 'expired'
  if (d <= alertDays) return 'expiring'
  return 'ok'
}
