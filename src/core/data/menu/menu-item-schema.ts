import { Sapphire } from '@ascendance-hub/sapphire-core'
import { RecordStatus } from '../common/status'
import { auditSchema } from '../common/audit'
import { PriceSensitivity } from './sales-profile'
import { RECIPE_LINES_MAX, recipeLineSchema } from './menu-recipe'

const s = new Sapphire()

/**
 * Prato do cardápio. O preço é revisado a cada ~6 meses: o sistema avisa aos 5,5 meses
 * (`PRICE_REVIEW_ALERT_DAYS`) sem revisão. "Revisão" é editar o valor OU dizer que não quer
 * mudar — as duas coisas atualizam `priceReviewedAt` e silenciam o aviso.
 */

/** Dias sem revisão de preço a partir dos quais o prato entra nos avisos (~5,5 meses). */
export const PRICE_REVIEW_ALERT_DAYS = 167

/** Intervalo recomendado entre revisões de preço, em meses (informativo, para textos da tela). */
export const PRICE_REVIEW_INTERVAL_MONTHS = 6

export const menuItemSchema = s.object({
  restaurantId: s.string(),
  name: s.string().max(80),
  /** Grupo livre do cardápio (Frango, Bebidas…). */
  category: s.string().max(40).optional(),
  price: s.number().min(0),
  /** Custo unitário do prato (ingredientes e embalagem). Base da margem na análise de cardápio. */
  cost: s.number().min(0).default(0),
  /** Quantas unidades saem por mês, informado pelo dono. Base da popularidade na análise de cardápio. */
  soldPerMonth: s.number().int().min(0).default(0),
  /** Sensibilidade a preço escolhida para ESTE prato (sobrepõe o perfil da categoria). Ausente = a da categoria. */
  priceSensitivity: s.type().enum(PriceSensitivity).optional(),
  status: s.type().enum(RecordStatus),
  /**
   * Fase 2 — ficha técnica (opcional). Com ela, `cost` é calculado pela API a partir do custo dos insumos e
   * não se digita; sem ela, o prato funciona como na v1. Muda só por PUT /menu-items/:id/recipe.
   */
  recipe: s.array(recipeLineSchema).max(RECIPE_LINES_MAX).optional(),
  /** Fase 2 — quando a foto do prato mudou pela última vez (a foto fica em `menu_item_photos`). Ausente = sem foto. */
  photoUpdatedAt: s.date().coerce().optional(),
  /** Última vez que o VALOR mudou (ou o cadastro, se nunca mudou). */
  priceUpdatedAt: s.date().coerce(),
  /** Última revisão do preço: mudou o valor ou escolheu manter. Base do aviso. */
  priceReviewedAt: s.date().coerce(),
  audit: auditSchema,
})

/** Corpo de POST /menu-items. O servidor preenche datas, status e restaurante. */
export const menuItemInsertSchema = s.object({
  name: s.string().max(80),
  price: s.number().min(0),
  category: s.string().max(40).optional(),
  cost: s.number().min(0).optional(),
  soldPerMonth: s.number().int().min(0).optional(),
})

/** Corpo de PATCH /menu-items/:id — dados de cadastro, custo e vendidos; preço tem rota própria. */
export const menuItemUpdateSchema = s.object({
  name: s.string().max(80),
  category: s.string().max(40),
  cost: s.number().min(0),
  soldPerMonth: s.number().int().min(0),
  /** `null` volta a usar o perfil da categoria. */
  priceSensitivity: s.type().enum(PriceSensitivity),
}).partial()

/** Corpo de PATCH /menu-items/:id/price. */
export const menuItemPriceSchema = s.object({
  price: s.number().min(0),
})
