import { Sapphire } from '@ascendance-hub/sapphire-core'
import type { Infer } from '@ascendance-hub/sapphire-core'
import { passwordSchema } from '../auth/password-policy'
import type { SubscriptionTier } from '../subscription'

const s = new Sapphire()

/**
 * Contabilidade (fase 2, parte 7). O escritório se cadastra sozinho (conta em `platform_users`, papel `accountant`,
 * com outro "tenant" de token). O vínculo com um restaurante nasce de um convite do dono (pelo e-mail ou pelo código
 * do escritório) ou de um pedido do escritório (pelo código do restaurante), e só vale depois do aceite do outro lado:
 * sem o aceite do dono, o escritório não vê nada.
 */
export const ACCOUNTANT_ROLE = 'accountant'

/** Comissão do escritório: 15% nos 12 primeiros meses pagos do cliente e 10% do 13º em diante (decisão de 17/12). */
export const ACCOUNTING_FIRST_RATE = 0.15
export const ACCOUNTING_LATER_RATE = 0.1
export const ACCOUNTING_FIRST_MONTHS = 12

/** Dia do mês em que vence o DAS (Simples e MEI). */
export const DAS_DUE_DAY = 20
/** Aviso de "perto do teto do Simples" a partir desta fração do limite (R$ 4,8 mi). */
export const SIMPLES_CAP_WARNING_PCT = 0.8

export const accountantSignupSchema = s.object({
  firmName: s.string().min(2, { message: 'O nome do escritório deve ter pelo menos 2 caracteres.' })
    .max(80, { message: 'O nome do escritório deve ter no máximo 80 caracteres.' }),
  name: s.string().min(2, { message: 'Seu nome deve ter pelo menos 2 caracteres.' })
    .max(80, { message: 'Seu nome deve ter no máximo 80 caracteres.' }),
  email: s.string().email({ message: 'Informe um e-mail válido.' }),
  password: passwordSchema,
  termsAccepted: s.boolean(),
})
export type AccountantSignupRequest = Infer<typeof accountantSignupSchema>

export const accountantLoginSchema = s.object({
  email: s.string().email({ message: 'Informe um e-mail válido.' }),
  password: s.string().min(1, { message: 'Informe a senha.' }),
})
export type AccountantLoginRequest = Infer<typeof accountantLoginSchema>

export interface AccountingFirmPublic {
  id: string
  name: string
  /** Código que o escritório passa ao dono para ser convidado (ex.: "ESC-7K2Q9P"). */
  code: string
}

export interface AccountantPublic {
  _id: string
  name: string
  email: string
  role: typeof ACCOUNTANT_ROLE
  firm: AccountingFirmPublic
}

export interface AccountantLoginResult {
  accessToken: string
  refreshToken: string
  user: AccountantPublic
}

/** `ownerInvite`: o dono convidou (falta o escritório aceitar). `firmRequest`: o escritório pediu (falta o dono). */
export type AccountingLinkOrigin = 'ownerInvite' | 'firmRequest'
export type AccountingLinkStatus = 'pending' | 'active' | 'declined' | 'ended'

/** Convite do dono: e-mail do escritório ou o código dele. */
export const accountingInviteSchema = s.object({
  target: s.string().min(3, { message: 'Informe o e-mail ou o código do escritório.' })
    .max(120, { message: 'Informe o e-mail ou o código do escritório.' }),
})
export type AccountingInviteRequest = Infer<typeof accountingInviteSchema>

/** Pedido do escritório: o código do restaurante (qualquer pessoa do restaurante pode passar). */
export const accountingRequestSchema = s.object({
  restaurantCode: s.string().min(3, { message: 'Informe o código do restaurante.' })
    .max(20, { message: 'Informe o código do restaurante.' }),
})
export type AccountingRequestRequest = Infer<typeof accountingRequestSchema>

/** Exportação feita pelo escritório (tira o aviso de "exportação pendente" do mês). */
export const accountingExportSchema = s.object({
  month: s.string().regex(/^\d{4}-\d{2}$/, { message: 'O mês deve estar no formato AAAA-MM.' }),
})
export type AccountingExportRequest = Infer<typeof accountingExportSchema>

/** Um pedido ou convite esperando resposta. */
export interface AccountingPendingLink {
  linkId: string
  origin: AccountingLinkOrigin
  createdAt: Date
  firm: AccountingFirmPublic & { email: string }
  restaurant: { id: string, name: string }
}

/** GET /restaurants/me/accounting — o que o restaurante vê (o código para todos; o resto só o dono age). */
export interface RestaurantAccountingView {
  /** Código do restaurante (ex.: "RST-4M8T2X"), para o escritório pedir acesso. */
  code: string
  active: { linkId: string, since: Date, firm: AccountingFirmPublic & { email: string } } | null
  /** Pedidos de escritórios esperando o dono e convites do dono esperando o escritório. */
  pending: AccountingPendingLink[]
}

/** Avisos do painel do escritório, por cliente. */
export type AccountingWarning =
  | { kind: 'noMovements', month: string }
  | { kind: 'dasDue', month: string, dueDate: string, regime: 'mei' | 'simples', estimate: number | null }
  | { kind: 'simplesCapNear', usedPct: number, rbt12: number }
  | { kind: 'simplesLimitExceeded', rbt12: number }
  | { kind: 'meiCapNear', usedPct: number, yearToDateRevenue: number }
  | { kind: 'regimeNotConfigured' }
  | { kind: 'exportPending', month: string }
  | { kind: 'subscriptionInactive' }

export interface AccountingCommissionSummary {
  /** Meses de assinatura pagos desde o início do vínculo. */
  paidMonths: number
  /** Taxa que vale para o próximo mês pago. */
  nextRate: number
  /** Comissão total do cliente desde o início do vínculo (centavos). */
  totalCents: number
}

