import { Sapphire } from '@ascendance-hub/sapphire-core'

const s = new Sapphire()

/** Planos disponíveis, em meses de acesso. */
export const SUBSCRIPTION_PLAN_MONTHS = [1, 3, 6, 12] as const
export type SubscriptionPlanMonths = (typeof SUBSCRIPTION_PLAN_MONTHS)[number]

/** Tipos de assinatura. O Premium (`pro`) ainda não tem vantagens extras: elas virão depois, por cima deste campo. */
export const SUBSCRIPTION_TIERS = ['basic', 'pro'] as const
export type SubscriptionTier = (typeof SUBSCRIPTION_TIERS)[number]

/** Tipo assumido para contas que têm `endsAt` mas nunca gravaram o tipo (liberadas à mão no banco). */
export const DEFAULT_SUBSCRIPTION_TIER: SubscriptionTier = 'basic'

export const SUBSCRIPTION_TIER_LABEL: Record<SubscriptionTier, string> = {
  basic: 'Basic',
  pro: 'Premium',
}

/**
 * Funcionários ATIVOS que cada tipo de assinatura permite (o dono não conta). Inativar alguém libera a vaga.
 * É a regra única: a API barra com ela e o front só a mostra.
 */
export const SUBSCRIPTION_MEMBER_LIMIT: Record<SubscriptionTier, number> = {
  basic: 5,
  pro: 20,
}

/** Vagas de funcionário de um tipo; sem tipo conhecido vale o padrão (Basic), igual ao resto da assinatura. */
export function memberLimitForTier (tier?: SubscriptionTier | null): number {
  return SUBSCRIPTION_MEMBER_LIMIT[tier ?? DEFAULT_SUBSCRIPTION_TIER]
}

/**
 * Dias de acesso de cada plano. Dias FIXOS, não meses de calendário: 1 mês = 30 dias, 3 = 90, 6 = 180 e
 * 12 = 365 (o anual é um ano de verdade, não 12 × 30). Assim o prazo de cada plano é sempre o mesmo, em qualquer época do ano.
 */
export const SUBSCRIPTION_PLAN_DAYS: Record<SubscriptionPlanMonths, number> = {
  1: 30,
  3: 90,
  6: 180,
  12: 365,
}

/** Valor base de um mês de cada tipo, em centavos (Basic R$ 199; Premium R$ 279, pelo BC). Dinheiro sempre em centavos inteiros. */
export const SUBSCRIPTION_MONTHLY_PRICE_CENTS: Record<SubscriptionTier, number> = {
  basic: 19900,
  pro: 27900,
}

/** Desconto (em %) sobre o valor cheio de cada plano. É o mesmo para todos os tipos. */
export const SUBSCRIPTION_DISCOUNT_PERCENT: Record<SubscriptionPlanMonths, number> = {
  1: 0,
  3: 5,
  6: 10,
  12: 15,
}

/** Quantos dias antes do vencimento o app começa a avisar. */
export const SUBSCRIPTION_EXPIRY_WARNING_DAYS = 3

export type SubscriptionStatusName = 'active' | 'expired' | 'none'

/** Provedor de pagamento em uso (o front mostra o simulador só com `mock`). */
export type PaymentProviderName = 'mock' | 'mercadopago'

export function isSubscriptionPlan (months: unknown): months is SubscriptionPlanMonths {
  return (SUBSCRIPTION_PLAN_MONTHS as readonly unknown[]).includes(months)
}

export function isSubscriptionTier (tier: unknown): tier is SubscriptionTier {
  return (SUBSCRIPTION_TIERS as readonly unknown[]).includes(tier)
}

export interface SubscriptionPlanOption {
  tier: SubscriptionTier
  months: SubscriptionPlanMonths
  /** Dias de acesso que o plano dá (30, 90, 180 ou 365). */
  days: number
  discountPercent: number
  /** Valor sem desconto (meses × base do tipo). */
  listCents: number
  /** Valor a pagar. */
  totalCents: number
  /** Valor por mês já com desconto (arredondado ao centavo). */
  perMonthCents: number
}

