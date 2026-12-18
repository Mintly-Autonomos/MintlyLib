import { percentile } from './platform-logs'
import { platformBanSchema } from './platform'
import { announcementCreateSchema } from './announcements'
import { partnerSupplierCreateSchema } from './partner-suppliers'

describe('Painel do administrador: regras', () => {
  it('percentil pelo rank mais próximo', () => {
    const t = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
    expect(percentile(t, 50)).toBe(50)
    expect(percentile(t, 95)).toBe(100)
    expect(percentile([5], 95)).toBe(5)
    expect(percentile([], 50)).toBe(0)
    expect(percentile([3, 1, 2], 0)).toBe(1)
  })

  it('banimento exige motivo', () => {
    expect(() => platformBanSchema.parse({ reason: 'abc' })).toThrow()
    expect(platformBanSchema.parse({ reason: 'Chargeback repetido' })).toEqual({ reason: 'Chargeback repetido' })
  })

  it('comunicado e fornecedor parceiro', () => {
    expect(() => announcementCreateSchema.parse({ title: 'Oi', body: 'curto', email: true, bell: false })).toThrow()
    expect(announcementCreateSchema.parse({ title: 'Novidade', body: 'Chegou o estoque no Mintly!', email: false, bell: true })).toBeTruthy()
    expect(() => partnerSupplierCreateSchema.parse({ name: 'Atacadão', uf: 'XX' })).toThrow()
    expect(partnerSupplierCreateSchema.parse({ name: 'Atacadão', uf: 'SP' })).toEqual({ name: 'Atacadão', uf: 'SP' })
  })
})
