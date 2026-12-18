import { ResponseDto, withHeaders } from '../core'
import { HttpBaseClient } from '../core/client/http-base-client'
import type { Headers } from '../core/data/request/headers'
import type { StockItem, StockLot, StockMove, StockPurchase } from '../core/data/stock/stock-entity'
import type { PantryReport } from '../core/data/stock/pantry'
import type { RegionSuppliersReport, SmartPurchasesReport, StockItemPrices } from '../core/data/stock/smart-purchases'
import type {
  StockActionResult,
  StockAdjustmentRequest,
  StockAdjustmentResult,
  StockAlerts,
  StockItemFilter,
  StockItemInsertRequest,
  StockItemUpdateRequest,
  StockPurchaseFilter,
  StockPurchaseInsertRequest,
  StockPurchaseResult,
} from '../core/data/stock/stock-response'

/**
 * Estoque (fase 2): insumos, compras (com frete), lotes com vencimento, ajustes e avisos. Rota `/stock`.
 * Só métodos próprios: não há CRUD genérico nem DELETE (insumo é inativado; compra é cancelada).
 */
export class StockClient {
  private readonly http = new HttpBaseClient<StockItem>('stock')

  /** Insumos do restaurante (ativos primeiro, por nome). */
  async listItems (filter: StockItemFilter, headers: Headers): Promise<ResponseDto<StockItem[]>> {
    const response = await this.http.connection.get<ResponseDto<StockItem[]>>('/items', withHeaders(headers, { params: filter }))
    return response.data
  }

  async insertItem (body: StockItemInsertRequest, headers: Headers): Promise<ResponseDto<StockItem>> {
    const response = await this.http.connection.post<ResponseDto<StockItem>>('/items', body, withHeaders(headers))
    return response.data
  }

  /** Edita nome, grupo, mínimo e observação. A unidade não muda. */
  async updateItem (id: string, body: StockItemUpdateRequest, headers: Headers): Promise<ResponseDto<StockItem>> {
    const response = await this.http.connection.patch<ResponseDto<StockItem>>(`/items/${id}`, body, withHeaders(headers))
    return response.data
  }

  async inactivateItem (id: string, headers: Headers): Promise<ResponseDto<StockActionResult>> {
    const response = await this.http.connection.patch<ResponseDto<StockActionResult>>(`/items/${id}/inactivate`, undefined, withHeaders(headers))
    return response.data
  }

  async reactivateItem (id: string, headers: Headers): Promise<ResponseDto<StockActionResult>> {
    const response = await this.http.connection.patch<ResponseDto<StockActionResult>>(`/items/${id}/reactivate`, undefined, withHeaders(headers))
    return response.data
  }

  /** Lotes do insumo (abertos primeiro, em ordem FEFO; `all=true` inclui os esgotados). */
  async itemLots (id: string, headers: Headers, all = false): Promise<ResponseDto<StockLot[]>> {
    const response = await this.http.connection.get<ResponseDto<StockLot[]>>(`/items/${id}/lots`, withHeaders(headers, { params: all ? { all: 'true' } : {} }))
    return response.data
  }

  /** Histórico de entradas e saídas do insumo (mais recentes primeiro). */
  async itemMoves (id: string, headers: Headers, query: { page?: number; size?: number } = {}): Promise<ResponseDto<StockMove[]>> {
    const response = await this.http.connection.get<ResponseDto<StockMove[]>>(`/items/${id}/moves`, withHeaders(headers, { params: query }))
    return response.data
  }

  /** Registra a compra: cria os lotes e, por padrão, a saída em Movimentações (itens + frete + transporte). */
  async registerPurchase (body: StockPurchaseInsertRequest, headers: Headers): Promise<ResponseDto<StockPurchaseResult>> {
    const response = await this.http.connection.post<ResponseDto<StockPurchaseResult>>('/purchases', body, withHeaders(headers))
    return response.data
  }

  async listPurchases (filter: StockPurchaseFilter, headers: Headers): Promise<ResponseDto<StockPurchase[]>> {
    const response = await this.http.connection.get<ResponseDto<StockPurchase[]>>('/purchases', withHeaders(headers, { params: filter }))
    return response.data
  }

  /** Cancela a compra (só se nada dos lotes saiu ainda): tira os lotes e cancela a saída em Movimentações. */
  async cancelPurchase (id: string, headers: Headers): Promise<ResponseDto<StockActionResult>> {
    const response = await this.http.connection.patch<ResponseDto<StockActionResult>>(`/purchases/${id}/cancel`, undefined, withHeaders(headers))
    return response.data
  }

  /** Perda, vencido descartado, consumo interno ou contagem de inventário. */
  async adjust (body: StockAdjustmentRequest, headers: Headers): Promise<ResponseDto<StockAdjustmentResult>> {
    const response = await this.http.connection.post<ResponseDto<StockAdjustmentResult>>('/adjustments', body, withHeaders(headers))
    return response.data
  }

  /** Lotes vencendo e vencidos, e insumos abaixo do mínimo. */
  async alerts (headers: Headers): Promise<ResponseDto<StockAlerts>> {
    const response = await this.http.connection.get<ResponseDto<StockAlerts>>('/alerts', withHeaders(headers))
    return response.data
  }

  /** Compras inteligentes: gasto de 30 dias por insumo, preço médio e o melhor preço da região. */
  async smartPurchases (headers: Headers): Promise<ResponseDto<SmartPurchasesReport>> {
    const response = await this.http.connection.get<ResponseDto<SmartPurchasesReport>>('/smart-purchases', withHeaders(headers))
    return response.data
  }

  /** Quanto foi pago por um insumo: histórico, médias com e sem frete, por fornecedor e na região. */
  async itemPrices (id: string, headers: Headers): Promise<ResponseDto<StockItemPrices>> {
    const response = await this.http.connection.get<ResponseDto<StockItemPrices>>(`/prices/${id}`, withHeaders(headers))
    return response.data
  }

  /** Fornecedores da cidade do restaurante, anônimos (só com 3 ou mais restaurantes). */
  async regionSuppliers (headers: Headers): Promise<ResponseDto<RegionSuppliersReport>> {
    const response = await this.http.connection.get<ResponseDto<RegionSuppliersReport>>('/suppliers/region', withHeaders(headers))
    return response.data
  }

  /** Despensa: indicadores do estoque e os 4 cards (o que comprar, o que usar, preço que subiu, desperdício). `month` = AAAA-MM. */
  async pantry (headers: Headers, month?: string): Promise<ResponseDto<PantryReport>> {
    const response = await this.http.connection.get<ResponseDto<PantryReport>>('/pantry', withHeaders(headers, month ? { params: { month } } : {}))
    return response.data
  }
}