/** Preço de um plano. Todo o cálculo em centavos inteiros: nada de ponto flutuante em dinheiro. */
export function subscriptionPlanPrice (months: SubscriptionPlanMonths, tier: SubscriptionTier = DEFAULT_SUBSCRIPTION_TIER): SubscriptionPlanOption {
  const discountPercent = SUBSCRIPTION_DISCOUNT_PERCENT[months]
  const listCents = months * SUBSCRIPTION_MONTHLY_PRICE_CENTS[tier]
  const totalCents = Math.round((listCents * (100 - discountPercent)) / 100)
  return { tier, months, days: SUBSCRIPTION_PLAN_DAYS[months], discountPercent, listCents, totalCents, perMonthCents: Math.round(totalCents / months) }
}

export function subscriptionPlans (tier: SubscriptionTier = DEFAULT_SUBSCRIPTION_TIER): SubscriptionPlanOption[] {
  return SUBSCRIPTION_PLAN_MONTHS.map((months) => subscriptionPlanPrice(months, tier))
}

/** Um tipo de assinatura com seus planos (1, 3, 6 e 12 meses), como a tela mostra. */
export interface SubscriptionTierOption {
  tier: SubscriptionTier
  label: string
  monthlyCents: number
  /** Funcionários ativos que o tipo permite. */
  memberLimit: number
  plans: SubscriptionPlanOption[]
}

export function subscriptionTiers (): SubscriptionTierOption[] {
  return SUBSCRIPTION_TIERS.map((tier) => ({
    tier,
    label: SUBSCRIPTION_TIER_LABEL[tier],
    monthlyCents: SUBSCRIPTION_MONTHLY_PRICE_CENTS[tier],
    memberLimit: SUBSCRIPTION_MEMBER_LIMIT[tier],
    plans: subscriptionPlans(tier),
  }))
}

/** Estado da assinatura devolvido ao front. `endsAt` em ISO; `null` quando nunca assinou. */
export interface SubscriptionState {
  status: SubscriptionStatusName
  /** Tipo da assinatura (o último, se estiver vencida); `null` quando nunca assinou. */
  tier: SubscriptionTier | null
  endsAt: string | null
  /** Dias inteiros que faltam (arredondado para cima); `null` sem assinatura ativa. */
  daysLeft: number | null
  /** Ativa e faltando 3 dias ou menos: o app avisa. */
  expiresSoon: boolean
}

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Estado da assinatura a partir da data limite. Ativa só ENQUANTO `agora < endsAt`: no instante do
 * vencimento a pessoa já é tratada como sem assinatura (vai para a tela de assinatura).
 */
export function computeSubscriptionState (
  endsAt: Date | string | null | undefined,
  now: Date = new Date(),
  tier?: unknown,
): SubscriptionState {
  if (endsAt === null || endsAt === undefined) {
    return { status: 'none', tier: null, endsAt: null, daysLeft: null, expiresSoon: false }
  }
  const end = endsAt instanceof Date ? endsAt : new Date(endsAt)
  if (Number.isNaN(end.getTime())) {
    return { status: 'none', tier: null, endsAt: null, daysLeft: null, expiresSoon: false }
  }
  const resolvedTier = isSubscriptionTier(tier) ? tier : DEFAULT_SUBSCRIPTION_TIER
  const iso = end.toISOString()
  const remaining = end.getTime() - now.getTime()
  if (remaining <= 0) {
    return { status: 'expired', tier: resolvedTier, endsAt: iso, daysLeft: null, expiresSoon: false }
  }
  const daysLeft = Math.ceil(remaining / DAY_MS)
  return { status: 'active', tier: resolvedTier, endsAt: iso, daysLeft, expiresSoon: daysLeft <= SUBSCRIPTION_EXPIRY_WARNING_DAYS }
}

/** Soma dias corridos (24h cada) a uma data. */
export function addDays (date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS)
}

