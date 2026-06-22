import { HttpClient } from "./utils/http.js";
import type { SolarisConfig } from "./utils/http.js";
import { PersonsResource } from "./resources/persons.js";
import { BusinessesResource } from "./resources/businesses.js";
import { KYCResource } from "./resources/kyc.js";
import { AccountsResource } from "./resources/accounts.js";
import { SEPAResource } from "./resources/sepa.js";
import { TransactionsResource } from "./resources/transactions.js";
import { CardsResource } from "./resources/cards.js";
import { LendingResource } from "./resources/lending.js";
import { ChangeRequestsResource } from "./resources/change-requests.js";

export type { SolarisConfig, Environment } from "./utils/http.js";

/**
 * Main entry point for the Solaris Embedded Finance SDK.
 *
 * ## Quick start
 *
 * ```ts
 * import { SolarisClient } from "solaris-client";
 *
 * const client = new SolarisClient({
 *   clientId: process.env.SOLARIS_CLIENT_ID!,
 *   clientSecret: process.env.SOLARIS_CLIENT_SECRET!,
 *   environment: "sandbox",
 * });
 *
 * // Onboard a person
 * const person = await client.persons.create({
 *   first_name: "Jane",
 *   last_name: "Doe",
 *   email: "jane@example.com",
 *   birth_date: "1990-01-15",
 *   nationality: "DE",
 * });
 *
 * // Check account balance
 * const balance = await client.accounts.getBalance(accountId);
 *
 * // Initiate a SEPA transfer (returns change_request_id for SCA)
 * const transfer = await client.sepa.createPersonCreditTransfer(
 *   person.id, accountId,
 *   { recipient_iban: "DE89...", recipient_name: "Max", amount: 10_000, currency: "EUR" }
 * );
 *
 * // Complete SCA via SMS OTP
 * await client.changeRequests.authorizeWithSms(transfer.change_request_id!);
 * await client.changeRequests.confirmWithOtp(transfer.change_request_id!, "483920");
 * ```
 *
 * ## Error handling
 *
 * All methods throw `SolarisError` on failure:
 *
 * ```ts
 * import { SolarisClient, SolarisError } from "solaris-client";
 *
 * try {
 *   await client.persons.get("cper_unknown");
 * } catch (err) {
 *   if (err instanceof SolarisError) {
 *     console.log(err.code);      // "not_found"
 *     console.log(err.status);    // 404
 *     console.log(err.requestId); // "req_abc123"
 *   }
 * }
 * ```
 *
 * ## Pagination
 *
 * List methods return a page — use `listAll*` or the async generator for lazy iteration:
 *
 * ```ts
 * // Lazy page-by-page (recommended for large datasets)
 * for await (const page of client.persons.listAll()) {
 *   for (const person of page.data) {
 *     await processPersona(person);
 *   }
 * }
 *
 * // Or collect all into memory (small datasets only)
 * const allBookings = await client.http.listAll("/v1/accounts/cacc_123/bookings");
 * ```
 */
export class SolarisClient {
  /** Raw HTTP client — use for endpoints not yet covered by SDK resources. */
  readonly http: HttpClient;

  /** Person onboarding, mobile numbers, tax IDs, documents, language settings. */
  readonly persons: PersonsResource;

  /** Business onboarding, legal representatives, beneficial owners, WIdNr. */
  readonly businesses: BusinessesResource;

  /** KYC identification flows, signings, screener hits. */
  readonly kyc: KYCResource;

  /** Account management, balances, bookings, statements, savings, IBANs. */
  readonly accounts: AccountsResource;

  /** SEPA Credit Transfers (standard and instant) and Direct Debits. */
  readonly sepa: SEPAResource;

  /** Cash operations, top-ups, remittances, transfer requests, prepaid. */
  readonly transactions: TransactionsResource;

  /** Card issuance, lifecycle, 3DS, tokenization, credit cards. */
  readonly cards: CardsResource;

  /** Consumer loans, overdraft, Splitpay, account snapshots, trade finance. */
  readonly lending: LendingResource;

  /** SCA / change request completion via SMS OTP or device signing. */
  readonly changeRequests: ChangeRequestsResource;

  constructor(config: SolarisConfig) {
    if (!config.clientId)
      throw new Error("SolarisClient: clientId is required");
    if (!config.clientSecret)
      throw new Error("SolarisClient: clientSecret is required");

    this.http = new HttpClient(config);
    this.persons = new PersonsResource(this.http);
    this.businesses = new BusinessesResource(this.http);
    this.kyc = new KYCResource(this.http);
    this.accounts = new AccountsResource(this.http);
    this.sepa = new SEPAResource(this.http);
    this.transactions = new TransactionsResource(this.http);
    this.cards = new CardsResource(this.http);
    this.lending = new LendingResource(this.http);
    this.changeRequests = new ChangeRequestsResource(this.http);
  }
}
