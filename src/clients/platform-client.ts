import { ResponseDto, withHeaders } from '../core'
import { HttpBaseClient } from '../core/client/http-base-client'
import type { Headers } from '../core/data/request/headers'
import type {
  PlatformBanRequest,
  PlatformBanResult,
  PlatformLoginRequest,
  PlatformLoginResult,
  PlatformOwnerChangeRequest,
  PlatformPage,
  PlatformRestaurantDetail,
  PlatformRestaurantFilter,
  PlatformRestaurantRow,
  PlatformUserPublic,
} from '../core/data/platform/platform'
import type { Announcement, AnnouncementCreateRequest } from '../core/data/platform/announcements'
import type { PlatformLogEntry, PlatformLogFilter, PlatformPerformanceReport } from '../core/data/platform/platform-logs'
import type { PartnerSupplierCreateRequest, PartnerSupplierRow, PartnerSupplierUpdateRequest } from '../core/data/platform/partner-suppliers'

/**
 * Painel do administrador do sistema (fase 2, parte 6). Rota `/platform`. O login é próprio (`/platform/auth`):
 * o token de restaurante não abre estas rotas e o token do painel não abre as do restaurante.
 */
export class PlatformClient {
  private readonly http = new HttpBaseClient<PlatformRestaurantRow>('platform')

  async login (body: PlatformLoginRequest, headers: Headers): Promise<ResponseDto<PlatformLoginResult>> {
    const response = await this.http.connection.post<ResponseDto<PlatformLoginResult>>('/auth/login', body, withHeaders(headers))
    return response.data
  }

  async refresh (refreshToken: string, headers: Headers): Promise<ResponseDto<{ accessToken: string, refreshToken: string }>> {
    const response = await this.http.connection.post<ResponseDto<{ accessToken: string, refreshToken: string }>>('/auth/refresh', { refreshToken }, withHeaders(headers))
    return response.data
  }

  async logout (refreshToken: string, headers: Headers): Promise<ResponseDto<null>> {
    const response = await this.http.connection.post<ResponseDto<null>>('/auth/logout', { refreshToken }, withHeaders(headers))
    return response.data
  }

  async me (headers: Headers): Promise<ResponseDto<PlatformUserPublic>> {
    const response = await this.http.connection.get<ResponseDto<PlatformUserPublic>>('/me', withHeaders(headers))
    return response.data
  }

  // ---------- Restaurantes ----------

  async restaurants (filter: PlatformRestaurantFilter, headers: Headers): Promise<ResponseDto<PlatformPage<PlatformRestaurantRow>>> {
    const response = await this.http.connection.get<ResponseDto<PlatformPage<PlatformRestaurantRow>>>('/restaurants', withHeaders(headers, { params: filter }))
    return response.data
  }

  async restaurant (id: string, headers: Headers): Promise<ResponseDto<PlatformRestaurantDetail>> {
    const response = await this.http.connection.get<ResponseDto<PlatformRestaurantDetail>>(`/restaurants/${id}`, withHeaders(headers))
    return response.data
  }

  /** Bane: bloqueia o login de todos do restaurante e cancela a renovação da assinatura. */
  async ban (id: string, body: PlatformBanRequest, headers: Headers): Promise<ResponseDto<PlatformBanResult>> {
    const response = await this.http.connection.post<ResponseDto<PlatformBanResult>>(`/restaurants/${id}/ban`, body, withHeaders(headers))
    return response.data
  }

  /** Libera o login de novo (a renovação o dono reativa). */
  async unban (id: string, headers: Headers): Promise<ResponseDto<PlatformRestaurantRow>> {
    const response = await this.http.connection.post<ResponseDto<PlatformRestaurantRow>>(`/restaurants/${id}/unban`, undefined, withHeaders(headers))
    return response.data
  }

  /** Troca o dono por um funcionário ativo do restaurante (o dono antigo vira Gerente). */
  async changeOwner (id: string, body: PlatformOwnerChangeRequest, headers: Headers): Promise<ResponseDto<PlatformRestaurantDetail>> {
    const response = await this.http.connection.post<ResponseDto<PlatformRestaurantDetail>>(`/restaurants/${id}/owner`, body, withHeaders(headers))
    return response.data
  }

  // ---------- Comunicados ----------

  async announcements (headers: Headers): Promise<ResponseDto<Announcement[]>> {
    const response = await this.http.connection.get<ResponseDto<Announcement[]>>('/announcements', withHeaders(headers))
    return response.data
  }

  async createAnnouncement (body: AnnouncementCreateRequest, headers: Headers): Promise<ResponseDto<Announcement>> {
    const response = await this.http.connection.post<ResponseDto<Announcement>>('/announcements', body, withHeaders(headers))
    return response.data
  }

  // ---------- Logs e tempo das chamadas ----------

  async logs (filter: PlatformLogFilter, headers: Headers): Promise<ResponseDto<PlatformPage<PlatformLogEntry>>> {
    const response = await this.http.connection.get<ResponseDto<PlatformPage<PlatformLogEntry>>>('/logs', withHeaders(headers, { params: filter }))
    return response.data
  }

  /** `day` = AAAA-MM-DD (padrão: hoje). */
  async performance (headers: Headers, day?: string): Promise<ResponseDto<PlatformPerformanceReport>> {
    const response = await this.http.connection.get<ResponseDto<PlatformPerformanceReport>>('/performance', withHeaders(headers, day ? { params: { day } } : {}))
    return response.data
  }

  // ---------- Fornecedores parceiros ----------

  async partnerSuppliers (headers: Headers): Promise<ResponseDto<PartnerSupplierRow[]>> {
    const response = await this.http.connection.get<ResponseDto<PartnerSupplierRow[]>>('/partner-suppliers', withHeaders(headers))
    return response.data
  }

  async createPartnerSupplier (body: PartnerSupplierCreateRequest, headers: Headers): Promise<ResponseDto<PartnerSupplierRow>> {
    const response = await this.http.connection.post<ResponseDto<PartnerSupplierRow>>('/partner-suppliers', body, withHeaders(headers))
    return response.data
  }

  async updatePartnerSupplier (id: string, body: PartnerSupplierUpdateRequest, headers: Headers): Promise<ResponseDto<PartnerSupplierRow>> {
    const response = await this.http.connection.patch<ResponseDto<PartnerSupplierRow>>(`/partner-suppliers/${id}`, body, withHeaders(headers))
    return response.data
  }
}
