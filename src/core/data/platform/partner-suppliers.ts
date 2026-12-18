import { Sapphire } from '@ascendance-hub/sapphire-core'
import type { Infer } from '@ascendance-hub/sapphire-core'
import { BRAZIL_UFS } from '../restaurant/restaurant-schema'

const s = new Sapphire()

/** Cadastro dos fornecedores parceiros no painel do administrador (alimenta o selo da parte 5). */
export const partnerSupplierCreateSchema = s.object({
  name: s.string().min(2, { message: 'Informe o nome do fornecedor.' }).max(80, { message: 'O nome deve ter no máximo 80 caracteres.' }),
  /** Sem UF, vale para o país todo. */
  uf: s.type().enum([...BRAZIL_UFS]).optional(),
  /** Só com UF. Sem cidade, vale para a UF toda. */
  city: s.string().max(60, { message: 'A cidade deve ter no máximo 60 caracteres.' }).optional(),
  note: s.string().max(200, { message: 'A observação deve ter no máximo 200 caracteres.' }).optional(),
})
export type PartnerSupplierCreateRequest = Infer<typeof partnerSupplierCreateSchema>

export const partnerSupplierUpdateSchema = s.object({
  name: s.string().min(2, { message: 'Informe o nome do fornecedor.' }).max(80, { message: 'O nome deve ter no máximo 80 caracteres.' }),
  /** `null` apaga (vale para o país todo). */
  uf: s.type().enum([...BRAZIL_UFS]),
  city: s.string().max(60, { message: 'A cidade deve ter no máximo 60 caracteres.' }),
  note: s.string().max(200, { message: 'A observação deve ter no máximo 200 caracteres.' }),
  active: s.boolean(),
}).partial()
export type PartnerSupplierUpdateRequest = Infer<typeof partnerSupplierUpdateSchema>

export interface PartnerSupplierRow {
  _id: string
  name: string
  uf?: string
  city?: string
  note?: string
  active: boolean
  createdAt: string | Date
}
