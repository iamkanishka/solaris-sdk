import { describe, it, expect, vi } from "vitest";
import { SolarisClient } from "../client.js";

// ─── Mock fetch helpers ───────────────────────────────────────────────────────

type MockCall = { url: string; init: RequestInit };

function buildMockFetch(responses: Response[]): {
  fetchFn: typeof fetch;
  calls: MockCall[];
} {
  const calls: MockCall[] = [];
  let idx = 0;
  const fetchFn = vi.fn((url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const resp = responses[idx];
    if (resp === undefined)
      throw new Error(`Unexpected call #${idx} to ${String(url)}`);
    idx++;
    return Promise.resolve(resp);
  }) as unknown as typeof fetch;
  return { fetchFn, calls };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function tokenResp(): Response {
  return json({
    access_token: "tok_test",
    expires_in: 3600,
    token_type: "Bearer",
  });
}

function buildClient(responses: Response[]): {
  client: SolarisClient;
  calls: MockCall[];
} {
  const { fetchFn, calls } = buildMockFetch(responses);
  const client = new SolarisClient({
    clientId: "test_id",
    clientSecret: "test_secret",
    environment: "sandbox",
    fetch: fetchFn,
  });
  return { client, calls };
}

// ─── Person resource ──────────────────────────────────────────────────────────

describe("persons resource", () => {
  it("create sends POST /v1/persons", async () => {
    const personResp = {
      id: "cper_123",
      first_name: "Jane",
      last_name: "Doe",
      email: "jane@example.com",
      birth_date: "1990-01-15",
      nationality: "DE",
      status: "ACTIVE",
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };

    const { client, calls } = buildClient([tokenResp(), json(personResp, 201)]);
    const person = await client.persons.create({
      first_name: "Jane",
      last_name: "Doe",
      email: "jane@example.com",
      birth_date: "1990-01-15",
      nationality: "DE",
    });

    expect(person.id).toBe("cper_123");
    expect(person.first_name).toBe("Jane");
    const apiCall = calls[1];
    expect(apiCall?.url).toContain("/v1/persons");
    expect(apiCall?.init.method).toBe("POST");
  });

  it("get sends GET /v1/persons/:id", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "cper_123", first_name: "Jane", status: "ACTIVE" }),
    ]);
    const person = await client.persons.get("cper_123");
    expect(person.id).toBe("cper_123");
    expect(calls[1]?.url).toContain("/v1/persons/cper_123");
    expect(calls[1]?.init.method).toBe("GET");
  });

  it("list returns paginated response", async () => {
    const pageResp = {
      data: [{ id: "cper_1" }, { id: "cper_2" }],
      meta: { total: 2, next_page: null, previous_page: null },
    };
    const { client } = buildClient([tokenResp(), json(pageResp)]);
    const page = await client.persons.list({ per_page: 10 });
    expect(page.data).toHaveLength(2);
    expect(page.meta.total).toBe(2);
  });

  it("update sends PATCH /v1/persons/:id", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "cper_123", email: "new@example.com" }),
    ]);
    await client.persons.update("cper_123", { email: "new@example.com" });
    expect(calls[1]?.init.method).toBe("PATCH");
    expect(calls[1]?.url).toContain("/v1/persons/cper_123");
  });

  it("createMobileNumber sends POST to mobile_number endpoint", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ number: "+491701234567", status: "UNVERIFIED" }),
    ]);
    await client.persons.createMobileNumber("cper_123", "+491701234567");
    expect(calls[1]?.url).toContain("/v1/persons/cper_123/mobile_number");
    expect(calls[1]?.init.method).toBe("POST");
  });

  it("confirmMobileNumber sends POST to mobile_number/confirm", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ number: "+491701234567", status: "VERIFIED" }),
    ]);
    await client.persons.confirmMobileNumber("cper_123", "123456");
    expect(calls[1]?.url).toContain("mobile_number/confirm");
    expect(JSON.parse(calls[1]?.init.body as string)).toEqual({
      token: "123456",
    });
  });

  it("deleteMobileNumber sends DELETE", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      new Response(null, { status: 204 }),
    ]);
    await client.persons.deleteMobileNumber("cper_123");
    expect(calls[1]?.init.method).toBe("DELETE");
  });
});

// ─── Businesses resource ──────────────────────────────────────────────────────

describe("businesses resource", () => {
  it("create sends POST /v1/businesses", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "cbac_123", name: "Acme GmbH", status: "ACTIVE" }, 201),
    ]);
    await client.businesses.create({
      name: "Acme GmbH",
      legal_form: "GMBH",
      address: {
        line_1: "Hauptstr. 1",
        postal_code: "10117",
        city: "Berlin",
        country: "DE",
      },
      tax_country: "DE",
    });
    expect(calls[1]?.url).toContain("/v1/businesses");
    expect(calls[1]?.init.method).toBe("POST");
  });

  it("addSignee sends POST to signees endpoint", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ person_id: "cper_456" }),
    ]);
    await client.businesses.addSignee("cbac_123", "cper_456");
    expect(calls[1]?.url).toContain("/v1/businesses/cbac_123/signees");
  });
});

