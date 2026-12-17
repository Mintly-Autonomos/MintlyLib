import { MenuItemClient } from './menu-item-client'

describe('MenuItemClient', () => {
  beforeAll(() => { process.env.BACK_END_URL = 'http://api.test' })
  const headers = { env: 'staging', authorization: 'Bearer t' } as any
  const spy = (client: any, method: 'get' | 'post' | 'patch' | 'put' | 'delete') => jest.spyOn(client.http.connection, method).mockResolvedValue({ data: { payload: {} } } as any)

  it('insert → POST /', async () => {
    const c = new MenuItemClient()
    const post = spy(c, 'post')
    await c.insert({ name: 'Soju', price: 25 }, headers)
    expect(post).toHaveBeenCalledWith('/', { name: 'Soju', price: 25 }, expect.anything())
  })

  it('updatePrice → PATCH /:id/price com { price }', async () => {
    const c = new MenuItemClient()
    const patch = spy(c, 'patch')
    await c.updatePrice('m1', 41, headers)
    expect(patch).toHaveBeenCalledWith('/m1/price', { price: 41 }, expect.anything())
  })

  it('keepPrice → POST /:id/price-review sem corpo', async () => {
    const c = new MenuItemClient()
    const post = spy(c, 'post')
    await c.keepPrice('m1', headers)
    expect(post).toHaveBeenCalledWith('/m1/price-review', undefined, expect.anything())
  })

  it('perfis por categoria → GET e PUT /category-profiles', async () => {
    const c = new MenuItemClient()
    const get = spy(c, 'get')
    const put = spy(c, 'put')
    await c.categoryProfiles(headers)
    await c.saveCategoryProfiles([{ category: 'Bebidas', profile: 'drink' as any }], headers)
    expect(get).toHaveBeenCalledWith('/category-profiles', expect.anything())
    expect(put).toHaveBeenCalledWith('/category-profiles', { profiles: [{ category: 'Bebidas', profile: 'drink' }] }, expect.anything())
  })

  it('priceAlerts → GET /price-alerts', async () => {
    const c = new MenuItemClient()
    const get = spy(c, 'get')
    await c.priceAlerts(headers)
    expect(get).toHaveBeenCalledWith('/price-alerts', expect.anything())
  })

  it('inactivate/reactivate → PATCH /:id/inactivate|reactivate', async () => {
    const c = new MenuItemClient()
    const patch = spy(c, 'patch')
    await c.inactivateUpdate('m1', headers)
    await c.reactivateUpdate('m1', headers)
    expect(patch).toHaveBeenNthCalledWith(1, '/m1/inactivate', undefined, expect.anything())
    expect(patch).toHaveBeenNthCalledWith(2, '/m1/reactivate', undefined, expect.anything())
  })

  it('ficha técnica e foto (fase 2)', async () => {
    const c = new MenuItemClient()
    const put = spy(c, 'put')
    const get = spy(c, 'get')
    const del = spy(c, 'delete')
    await c.updateRecipe('m1', [{ stockItemId: 's1', qty: 150 }], headers)
    await c.photo('m1', headers)
    await c.updatePhoto('m1', 'data:image/jpeg;base64,AA==', headers)
    await c.removePhoto('m1', headers)
    expect(put).toHaveBeenCalledWith('/m1/recipe', { recipe: [{ stockItemId: 's1', qty: 150 }] }, expect.anything())
    expect(get).toHaveBeenCalledWith('/m1/photo', expect.anything())
    expect(put).toHaveBeenCalledWith('/m1/photo', { photo: 'data:image/jpeg;base64,AA==' }, expect.anything())
    expect(del).toHaveBeenCalledWith('/m1/photo', expect.anything())
  })

  it('não expõe findById/delete (a rota não tem)', () => {
    const c = new MenuItemClient() as any
    expect(c.findById).toBeUndefined()
    expect(c.delete).toBeUndefined()
  })
})
