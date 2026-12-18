import { ACCOUNTANT_ACCESS, MemberProfile, canManageSetup, canSeePersonnel, canViewReports, canWrite } from '../user'
import {
  ACCOUNTING_FIRST_RATE,
  ACCOUNTING_LATER_RATE,
  accountantSignupSchema,
  accountingExportSchema,
  accountingInviteSchema,
  accountingOpeningSchema,
  accountingRequestSchema,
  computeCommission,
} from './accounting'

const d = (iso: string) => new Date(iso)

describe('contabilidade (fase 2, parte 7)', () => {
  describe('computeCommission', () => {
    it('sem pagamento: nada, e a próxima taxa é a de 15%', () => {
      expect(computeCommission([])).toEqual({ lines: [], paidMonths: 0, nextRate: ACCOUNTING_FIRST_RATE, totalCents: 0 })
    })

    it('15% nos 12 primeiros meses pagos e 10% depois; pagamento que cruza o 12º divide', () => {
      const r = computeCommission([
        { paidAt: d('2026-03-01'), months: 6, amountCents: 60000 },
        // fora de ordem de propósito: a ordem é a do pagamento
        { paidAt: d('2026-01-01'), months: 3, amountCents: 30000 },
        { paidAt: d('2026-09-01'), months: 6, amountCents: 60000 },
        { paidAt: d('2027-03-01'), months: 1, amountCents: 10000 },
      ])
      expect(r.lines.map((l) => [l.fromMonth, l.toMonth, l.commissionCents])).toEqual([
        [1, 3, 4500], // 3 × 10.000 × 15%
        [4, 9, 9000], // 6 × 10.000 × 15%
        [10, 15, 7500], // 3 × 15% + 3 × 10% sobre 10.000
        [16, 16, 1000], // 10%
      ])
      expect(r.paidMonths).toBe(16)
      expect(r.nextRate).toBe(ACCOUNTING_LATER_RATE)
      expect(r.totalCents).toBe(22000)
    })

    it('arredonda em centavos e conta pelo menos 1 mês', () => {
      const r = computeCommission([{ paidAt: d('2026-01-01'), months: 0, amountCents: 333 }])
      expect(r.lines[0]).toMatchObject({ fromMonth: 1, toMonth: 1, commissionCents: 50 })
    })
  })

  it('escritório só lê: relatórios e pessoal sim; cadastros e lançamentos não', () => {
    expect(canViewReports(ACCOUNTANT_ACCESS)).toBe(true)
    expect(canSeePersonnel(ACCOUNTANT_ACCESS)).toBe(true)
    expect(canManageSetup(ACCOUNTANT_ACCESS)).toBe(false)
    expect(canWrite(ACCOUNTANT_ACCESS)).toBe(false)
    expect(canWrite('owner')).toBe(true)
    expect(canWrite(MemberProfile.Operations)).toBe(true)
  })

  it('schemas', () => {
    expect(() => accountantSignupSchema.parse({ firmName: 'A', name: 'Rita', email: 'r@x.com', password: 'Senha123', termsAccepted: true })).toThrow()
    expect(accountantSignupSchema.parse({ firmName: 'Contábil Sol', name: 'Rita', email: 'r@x.com', password: 'Senha123', termsAccepted: true }).firmName).toBe('Contábil Sol')
    expect(() => accountingInviteSchema.parse({ target: 'ab' })).toThrow()
    expect(() => accountingRequestSchema.parse({ restaurantCode: '' })).toThrow()
    expect(() => accountingExportSchema.parse({ month: '2026-1' })).toThrow()
    expect(accountingExportSchema.parse({ month: '2026-11' }).month).toBe('2026-11')
    const abertura = { activityStart: '2025-03', revenueBeforeMintly: [{ month: '2025-03', amount: 1000 }], reason: 'Contrato social' }
    expect(accountingOpeningSchema.parse(abertura).activityStart).toBe('2025-03')
    expect(() => accountingOpeningSchema.parse({ ...abertura, activityStart: '' })).toThrow()
    expect(() => accountingOpeningSchema.parse({ ...abertura, reason: 'x' })).toThrow()
    expect(() => accountingOpeningSchema.parse({ ...abertura, reason: 'x'.repeat(201) })).toThrow()
    expect(() => accountingOpeningSchema.parse({ ...abertura, revenueBeforeMintly: [{ month: '2025-3', amount: 1 }] })).toThrow()
    expect(() => accountingOpeningSchema.parse({ ...abertura, revenueBeforeMintly: [{ month: '2025-03', amount: -1 }] })).toThrow()
    expect(() => accountingOpeningSchema.parse({ ...abertura, revenueBeforeMintly: Array.from({ length: 13 }, () => ({ month: '2025-03', amount: 1 })) })).toThrow()
  })
})
