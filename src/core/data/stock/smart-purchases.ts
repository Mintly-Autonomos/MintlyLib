import { Sapphire } from '@ascendance-hub/sapphire-core'
import type { Infer } from '@ascendance-hub/sapphire-core'
import { auditSchema } from '../common/audit'
import { recipeUnitCost } from '../menu/menu-recipe'
import type { RecipeLine, RecipeStockInfo } from '../menu/menu-recipe'
import { BRAZIL_UFS } from '../restaurant/restaurant-schema'
import type { RestaurantRegion } from '../restaurant/restaurant-schema'
import { roundMoney, StockUnit } from './stock-unit'

const s = new Sapphire()

/**
 * Compras inteligentes (fase 2, parte 5): quanto se paga por insumo, simulador de economia e comparação anônima com
 * outros restaurantes da mesma cidade. Os números vêm da API (`GET /stock/smart-purchases`,
 * `GET /stock/prices/:id` e `/stock/suppliers/region`); o simulador roda no navegador com `simulateSavings`.
 */

/** A tabela da região só mostra um fornecedor quando ele atende pelo menos este número de restaurantes (anonimato). */
export const REGION_MIN_RESTAURANTS = 3

/** Janela do gasto ("nos últimos 30 dias"). */
export const SMART_SPEND_WINDOW_DAYS = 30

/** Janela das médias de preço, da comparação na região e do histórico (dias). */
export const SMART_PRICE_WINDOW_DAYS = 180

/** Maior desconto que o simulador aceita (fração). */
export const SMART_SIM_MAX_DISCOUNT = 0.9

/**
 * Nome de insumo ou de fornecedor para comparar entre restaurantes: sem acento, minúsculo, só letras, números e um
 * espaço entre as palavras. "Mussarela  Fatiada!" e "mussarela fatiada" são o mesmo insumo.
 */
