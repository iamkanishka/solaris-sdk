import { describe, it, expect, vi } from "vitest";
import { HttpClient } from "../utils/http.js";
import type { SolarisConfig } from "../utils/http.js";
import { SolarisError } from "../utils/error.js";

// ─── Mock fetch factory ───────────────────────────────────────────────────────

function makeResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function makeTokenResponse(token = "test_token", expiresIn = 3600): Response {
  return makeResponse({
    access_token: token,
    expires_in: expiresIn,
    token_type: "Bearer",
  });
}

function buildClient(
  fetchResponses: Response[],
  overrides: Partial<SolarisConfig> = {},
): HttpClient {
  let call = 0;
  const mockFetch = vi.fn(() => {
    const resp = fetchResponses[call];
    if (resp === undefined) throw new Error(`Unexpected fetch call #${call}`);
    call++;
    return Promise.resolve(resp);
  });

  return new HttpClient({
    clientId: "test_id",
    clientSecret: "test_secret",
    environment: "sandbox",
    fetch: mockFetch as typeof fetch,
    ...overrides,
  });
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("HttpClient", () => {
  describe("token management", () => {
    it("fetches a token before the first request", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(makeResponse({ id: "cper_1" }));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        environment: "sandbox",
        fetch: fetchMock as typeof fetch,
      });

      await client.get("/v1/persons/cper_1");

      expect(fetchMock).toHaveBeenCalledTimes(2);
      const tokenCall = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(tokenCall[0]).toContain("/oauth2/token");
    });

    it("reuses cached token for subsequent requests", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse("tok_abc", 3600))
        .mockResolvedValueOnce(makeResponse({ id: "cper_1" }))
        .mockResolvedValueOnce(makeResponse({ id: "cper_2" }));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      await client.get("/v1/persons/cper_1");
      await client.get("/v1/persons/cper_2");

      // Token fetched only once
      const tokenCalls = (
        fetchMock.mock.calls as [string, RequestInit][]
      ).filter(([url]) => String(url).includes("/oauth2/token"));
      expect(tokenCalls).toHaveLength(1);
    });

    it("throws SolarisError when token fetch fails", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValue(makeResponse({ error: "invalid_client" }, 401));

      const client = new HttpClient({
        clientId: "bad",
        clientSecret: "creds",
        fetch: fetchMock as typeof fetch,
      });

      await expect(client.get("/v1/persons")).rejects.toBeInstanceOf(
        SolarisError,
      );
    });
  });

  describe("request methods", () => {
    it("GET request succeeds", async () => {
      const client = buildClient([
        makeTokenResponse(),
        makeResponse({ id: "cper_1" }),
      ]);
      const result = await client.get<{ id: string }>("/v1/persons/cper_1");
      expect(result.id).toBe("cper_1");
    });

    it("POST request sends JSON body", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(makeResponse({ id: "cper_new" }, 201));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      await client.post("/v1/persons", { first_name: "Jane" });

      const postCall = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(postCall[1].method).toBe("POST");
      expect(postCall[1].body).toBe(JSON.stringify({ first_name: "Jane" }));
    });

    it("PATCH request sends correct method", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(makeResponse({ id: "cper_1" }));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      await client.patch("/v1/persons/cper_1", { email: "new@example.com" });
      const patchCall = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(patchCall[1].method).toBe("PATCH");
    });

    it("DELETE request sends correct method", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(new Response(null, { status: 204 }));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      await client.delete("/v1/persons/cper_1/mobile_number");
      const deleteCall = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(deleteCall[1].method).toBe("DELETE");
    });

    it("adds idempotency key to POST requests", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(makeResponse({ id: "cper_new" }, 201));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      await client.post("/v1/persons", {});
      const postCall = fetchMock.mock.calls[1] as [string, RequestInit];
      const headers = postCall[1].headers as Record<string, string>;
      expect(headers["idempotency-key"]).toBeDefined();
    });

    it("uses custom idempotency key when provided", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(makeResponse({ id: "x" }, 201));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      await client.post("/v1/persons", {}, { idempotencyKey: "my-key-123" });
      const postCall = fetchMock.mock.calls[1] as [string, RequestInit];
      const headers = postCall[1].headers as Record<string, string>;
      expect(headers["idempotency-key"]).toBe("my-key-123");
    });

    it("builds query string from options", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(
          makeResponse({
            data: [],
            meta: { next_page: null, previous_page: null },
          }),
        );

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      await client.get("/v1/persons", {
        query: { per_page: 50, after: "cursor_abc" },
      });
      const getCall = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(String(getCall[0])).toContain("per_page=50");
      expect(String(getCall[0])).toContain("after=cursor_abc");
    });
  });

  describe("error handling", () => {
    it("throws SolarisError on 404", async () => {
      const client = buildClient([
        makeTokenResponse(),
        makeResponse({ errors: [{ title: "Not Found" }] }, 404),
      ]);

      const err = await client
        .get("/v1/persons/bad_id")
        .catch((e: unknown) => e);
      expect(err).toBeInstanceOf(SolarisError);
      expect((err as SolarisError).code).toBe("not_found");
      expect((err as SolarisError).status).toBe(404);
    });

    it("throws SolarisError on 401", async () => {
      const client = buildClient([
        makeTokenResponse(),
        makeResponse({ message: "Unauthorized" }, 401),
      ]);

      const err = await client.get("/v1/persons").catch((e: unknown) => e);
      expect((err as SolarisError).code).toBe("unauthorized");
    });

    it("throws SolarisError on network failure", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockRejectedValueOnce(new Error("ECONNREFUSED"));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      const err = await client.get("/v1/persons").catch((e: unknown) => e);
      expect((err as SolarisError).code).toBe("network_error");
    });

    it("returns empty object on 204 No Content", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(new Response(null, { status: 204 }));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
      });

      const result = await client.delete("/v1/resource");
      expect(result).toEqual({});
    });
  });

  describe("retry logic", () => {
    it("retries on 429 and succeeds", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(makeResponse({}, 429))
        .mockResolvedValueOnce(makeResponse({ id: "cper_1" }));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
        maxRetries: 2,
      });

      const result = await client.get<{ id: string }>("/v1/persons/cper_1");
      expect(result.id).toBe("cper_1");
      expect(fetchMock).toHaveBeenCalledTimes(3); // token + 429 + success
    });

    it("retries on 500 and succeeds", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValueOnce(makeResponse({}, 500))
        .mockResolvedValueOnce(makeResponse({ id: "ok" }));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
        maxRetries: 2,
      });

      const result = await client.get<{ id: string }>("/v1/test");
      expect(result.id).toBe("ok");
    });

    it("throws after exhausting retries", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeTokenResponse())
        .mockResolvedValue(makeResponse({}, 500));

      const client = new HttpClient({
        clientId: "id",
        clientSecret: "secret",
        fetch: fetchMock as typeof fetch,
        maxRetries: 2,
      });

      const err = await client.get("/v1/test").catch((e: unknown) => e);
      expect((err as SolarisError).code).toBe("internal_server_error");
      expect(fetchMock).toHaveBeenCalledTimes(4); // token + 3 attempts
    });
  });

  describe("pagination", () => {
    it("listPage returns first page", async () => {
      const page = {
        data: [{ id: "p1" }, { id: "p2" }],
        meta: { total: 5, next_page: "cursor_x", previous_page: null },
      };
      const client = buildClient([makeTokenResponse(), makeResponse(page)]);
      const result = await client.listPage("/v1/persons");
      expect(result.data).toHaveLength(2);
      expect(result.meta.next_page).toBe("cursor_x");
    });

    it("listAll collects all pages", async () => {
      const page1 = {
        data: [{ id: "p1" }],
        meta: { next_page: "cursor2", previous_page: null },
      };
      const page2 = {
        data: [{ id: "p2" }],
        meta: { next_page: null, previous_page: "cursor1" },
      };
      const client = buildClient([
        makeTokenResponse(),
        makeResponse(page1),
        makeResponse(page2),
      ]);

      const all = await client.listAll("/v1/persons");
      expect(all).toHaveLength(2);
      expect(all[0]).toEqual({ id: "p1" });
      expect(all[1]).toEqual({ id: "p2" });
    });

    it("paginate yields pages lazily", async () => {
      const page1 = {
        data: [{ id: "a" }],
        meta: { next_page: "cur2", previous_page: null },
      };
      const page2 = {
        data: [{ id: "b" }],
        meta: { next_page: null, previous_page: "cur1" },
      };
      const client = buildClient([
        makeTokenResponse(),
        makeResponse(page1),
        makeResponse(page2),
      ]);

      const pages: { id: string }[][] = [];
      for await (const page of client.paginate<{ id: string }>("/v1/persons")) {
        pages.push(page.data);
      }

      expect(pages).toHaveLength(2);
      expect(pages[0]).toEqual([{ id: "a" }]);
      expect(pages[1]).toEqual([{ id: "b" }]);
    });
  });
});
