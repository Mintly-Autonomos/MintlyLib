# Changelog

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e o projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [3.0.0] - fase 2 (em andamento)

A série **3.x** é a fase 2 do Mintly (estoque, pedidos, painel do sistema e contabilidade).
A série **2.x** é a v1 (financeiro, previsões, assinatura); a última versão dela é a 2.40.
A troca de major marca a fase, não uma quebra: os contratos da v1 continuam iguais.

### Added
- Estoque: `StockUnit`/`PurchaseUnit` com conversão para g/ml/un, `stockItemSchema`, `stockLotSchema`,
  `stockPurchaseSchema` (frete e transporte obrigatórios), `stockMoveSchema` e `stockAdjustmentInsertSchema`.
- Regras: rateio de frete/transporte por valor, custo por unidade com e sem frete, FEFO (`pickFefo`),
  resumo de lotes e vencimento pelo dia de São Paulo (`expiryState`).
- Formatação: `formatStockQty` e `formatUnitCost` (custo sempre com 2 casas, por kg/L/un).
- `StockClient` (`/stock`) no `MasterClient`.
- Ficha técnica e foto do prato (3.1): `recipe`/`photoUpdatedAt` opcionais no prato, `recipeCost` e os métodos do `MenuItemClient`.
- Baixa pela venda (3.2): `recipeNeeds` (quanto de cada insumo uma venda consome pela ficha) e `missingQty` opcional
  no `stockMoveSchema` (o que faltou no estoque numa venda — a venda não é barrada).
- Despensa (3.3): `PantryReport` (indicadores e os 4 cards), regras `suggestPurchase`, `priceIncrease`, `coverageDays`,
  `formatIncrease` e o texto padrão `pantryCardText`; `StockClient.pantry` (`GET /stock/pantry`) e `AiClient.pantry`
  (`POST /ai/pantry`, plano Premium).
- Painel do administrador (3.5): contratos do login próprio (`PlatformLoginRequest/Result`), restaurantes (`PlatformRestaurantRow/Detail`,
  histórico, banimento com motivo, troca de dono), comunicados (`Announcement`, `UserNotification`), logs (`PlatformLogEntry`),
  tempo das chamadas (`percentile`, `RouteStatRow`) e cadastro dos fornecedores parceiros. `restaurants.ban` opcional.
  Clients novos: `PlatformClient` e `NotificationClient` (também no `MasterClient`).
- Contabilidade (3.6): conta do escritório (`accountantSignupSchema`, `AccountantLoginResult`, papel `accountant`),
  vínculo escritório-restaurante por convite do dono (e-mail ou código do escritório) ou pedido do escritório (código do
  restaurante), painel (`AccountingDashboard` com avisos, comissão e ganhos), `computeCommission` (15% nos 12 primeiros
  meses pagos, 10% depois), nível de acesso `accountant` só leitura (`canWrite`), `AccountingClient` e `RestaurantAccountingClient`.
- Pedidos (3.7): aparelhos de operação (mesa, garçom, cozinha e caixa, com código do restaurante e PIN de 6 dígitos),
  pedido com status recebido → em preparo → pronto, observação por prato, chamada para o aparelho que fez o pedido,
  pagamento no caixa (dinheiro, débito, crédito ou Pix), regras `canCreateOrder`, `canSeeAllOrders`, `canManageOrders`,
  `canMarkPaid` (a mesa nunca), `nextOrderStatuses` e `orderTotal`; `OperationClient` e `RestaurantOperationClient`.
- Compras inteligentes (3.4): região do restaurante (`region` com UF e cidade, opcional, também no PATCH), contratos
  `SmartPurchasesReport`, `StockItemPrices` e `RegionSuppliersReport` (comparação anônima, 3+ restaurantes), simulador
  `simulateSavings`, `normalizeSupplyName`, `partnerSupplierSchema`/`isPartnerFor` e os métodos do `StockClient`.

## [1.2.0] - 2026-06-10

### Added
- Contratos do domínio de cadastro e autenticação (MIN-58/MIN-59/MIN-60):
  - `userSchema` / `User` — credencial de acesso separada dos dados pessoais (`Person` como complemento), com `status` (`active | inactive | blocked`), `role` e `passwordHash`.
  - `restaurantSchema` / `Restaurant`, `financialAccountSchema` / `FinancialAccount`, `financialCategorySchema` / `FinancialCategory`.
  - `signupRequestSchema`, `loginSchema` e `passwordSchema` — política de senha compartilhada entre cadastro e redefinição (mínimo 8 caracteres, 1 maiúscula, 1 minúscula, 1 número).
  - Tipos de resposta de auth (`LoginResult`, `RefreshResult`, `AuthUser`).
- Contratos comuns: `Audit`, enums de status e *extended reference* de Person (`person-ref-schema`).
- Clients HTTP para consumo pelo front: `AuthClient`, `RestaurantClient`, `FinancialAccountClient`, `FinancialCategoryClient`. (#6)

### Changed
- `Person` alinhado ao domínio real do Mintly; `cpf` movido para o `personSchema`. (#6)
- Revisão geral dos contratos: enums, audit e extended references padronizados. (#6)
- `PersonClient` com path de recurso corrigido. (#6)

## [1.1.0] - 2026-06-02

### Changed
- Migrada toda a camada de validação/ORM da `aurora` interna para a biblioteca publicada [`@ascendance-hub/sapphire-core`](https://www.npmjs.com/package/@ascendance-hub/sapphire-core) (Sapphire). (#3, #5)
- `person-orm.ts` substituído por `person-schema.ts`, declarado via `new Sapphire().object({ ... })`.
- `type Person` agora é inferido do schema (`Infer<typeof personSchema> & Entity`), unificando validação e tipagem numa única fonte de verdade.

### Added
- `personSchema` exportado pela lib, habilitando o uso de `getSchema('bson')` para adoção futura do validator `$jsonSchema` no MongoDB.

### Removed
- Pasta `src/aurora/` removida por completo (~660 linhas) e seu export em `src/index.ts`.

### Dependencies
- Requer `@ascendance-hub/sapphire-core@^1.2.0` — resolve [Sapphire#33](https://github.com/Ascendance-Hub/Sapphire/issues/33) (emissão correta de `.d.ts` em libs com `declaration: true`).

[1.2.0]: https://github.com/Mintly-Autonomos/MintlyLib/releases/tag/v1.2.0
[1.1.0]: https://github.com/Mintly-Autonomos/MintlyLib/releases/tag/v1.1.0
