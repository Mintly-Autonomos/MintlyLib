import { ResponseDto, withHeaders } from '../core'
import { HttpBaseClient } from '../core/client/http-base-client'
import type { Headers } from '../core/data/request/headers'
import type {
  MercadoPagoConnectRequest,
  MercadoPagoConnectionView,
  OperationAccessCreateRequest,
  OperationAccessWithPin,
  OperationCall,
  OperationLoginRequest,
  OperationLoginResult,
  OperationMenuItem,
  OperationSession,
  OperationSettingsRequest,
  Order,
  OrderCallRequest,
  OrderCheckoutResult,
  OrderCreateRequest,
  OrderItemsUpdateRequest,
  OrderPayRequest,
  OrderStatusRequest,
  RestaurantOperationView,
} from '../core/data/order/order'

type Tokens = { accessToken: string, refreshToken: string }

/** Aparelhos de pedidos: mesa, garçom, cozinha e caixa (fase 2, parte 8a). Rotas `/operation`. */
export class OperationClient {
  private readonly http = new HttpBaseClient<Order>('operation')

  async login (body: OperationLoginRequest, headers: Headers): Promise<ResponseDto<OperationLoginResult>> {
    const response = await this.http.connection.post<ResponseDto<OperationLoginResult>>('/auth/login', body, withHeaders(headers))
    return response.data
  }

  async refresh (refreshToken: string, headers: Headers): Promise<ResponseDto<Tokens>> {
    const response = await this.http.connection.post<ResponseDto<Tokens>>('/auth/refresh', { refreshToken }, withHeaders(headers))
    return response.data
  }

  async logout (refreshToken: string, headers: Headers): Promise<ResponseDto<null>> {
    const response = await this.http.connection.post<ResponseDto<null>>('/auth/logout', { refreshToken }, withHeaders(headers))
    return response.data
  }

  async me (headers: Headers): Promise<ResponseDto<OperationSession>> {
    const response = await this.http.connection.get<ResponseDto<OperationSession>>('/me', withHeaders(headers))
    return response.data
  }

  async menu (headers: Headers): Promise<ResponseDto<OperationMenuItem[]>> {
    const response = await this.http.connection.get<ResponseDto<OperationMenuItem[]>>('/menu', withHeaders(headers))
    return response.data
  }

  async menuPhoto (menuItemId: string, headers: Headers): Promise<ResponseDto<{ photo: string | null }>> {
    const response = await this.http.connection.get<ResponseDto<{ photo: string | null }>>(`/menu/${menuItemId}/photo`, withHeaders(headers))
    return response.data
  }

  /** Pedidos do dia (a mesa recebe só os seus). */
  async orders (headers: Headers): Promise<ResponseDto<Order[]>> {
    const response = await this.http.connection.get<ResponseDto<Order[]>>('/orders', withHeaders(headers))
    return response.data
  }

  async create (body: OrderCreateRequest, headers: Headers): Promise<ResponseDto<Order>> {
    const response = await this.http.connection.post<ResponseDto<Order>>('/orders', body, withHeaders(headers))
    return response.data
  }

  async updateItems (orderId: string, body: OrderItemsUpdateRequest, headers: Headers): Promise<ResponseDto<Order>> {
    const response = await this.http.connection.put<ResponseDto<Order>>(`/orders/${orderId}/items`, body, withHeaders(headers))
    return response.data
  }

  async setStatus (orderId: string, body: OrderStatusRequest, headers: Headers): Promise<ResponseDto<Order>> {
    const response = await this.http.connection.patch<ResponseDto<Order>>(`/orders/${orderId}/status`, body, withHeaders(headers))
    return response.data
  }

  async call (orderId: string, body: OrderCallRequest, headers: Headers): Promise<ResponseDto<Order>> {
    const response = await this.http.connection.post<ResponseDto<Order>>(`/orders/${orderId}/calls`, body, withHeaders(headers))
    return response.data
  }

  async pay (orderId: string, body: OrderPayRequest, headers: Headers): Promise<ResponseDto<Order>> {
    const response = await this.http.connection.post<ResponseDto<Order>>(`/orders/${orderId}/pay`, body, withHeaders(headers))
    return response.data
  }

