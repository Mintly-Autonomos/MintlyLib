import { StockClient } from './stock-client'
import { MasterClient } from '../core/client/master-client'

describe('StockClient', () => {
  beforeAll(() => { process.env.BACK_END_URL = 'http://api.test' })
  const headers = { env: 'staging', authorization: 'Bearer t' } as any
  const spy = (client: any, method: 'get' | 'post' | 'patch') => jest.spyOn(client.http.connection, method).mockResolvedValue({ data: { payload: {} } } as any)

  it('insumos → /items', async () => {
    const c = new StockClient()
    const get = spy(c, 'get')
    const post = spy(c, 'post')
    const patch = spy(c, 'patch')
    await c.listItems({ name: 'tom' }, headers)
    await c.insertItem({ name: 'Tomate', unit: 'g' as any }, headers)
    await c.updateItem('i1', { minQty: 500 }, headers)
    await c.inactivateItem('i1', headers)
    await c.itemLots('i1', headers, true)
    await c.itemMoves('i1', headers, { page: 2 })
    expect(get).toHaveBeenCalledWith('/items', expect.objectContaining({ params: { name: 'tom' } }))
    expect(post).toHaveBeenCalledWith('/items', { name: 'Tomate', unit: 'g' }, expect.anything())
    expect(patch).toHaveBeenCalledWith('/items/i1', { minQty: 500 }, expect.anything())
    expect(patch).toHaveBeenCalledWith('/items/i1/inactivate', undefined, expect.anything())
    expect(get).toHaveBeenCalledWith('/items/i1/lots', expect.objectContaining({ params: { all: 'true' } }))
    expect(get).toHaveBeenCalledWith('/items/i1/moves', expect.objectContaining({ params: { page: 2 } }))
  })

  it('compras, ajustes e avisos', async () => {
    const c = new StockClient()
    const get = spy(c, 'get')
    const post = spy(c, 'post')
    const patch = spy(c, 'patch')
    const body = { date: new Date(), items: [], freight: 0, transportCost: 0 } as any
    await c.registerPurchase(body, headers)
    await c.cancelPurchase('p1', headers)
    await c.adjust({ stockItemId: 'i1', kind: 'loss' as any, qty: 1 }, headers)
    await c.alerts(headers)
    await c.pantry(headers, '2026-12')
    await c.smartPurchases(headers)
    await c.itemPrices('i1', headers)
    await c.regionSuppliers(headers)
    expect(get).toHaveBeenCalledWith('/smart-purchases', expect.anything())
    expect(get).toHaveBeenCalledWith('/prices/i1', expect.anything())
    expect(get).toHaveBeenCalledWith('/suppliers/region', expect.anything())
    expect(get).toHaveBeenCalledWith('/pantry', expect.objectContaining({ params: { month: '2026-12' } }))
    expect(post).toHaveBeenCalledWith('/purchases', body, expect.anything())
    expect(patch).toHaveBeenCalledWith('/purchases/p1/cancel', undefined, expect.anything())
    expect(post).toHaveBeenCalledWith('/adjustments', { stockItemId: 'i1', kind: 'loss', qty: 1 }, expect.anything())
    expect(get).toHaveBeenCalledWith('/alerts', expect.anything())
  })

  it('não expõe CRUD genérico e está no MasterClient', () => {
    const c = new StockClient() as any
    expect(c.findById).toBeUndefined()
    expect(c.delete).toBeUndefined()
    expect(new MasterClient().stockClient).toBeInstanceOf(StockClient)
  })
})
