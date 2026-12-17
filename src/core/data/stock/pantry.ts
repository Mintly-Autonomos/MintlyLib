import { roundMoney, roundQty, StockUnit } from './stock-unit'

/**
 * Despensa (fase 2, parte 4): o painel do estoque. Os números são calculados na API (`GET /stock/pantry`); a IA só
 * reescreve o texto dos cards (`POST /ai/pantry`, plano Premium). Sem IA, a tela monta o texto com estas regras.
 */

/** "O que comprar": quantos dias de uso a compra sugerida cobre. */
export const PANTRY_BUY_HORIZON_DAYS = 7

/** Janela do consumo médio (dias corridos, até hoje). */
export const PANTRY_USAGE_WINDOW_DAYS = 30

/** "Preço que subiu": aumento mínimo da última compra sobre a média das anteriores (fração). */
export const PANTRY_PRICE_UP_MIN = 0.05

/** "Preço que subiu": compras anteriores consideradas na média (dias para trás). */
export const PANTRY_PRICE_LOOKBACK_DAYS = 120

/** Máximo de itens por card. */
export const PANTRY_CARD_ITEMS_MAX = 6

/** Números do topo da Despensa. Valores em R$, sempre a custo. */
export interface PantryIndicators {
  /** Valor parado em estoque (lotes abertos, a custo). */
  stockValue: number
  expiringCount: number
  expiringValue: number
  expiredCount: number
  expiredValue: number
  lowStockCount: number
  /** Compras de insumos do mês (itens + frete), sem as canceladas. */
  purchasesMonth: number
  purchasesPrevMonth: number
  /** Custo dos ingredientes pela ficha: o que as vendas do mês tiraram do estoque. */
  cmvTheoretical: number
  /** Tudo o que saiu do estoque no mês: vendas, perdas, vencidos, consumo interno e acertos de contagem. */
  cmvReal: number
  /** Giro: quantos dias o estoque de hoje dura no ritmo dos últimos 30 dias. `null` sem consumo. */
  coverageDays: number | null
}

export interface PantryBuyItem {
  stockItemId: string
  name: string
  unit: StockUnit
  qtyOnHand: number
  minQty: number
  /** Uso médio por dia (unidade-base), nos últimos 30 dias. */
  dailyUse: number
  /** Dias até acabar no ritmo atual. `null` sem uso. */
  daysLeft: number | null
  /** Quanto comprar para cobrir 7 dias e ficar acima do mínimo (unidade-base). */
  suggestQty: number
  /** Custo estimado da compra sugerida, pelo último custo pago. */
  estimatedCost: number
}

export interface PantryExpiryItem {
  lotId: string
  stockItemId: string
  name: string
  unit: StockUnit
  qtyRemaining: number
  expiresAt: string | Date
  daysLeft: number
  value: number
  /** Pratos ativos do cardápio que usam o insumo (pela ficha), para puxar a venda. */
  dishes: string[]
}

export interface PantryPriceItem {
  stockItemId: string
  name: string
  unit: StockUnit
  /** Custo por unidade-base da última compra (sem frete: compara o produto). */
  lastUnitCost: number
  /** Média das compras anteriores (sem frete). */
  previousUnitCost: number
  /** Aumento (fração: 0,12 = 12%). */
  increase: number
  lastSupplier?: string
}

export interface PantryWasteItem {
  stockItemId: string
  name: string
  value: number
}

export type PantryCard =
  | { kind: 'buyThisWeek'; items: PantryBuyItem[] }
  | { kind: 'useBeforeExpiry'; items: PantryExpiryItem[] }
  | { kind: 'priceUp'; items: PantryPriceItem[] }
  | { kind: 'wasteMonth'; value: number; prevValue: number; items: PantryWasteItem[] }

export type PantryCardKind = PantryCard['kind']

/** GET /stock/pantry. */
export interface PantryReport {
  /** Mês dos números mensais (`AAAA-MM`). Avisos, saldo e sugestões são sempre de hoje. */
  month: string
  alertDays: number
  /** `true` quando o restaurante ainda não tem insumo cadastrado (a tela mostra como começar). */
  empty: boolean
  indicators: PantryIndicators
  /** Sempre os 4 cards, nesta ordem; um card sem itens diz que está tudo certo. */
  cards: PantryCard[]
}

/**
 * Sugestão de compra de um insumo: cobrir `horizon` dias de uso e ainda ficar no mínimo. Sem uso e sem mínimo, não
 * sugere nada. Devolve `null` quando não precisa comprar.
 */
