import {
  AuthClient,
  PersonClient,
  UserClient,
  RestaurantClient,
  FinancialAccountClient,
  FinancialCategoryClient,
  FinancialMovementClient,
  MenuItemClient,
  ReportClient,
  DashboardClient,
  SubscriptionClient,
  AiClient,
  StockClient,
  PlatformClient,
  NotificationClient,
  AccountingClient,
  RestaurantAccountingClient,
  OperationClient,
  RestaurantOperationClient,
} from '../../clients'

export class MasterClient {
  authClient: AuthClient
  personClient: PersonClient
  userClient: UserClient
  restaurantClient: RestaurantClient
  financialAccountClient: FinancialAccountClient
  financialCategoryClient: FinancialCategoryClient
  financialMovementClient: FinancialMovementClient
  menuItemClient: MenuItemClient
  reportClient: ReportClient
  dashboardClient: DashboardClient
  subscriptionClient: SubscriptionClient
  aiClient: AiClient
  stockClient: StockClient
  platformClient: PlatformClient
  notificationClient: NotificationClient
  accountingClient: AccountingClient
  restaurantAccountingClient: RestaurantAccountingClient
  operationClient: OperationClient
  restaurantOperationClient: RestaurantOperationClient

  constructor () {
    this.authClient = new AuthClient()
    this.personClient = new PersonClient()
    this.userClient = new UserClient()
    this.restaurantClient = new RestaurantClient()
    this.financialAccountClient = new FinancialAccountClient()
    this.financialCategoryClient = new FinancialCategoryClient()
    this.financialMovementClient = new FinancialMovementClient()
    this.menuItemClient = new MenuItemClient()
    this.reportClient = new ReportClient()
    this.dashboardClient = new DashboardClient()
    this.subscriptionClient = new SubscriptionClient()
    this.aiClient = new AiClient()
    this.stockClient = new StockClient()
    this.platformClient = new PlatformClient()
    this.notificationClient = new NotificationClient()
    this.accountingClient = new AccountingClient()
    this.restaurantAccountingClient = new RestaurantAccountingClient()
    this.operationClient = new OperationClient()
    this.restaurantOperationClient = new RestaurantOperationClient()
  }
}
