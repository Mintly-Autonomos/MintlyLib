import { ResponseDto, withHeaders } from '../core'
import { HttpBaseClient } from '../core/client/http-base-client'
import type { Headers } from '../core/data/request/headers'
import type { UserNotification } from '../core/data/platform/announcements'

/** Comunicados do Mintly no sininho de quem está logado (fase 2, parte 6). Rota `/notifications`. */
export class NotificationClient {
  private readonly http = new HttpBaseClient<UserNotification>('notifications')

  async list (headers: Headers): Promise<ResponseDto<UserNotification[]>> {
    const response = await this.http.connection.get<ResponseDto<UserNotification[]>>('', withHeaders(headers))
    return response.data
  }

  async markRead (id: string, headers: Headers): Promise<ResponseDto<null>> {
    const response = await this.http.connection.post<ResponseDto<null>>(`/${id}/read`, undefined, withHeaders(headers))
    return response.data
  }
}