/**
 * Resultado de um pagamento aprovado. Mesmo tipo e ainda ativa: SOMA ao que sobrou. Tipo diferente
 * (upgrade OU downgrade): sem desconto nem crédito pelo que sobrou, e o novo tipo começa a contar
 * HOJE (não quando o outro acabaria). Vencida ou sem assinatura: conta a partir de agora. O tempo
 * comprado é o do plano em dias fixos (30, 90, 180 ou 365).
 */
export interface SubscriptionPurchaseResult {
  endsAt: Date
  tier: SubscriptionTier
  /** O tipo mudou com a assinatura ainda ativa: o tempo que sobrava do tipo anterior foi descartado. */
  replacedActive: boolean
  /** Ponto a partir do qual o tempo comprado foi contado. */
  startedAt: Date
}

export function applySubscriptionPurchase (
  current: { endsAt?: Date | null, tier?: unknown },
  purchase: { tier: SubscriptionTier, months: SubscriptionPlanMonths },
  now: Date = new Date(),
): SubscriptionPurchaseResult {
  const currentEnd = current.endsAt ?? null
  const active = currentEnd !== null && currentEnd.getTime() > now.getTime()
  const currentTier = isSubscriptionTier(current.tier) ? current.tier : DEFAULT_SUBSCRIPTION_TIER
  const keepsRemaining = active && currentTier === purchase.tier
  const startedAt = keepsRemaining ? currentEnd : now
  return {
    endsAt: addDays(startedAt, SUBSCRIPTION_PLAN_DAYS[purchase.months]),
    tier: purchase.tier,
    replacedActive: active && !keepsRemaining,
    startedAt,
  }
}

/** Corpo de POST /subscription/checkout. O valor NUNCA vem do cliente: a API recalcula pelo plano. */
export const subscriptionCheckoutSchema = s.object({
  months: s.number().int().min(1).max(12),
  tier: s.type().enum([...SUBSCRIPTION_TIERS]).optional(),
  autoRenew: s.boolean().optional(),
})

export interface SubscriptionCheckoutRequest {
  months: SubscriptionPlanMonths
  /** Omitido = Basic. */
  tier?: SubscriptionTier
  /**
   * Renovação automática: o provedor cobra de novo a cada ciclo do plano (30, 90, 180 ou 365 dias) no mesmo
   * cartão, e cada cobrança aprovada soma os dias do plano. Omitido = pagamento único.
   */
  autoRenew?: boolean
}

/** Estado da renovação automática no provedor. */
export type SubscriptionRecurringStatus = 'pending' | 'authorized' | 'paused' | 'cancelled'

/** Renovação automática da assinatura (`null` na resposta = sem renovação). */
export interface SubscriptionRecurring {
  status: SubscriptionRecurringStatus
  tier: SubscriptionTier
  months: SubscriptionPlanMonths
  /** Dias entre as cobranças (30, 90, 180 ou 365). */
  days: number
  /** Quando a renovação foi autorizada (ISO). */
  startedAt: string | null
}

export interface SubscriptionCheckoutResponse {
  /** Id do pagamento no Mintly (não o do provedor). */
  paymentId: string
  /** Para onde levar a pessoa para pagar. */
  checkoutUrl: string
  provider: PaymentProviderName
  tier: SubscriptionTier
  months: SubscriptionPlanMonths
  totalCents: number
  /** A cobrança é uma renovação automática (assinatura no provedor), não um pagamento único. */
  autoRenew: boolean
}

/** Resposta de GET /subscription: estado + o que o front precisa para montar a tela. */
export interface SubscriptionOverview extends SubscriptionState {
  /** Cada tipo à venda com seus planos de 1, 3, 6 e 12 meses. */
  tiers: SubscriptionTierOption[]
  provider: PaymentProviderName
  /** Renovação automática da conta; `null` quando nunca houve. Cancelada continua listada (o acesso vale até a data). */
  recurring: SubscriptionRecurring | null
}

/** Resposta de POST /subscription/cancel-renewal. */
export interface SubscriptionCancelRenewalResponse {
  status: SubscriptionRecurringStatus
}

/** Corpo de POST /subscription/mock/decide (só existe com o provedor simulado). */
export interface SubscriptionMockDecision {
  paymentId: string
  decision: 'approved' | 'rejected'
}
