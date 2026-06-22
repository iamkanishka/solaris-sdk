// ─── Shared primitives ───────────────────────────────────────────────────────

/** ISO 8601 date string e.g. "1990-01-15" */
export type ISODate = string;
/** ISO 8601 datetime string e.g. "2024-01-15T12:00:00Z" */
export type ISODateTime = string;
/** ISO 3166-1 alpha-2 country code e.g. "DE" */
export type CountryCode = string;
/** ISO 4217 currency code e.g. "EUR" */
export type Currency = string;
/** E.164 phone number e.g. "+491701234567" */
export type E164Phone = string;
/** IBAN e.g. "DE89370400440532013000" */
export type IBAN = string;
/** BIC / SWIFT code */
export type BIC = string;
/** Amount in minor units (cents) */
export type AmountCents = number;

export interface Money {
  amount: AmountCents;
  currency: Currency;
  unit: "cents";
}

export interface Address {
  line_1: string;
  line_2?: string;
  postal_code: string;
  city: string;
  country: CountryCode;
  state?: string;
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginationMeta {
  total?: number;
  next_page: string | null;
  previous_page: string | null;
}

export interface PageResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ListParams {
  page?: number;
  per_page?: number;
  after?: string;
  before?: string;
}

// ─── Persons ─────────────────────────────────────────────────────────────────

export type Salutation = "MR" | "MS" | "DIVERSE" | "UNKNOWN";
export type PersonStatus =
  | "INACTIVE"
  | "ACTIVE"
  | "BLOCKED"
  | "DECEASED"
  | "CLOSED";

export interface CreatePersonParams {
  first_name: string;
  last_name: string;
  email: string;
  birth_date: ISODate;
  nationality: CountryCode;
  salutation?: Salutation;
  address?: Address;
  mobile_number?: E164Phone;
  fatca_relevant?: boolean;
  fatca_crs_confirmed_at?: ISODateTime;
  expected_monthly_revenue_cents?: AmountCents;
  business_purpose?: string;
  industry?: string;
  tax_country?: CountryCode;
  birth_city?: string;
  birth_country?: CountryCode;
}

export type UpdatePersonParams = Partial<CreatePersonParams>;

export interface Person {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  birth_date: ISODate;
  nationality: CountryCode;
  salutation?: Salutation;
  address?: Address;
  mobile_number?: E164Phone;
  status: PersonStatus;
  fatca_relevant?: boolean;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface MobileNumber {
  number: E164Phone;
  status: "VERIFIED" | "UNVERIFIED";
}

export interface TaxIdentification {
  id: string;
  country: CountryCode;
  number?: string;
  primary: boolean;
  reason_no_number?: string;
  valid_until?: ISODate;
  deleted_at?: ISODateTime;
}

export interface CreateTaxIdentificationParams {
  country: CountryCode;
  number?: string;
  primary: boolean;
  reason_no_number?: string;
  valid_until?: ISODate;
}

export type DocumentType =
  | "BANK_STATEMENT"
  | "TAX_CERTIFICATE"
  | "PASSPORT"
  | "NATIONAL_ID_CARD"
  | "DRIVERS_LICENSE"
  | "ARTICLES_OF_ASSOCIATION"
  | "FINANCIAL_STATEMENT"
  | "OTHER";

export interface Document {
  id: string;
  document_type: DocumentType;
  name: string;
  content_type: string;
  customer_accessible: boolean;
  created_at: ISODateTime;
  deleted_at?: ISODateTime;
}

export interface UploadDocumentParams {
  file: Blob | Uint8Array | ArrayBuffer;
  filename: string;
  contentType?: string;
  document_type?: DocumentType;
  customer_accessible?: boolean;
}

export interface UploadIdDocumentParams {
  file: Blob | Uint8Array | ArrayBuffer;
  filename: string;
  contentType?: string;
  document_type?: "PASSPORT" | "NATIONAL_ID_CARD" | "DRIVERS_LICENSE";
  side?: "front" | "back";
}

// ─── Businesses ───────────────────────────────────────────────────────────────

export type LegalForm =
  | "GMBH"
  | "AG"
  | "UG"
  | "OHG"
  | "KG"
  | "INDIVIDUAL"
  | "SOLE_PROPRIETOR"
  | "OTHER";

export type BusinessStatus = "INACTIVE" | "ACTIVE" | "BLOCKED" | "CLOSED";

export interface CreateBusinessParams {
  name: string;
  legal_form: LegalForm;
  registration_number?: string;
  registration_issuer?: string;
  address: Address;
  tax_country: CountryCode;
  website?: string;
  industry?: string;
}

export type UpdateBusinessParams = Partial<CreateBusinessParams>;

export interface Business {
  id: string;
  name: string;
  legal_form: LegalForm;
  registration_number?: string;
  address: Address;
  status: BusinessStatus;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export type RepresentationType =
  | "ALONE"
  | "JOINTLY"
  | "SINGLE_POWER_OF_ATTORNEY";

export interface LegalRepresentative {
  id: string;
  person_id: string;
  representation_type: RepresentationType;
}

export interface CreateLegalRepresentativeParams {
  person_id: string;
  representation_type: RepresentationType;
}

export interface BeneficialOwner {
  id: string;
  person_id: string;
  ownership_percentage?: number;
  is_silent_partner?: boolean;
}

export interface CreateBeneficialOwnerParams {
  person_id: string;
  ownership_percentage?: number;
  is_silent_partner?: boolean;
}

// ─── KYC / Identification ─────────────────────────────────────────────────────

export type IdentificationMethod =
  | "idnow"
  | "bank_ident"
  | "fourthline"
  | "auto_ident";

export type IdentificationStatus =
  | "pending"
  | "pending_successful"
  | "pending_failed"
  | "successful"
  | "failed"
  | "expired"
  | "created";

export interface Identification {
  id: string;
  status: IdentificationStatus;
  method: IdentificationMethod;
  url?: string;
  completed_at?: ISODateTime;
  created_at: ISODateTime;
}

export interface CreateIdentificationParams {
  method: IdentificationMethod;
  language?: string;
  redirect_url?: string;
}

export interface Signing {
  id: string;
  status: string;
  url?: string;
  document_id?: string;
  created_at: ISODateTime;
}

export interface ScreenerHit {
  id: string;
  status: string;
  hit_type: string;
  created_at: ISODateTime;
}

// ─── Accounts ─────────────────────────────────────────────────────────────────

export type AccountType =
  | "CHECKING_PERSONAL"
  | "CHECKING_BUSINESS"
  | "SAVINGS_PERSONAL"
  | "SAVINGS_BUSINESS"
  | "EMONEY_PREPAID"
  | "EMONEY_PREPAID_POOLING"
  | "EMONEY_PARKING";

export type AccountStatus = "ACTIVE" | "BLOCKED" | "CLOSED" | "CLOSING";

export interface Account {
  id: string;
  iban: IBAN;
  bic?: BIC;
  account_type: AccountType;
  status: AccountStatus;
  currency: Currency;
  person_id?: string;
  business_id?: string;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface Balance {
  balance: Money;
  available_balance: Money;
}

export interface Booking {
  id: string;
  amount: Money;
  valuta_date: ISODate;
  booking_date: ISODate;
  description?: string;
  transaction_id?: string;
  booking_type?: string;
  creditor_iban?: IBAN;
  debtor_iban?: IBAN;
  end_to_end_id?: string;
  created_at: ISODateTime;
}

export interface Reservation {
  id: string;
  amount: Money;
  expires_at?: ISODateTime;
  created_at: ISODateTime;
}

export interface Seizure {
  id: string;
  amount: Money;
  outstanding_amount: Money;
  status: string;
  created_at: ISODateTime;
}

export interface BankStatement {
  id: string;
  from_date: ISODate;
  to_date: ISODate;
  status: string;
  created_at: ISODateTime;
}

export interface TrustedIban {
  id: string;
  iban: IBAN;
  name?: string;
  status: string;
}

export interface VirtualIban {
  id: string;
  iban: IBAN;
  status: "ACTIVE" | "INACTIVE";
  created_at: ISODateTime;
}

export interface IbanLookupResult {
  iban: IBAN;
  bank_name?: string;
  bic?: BIC;
  valid: boolean;
}

export interface ReferenceAccount {
  id: string;
  iban: IBAN;
  name?: string;
  status: string;
  created_at: ISODateTime;
}

export interface TaxExemption {
  id: string;
  amount_cents: AmountCents;
  valid_from: ISODate;
  valid_until?: ISODate;
  status: string;
}

export interface ClosureRequest {
  id: string;
  account_id: string;
  status: string;
  reason?: string;
  created_at: ISODateTime;
}

// ─── SEPA ─────────────────────────────────────────────────────────────────────

export interface CreateCreditTransferParams {
  recipient_iban: IBAN;
  recipient_name: string;
  amount: AmountCents;
  currency: Currency;
  reference?: string;
  end_to_end_id?: string;
  batch_id?: string;
  booking_date?: ISODate;
}

export interface CreditTransfer {
  id: string;
  amount: Money;
  recipient_iban: IBAN;
  recipient_name: string;
  reference?: string;
  status: string;
  created_at: ISODateTime;
}

export interface InstantReachability {
  iban: IBAN;
  reachable: boolean;
}

export interface Mandate {
  id: string;
  creditor_iban: IBAN;
  creditor_name: string;
  mandate_reference: string;
  creditor_identifier: string;
  status: string;
  signed_at?: ISODateTime;
  created_at: ISODateTime;
}

export interface CreateMandateParams {
  creditor_iban: IBAN;
  creditor_name: string;
  mandate_reference: string;
  creditor_identifier: string;
}

export interface CreateDirectDebitParams {
  mandate_id: string;
  amount: AmountCents;
  currency: Currency;
  collection_date: ISODate;
  description?: string;
  end_to_end_id?: string;
}

// ─── Transactions ─────────────────────────────────────────────────────────────

export type CashOperationType = "CASH_IN" | "CASH_OUT";
export type CashOperationStatus =
  | "CREATED"
  | "PENDING"
  | "PAID"
  | "CANCELED"
  | "EXPIRED";

export interface CashOperation {
  id: string;
  operation_type: CashOperationType;
  amount: Money;
  barcode?: string;
  status: CashOperationStatus;
  expires_at?: ISODateTime;
  created_at: ISODateTime;
}

export interface InstantTopUp {
  id: string;
  amount: Money;
  status: string;
  client_secret?: string;
  created_at: ISODateTime;
}

export interface PartnerRemittance {
  id: string;
  amount: Money;
  description?: string;
  status: string;
  created_at: ISODateTime;
}

export interface TransferRequest {
  id: string;
  amount: Money;
  status: string;
  executed_amount?: Money;
  created_at: ISODateTime;
}

// ─── Cards ────────────────────────────────────────────────────────────────────

export type CardType =
  | "VIRTUAL_VISA_BUSINESS_DEBIT"
  | "VIRTUAL_VISA_CREDIT"
  | "PHYSICAL_VISA_BUSINESS_DEBIT"
  | "VIRTUAL_MASTERCARD_BUSINESS_DEBIT"
  | "PHYSICAL_MASTERCARD_BUSINESS_DEBIT";

export type CardStatus =
  | "PROCESSING"
  | "INACTIVE"
  | "ACTIVE"
  | "BLOCKED"
  | "BLOCKED_BY_SOLARIS"
  | "ACTIVATION_BLOCKED_BY_SOLARIS"
  | "LOST"
  | "STOLEN"
  | "CLOSED";

export interface Card {
  id: string;
  type: CardType;
  status: CardStatus;
  line_1: string;
  masked_pan?: string;
  expiry_date?: string;
  account_id: string;
  person_id?: string;
  business_id?: string;
  created_at: ISODateTime;
}

export interface CardLimits {
  daily_atm_limit?: Money;
  daily_purchase_limit?: Money;
  monthly_atm_limit?: Money;
  monthly_purchase_limit?: Money;
}

export interface CardAuthorization {
  id: string;
  card_id: string;
  amount: Money;
  status: string;
  merchant_name?: string;
  merchant_category_code?: string;
  created_at: ISODateTime;
}

export type WalletType = "APPLE_PAY" | "GOOGLE_PAY";

export interface CardToken {
  id: string;
  card_id: string;
  wallet_type: WalletType;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  created_at: ISODateTime;
}

export interface CreditCardApplication {
  id: string;
  business_id: string;
  status: string;
  created_at: ISODateTime;
}

// ─── Lending ─────────────────────────────────────────────────────────────────

export interface Loan {
  id: string;
  person_id: string;
  amount: Money;
  status: string;
  purpose?: string;
  disbursed_at?: ISODateTime;
  created_at: ISODateTime;
}

export interface RepaymentSchedule {
  loan_id: string;
  installments: RepaymentInstallment[];
  total_amount: Money;
  total_interest: Money;
  remaining_balance: Money;
}

export interface RepaymentInstallment {
  due_date: ISODate;
  amount: Money;
  principal: Money;
  interest: Money;
  fees?: Money;
  status: string;
}

export interface DunningCase {
  id: string;
  loan_id: string;
  status: string;
  outstanding_amount: Money;
  created_at: ISODateTime;
}

export interface ConsumerLoanApplication {
  id: string;
  person_id: string;
  amount: Money;
  term_months: number;
  purpose?: string;
  status: string;
  offers?: LoanOffer[];
  created_at: ISODateTime;
}

export interface LoanOffer {
  id: string;
  amount: Money;
  term_months: number;
  nominal_interest_rate: number;
  effective_annual_rate: number;
  monthly_installment: Money;
  total_repayment_amount: Money;
}

export interface CreateConsumerLoanApplicationParams {
  amount: AmountCents;
  currency: Currency;
  term_months: number;
  purpose: string;
  kycId?: string;
}

export interface OverdraftApplication {
  id: string;
  person_id: string;
  status: string;
  limit?: Money;
  created_at: ISODateTime;
}

export interface SplitpayPlan {
  id: string;
  booking_id: string;
  person_id: string;
  amount: Money;
  installments: number;
  status: string;
  created_at: ISODateTime;
}

export interface AccountSnapshot {
  id: string;
  person_id: string;
  status: string;
  url?: string;
  created_at: ISODateTime;
}

export interface TradeFinanceApplication {
  id: string;
  business_id: string;
  status: string;
  requested_credit_limit?: Money;
  created_at: ISODateTime;
}

export interface Trade {
  id: string;
  business_id: string;
  amount: Money;
  supplier_name?: string;
  invoice_number?: string;
  status: string;
  created_at: ISODateTime;
}

// ─── Change Requests ─────────────────────────────────────────────────────────

export type ChangeRequestStatus =
  | "AUTHORIZATION_REQUIRED"
  | "COMPLETED"
  | "FAILED"
  | "EXPIRED";

export interface ChangeRequest {
  id: string;
  status: ChangeRequestStatus;
  change_request_type: string;
  created_at: ISODateTime;
  expires_at?: ISODateTime;
}

export interface DeviceChallenge {
  id: string;
  challenge: string;
  created_at: ISODateTime;
}

// ─── Webhooks ─────────────────────────────────────────────────────────────────

export type WebhookEventType =
  | "IDENTIFICATION"
  | "PERSON_CHANGED"
  | "BOOKING"
  | "SCA_CHALLENGE"
  | "INSTANT_SEPA_CREDIT_TRANSFER_FAILED"
  | "CASH_OPERATION_STATUS_CHANGED"
  | "CONSUMER_LOAN_APPLICATION"
  | "CREDIT_CARD_APPLICATION"
  | "BUSINESS_IDENTIFICATION"
  | "POSTBOX_ITEM_CREATED"
  | "TAX_EXEMPTION_UTILIZATION"
  | "ACCOUNT_SNAPSHOT_COMPLETED"
  | "ACCOUNT_CLOSURE_REQUEST"
  | "TRADE_FINANCE_APPLICATION"
  | "TRADE_FINANCE_TRADE"
  | "SIGNING_COMPLETED"
  | "CARD_FRAUD_CASE_PENDING"
  | "CARD_FRAUD_CASE_TIMEOUT"
  | "OVERDRAFT_APPLICATION"
  | "SPLITPAY_PLAN";

export interface WebhookEvent {
  event_type: WebhookEventType;
  delivery_id: string;
  payload: Record<string, unknown>;
  received_at: Date;
}

// ─── Errors ───────────────────────────────────────────────────────────────────

export type SolarisErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "unprocessable_entity"
  | "rate_limited"
  | "internal_server_error"
  | "service_unavailable"
  | "bad_gateway"
  | "timeout"
  | "network_error"
  | "invalid_params"
  | "validation_error"
  | "change_request_required"
  | "unknown";

export interface SolarisErrorDetail {
  title?: string;
  detail?: string;
  code?: string;
}
