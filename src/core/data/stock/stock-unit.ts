/**
 * Unidades do estoque (fase 2). Todo insumo guarda quantidade e custo numa UNIDADE-BASE pequena (g, ml ou un),
 * para a ficha técnica do prato somar sem conversão ("120 g de tomate"). A compra pode ser informada numa
 * unidade maior (kg, L) e é convertida para a base.
 */
export enum StockUnit {
  Gram = 'g',
  Milliliter = 'ml',
  Unit = 'un',
}

/** Unidade em que a compra é informada. */
export enum PurchaseUnit {
  Kg = 'kg',
  G = 'g',
  L = 'l',
  Ml = 'ml',
  Un = 'un',
}

export const STOCK_UNIT_LABEL: Record<StockUnit, string> = {
  [StockUnit.Gram]: 'Peso (kg, g)',
  [StockUnit.Milliliter]: 'Volume (L, ml)',
  [StockUnit.Unit]: 'Unidade',
}

export const PURCHASE_UNIT_LABEL: Record<PurchaseUnit, string> = {
  [PurchaseUnit.Kg]: 'kg',
  [PurchaseUnit.G]: 'g',
  [PurchaseUnit.L]: 'L',
  [PurchaseUnit.Ml]: 'ml',
  [PurchaseUnit.Un]: 'un',
}

/** Quantas unidades-base cabem em 1 unidade de compra, e de que base ela é. */
export const PURCHASE_UNIT_FACTOR: Record<PurchaseUnit, { base: StockUnit; factor: number }> = {
  [PurchaseUnit.Kg]: { base: StockUnit.Gram, factor: 1000 },
  [PurchaseUnit.G]: { base: StockUnit.Gram, factor: 1 },
  [PurchaseUnit.L]: { base: StockUnit.Milliliter, factor: 1000 },
  [PurchaseUnit.Ml]: { base: StockUnit.Milliliter, factor: 1 },
  [PurchaseUnit.Un]: { base: StockUnit.Unit, factor: 1 },
}

/** Unidades de compra aceitas para um insumo de base `base`. */
export function purchaseUnitsFor (base: StockUnit): PurchaseUnit[] {
  return (Object.keys(PURCHASE_UNIT_FACTOR) as PurchaseUnit[]).filter((u) => PURCHASE_UNIT_FACTOR[u].base === base)
}

/** Converte a quantidade comprada para a unidade-base. `null` quando a unidade não combina com o insumo. */
export function toBaseQty (qty: number, unit: PurchaseUnit, base: StockUnit): number | null {
  const f = PURCHASE_UNIT_FACTOR[unit]
  if (!f || f.base !== base) return null
  return roundQty(qty * f.factor)
}

/**
 * Unidade "de leitura" do insumo: preço e saldo aparecem por kg / L / un (R$ 100/kg é mais claro que R$ 0,10/g).
 * `factor` = unidades-base por unidade de leitura.
 */
export function displayUnitOf (base: StockUnit): { unit: string; factor: number } {
  if (base === StockUnit.Gram) return { unit: 'kg', factor: 1000 }
  if (base === StockUnit.Milliliter) return { unit: 'L', factor: 1000 }
  return { unit: 'un', factor: 1 }
}

/** Quantidade com até 3 casas (gramas/ml fracionados viram ruído). */
export function roundQty (n: number): number {
  return Math.round(n * 1000) / 1000
}

/** Custo por unidade-base com até 6 casas (R$ 0,000123/g ainda importa numa compra grande). */
export function roundUnitCost (n: number): number {
  return Math.round(n * 1e6) / 1e6
}

/** Dinheiro com 2 casas. */
export function roundMoney (n: number): number {
  return Math.round(n * 100) / 100
}

const qtyFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 })

/** Quantidade legível: 10000 g → "10 kg", 250 g → "250 g", 1500 ml → "1,5 L", 12 un → "12 un". */
export function formatStockQty (qtyBase: number, base: StockUnit | string): string {
  const abs = Math.abs(qtyBase)
  if (base === StockUnit.Gram && abs >= 1000) return `${qtyFmt.format(roundQty(qtyBase / 1000))} kg`
  if (base === StockUnit.Milliliter && abs >= 1000) return `${qtyFmt.format(roundQty(qtyBase / 1000))} L`
  return `${qtyFmt.format(roundQty(qtyBase))} ${base === StockUnit.Unit ? 'un' : base}`
}

const brl2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Custo por unidade de leitura, SEMPRE com 2 casas (pedido do Nathan): R$ 0,1/g → "R$ 100,00/kg". O custo
 * guardado tem 6 casas por unidade-base; só a exibição arredonda.
 */
export function formatUnitCost (unitCostBase: number, base: StockUnit | string): string {
  const { unit, factor } = displayUnitOf(base as StockUnit)
  return `${brl2.format(roundMoney(unitCostBase * factor))}/${unit}`
}
