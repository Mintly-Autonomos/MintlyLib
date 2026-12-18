import { restaurantUpdateSchema } from '../restaurant/restaurant-schema'
import { isPartnerFor, normalizeSupplyName, sameRegion, simulateSavings, weightedUnitCost } from './smart-purchases'

describe('Compras inteligentes: regras', () => {
  it('normaliza nomes de insumo e fornecedor', () => {
    expect(normalizeSupplyName('  Mussarela  Fatiada! ')).toBe('mussarela fatiada')
    expect(normalizeSupplyName('Laticínios São João Ltda.')).toBe('laticinios sao joao ltda')
    expect(normalizeSupplyName(undefined)).toBe('')
  })

  it('mesma cidade ignora acento e maiúscula; UF precisa bater', () => {
    expect(sameRegion({ uf: 'SP', city: 'São Paulo' }, { uf: 'SP', city: 'sao paulo' })).toBe(true)
    expect(sameRegion({ uf: 'SP', city: 'Campinas' }, { uf: 'RJ', city: 'Campinas' })).toBe(false)
    expect(sameRegion(null, { uf: 'SP', city: 'Campinas' })).toBe(false)
  })

  it('média ponderada pela quantidade', () => {
    expect(weightedUnitCost([{ qty: 1000, unitCost: 0.045 }, { qty: 3000, unitCost: 0.05 }])).toBe(0.04875)
    expect(weightedUnitCost([])).toBe(0)
  })

  it('parceiro nacional vale em todo lugar; regional só na UF (e cidade, se houver)', () => {
    const partners = [
      { name: 'Atacadão Bom Preço', active: true },
      { name: 'Hortifruti Vale', uf: 'SP' as const, city: 'Campinas', active: true },
      { name: 'Inativo', active: false },
    ]
    expect(isPartnerFor('ATACADAO bom preco', null, partners)).toBe(true)
    expect(isPartnerFor('Hortifruti Vale', { uf: 'SP', city: 'Campinas' }, partners)).toBe(true)
    expect(isPartnerFor('Hortifruti Vale', { uf: 'SP', city: 'Santos' }, partners)).toBe(false)
    expect(isPartnerFor('Inativo', null, partners)).toBe(false)
  })

  it('simulador: economia do mês e margem de cada prato que usa o insumo', () => {
    const sim = simulateSavings({
      items: [
        { stockItemId: 'mus', spent30: 300, qtyOnHand: 1000, avgUnitCost: 0.05 },
        { stockItemId: 'mas', spent30: 100, qtyOnHand: 10, avgUnitCost: 2 },
      ],
      dishes: [
        { id: 'p', name: 'Pizza', price: 40, recipe: [{ stockItemId: 'mus', qty: 200 }, { stockItemId: 'mas', qty: 1 }], soldPerMonth: 100 },
        { id: 'r', name: 'Refri', price: 8 },
      ],
      stockItemIds: ['mus'],
      discount: 0.1,
    })
    expect(sim.monthlySavings).toBe(30)
    expect(sim.dishes).toEqual([
      { id: 'p', name: 'Pizza', price: 40, costBefore: 12, costAfter: 11, marginBefore: 28, marginAfter: 29, marginPctBefore: 0.7, marginPctAfter: 0.725, monthlyGain: 100 },
    ])
  })

  it('o PATCH do restaurante aceita a região', () => {
    expect(restaurantUpdateSchema.parse({ region: { uf: 'SP', city: 'Campinas' } })).toEqual({ region: { uf: 'SP', city: 'Campinas' } })
    expect(() => restaurantUpdateSchema.parse({ region: { uf: 'XX', city: 'Campinas' } })).toThrow()
  })
})
