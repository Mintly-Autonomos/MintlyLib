/**
 * Logs importantes para o painel do administrador (coleção `platform_logs`, apagados sozinhos depois de
 * `PLATFORM_LOG_RETENTION_DAYS`): erros 5xx, logins bloqueados, pagamentos recusados e webhooks recebidos.
 */
export const PLATFORM_LOG_KINDS = ['error', 'loginBlocked', 'paymentDeclined', 'webhook'] as const
export type PlatformLogKind = (typeof PLATFORM_LOG_KINDS)[number]

export const PLATFORM_LOG_KIND_LABEL: Record<PlatformLogKind, string> = {
  error: 'Erro no servidor',
  loginBlocked: 'Login bloqueado',
  paymentDeclined: 'Pagamento recusado',
  webhook: 'Webhook',
}

export const PLATFORM_LOG_RETENTION_DAYS = 30

export interface PlatformLogEntry {
  id: string
  at: string | Date
  kind: PlatformLogKind
  message: string
  restaurantId?: string
  details: Record<string, string | number | boolean | null>
}

export interface PlatformLogFilter {
  kind?: PlatformLogKind
  page?: number
}

// ---------- Tempo das chamadas ----------

/** Quantas amostras de tempo cada rota guarda por dia (as mais recentes). */
export const ROUTE_STATS_SAMPLE_MAX = 500

/** Percentil (0–100) de uma lista de tempos, pelo método do "rank mais próximo". 0 sem amostras. */
export function percentile (samples: number[], p: number): number {
  if (samples.length === 0) return 0
  const sorted = [...samples].sort((a, b) => a - b)
  const rank = Math.ceil((Math.min(100, Math.max(0, p)) / 100) * sorted.length)
  return sorted[Math.max(0, rank - 1)] as number
}

export interface RouteStatRow {
  method: string
  /** Rota com os parâmetros (`/stock/prices/:id`), nunca o caminho com ids. */
  route: string
  /** Chamadas no dia. */
  count: number
  /** Milissegundos (inteiros). */
  p50: number
  p95: number
  max: number
}

export interface PlatformPerformanceReport {
  /** AAAA-MM-DD (horário de Brasília). */
  day: string
  rows: RouteStatRow[]
}
