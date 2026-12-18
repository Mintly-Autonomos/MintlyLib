import { Sapphire } from '@ascendance-hub/sapphire-core'
import type { Infer } from '@ascendance-hub/sapphire-core'
import type { RestaurantRegion } from '../restaurant/restaurant-schema'
import type { SubscriptionTier } from '../subscription'

const s = new Sapphire()

/**
 * Painel do administrador do sistema (fase 2, parte 6). É um login à parte (`platform_users`), só para o Nathan e
 * os sócios: o token tem outro "tenant" e não abre nenhuma rota de restaurante (e vice-versa).
 */
export const PLATFORM_ADMIN_ROLE = 'platformAdmin'

export const platformLoginSchema = s.object({
  email: s.string().email({ message: 'Informe um e-mail válido.' }),
  password: s.string().min(1, { message: 'Informe a senha.' }),
})
export type PlatformLoginRequest = Infer<typeof platformLoginSchema>

export interface PlatformUserPublic {
  _id: string
  name: string
  email: string
  role: typeof PLATFORM_ADMIN_ROLE
}

export interface PlatformLoginResult {
  accessToken: string
  refreshToken: string
  user: PlatformUserPublic
}

// ---------- Restaurantes ----------

/** Situação da assinatura como o painel mostra. */
export type PlatformSubscriptionStatus = 'active' | 'expired' | 'none'

/** Banimento gravado no restaurante (`restaurants.ban`). Ausente = não banido. */
export interface RestaurantBan {
  at: string | Date
  reason: string
  byName: string
}

export interface PlatformRestaurantRow {
  id: string
  name: string
  createdAt: string | Date | null
  owner: { id: string, name: string, email: string } | null
  /** E-mails de todos os usuários ativos ou convidados do restaurante (dono primeiro). */
  emails: string[]
  tier: SubscriptionTier
  subscriptionStatus: PlatformSubscriptionStatus
  endsAt: string | Date | null
  /** Renovação automática: ausente = nunca houve. */
  recurringStatus: string | null
  region: RestaurantRegion | null
  ban: RestaurantBan | null
}

export interface PlatformRestaurantFilter {
  /** Nome do restaurante ou e-mail de alguém dele. */
  search?: string
  status?: PlatformSubscriptionStatus | 'banned'
  page?: number
}

export const PLATFORM_PAGE_SIZE = 25

export interface PlatformPage<T> {
  items: T[]
  total: number
  page: number
  size: number
}

export interface PlatformMember {
  id: string
  name: string
  email: string
  role: 'owner' | 'member'
  /** Perfil do funcionário ('manager' | 'operations'); ausente no dono. */
  profile?: string
  status: string
  lastAccessAt: string | Date | null
}

export type PlatformHistoryKind =
  | 'created'
  | 'payment'
  | 'ban'
  | 'unban'
  | 'ownerChange'
  | 'renewalCancelled'
  | 'deletionRequested'

export interface PlatformHistoryEntry {
  at: string | Date
  kind: PlatformHistoryKind
  text: string
  /** Quem fez (administrador), quando foi uma ação do painel. */
  actorName?: string
}

export interface PlatformRestaurantDetail {
  restaurant: PlatformRestaurantRow
  members: PlatformMember[]
  /** Do mais recente para o mais antigo. */
  history: PlatformHistoryEntry[]
}

export const PLATFORM_BAN_REASON_MIN = 5
export const PLATFORM_BAN_REASON_MAX = 300

export const platformBanSchema = s.object({
  reason: s.string()
    .min(PLATFORM_BAN_REASON_MIN, { message: `Escreva o motivo (pelo menos ${PLATFORM_BAN_REASON_MIN} letras).` })
    .max(PLATFORM_BAN_REASON_MAX, { message: `O motivo deve ter no máximo ${PLATFORM_BAN_REASON_MAX} caracteres.` }),
})
export type PlatformBanRequest = Infer<typeof platformBanSchema>

export interface PlatformBanResult {
  restaurant: PlatformRestaurantRow
  /** A renovação automática foi cancelada no provedor (ou não havia renovação ativa). */
  renewalCancelled: boolean
  /** Quando o provedor falhou: o banimento vale, mas a renovação precisa ser cancelada de novo. */
  renewalError?: string
}

export const platformOwnerChangeSchema = s.object({
  userId: s.string().min(1, { message: 'Escolha o novo dono.' }),
})
export type PlatformOwnerChangeRequest = Infer<typeof platformOwnerChangeSchema>