  /** Link de pagamento do Mercado Pago do restaurante (o pedido vira pago só com o aviso do Mercado Pago). */
  async checkout (orderId: string, headers: Headers): Promise<ResponseDto<OrderCheckoutResult>> {
    const response = await this.http.connection.post<ResponseDto<OrderCheckoutResult>>(`/orders/${orderId}/checkout`, {}, withHeaders(headers))
    return response.data
  }

  /** Chamadas para este aparelho ainda não lidas (sininho). */
  async calls (headers: Headers): Promise<ResponseDto<OperationCall[]>> {
    const response = await this.http.connection.get<ResponseDto<OperationCall[]>>('/calls', withHeaders(headers))
    return response.data
  }

  async readCall (orderId: string, callId: string, headers: Headers): Promise<ResponseDto<null>> {
    const response = await this.http.connection.post<ResponseDto<null>>(`/orders/${orderId}/calls/${callId}/read`, {}, withHeaders(headers))
    return response.data
  }
}

/** Lado do dono: aparelhos de pedidos e a conta/categoria das vendas dos pedidos. Rotas `/restaurants/me/operation`. */
export class RestaurantOperationClient {
  private readonly http = new HttpBaseClient<RestaurantOperationView>('restaurants')

  async view (headers: Headers): Promise<ResponseDto<RestaurantOperationView>> {
    const response = await this.http.connection.get<ResponseDto<RestaurantOperationView>>('/me/operation', withHeaders(headers))
    return response.data
  }

  async createAccess (body: OperationAccessCreateRequest, headers: Headers): Promise<ResponseDto<OperationAccessWithPin>> {
    const response = await this.http.connection.post<ResponseDto<OperationAccessWithPin>>('/me/operation/accesses', body, withHeaders(headers))
    return response.data
  }

  async newPin (accessId: string, headers: Headers): Promise<ResponseDto<OperationAccessWithPin>> {
    const response = await this.http.connection.post<ResponseDto<OperationAccessWithPin>>(`/me/operation/accesses/${accessId}/pin`, {}, withHeaders(headers))
    return response.data
  }

  async revokeAccess (accessId: string, headers: Headers): Promise<ResponseDto<RestaurantOperationView>> {
    const response = await this.http.connection.post<ResponseDto<RestaurantOperationView>>(`/me/operation/accesses/${accessId}/revoke`, {}, withHeaders(headers))
    return response.data
  }

  async saveSettings (body: OperationSettingsRequest, headers: Headers): Promise<ResponseDto<RestaurantOperationView>> {
    const response = await this.http.connection.put<ResponseDto<RestaurantOperationView>>('/me/operation/settings', body, withHeaders(headers))
    return response.data
  }

  /** Conta do Mercado Pago conectada (sem o token). */
  async mercadoPago (headers: Headers): Promise<ResponseDto<MercadoPagoConnectionView>> {
    const response = await this.http.connection.get<ResponseDto<MercadoPagoConnectionView>>('/me/operation/mercadopago', withHeaders(headers))
    return response.data
  }

  /** Endereço de autorização do Mercado Pago (o site leva o dono até lá). */
  async mercadoPagoConnectUrl (headers: Headers): Promise<ResponseDto<{ url: string }>> {
    const response = await this.http.connection.post<ResponseDto<{ url: string }>>('/me/operation/mercadopago/connect-url', {}, withHeaders(headers))
    return response.data
  }

  /** Conclui a conexão com o `code` e o `state` que o Mercado Pago devolveu ao site. */
  async mercadoPagoConnect (body: MercadoPagoConnectRequest, headers: Headers): Promise<ResponseDto<MercadoPagoConnectionView>> {
    const response = await this.http.connection.post<ResponseDto<MercadoPagoConnectionView>>('/me/operation/mercadopago/connect', body, withHeaders(headers))
    return response.data
  }

  async mercadoPagoDisconnect (headers: Headers): Promise<ResponseDto<MercadoPagoConnectionView>> {
    const response = await this.http.connection.post<ResponseDto<MercadoPagoConnectionView>>('/me/operation/mercadopago/disconnect', {}, withHeaders(headers))
    return response.data
  }
}