export function suggestPurchase (
  p: { qtyOnHand: number; minQty?: number; dailyUse: number },
  horizon: number = PANTRY_BUY_HORIZON_DAYS,
): { suggestQty: number; daysLeft: number | null } | null {
  const min = Math.max(0, p.minQty ?? 0)
  const use = Math.max(0, p.dailyUse)
  const need = use * horizon
  const daysLeft = use > 0 ? Math.floor(p.qtyOnHand / use) : null
  const belowMin = min > 0 && p.qtyOnHand < min
  const runsOut = use > 0 && p.qtyOnHand < need
  if (!belowMin && !runsOut) return null
  // Compra em número redondo da unidade-base (364 g, não 363,333 g).
  const suggestQty = Math.ceil(roundQty(Math.max(0, need + min - p.qtyOnHand)))
  return suggestQty > 0 ? { suggestQty, daysLeft } : null
}

/** Aumento da última compra sobre a média das anteriores (fração), ou `null` quando não dá para comparar. */
export function priceIncrease (last: number, previous: number[]): number | null {
  const prev = previous.filter((v) => v > 0)
  if (!(last > 0) || prev.length === 0) return null
  const avg = prev.reduce((s, v) => s + v, 0) / prev.length
  return Math.round(((last - avg) / avg) * 10_000) / 10_000
}

/** Giro em dias: quanto o estoque de hoje dura no ritmo de saída (R$ por dia). */
export function coverageDays (stockValue: number, outflowValueLastDays: number, days: number = PANTRY_USAGE_WINDOW_DAYS): number | null {
  const perDay = outflowValueLastDays / days
  if (!(perDay > 0)) return null
  return Math.round(stockValue / perDay)
}

/** Aumento em %, com 1 casa e vírgula (0,1234 → "12,3%"). */
export function formatIncrease (increase: number): string {
  return `${String(Math.round(increase * 1000) / 10).replace('.', ',')}%`
}

/** Texto de cada card quando a IA não está disponível (o mesmo que a IA reescreve). */
export function pantryCardText (card: PantryCard, fmtQty: (qty: number, unit: StockUnit) => string): { title: string; description: string } {
  const brl = (v: number) => `R$ ${roundMoney(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  switch (card.kind) {
    case 'buyThisWeek': {
      const first = card.items[0]
      if (!first) return { title: 'Nada urgente para comprar', description: 'Pelo uso dos últimos 30 dias, o estoque cobre a próxima semana e está acima do mínimo.' }
      const total = card.items.reduce((s, i) => s + i.estimatedCost, 0)
      return {
        title: `${card.items.length} ${card.items.length === 1 ? 'insumo para comprar' : 'insumos para comprar'} esta semana`,
        description: `Comece por ${first.name}: ${first.daysLeft === null ? 'está abaixo do mínimo' : first.daysLeft === 0 ? 'acaba hoje' : `dura mais ${first.daysLeft} ${first.daysLeft === 1 ? 'dia' : 'dias'}`}. Compra sugerida de ${fmtQty(first.suggestQty, first.unit)}. Total estimado: ${brl(total)}.`,
      }
    }
    case 'useBeforeExpiry': {
      const first = card.items[0]
      if (!first) return { title: 'Nada vencendo', description: 'Nenhum lote vence nos próximos dias.' }
      const total = card.items.reduce((s, i) => s + i.value, 0)
      const prato = first.dishes.length ? ` Puxe a venda de ${first.dishes.slice(0, 2).join(' e ')}.` : ''
      return {
        title: `${brl(total)} em insumos vencendo`,
        description: `${first.name} (${fmtQty(first.qtyRemaining, first.unit)}) ${first.daysLeft === 0 ? 'vence hoje' : first.daysLeft === 1 ? 'vence amanhã' : `vence em ${first.daysLeft} dias`}.${prato}`,
      }
    }
    case 'priceUp': {
      const first = card.items[0]
      if (!first) return { title: 'Preços estáveis', description: 'Nenhum insumo ficou mais caro na última compra.' }
      return {
        title: `${first.name} ficou ${formatIncrease(first.increase)} mais caro`,
        description: `Na última compra, contra a média das anteriores.${card.items.length > 1 ? ` Mais ${card.items.length - 1} ${card.items.length === 2 ? 'insumo subiu' : 'insumos subiram'}.` : ''} Vale cotar com outro fornecedor.`,
      }
    }
    case 'wasteMonth': {
      if (card.value <= 0) return { title: 'Sem desperdício no mês', description: 'Nenhuma perda, quebra ou vencido descartado lançado.' }
      const first = card.items[0]
      return {
        title: `${brl(card.value)} perdidos no mês`,
        description: `Entre perdas, vencidos descartados e diferenças na contagem${first ? `; o maior foi ${first.name} (${brl(first.value)})` : ''}. No mês anterior: ${brl(card.prevValue)}.`,
      }
    }
  }
}
