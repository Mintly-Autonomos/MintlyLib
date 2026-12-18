import { ResponseDto, withHeaders } from '../core'
import { HttpBaseClient } from '../core/client/http-base-client'
import type { Headers } from '../core/data/request/headers'
import type {
  AccountantLoginRequest,
  AccountantLoginResult,
  AccountantPublic,
  AccountantSignupRequest,
  AccountingDashboard,
  AccountingEnterResult,
  AccountingExportRequest,
  AccountingOpeningRequest,
  AccountingPendingLink,
  AccountingRequestRequest,
  RestaurantAccountingView,
  RestaurantOpeningView,
} from '../core/data/accounting/accounting'

/** Painel do escritório de contabilidade (fase 2, parte 7). Rotas `/accounting`. */
export class AccountingClient {
  private readonly http = new HttpBaseClient<AccountingDashboard>('accounting')

  async signup (body: AccountantSignupRequest, headers: Headers): Promise<ResponseDto<AccountantLoginResult>> {
    const response = await this.http.connection.post<ResponseDto<AccountantLoginResult>>('/auth/signup', body, withHeaders(headers))
    return response.data
  }

  async login (body: AccountantLoginRequest, headers: Headers): Promise<ResponseDto<AccountantLoginResult>> {
    const response = await this.http.connection.post<ResponseDto<AccountantLoginResult>>('/auth/login', body, withHeaders(headers))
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

  async me (headers: Headers): Promise<ResponseDto<AccountantPublic>> {
    const response = await this.http.connection.get<ResponseDto<AccountantPublic>>('/me', withHeaders(headers))
    return response.data
  }

  async dashboard (headers: Headers): Promise<ResponseDto<AccountingDashboard>> {
    const response = await this.http.connection.get<ResponseDto<AccountingDashboard>>('/dashboard', withHeaders(headers))
    return response.data
  }

  /** Pede acesso a um restaurante pelo código dele (o dono aceita ou recusa). */
  async requestAccess (body: AccountingRequestRequest, headers: Headers): Promise<ResponseDto<AccountingPendingLink>> {
    const response = await this.http.connection.post<ResponseDto<AccountingPendingLink>>('/requests', body, withHeaders(headers))
    return response.data
  }

  /** Aceita o convite de um dono. */
  async accept (linkId: string, headers: Headers): Promise<ResponseDto<null>> {
    const response = await this.http.connection.post<ResponseDto<null>>(`/links/${linkId}/accept`, undefined, withHeaders(headers))
    return response.data
  }

  /** Recusa um convite ou desiste de um pedido. */
  async decline (linkId: string, headers: Headers): Promise<ResponseDto<null>> {
    const response = await this.http.connection.post<ResponseDto<null>>(`/links/${linkId}/decline`, undefined, withHeaders(headers))
    return response.data
  }

  /** Deixa de atender o cliente (encerra o vínculo ativo). */
  async end (linkId: string, headers: Headers): Promise<ResponseDto<null>> {
    const response = await this.http.connection.post<ResponseDto<null>>(`/links/${linkId}/end`, undefined, withHeaders(headers))
    return response.data
  }

  /** "Entrar no restaurante": sessão do restaurante só leitura. */
  async enter (restaurantId: string, headers: Headers): Promise<ResponseDto<AccountingEnterResult>> {
    const response = await this.http.connection.post<ResponseDto<AccountingEnterResult>>(`/clients/${restaurantId}/enter`, undefined, withHeaders(headers))
    return response.data
  }

  /** Marca a exportação do mês (some o aviso de exportação pendente). */
  async recordExport (restaurantId: string, body: AccountingExportRequest, headers: Headers): Promise<ResponseDto<null>> {
    const response = await this.http.connection.post<ResponseDto<null>>(`/clients/${restaurantId}/exports`, body, withHeaders(headers))
    return response.data
  }

  /** Abertura da empresa do cliente, com o histórico de mudanças. */
  async opening (restaurantId: string, headers: Headers): Promise<ResponseDto<RestaurantOpeningView>> {
    const response = await this.http.connection.get<ResponseDto<RestaurantOpeningView>>(`/clients/${restaurantId}/opening`, withHeaders(headers))
    return response.data
  }

  /** O escritório corrige a abertura (com motivo; fica no histórico). */
  async saveOpening (restaurantId: string, body: AccountingOpeningRequest, headers: Headers): Promise<ResponseDto<RestaurantOpeningView>> {
    const response = await this.http.connection.put<ResponseDto<RestaurantOpeningView>>(`/clients/${restaurantId}/opening`, body, withHeaders(headers))
    return response.data
  }
}

/** Contabilidade do lado do restaurante: código, escritório atual, convites e pedidos. Rotas `/restaurants/me/accounting`. */
export class RestaurantAccountingClient {
  private readonly http = new HttpBaseClient<RestaurantAccountingView>('restaurants')

  async view (headers: Headers): Promise<ResponseDto<RestaurantAccountingView>> {
    const response = await this.http.connection.get<ResponseDto<RestaurantAccountingView>>('/me/accounting', withHeaders(headers))
    return response.data
  }

  /** Abertura da empresa (mantida pelo escritório) e o histórico de mudanças. Só leitura para o restaurante. */
  async opening (headers: Headers): Promise<ResponseDto<RestaurantOpeningView>> {
    const response = await this.http.connection.get<ResponseDto<RestaurantOpeningView>>('/me/accounting/opening', withHeaders(headers))
    return response.data
  }

  /** O dono convida um escritório pelo e-mail ou pelo código. */
  async invite (body: { target: string }, headers: Headers): Promise<ResponseDto<RestaurantAccountingView>> {
    const response = await this.http.connection.post<ResponseDto<RestaurantAccountingView>>('/me/accounting/invites', body, withHeaders(headers))
    return response.data
  }

  async accept (linkId: string, headers: Headers): Promise<ResponseDto<RestaurantAccountingView>> {
    const response = await this.http.connection.post<ResponseDto<RestaurantAccountingView>>(`/me/accounting/${linkId}/accept`, undefined, withHeaders(headers))
    return response.data
  }

  async decline (linkId: string, headers: Headers): Promise<ResponseDto<RestaurantAccountingView>> {
    const response = await this.http.connection.post<ResponseDto<RestaurantAccountingView>>(`/me/accounting/${linkId}/decline`, undefined, withHeaders(headers))
    return response.data
  }

  /** Encerra o vínculo com o escritório atual. */
  async end (linkId: string, headers: Headers): Promise<ResponseDto<RestaurantAccountingView>> {
    const response = await this.http.connection.post<ResponseDto<RestaurantAccountingView>>(`/me/accounting/${linkId}/end`, undefined, withHeaders(headers))
    return response.data
  }
}
