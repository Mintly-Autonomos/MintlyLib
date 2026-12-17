import { Sapphire } from '@ascendance-hub/sapphire-core'
import type { Infer } from '@ascendance-hub/sapphire-core'
import { roundMoney, roundQty } from '../stock/stock-unit'

const s = new Sapphire()

/**
 * Ficha técnica do prato (fase 2): quanto de cada insumo vai em UMA porção.
 *
 * Fica em `menu_items.recipe`, campo OPCIONAL. Prato sem ficha continua exatamente como na v1 (custo digitado).
 * Com ficha, a API calcula o `cost` do prato pela soma das linhas ao custo atual de cada insumo e o mantém
 * atualizado quando o custo do estoque muda (compra, baixa, ajuste). Todo o resto (margem, análise de
 * cardápio, simulador) continua lendo o mesmo `cost`.
 */

/** Linhas de uma ficha técnica (um prato com mais de 40 insumos é engano de cadastro). */
export const RECIPE_LINES_MAX = 40

/** Uma linha da ficha: o insumo e a quantidade por porção na unidade-base dele (g, ml ou un). */
export const recipeLineSchema = s.object({
  stockItemId: s.string().min(1),
  qty: s.number().positive({ message: 'A quantidade de cada insumo na ficha precisa ser maior que zero.' }),
})

/** Corpo de `PUT /menu-items/:id/recipe`. Lista vazia remove a ficha (o custo volta a ser digitado). */
export const menuItemRecipeUpdateSchema = s.object({
  recipe: s.array(recipeLineSchema)
    .max(RECIPE_LINES_MAX, { message: `A ficha técnica aceita no máximo ${RECIPE_LINES_MAX} insumos.` }),
})

export type RecipeLine = Infer<typeof recipeLineSchema>
export type MenuItemRecipeUpdateRequest = Infer<typeof menuItemRecipeUpdateSchema>

/** O que a conta da ficha precisa saber do insumo. */
export interface RecipeStockInfo {
  qtyOnHand: number
  avgUnitCost: number
  lastUnitCost?: number
}

/**
 * Custo por unidade-base que a ficha usa: o custo médio dos lotes em estoque; sem estoque, o da última compra
 * (o prato não "fica de graça" só porque o insumo acabou).
 */
export function recipeUnitCost (item: RecipeStockInfo): number {
  if (item.qtyOnHand > 0 && item.avgUnitCost > 0) return item.avgUnitCost
  return item.lastUnitCost ?? item.avgUnitCost ?? 0
}

export interface RecipeCostLine extends RecipeLine {
  /** Custo por unidade-base usado na conta. */
  unitCost: number
  /** Custo da linha na porção (R$, 2 casas). */
  cost: number
  /** O insumo não foi encontrado (apagado ou de outro restaurante): a linha conta 0. */
  missing: boolean
  /** O insumo nunca teve compra: ainda não há custo para usar. */
  noCost: boolean
}

export interface RecipeCost {
  /** Custo da porção (R$, 2 casas): é o que vira o `cost` do prato. */
  total: number
  lines: RecipeCostLine[]
}

/** Custo da porção pela ficha. `items` traz os insumos por id. */
export function recipeCost (recipe: RecipeLine[], items: Map<string, RecipeStockInfo> | Record<string, RecipeStockInfo>): RecipeCost {
  const get = (id: string) => (items instanceof Map ? items.get(id) : items[id])
  let total = 0
  const lines = recipe.map((l) => {
    const item = get(l.stockItemId)
    const unitCost = item ? recipeUnitCost(item) : 0
    const raw = roundQty(l.qty) * unitCost
    total += raw
    return { ...l, unitCost, cost: roundMoney(raw), missing: !item, noCost: !!item && !(unitCost > 0) }
  })
  return { total: roundMoney(total), lines }
}

/**
 * Quanto de cada insumo uma venda consome: soma, prato a prato, a ficha × a quantidade vendida. Prato sem ficha
 * não consome nada (como na v1). Devolve insumo → quantidade na unidade-base, sem zeros.
 */
export function recipeNeeds (
  items: Array<{ menuItemId: string; qty: number }>,
  recipes: Map<string, RecipeLine[] | undefined> | Record<string, RecipeLine[] | undefined>,
): Map<string, number> {
  const get = (id: string) => (recipes instanceof Map ? recipes.get(id) : recipes[id])
  const out = new Map<string, number>()
  for (const item of items) {
    if (!(item.qty > 0)) continue
    for (const line of get(item.menuItemId) ?? []) {
      out.set(line.stockItemId, roundQty((out.get(line.stockItemId) ?? 0) + line.qty * item.qty))
    }
  }
  for (const [id, qty] of out) if (!(qty > 0)) out.delete(id)
  return out
}

/** Tamanho máximo da foto do prato (bytes, já decodificada). O navegador comprime antes de enviar. */
export const MENU_PHOTO_MAX_BYTES = 512 * 1024

export const MENU_PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

/** Teto do data URL em caracteres (base64 infla ~4/3, mais o prefixo). */
export const MENU_PHOTO_MAX_DATA_URL_LENGTH = Math.ceil((MENU_PHOTO_MAX_BYTES * 4) / 3) + 1024

/**
 * Foto do prato como data URL. Fica numa coleção própria (`menu_item_photos`), fora do documento do prato,
 * para a lista do cardápio continuar leve; o prato só guarda `photoUpdatedAt`.
 */
export const menuItemPhotoSchema = s.string()
  .max(MENU_PHOTO_MAX_DATA_URL_LENGTH, { message: 'A foto do prato deve ter no máximo 512 KB.' })
  .regex(
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/,
    { message: 'A foto do prato deve ser uma imagem JPG, PNG ou WebP.' },
  )

/** Corpo de `PUT /menu-items/:id/photo`. Para remover: `DELETE`. */
export const menuItemPhotoUpdateSchema = s.object({ photo: menuItemPhotoSchema })

export type MenuItemPhotoUpdateRequest = Infer<typeof menuItemPhotoUpdateSchema>

/** Resposta de `GET`, `PUT` e `DELETE /menu-items/:id/photo`. `photo` é `null` quando o prato não tem foto. */
export interface MenuItemPhotoResult {
  photo: string | null
  photoUpdatedAt: Date | null
}