export function normalizeSupplyName (name: string | undefined | null): string {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Mesma cidade (UF igual e nome da cidade igual, sem acento e sem diferença de maiúscula). */
export function sameRegion (a: RestaurantRegion | null | undefined, b: RestaurantRegion | null | undefined): boolean {
  return !!a && !!b && a.uf === b.uf && normalizeSupplyName(a.city) === normalizeSupplyName(b.city)
}

/** Média ponderada pela quantidade (custo por unidade-base). 0 sem quantidade. */
export function weightedUnitCost (lines: Array<{ qty: number; unitCost: number }>): number {
  const qty = lines.reduce((s, l) => s + l.qty, 0)
  if (!(qty > 0)) return 0
  return Math.round((lines.reduce((s, l) => s + l.qty * l.unitCost, 0) / qty) * 1e6) / 1e6
}

/**
 * Fornecedor parceiro (coleção `partner_suppliers`), cadastrado pelo painel do administrador do sistema (parte 6).
 * Aparece como "recomendado pelo Mintly" quando o nome bate com o fornecedor de uma compra. Sem UF, vale para todo o
 * país; com UF (e cidade opcional), só para aquela região.
 */
export const partnerSupplierSchema = s.object({
  name: s.string().min(2).max(80),
  uf: s.type().enum([...BRAZIL_UFS]).optional(),
  city: s.string().max(60).optional(),
  note: s.string().max(200).optional(),
  active: s.boolean(),
  audit: auditSchema,
})
export type PartnerSupplier = Infer<typeof partnerSupplierSchema>

/** O fornecedor é parceiro para esta região? */
export function isPartnerFor (
  supplierName: string,
  region: RestaurantRegion | null | undefined,
  partners: Array<Pick<PartnerSupplier, 'name' | 'uf' | 'city' | 'active'>>,
): boolean {
  const key = normalizeSupplyName(supplierName)
  if (!key) return false
  return partners.some((p) => {
    if (!p.active || normalizeSupplyName(p.name) !== key) return false
    if (!p.uf) return true
    if (!region || region.uf !== p.uf) return false
    return !p.city || normalizeSupplyName(p.city) === normalizeSupplyName(region.city)
  })
}

/** Uma compra do insumo (linha do histórico). Custos por unidade-base. */
export interface StockPurchaseLine {
  purchaseId: string
  date: string | Date
  supplierName?: string
  qtyBase: number
  total: number
  /** Frete + transporte que couberam ao item. */
  extraCost: number
  unitCost: number
  unitCostNoFreight: number
}

/** Resumo por fornecedor das compras do próprio restaurante. */
export interface SupplierSummary {
  supplierName: string
  purchases: number
  qtyBase: number
  avgUnitCost: number
  avgUnitCostNoFreight: number
  lastDate: string | Date
  recommended: boolean
}

/** Preço do mesmo insumo em um fornecedor da região (anônimo: só aparece com 3 ou mais restaurantes). */
export interface RegionPrice {
  supplierName: string
  restaurants: number
  purchases: number
  avgUnitCost: number
  avgUnitCostNoFreight: number
  /** Frete por unidade-base (com frete − sem frete). */
  avgFreightPerUnit: number
  recommended: boolean
}

/** GET /stock/prices/:id. */
export interface StockItemPrices {
  stockItemId: string
  name: string
  unit: StockUnit
  /** Últimas compras (mais recente primeiro, até 30), dentro da janela de 180 dias. */
  lines: StockPurchaseLine[]
  avgUnitCost: number
  avgUnitCostNoFreight: number
  minUnitCost: number
  maxUnitCost: number
  bySupplier: SupplierSummary[]
  region: RestaurantRegion | null
  /** Mesmo insumo (pelo nome e unidade) na região, do mais barato (com frete) para o mais caro. */
  regionPrices: RegionPrice[]
}

/** Uma linha da tela de compras inteligentes. */
export interface SmartPurchaseItem {
  stockItemId: string
  name: string
  unit: StockUnit
  /** Gasto com o insumo nos últimos 30 dias (itens + frete rateado). */
  spent30: number
  qty30: number
  purchases30: number
  /** Média ponderada dos últimos 180 dias, com frete. 0 sem compra. */
  avgUnitCost: number
  lastUnitCost?: number
  lastSupplier?: string
  /** Fornecedor mais barato da região para o mesmo insumo, quando há. */
  regionBest?: RegionPrice
  /** Economia nos próximos 30 dias se a quantidade dos últimos 30 tivesse o preço do melhor da região. */
  potentialSavings30: number
}

/** GET /stock/smart-purchases. */
export interface SmartPurchasesReport {
  region: RestaurantRegion | null
  minRestaurants: number
  items: SmartPurchaseItem[]
  totalSpent30: number
  totalPotentialSavings30: number
}

/** Um fornecedor na tabela da região. */
export interface RegionSupplierRow {
  supplierName: string
  restaurants: number
  purchases: number
  /** Frete + transporte médio por compra (R$). */
  avgFreight: number
  recommended: boolean
  /** Insumos mais comprados nele (até 8): preço médio com e sem frete. */
  items: Array<{ name: string; unit: StockUnit; avgUnitCost: number; avgUnitCostNoFreight: number; purchases: number }>
}

/** GET /stock/suppliers/region. */
export interface RegionSuppliersReport {
  region: RestaurantRegion | null
  minRestaurants: number
  suppliers: RegionSupplierRow[]
}

// ---------- Simulador ----------

export interface SavingsSimInput {
  /** Insumos do restaurante: gasto dos últimos 30 dias e o custo que a ficha usa. */
  items: Array<{ stockItemId: string; spent30: number } & RecipeStockInfo>
  /** Pratos ativos com ficha técnica. */
  dishes: Array<{ id: string; name: string; price: number; recipe?: RecipeLine[]; soldPerMonth?: number }>
  /** Insumos que ficariam mais baratos. */
  stockItemIds: string[]
  /** Desconto (fração: 0,1 = 10% a menos). */
  discount: number
}

export interface SavingsSimDish {
  id: string
  name: string
  price: number
  costBefore: number
  costAfter: number
  /** Margem do prato em R$ (preço − custo dos ingredientes). */
  marginBefore: number
  marginAfter: number
  /** Margem em fração do preço (0 sem preço). */
  marginPctBefore: number
  marginPctAfter: number
  /** Ganho no mês pelas vendas do mês (soldPerMonth). */
  monthlyGain: number
}

export interface SavingsSim {
  discount: number
  /** Economia no mês: gasto dos últimos 30 dias dos insumos escolhidos × desconto. */
  monthlySavings: number
  /** Só os pratos que usam algum insumo escolhido, do maior ganho de margem para o menor. */
  dishes: SavingsSimDish[]
}

/** "E se eu pagasse X% a menos": economia no mês e efeito na margem de cada prato que usa os insumos. */
export function simulateSavings (input: SavingsSimInput): SavingsSim {
  const discount = Math.min(SMART_SIM_MAX_DISCOUNT, Math.max(0, input.discount))
  const chosen = new Set(input.stockItemIds)
  const byId = new Map(input.items.map((i) => [i.stockItemId, i]))
  const monthlySavings = roundMoney(input.items.filter((i) => chosen.has(i.stockItemId)).reduce((s, i) => s + i.spent30 * discount, 0))
  const dishes: SavingsSimDish[] = []
  for (const d of input.dishes) {
    const recipe = d.recipe ?? []
    if (!recipe.some((l) => chosen.has(l.stockItemId))) continue
    let before = 0
    let after = 0
    for (const l of recipe) {
      const item = byId.get(l.stockItemId)
      const unit = item ? recipeUnitCost(item) : 0
      before += l.qty * unit
      after += l.qty * unit * (chosen.has(l.stockItemId) ? 1 - discount : 1)
    }
    const costBefore = roundMoney(before)
    const costAfter = roundMoney(after)
    const pct = (m: number) => (d.price > 0 ? Math.round((m / d.price) * 10_000) / 10_000 : 0)
    dishes.push({
      id: d.id,
      name: d.name,
      price: d.price,
      costBefore,
      costAfter,
      marginBefore: roundMoney(d.price - costBefore),
      marginAfter: roundMoney(d.price - costAfter),
      marginPctBefore: pct(d.price - costBefore),
      marginPctAfter: pct(d.price - costAfter),
      monthlyGain: roundMoney((before - after) * (d.soldPerMonth ?? 0)),
    })
  }
  dishes.sort((a, b) => b.monthlyGain - a.monthlyGain || (b.costBefore - b.costAfter) - (a.costBefore - a.costAfter))
  return { discount, monthlySavings, dishes }
}
