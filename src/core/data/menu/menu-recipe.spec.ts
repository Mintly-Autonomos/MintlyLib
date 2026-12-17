import {
  MENU_PHOTO_MAX_DATA_URL_LENGTH,
  menuItemPhotoUpdateSchema,
  menuItemRecipeUpdateSchema,
  RECIPE_LINES_MAX,
  recipeCost,
  recipeNeeds,
  recipeUnitCost,
} from './menu-recipe'
import { menuItemSchema } from './menu-item-schema'

describe('ficha técnica', () => {
  it('custo por unidade: médio dos lotes; sem estoque, o da última compra', () => {
    expect(recipeUnitCost({ qtyOnHand: 1000, avgUnitCost: 0.1, lastUnitCost: 0.12 })).toBe(0.1)
    expect(recipeUnitCost({ qtyOnHand: 0, avgUnitCost: 0, lastUnitCost: 0.12 })).toBe(0.12)
    expect(recipeUnitCost({ qtyOnHand: 0, avgUnitCost: 0 })).toBe(0)
  })

  it('soma as linhas e arredonda a porção em 2 casas', () => {
    // 150 g de mussarela a R$ 45/kg = 6,75; 80 g de molho a R$ 12,50/kg = 1,00; 1 massa a R$ 2,333333 = 2,33
    const r = recipeCost(
      [
        { stockItemId: 'mus', qty: 150 },
        { stockItemId: 'mol', qty: 80 },
        { stockItemId: 'mas', qty: 1 },
      ],
      {
        mus: { qtyOnHand: 2000, avgUnitCost: 0.045 },
        mol: { qtyOnHand: 500, avgUnitCost: 0.0125 },
        mas: { qtyOnHand: 10, avgUnitCost: 2.333333 },
      },
    )
    expect(r.lines.map((l) => l.cost)).toEqual([6.75, 1, 2.33])
    expect(r.total).toBe(10.08)
  })

  it('insumo que sumiu conta 0 e é marcado; insumo sem compra também', () => {
    const r = recipeCost(
      [{ stockItemId: 'x', qty: 10 }, { stockItemId: 'novo', qty: 5 }],
      new Map([['novo', { qtyOnHand: 0, avgUnitCost: 0 }]]),
    )
    expect(r.total).toBe(0)
    expect(r.lines[0]).toMatchObject({ missing: true, noCost: false, cost: 0 })
    expect(r.lines[1]).toMatchObject({ missing: false, noCost: true })
  })

  it('PUT /recipe: quantidade positiva, no máximo 40 linhas, lista vazia vale', () => {
    expect(() => menuItemRecipeUpdateSchema.parse({ recipe: [] })).not.toThrow()
    expect(() => menuItemRecipeUpdateSchema.parse({ recipe: [{ stockItemId: 'a', qty: 0 }] })).toThrow()
    const muitas = Array.from({ length: RECIPE_LINES_MAX + 1 }, (_, i) => ({ stockItemId: String(i), qty: 1 }))
    expect(() => menuItemRecipeUpdateSchema.parse({ recipe: muitas })).toThrow()
  })

  it('o prato da v1 (sem ficha nem foto) continua válido', () => {
    const now = new Date()
    const v1 = {
      restaurantId: 'r',
      name: 'Arroz',
      price: 12.5,
      cost: 3,
      soldPerMonth: 0,
      status: 'active',
      priceUpdatedAt: now,
      priceReviewedAt: now,
      audit: { createdAt: now, updatedAt: now, createdBy: 'u' },
    }
    expect(() => menuItemSchema.parse(v1)).not.toThrow()
  })
})

describe('foto do prato', () => {
  it('aceita data URL de imagem e recusa outros formatos ou tamanho demais', () => {
    expect(() => menuItemPhotoUpdateSchema.parse({ photo: 'data:image/jpeg;base64,AAAA' })).not.toThrow()
    expect(() => menuItemPhotoUpdateSchema.parse({ photo: 'data:image/gif;base64,AAAA' })).toThrow()
    expect(() => menuItemPhotoUpdateSchema.parse({ photo: 'https://x.test/a.jpg' })).toThrow()
    const grande = 'data:image/jpeg;base64,' + 'A'.repeat(MENU_PHOTO_MAX_DATA_URL_LENGTH)
    expect(() => menuItemPhotoUpdateSchema.parse({ photo: grande })).toThrow()
  })
})

describe('consumo da venda pela ficha', () => {
  it('soma prato a prato (ficha × quantidade) e ignora prato sem ficha', () => {
    const needs = recipeNeeds(
      [{ menuItemId: 'pizza', qty: 2 }, { menuItemId: 'calzone', qty: 1 }, { menuItemId: 'refri', qty: 3 }],
      {
        pizza: [{ stockItemId: 'mus', qty: 150 }, { stockItemId: 'massa', qty: 1 }],
        calzone: [{ stockItemId: 'mus', qty: 120 }],
      },
    )
    expect(Object.fromEntries(needs)).toEqual({ mus: 420, massa: 2 })
  })
})
