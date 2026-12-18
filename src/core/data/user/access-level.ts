import { UserRole } from './user-schema'
import { MEMBER_PROFILE_DEFAULT, MemberProfile } from './member-profile'

/**
 * Escritório de contabilidade dentro de um restaurante (fase 2, parte 7): só leitura de relatórios, movimentações e
 * exportação. Não é um perfil de funcionário (não fica gravado em `users`): vem do token de "Entrar no restaurante".
 */
export const ACCOUNTANT_ACCESS = 'accountant'

/** O que um usuário logado pode fazer: o dono, o perfil do funcionário (E.3) ou o escritório de contabilidade. */
export type AccessLevel = 'owner' | MemberProfile | typeof ACCOUNTANT_ACCESS

/** Nível de acesso de um usuário. Funcionário sem perfil gravado vale `MEMBER_PROFILE_DEFAULT`. */
export function accessLevelOf (user: { role: UserRole | string; memberProfile?: MemberProfile | string | null }): AccessLevel {
  if (user.role === UserRole.Owner) return 'owner'
  return user.memberProfile === MemberProfile.Operations ? MemberProfile.Operations : MEMBER_PROFILE_DEFAULT
}

/** Relatórios e painéis (Visão geral, Fluxo de caixa, Receitas, Custos, Resultado, Previsões, IA). */
export function canViewReports (level: AccessLevel): boolean {
  return level !== MemberProfile.Operations
}

/** Mudar cadastros: contas, categorias, cardápio e saldo inicial. */
export function canManageSetup (level: AccessLevel): boolean {
  return level !== MemberProfile.Operations && level !== ACCOUNTANT_ACCESS
}

/** Lançar ou alterar qualquer coisa. O escritório de contabilidade só lê. */
export function canWrite (level: AccessLevel): boolean {
  return level !== ACCOUNTANT_ACCESS
}

/** Ver e lançar movimentações de pessoal (categorias do grupo `labor`: salários, pró-labore, encargos). */
export function canSeePersonnel (level: AccessLevel): boolean {
  return level !== MemberProfile.Operations
}
