import { AccountingClient, RestaurantAccountingClient } from './accounting-client'
import { MasterClient } from '../core/client/master-client'

describe('AccountingClient e RestaurantAccountingClient', () => {
  beforeAll(() => { process.env.BACK_END_URL = 'http://api.test' })
  const headers = { env: 'staging', authorization: 'Bearer t' } as any
  const spy = (client: any, method: 'get' | 'post' | 'put') => jest.spyOn(client.http.connection, method).mockResolvedValue({ data: { payload: {} } } as any)

  it('rotas do painel do escritório', async () => {
    const c = new AccountingClient()
    const get = spy(c, 'get')
    const post = spy(c, 'post')
    const signup = { firmName: 'Contábil Sol', name: 'Rita', email: 'rita@sol.com', password: 'Senha123', termsAccepted: true }
    await c.signup(signup, headers)
    await c.login({ email: 'rita@sol.com', password: 'x' }, headers)
    await c.refresh('r', headers)
    await c.logout('r', headers)
    await c.me(headers)
    await c.dashboard(headers)
    await c.requestAccess({ restaurantCode: 'RST-ABC123' }, headers)
    await c.accept('l1', headers)
    await c.decline('l1', headers)
    await c.end('l1', headers)
    await c.enter('r1', headers)
    await c.recordExport('r1', { month: '2026-11' }, headers)
    expect(post).toHaveBeenCalledWith('/auth/signup', signup, expect.anything())
    expect(post).toHaveBeenCalledWith('/auth/login', { email: 'rita@sol.com', password: 'x' }, expect.anything())
    expect(post).toHaveBeenCalledWith('/auth/refresh', { refreshToken: 'r' }, expect.anything())
    expect(post).toHaveBeenCalledWith('/auth/logout', { refreshToken: 'r' }, expect.anything())
    expect(get).toHaveBeenCalledWith('/me', expect.anything())
    expect(get).toHaveBeenCalledWith('/dashboard', expect.anything())
    expect(post).toHaveBeenCalledWith('/requests', { restaurantCode: 'RST-ABC123' }, expect.anything())
    expect(post).toHaveBeenCalledWith('/links/l1/accept', undefined, expect.anything())
    expect(post).toHaveBeenCalledWith('/links/l1/decline', undefined, expect.anything())
    expect(post).toHaveBeenCalledWith('/links/l1/end', undefined, expect.anything())
    expect(post).toHaveBeenCalledWith('/clients/r1/enter', undefined, expect.anything())
    expect(post).toHaveBeenCalledWith('/clients/r1/exports', { month: '2026-11' }, expect.anything())
  })

  it('abertura da empresa: o escritório lê e corrige; o restaurante só lê', async () => {
    const c = new AccountingClient()
    const get = spy(c, 'get')
    const put = spy(c, 'put')
    const body = { activityStart: '2025-03', revenueBeforeMintly: [{ month: '2025-03', amount: 1000 }], reason: 'Contrato social' }
    await c.opening('r1', headers)
    await c.saveOpening('r1', body, headers)
    expect(get).toHaveBeenCalledWith('/clients/r1/opening', expect.anything())
    expect(put).toHaveBeenCalledWith('/clients/r1/opening', body, expect.anything())
    const r = new RestaurantAccountingClient()
    const rget = spy(r, 'get')
    await r.opening(headers)
    expect(rget).toHaveBeenCalledWith('/me/accounting/opening', expect.anything())
  })

  it('rotas do restaurante', async () => {
    const c = new RestaurantAccountingClient()
    const get = spy(c, 'get')
    const post = spy(c, 'post')
    await c.view(headers)
    await c.invite({ target: 'ESC-ABC123' }, headers)
    await c.accept('l1', headers)
    await c.decline('l1', headers)
    await c.end('l1', headers)
    expect(get).toHaveBeenCalledWith('/me/accounting', expect.anything())
    expect(post).toHaveBeenCalledWith('/me/accounting/invites', { target: 'ESC-ABC123' }, expect.anything())
    expect(post).toHaveBeenCalledWith('/me/accounting/l1/accept', undefined, expect.anything())
    expect(post).toHaveBeenCalledWith('/me/accounting/l1/decline', undefined, expect.anything())
    expect(post).toHaveBeenCalledWith('/me/accounting/l1/end', undefined, expect.anything())
  })

  it('o MasterClient expõe os dois', () => {
    const m = new MasterClient()
    expect(m.accountingClient).toBeInstanceOf(AccountingClient)
    expect(m.restaurantAccountingClient).toBeInstanceOf(RestaurantAccountingClient)
  })
})