export interface AccountingClientRow {
  linkId: string
  restaurantId: string
  restaurantName: string
  since: Date
  subscription: { status: 'active' | 'expired' | 'none', endsAt: Date | null, tier: SubscriptionTier }
  warnings: AccountingWarning[]
  commission: AccountingCommissionSummary
  lastExportMonth: string | null
}

export interface AccountingIncomeMonth {
  /** `AAAA-MM` do pagamento. */
  month: string
  cents: number
}

/** GET /accounting/dashboard — tudo do painel do escritório. */
export interface AccountingDashboard {
  firm: AccountingFirmPublic
  clients: AccountingClientRow[]
  pending: AccountingPendingLink[]
  income: {
    thisMonthCents: number
    last12MonthsCents: number
    totalCents: number
    /** Últimos 12 meses, do mais antigo ao mais recente (com zeros). */
    byMonth: AccountingIncomeMonth[]
  }
}

/** POST /accounting/clients/:restaurantId/enter — sessão do restaurante, só leitura, para o escritório. */
export interface AccountingEnterResult {
  accessToken: string
  refreshToken: string
  restaurant: { id: string, name: string }
  subscription: { endsAt: Date | null, tier: SubscriptionTier }
}

/** Um pagamento de assinatura efetivamente pago pelo cliente. */
export interface CommissionPayment {
  paidAt: Date
  months: number
  amountCents: number
}

export interface CommissionLine extends CommissionPayment {
  /** Primeiro e último mês pago que este pagamento cobre (1 = primeiro mês do vínculo). */
  fromMonth: number
  toMonth: number
  commissionCents: number
}

/**
 * Comissão do escritório sobre os pagamentos (em ordem de pagamento). Cada pagamento cobre `months` meses e o valor é
 * dividido igualmente entre eles: os meses 1 a 12 rendem 15%, do 13º em diante, 10%. Um pagamento de 6 meses que
 * começa no 10º mês rende 15% em 3 meses e 10% em 3. Arredonda por pagamento, em centavos.
 */
export function computeCommission (payments: readonly CommissionPayment[]): { lines: CommissionLine[], paidMonths: number, nextRate: number, totalCents: number } {
  const sorted = [...payments].sort((a, b) => new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime())
  let paidMonths = 0
  const lines = sorted.map((p): CommissionLine => {
    const months = Math.max(1, Math.floor(p.months))
    const perMonth = p.amountCents / months
    const firstMonths = Math.max(0, Math.min(months, ACCOUNTING_FIRST_MONTHS - paidMonths))
    const commission = perMonth * (firstMonths * ACCOUNTING_FIRST_RATE + (months - firstMonths) * ACCOUNTING_LATER_RATE)
    const line = { ...p, fromMonth: paidMonths + 1, toMonth: paidMonths + months, commissionCents: Math.round(commission) }
    paidMonths += months
    return line
  })
  return {
    lines,
    paidMonths,
    nextRate: paidMonths < ACCOUNTING_FIRST_MONTHS ? ACCOUNTING_FIRST_RATE : ACCOUNTING_LATER_RATE,
    totalCents: lines.reduce((sum, l) => sum + l.commissionCents, 0),
  }
}

/**
 * Abertura da empresa (Simples Nacional, CGSN 140/2018, art. 22). Desde a fase 2, quem mantém é o escritório:
 * - ao ativar o vínculo, se o restaurante ainda não tem abertura, o mês do vínculo vira o mês de abertura;
 * - o escritório vinculado pode corrigir o mês e o faturamento dos meses antes do Mintly, sempre com um motivo;
 * - o dono só vê. Toda mudança fica no histórico (`ActivityStartChange`), que não se apaga.
 */
export const ACCOUNTING_OPENING_REASON_MAX = 200

const OPENING_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** PUT /accounting/clients/:restaurantId/opening — correção feita pelo escritório. */
export const accountingOpeningSchema = s.object({
  activityStart: s.string().regex(OPENING_MONTH, { message: 'Informe o mês de abertura (AAAA-MM).' }),
  revenueBeforeMintly: s.array(s.object({
    month: s.string().regex(OPENING_MONTH, { message: 'Mês no formato AAAA-MM.' }),
    amount: s.number().min(0, { message: 'O faturamento não pode ser negativo.' }),
  })).max(12, { message: 'No máximo 12 meses.' }),
  reason: s.string()
    .min(3, { message: 'Explique o motivo da correção.' })
    .max(ACCOUNTING_OPENING_REASON_MAX, { message: `O motivo deve ter no máximo ${ACCOUNTING_OPENING_REASON_MAX} caracteres.` }),
})
export type AccountingOpeningRequest = Infer<typeof accountingOpeningSchema>

/** Quem mudou a abertura: o próprio sistema, ao ativar o vínculo, ou o escritório. */
export type ActivityStartChangeSource = 'link' | 'accountant'

export interface OpeningValues {
  /** `AAAA-MM`; vazio = não informado. */
  activityStart: string
  revenueBeforeMintly: Array<{ month: string, amount: number }>
}

/** Uma linha do histórico da abertura (só cresce; nada se apaga). */
export interface ActivityStartChange {
  id: string
  at: Date
  source: ActivityStartChangeSource
  firmName: string
  /** Quem do escritório corrigiu; `null` no preenchimento automático do vínculo. */
  byName: string | null
  before: OpeningValues
  after: OpeningValues
  reason: string | null
}

/** GET /accounting/clients/:restaurantId/opening e GET /restaurants/me/accounting/opening. */
export interface RestaurantOpeningView extends OpeningValues {
  /** Do mais recente ao mais antigo. */
  history: ActivityStartChange[]
}