// ─── Accounts resource ────────────────────────────────────────────────────────

describe("accounts resource", () => {
  it("getBalance returns balance object", async () => {
    const balResp = {
      balance: { amount: 10000, currency: "EUR", unit: "cents" },
      available_balance: { amount: 9000, currency: "EUR", unit: "cents" },
    };
    const { client } = buildClient([tokenResp(), json(balResp)]);
    const balance = await client.accounts.getBalance("cacc_123");
    expect(balance.balance.amount).toBe(10000);
    expect(balance.available_balance.amount).toBe(9000);
  });

  it("addTrustedIban sends POST to trusted_ibans", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "cti_1", iban: "DE89370400440532013000", status: "ACTIVE" }),
    ]);
    await client.accounts.addTrustedIban(
      "cacc_123",
      "DE89370400440532013000",
      "Max Mustermann",
    );
    expect(calls[1]?.url).toContain("trusted_ibans");
    expect(calls[1]?.init.method).toBe("POST");
  });

  it("validateIban sends POST to iban_lookups", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({
        iban: "DE89370400440532013000",
        valid: true,
        bank_name: "Commerzbank",
      }),
    ]);
    const result = await client.accounts.validateIban("DE89370400440532013000");
    expect(result.valid).toBe(true);
    expect(calls[1]?.url).toContain("/v1/iban_lookups");
  });

  it("listBookings passes date filter in query", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ data: [], meta: { next_page: null, previous_page: null } }),
    ]);
    await client.accounts.listBookings("cacc_123", {
      from_booking_date: "2024-01-01",
      to_booking_date: "2024-01-31",
    });
    expect(calls[1]?.url).toContain("from_booking_date=2024-01-01");
    expect(calls[1]?.url).toContain("to_booking_date=2024-01-31");
  });
});

// ─── SEPA resource ────────────────────────────────────────────────────────────

describe("sepa resource", () => {
  it("createPersonCreditTransfer posts to sepa_credit_transfer endpoint", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "ctxn_1", status: "accepted" }, 201),
    ]);
    await client.sepa.createPersonCreditTransfer("cper_123", "cacc_456", {
      recipient_iban: "DE89370400440532013000",
      recipient_name: "Max Mustermann",
      amount: 10000,
      currency: "EUR",
      reference: "Invoice #1",
    });
    expect(calls[1]?.url).toContain("sepa_credit_transfer");
    expect(calls[1]?.init.method).toBe("POST");
  });

  it("checkInstantReachability sends GET with iban query param", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ iban: "DE89370400440532013000", reachable: true }),
    ]);
    const result = await client.sepa.checkInstantReachability(
      "DE89370400440532013000",
    );
    expect(result.reachable).toBe(true);
    expect(calls[1]?.url).toContain(
      "instant_sepa_credit_transfer_reachability",
    );
    expect(calls[1]?.url).toContain("iban=DE89370400440532013000");
  });

  it("signPersonMandate sends POST to mandates/:id/sign", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "cmdt_1", status: "ACTIVE" }),
    ]);
    await client.sepa.signPersonMandate("cper_123", "cacc_456", "cmdt_1");
    expect(calls[1]?.url).toContain("/mandates/cmdt_1/sign");
    expect(calls[1]?.init.method).toBe("POST");
  });
});

// ─── Cards resource ───────────────────────────────────────────────────────────

describe("cards resource", () => {
  it("createPersonCard posts to cards endpoint", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json(
        {
          id: "ccard_1",
          type: "VIRTUAL_VISA_BUSINESS_DEBIT",
          status: "ACTIVE",
        },
        201,
      ),
    ]);
    await client.cards.createPersonCard("cper_123", "cacc_456", {
      type: "VIRTUAL_VISA_BUSINESS_DEBIT",
      line_1: "Jane Doe",
    });
    expect(calls[1]?.url).toContain("/cards");
    expect(calls[1]?.init.method).toBe("POST");
  });

  it("block sends POST to cards/:id/block", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "ccard_1", status: "BLOCKED" }),
    ]);
    await client.cards.block("ccard_1");
    expect(calls[1]?.url).toContain("/cards/ccard_1/block");
    expect(calls[1]?.init.method).toBe("POST");
  });

  it("close sends POST to cards/:id/close", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "ccard_1", status: "CLOSED" }),
    ]);
    await client.cards.close("ccard_1");
    expect(calls[1]?.url).toContain("/cards/ccard_1/close");
  });

  it("updateLimits sends PUT to cards/:id/limits", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({
        daily_purchase_limit: { amount: 50000, currency: "EUR", unit: "cents" },
      }),
    ]);
    await client.cards.updateLimits("ccard_1", {
      daily_purchase_limit: { amount: 50000, currency: "EUR", unit: "cents" },
    });
    expect(calls[1]?.init.method).toBe("PUT");
    expect(calls[1]?.url).toContain("/limits");
  });
});

