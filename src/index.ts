// ─── Main client ─────────────────────────────────────────────────────────────
export { SolarisClient } from "./client.js";
export type { SolarisConfig, Environment } from "./utils/http.js";

// ─── Error ────────────────────────────────────────────────────────────────────
export { SolarisError } from "./utils/error.js";
export type { SolarisErrorOptions } from "./utils/error.js";

// ─── Webhook utilities ────────────────────────────────────────────────────────
export {
  verifyWebhookSignature,
  parseWebhookEvent,
  verifyAndParseWebhook,
  KNOWN_EVENT_TYPES,
} from "./utils/webhooks.js";

// ─── Resources (for advanced usage / custom extension) ───────────────────────
export { PersonsResource } from "./resources/persons.js";
export { BusinessesResource } from "./resources/businesses.js";
export { KYCResource } from "./resources/kyc.js";
export { AccountsResource } from "./resources/accounts.js";
export { SEPAResource } from "./resources/sepa.js";
export { TransactionsResource } from "./resources/transactions.js";
export { CardsResource } from "./resources/cards.js";
export { LendingResource } from "./resources/lending.js";
export { ChangeRequestsResource } from "./resources/change-requests.js";

// ─── All types ────────────────────────────────────────────────────────────────
export type {
  // Shared primitives
  ISODate,
  ISODateTime,
  CountryCode,
  Currency,
  E164Phone,
  IBAN,
  BIC,
  AmountCents,
  Money,
  Address,

  // Pagination
  PaginationMeta,
  PageResponse,
  ListParams,

  // Persons
  Salutation,
  PersonStatus,
  CreatePersonParams,
  UpdatePersonParams,
  Person,
  MobileNumber,
  TaxIdentification,
  CreateTaxIdentificationParams,
  DocumentType,
  Document,
  UploadDocumentParams,
  UploadIdDocumentParams,

  // Businesses
  LegalForm,
  BusinessStatus,
  CreateBusinessParams,
  UpdateBusinessParams,
  Business,
  RepresentationType,
  LegalRepresentative,
  CreateLegalRepresentativeParams,
  BeneficialOwner,
  CreateBeneficialOwnerParams,

  // KYC
  IdentificationMethod,
  IdentificationStatus,
  Identification,
  CreateIdentificationParams,
  Signing,
  ScreenerHit,

  // Accounts
  AccountType,
  AccountStatus,
  Account,
  Balance,
  Booking,
  Reservation,
  Seizure,
  BankStatement,
  TrustedIban,
  VirtualIban,
  IbanLookupResult,
  ReferenceAccount,
  TaxExemption,
  ClosureRequest,

  // SEPA
  CreateCreditTransferParams,
  CreditTransfer,
  InstantReachability,
  Mandate,
  CreateMandateParams,
  CreateDirectDebitParams,

  // Transactions
  CashOperationType,
  CashOperationStatus,
  CashOperation,
  InstantTopUp,
  PartnerRemittance,
  TransferRequest,

  // Cards
  CardType,
  CardStatus,
  Card,
  CardLimits,
  CardAuthorization,
  WalletType,
  CardToken,
  CreditCardApplication,

  // Lending
  Loan,
  RepaymentSchedule,
  RepaymentInstallment,
  DunningCase,
  ConsumerLoanApplication,
  LoanOffer,
  CreateConsumerLoanApplicationParams,
  OverdraftApplication,
  SplitpayPlan,
  AccountSnapshot,
  TradeFinanceApplication,
  Trade,

  // Change requests
  ChangeRequestStatus,
  ChangeRequest,
  DeviceChallenge,

  // Webhooks
  WebhookEventType,
  WebhookEvent,

  // Errors
  SolarisErrorCode,
  SolarisErrorDetail,
} from "./types/index.js";

// ─── Resource-specific param types ───────────────────────────────────────────
export type { ListBookingsParams } from "./resources/accounts.js";
