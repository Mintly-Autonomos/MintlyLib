import { ResponseDto, withHeaders } from '../core'
import { HttpBaseClient } from '../core/client/http-base-client'
import type { Findable, Listable } from '../core/client/base-client'
import type { FindAllRequestDto } from '../core/data/request/pagination'
import type { Headers } from '../core/data/request/headers'
import type { MenuItem } from '../core/data/menu/menu-item-entity'
import type {
  MenuItemActionResult,
  MenuItemInsertRequest,
  MenuItemPriceAlert,
  MenuItemUpdateRequest,
} from '../core/data/menu/menu-item-response'
import type { MenuCategoryProfile, MenuCategoryProfilesResponse } from '../core/data/menu/sales-profile'
import type { MenuItemPhotoResult, RecipeLine } from '../core/data/menu/menu-recipe'

/**
 * Cardápio (pratos com preço). A rota /menu-items NÃO expõe GET /:id nem DELETE (só inativação).
 * COMPÕE o HttpBaseClient e re-expõe o subconjunto válido + as ações próprias de preço.
 */
export class MenuItemClient implements Findable<MenuItem>, Listable<MenuItem> {
  private readonly http = new HttpBaseClient<MenuItem>('menu-items')

  /** Cadastra um prato. O servidor define status, datas e restaurante. */
  async insert (body: MenuItemInsertRequest, headers: Headers): Promise<ResponseDto<MenuItem>> {
    const response = await this.http.connection.post<ResponseDto<MenuItem>>('/', body, withHeaders(headers))
    return response.data
  }

  find (filter: Partial<MenuItem>, headers: Headers): Promise<ResponseDto<MenuItem>> {
    return this.http.find(filter, headers)
  }

  findAll (filter: FindAllRequestDto<MenuItem>, headers: Headers): Promise<ResponseDto<MenuItem[]>> {
    return this.http.findAll(filter, headers)
  }

  /** Edita nome/categoria. Para mudar o preço use `updatePrice`. */
  update (id: string, body: MenuItemUpdateRequest, headers: Headers): Promise<ResponseDto<MenuItem>> {
    return this.http.update(id, body as Partial<MenuItem>, headers)
  }

  /** Muda o preço: atualiza o valor e conta como revisão (silencia o aviso). */
  async updatePrice (id: string, price: number, headers: Headers): Promise<ResponseDto<MenuItem>> {
    const response = await this.http.connection.patch<ResponseDto<MenuItem>>(`/${id}/price`, { price }, withHeaders(headers))
    return response.data
  }

  /** "Não quero mudar": mantém o valor e conta como revisão (silencia o aviso). Não recebe corpo. */
  async keepPrice (id: string, headers: Headers): Promise<ResponseDto<MenuItem>> {
    const response = await this.http.connection.post<ResponseDto<MenuItem>>(`/${id}/price-review`, undefined, withHeaders(headers))
    return response.data
  }

  /** Perfil de venda escolhido para cada categoria do cardápio. */
  async categoryProfiles (headers: Headers): Promise<ResponseDto<MenuCategoryProfilesResponse>> {
    const response = await this.http.connection.get<ResponseDto<MenuCategoryProfilesResponse>>('/category-profiles', withHeaders(headers))
    return response.data
  }

  /** Troca a lista inteira dos perfis por categoria (dono ou gerente). */
  async saveCategoryProfiles (profiles: MenuCategoryProfile[], headers: Headers): Promise<ResponseDto<MenuCategoryProfilesResponse>> {
    const response = await this.http.connection.put<ResponseDto<MenuCategoryProfilesResponse>>('/category-profiles', { profiles }, withHeaders(headers))
    return response.data
  }

  /** Pratos ativos com o preço sem revisão há PRICE_REVIEW_ALERT_DAYS dias ou mais. Read-only. */
  async priceAlerts (headers: Headers): Promise<ResponseDto<MenuItemPriceAlert[]>> {
    const response = await this.http.connection.get<ResponseDto<MenuItemPriceAlert[]>>('/price-alerts', withHeaders(headers))
    return response.data
  }

  /**
   * Troca a ficha técnica do prato (fase 2). A API calcula o custo pela ficha e o devolve no prato.
   * Lista vazia remove a ficha: o custo fica o último calculado e volta a ser digitado.
   */
  async updateRecipe (id: string, recipe: RecipeLine[], headers: Headers): Promise<ResponseDto<MenuItem>> {
    const response = await this.http.connection.put<ResponseDto<MenuItem>>(`/${id}/recipe`, { recipe }, withHeaders(headers))
    return response.data
  }

  /** Foto do prato (data URL), ou `photo: null` quando não tem. */
  async photo (id: string, headers: Headers): Promise<ResponseDto<MenuItemPhotoResult>> {
    const response = await this.http.connection.get<ResponseDto<MenuItemPhotoResult>>(`/${id}/photo`, withHeaders(headers))
    return response.data
  }

  /** Troca a foto do prato (JPG, PNG ou WebP, até 512 KB; o navegador comprime antes). */
  async updatePhoto (id: string, photo: string, headers: Headers): Promise<ResponseDto<MenuItemPhotoResult>> {
    const response = await this.http.connection.put<ResponseDto<MenuItemPhotoResult>>(`/${id}/photo`, { photo }, withHeaders(headers))
    return response.data
  }

  /** Remove a foto do prato. */
  async removePhoto (id: string, headers: Headers): Promise<ResponseDto<MenuItemPhotoResult>> {
    const response = await this.http.connection.delete<ResponseDto<MenuItemPhotoResult>>(`/${id}/photo`, withHeaders(headers))
    return response.data
  }

  /** Inativa o prato (some dos novos usos; nada é apagado). Não recebe corpo. */
  async inactivateUpdate (id: string, headers: Headers): Promise<ResponseDto<MenuItemActionResult>> {
    const response = await this.http.connection.patch<ResponseDto<MenuItemActionResult>>(`/${id}/inactivate`, undefined, withHeaders(headers))
    return response.data
  }

  /** Reativa o prato. Não recebe corpo. */
  async reactivateUpdate (id: string, headers: Headers): Promise<ResponseDto<MenuItemActionResult>> {
    const response = await this.http.connection.patch<ResponseDto<MenuItemActionResult>>(`/${id}/reactivate`, undefined, withHeaders(headers))
    return response.data
  }
}
