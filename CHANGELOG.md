# Changelog

All notable changes to `solaris-client` will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.1/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] - 2026-06-22

### Added

#### Core
- `SolarisClient` — main entry point with OAuth2 client-credentials token management
- `HttpClient` — fetch-based HTTP client with automatic retries (exp. back-off + jitter), idempotency keys, configurable timeout, and `baseUrl` override for testing
- `SolarisError` — typed error class with `code`, `status`, `details`, `requestId`, `changeRequestId`, and `isChangeRequestRequired()`
- Lazy async-generator pagination (`for await`) on all list endpoints
- `client.http.listAll()` — collect all pages into memory
- `client.http.paginate()` — page-by-page async generator
- Zero runtime dependencies — uses only Web platform APIs

#### Onboarding
- `client.persons` — Person CRUD, mobile number registration + OTP verification, tax identifications, document upload/download/delete, identification documents, language settings, authorized persons, sandbox helpers
- `client.businesses` — Business CRUD, commercial registration lookup, tax identifications, WIdNr (German business ID), documents, legal representatives, beneficial owners, authorized persons, signees

#### KYC
- `client.kyc` — Person identifications (IDnow, Bankident, Fourthline, AutoIdent), person signings, business identifications, business screener hits (AML/sanctions), IDnow sandbox robot helpers

#### Digital Banking
- `client.accounts` — Generic account endpoints, person/business account management, balance, average daily balance, bookings (with streaming), reservations, seizures, closure requests, reference accounts, fee collection, bank statements, account statements, fee summary statements, messages, trusted IBANs, virtual IBANs, IBAN validation, savings accounts (Tagesgeld) with pay-in/pay-out, interest details, tax exemption orders with utilization tracking
- `client.sepa` — SEPA Credit Transfers (person + business), Instant SCT with reachability check (person, business, reference account), SEPA Direct Debit mandates (person + business) with signing, SDD transactions

#### Transactions
- `client.transactions` — Viacash cash operations (create/get/list/cancel + sandbox status override), instant top-ups with payment method management, intra-customer transfers, partner remittances with refund, reference account payouts (person, business, generic), transfer requests (create/execute/resolve), prepaid account operations (top-up/pay-out/transfer), clearing transactions (profiles/credit/debit)

#### Cards
- `client.cards` — Card issuance (person + business), full lifecycle (activate/block/unblock/report-lost/report-stolen/close/update/change-pin), spending limits, 3DS authorization (get/authorize/decline), Apple Pay / Google Pay tokenization (create/list/get/suspend/resume/delete), business credit card applications, sandbox simulation helpers (authorization/settlement/expiry)

#### Lending
- `client.lending` — Loan servicing (list/get/repayment-schedule/repayment-history/credit-line-mandate), dunning cases with notifications, consumer loan applications (full flow: create → snapshot → SECCI → contract → loan), anonymous offers, 2/3 rates, offer subsidization, overdraft (apply/get/list/activate), Splitpay BNPL (create/get/list/eligible-bookings/cancel), account snapshots, trade finance (application → documents → trades → payback-plan → account attachment)

#### SCA / Change Requests
- `client.changeRequests` — Full change-request flow: SMS OTP (authorize + confirm), device signing (challenge + confirm), list for person/business, `pollUntilComplete()` helper with configurable interval and timeout

#### Webhooks
- `verifyWebhookSignature()` — HMAC-SHA256 verification using Web Crypto API; constant-time safe
- `parseWebhookEvent()` — parses raw payload into typed `WebhookEvent`
- `verifyAndParseWebhook()` — combined verify + parse in one call
- `KNOWN_EVENT_TYPES` — exported constant array of all 20 known event types

#### Testing
- 140+ test cases across `error.test.ts`, `http.test.ts`, `webhooks.test.ts`, `client.test.ts`
- Full coverage of error mapping, retry logic, pagination, token caching, webhook verification, and all resource methods
- No external test dependencies — uses Vitest with built-in fetch/crypto mocks
