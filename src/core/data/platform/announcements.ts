import { Sapphire } from '@ascendance-hub/sapphire-core'
import type { Infer } from '@ascendance-hub/sapphire-core'

const s = new Sapphire()

/**
 * Comunicados do administrador (fase 2, parte 6): e-mail para todos os donos e/ou aviso no sininho de todos os
 * usuários (coleção `notifications`, com lido e não lido por pessoa em `notification_reads`).
 */
export const ANNOUNCEMENT_TITLE_MAX = 120
export const ANNOUNCEMENT_BODY_MAX = 2000
/** O sininho mostra os comunicados dos últimos N dias. */
export const ANNOUNCEMENT_BELL_DAYS = 60

export const announcementCreateSchema = s.object({
  title: s.string()
    .min(3, { message: 'Escreva um título.' })
    .max(ANNOUNCEMENT_TITLE_MAX, { message: `O título deve ter no máximo ${ANNOUNCEMENT_TITLE_MAX} caracteres.` }),
  body: s.string()
    .min(10, { message: 'Escreva o texto do comunicado.' })
    .max(ANNOUNCEMENT_BODY_MAX, { message: `O texto deve ter no máximo ${ANNOUNCEMENT_BODY_MAX} caracteres.` }),
  /** Mandar por e-mail para os donos de todos os restaurantes (menos os banidos). */
  email: s.boolean(),
  /** Mostrar no sininho de todos os usuários. */
  bell: s.boolean(),
})
export type AnnouncementCreateRequest = Infer<typeof announcementCreateSchema>

export interface AnnouncementEmailStatus {
  status: 'sending' | 'done'
  recipients: number
  sent: number
  failed: number
}

export interface Announcement {
  _id: string
  title: string
  body: string
  createdAt: string | Date
  createdByName: string
  bell: boolean
  /** Ausente quando o comunicado não foi por e-mail. */
  email?: AnnouncementEmailStatus
}

/** Um comunicado no sininho de quem está logado no restaurante. */
export interface UserNotification {
  id: string
  title: string
  body: string
  createdAt: string | Date
  read: boolean
}