// ─── Change requests resource ─────────────────────────────────────────────────

describe("changeRequests resource", () => {
  it("authorizeWithSms posts to authorize/otp", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      new Response(null, { status: 204 }),
    ]);
    await client.changeRequests.authorizeWithSms("cchr_123");
    expect(calls[1]?.url).toContain("authorize/otp");
    expect(calls[1]?.init.method).toBe("POST");
  });

  it("confirmWithOtp posts token to confirm/otp", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "cchr_123", status: "COMPLETED" }),
    ]);
    await client.changeRequests.confirmWithOtp("cchr_123", "483920");
    expect(calls[1]?.url).toContain("confirm/otp");
    expect(JSON.parse(calls[1]?.init.body as string)).toEqual({
      token: "483920",
    });
  });

  it("pollUntilComplete resolves when status is COMPLETED", async () => {
    const { client } = buildClient([
      tokenResp(),
      json({ id: "cchr_123", status: "AUTHORIZATION_REQUIRED" }),
      json({ id: "cchr_123", status: "COMPLETED" }),
    ]);
    const result = await client.changeRequests.pollUntilComplete("cchr_123", {
      intervalMs: 0,
      maxAttempts: 5,
    });
    expect(result.status).toBe("COMPLETED");
  });

  it("pollUntilComplete throws timeout after max attempts", async () => {
    // Each poll call needs a fresh Response (bodies can only be read once)
    let callCount = 0;
    const fetchFn = vi.fn(() => {
      callCount++;
      if (callCount === 1) {
        // First call: OAuth token
        return Promise.resolve(
          new Response(
            JSON.stringify({
              access_token: "tok",
              expires_in: 3600,
              token_type: "Bearer",
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
        );
      }
      // Subsequent calls: always return AUTHORIZATION_REQUIRED
      return Promise.resolve(
        new Response(
          JSON.stringify({ id: "cchr_123", status: "AUTHORIZATION_REQUIRED" }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );
    }) as unknown as typeof fetch;

    const client = new SolarisClient({
      clientId: "test_id",
      clientSecret: "test_secret",
      environment: "sandbox",
      fetch: fetchFn,
    });

    await expect(
      client.changeRequests.pollUntilComplete("cchr_123", {
        intervalMs: 0,
        maxAttempts: 5,
      }),
    ).rejects.toMatchObject({ code: "timeout" });
  });
});

// ─── Lending resource ─────────────────────────────────────────────────────────

describe("lending resource", () => {
  it("createConsumerLoanApplication posts to consumer_loan_applications", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "capp_1", status: "created", person_id: "cper_123" }, 201),
    ]);
    await client.lending.createConsumerLoanApplication("cper_123", {
      amount: 1000000,
      currency: "EUR",
      term_months: 36,
      purpose: "CONSUMER_GOODS",
    });
    expect(calls[1]?.url).toContain("consumer_loan_applications");
    expect(calls[1]?.init.method).toBe("POST");
  });

  it("getLoan retrieves loan by id", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "cloan_1", status: "ACTIVE" }),
    ]);
    await client.lending.getLoan("cloan_1");
    expect(calls[1]?.url).toContain("/v1/loans/cloan_1");
  });

  it("setPaybackPlan sends PUT to payback_plan", async () => {
    const { client, calls } = buildClient([
      tokenResp(),
      json({ id: "ctrd_1", status: "ACTIVE" }),
    ]);
    await client.lending.setPaybackPlan("cbac_123", "ctrd_1", {
      repayment_date: "2024-03-01",
      disbursement_date: "2024-01-15",
    });
    expect(calls[1]?.init.method).toBe("PUT");
    expect(calls[1]?.url).toContain("payback_plan");
  });
});

// ─── SolarisClient constructor ────────────────────────────────────────────────

describe("SolarisClient", () => {
  it("throws when clientId is missing", () => {
    expect(
      () =>
        new SolarisClient({
          clientId: "",
          clientSecret: "secret",
        }),
    ).toThrow("clientId is required");
  });

  it("throws when clientSecret is missing", () => {
    expect(
      () =>
        new SolarisClient({
          clientId: "id",
          clientSecret: "",
        }),
    ).toThrow("clientSecret is required");
  });

  it("exposes all resource namespaces", () => {
    const client = new SolarisClient({
      clientId: "id",
      clientSecret: "secret",
    });
    expect(client.persons).toBeDefined();
    expect(client.businesses).toBeDefined();
    expect(client.kyc).toBeDefined();
    expect(client.accounts).toBeDefined();
    expect(client.sepa).toBeDefined();
    expect(client.transactions).toBeDefined();
    expect(client.cards).toBeDefined();
    expect(client.lending).toBeDefined();
    expect(client.changeRequests).toBeDefined();
    expect(client.http).toBeDefined();
  });
});
