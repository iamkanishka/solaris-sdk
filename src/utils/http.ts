import { SolarisError } from "./error.js";
import type { PageResponse, ListParams } from "../types/index.js";

// ─── Config ───────────────────────────────────────────────────────────────────

export type Environment = "sandbox" | "production";

export interface SolarisConfig {
  /** OAuth2 client ID */
  clientId: string;
  /** OAuth2 client secret */
  clientSecret: string;
  /** Target environment (default: "sandbox") */
  environment?: Environment;
  /** HTTP request timeout in ms (default: 30_000) */
  timeout?: number;
  /** Max retry attempts on 429/5xx (default: 3) */
  maxRetries?: number;
  /** Override base URL — useful for testing */
  baseUrl?: string;
  /** Custom fetch implementation (default: global fetch) */
  fetch?: typeof fetch;
}

const BASE_URLS: Record<Environment, string> = {
  sandbox: "https://api.solaris-sandbox.de",
  production: "https://api.solarisbank.de",
};

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

// ─── Token cache ──────────────────────────────────────────────────────────────

interface TokenEntry {
  token: string;
  expiresAt: number; // Unix seconds
}

/** Buffer in seconds — refresh before actual expiry */
const REFRESH_BUFFER_SECONDS = 60;

// ─── HTTP Client ─────────────────────────────────────────────────────────────

export class HttpClient {
  private readonly config: Required<
    Pick<SolarisConfig, "clientId" | "clientSecret" | "timeout" | "maxRetries">
  > &
    Pick<SolarisConfig, "fetch"> & { baseUrl: string };

  private tokenCache: TokenEntry | null = null;

  constructor(config: SolarisConfig) {
    const env = config.environment ?? "sandbox";
    this.config = {
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      baseUrl: config.baseUrl ?? BASE_URLS[env],
      timeout: config.timeout ?? 30_000,
      maxRetries: config.maxRetries ?? 3,
      fetch: config.fetch,
    };
  }

  // ── Token management ──────────────────────────────────────────────────────

  private async getToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);

    if (
      this.tokenCache &&
      now < this.tokenCache.expiresAt - REFRESH_BUFFER_SECONDS
    ) {
      return this.tokenCache.token;
    }

    return this.fetchToken();
  }

  private async fetchToken(): Promise<string> {
    const fetchFn = this.config.fetch ?? fetch;
    const url = `${this.config.baseUrl}/oauth2/token`;

    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);

    let response: Response;
    try {
      response = await fetchFn(url, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: controller.signal,
      });
    } catch (err) {
      throw SolarisError.fromNetworkError(err);
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      throw SolarisError.fromResponse(
        response.status,
        errBody,
        response.headers,
      );
    }

    const data = (await response.json()) as Record<string, unknown>;
    const token = data["access_token"] as string;
    const expiresIn = data["expires_in"] as number;

    this.tokenCache = {
      token,
      expiresAt: Math.floor(Date.now() / 1000) + expiresIn,
    };

    return token;
  }

  // ── Core request ──────────────────────────────────────────────────────────

  async request<T>(
    method: string,
    path: string,
    options: RequestOptions = {},
    attempt = 0,
  ): Promise<T> {
    const token = await this.getToken();
    const url = buildUrl(this.config.baseUrl, path, options.query);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeout);

    const headers: Record<string, string> = {
      authorization: `Bearer ${token}`,
      accept: "application/json",
      "user-agent": "solaris-client/1.0.1",
    };

    // Idempotency key for mutating requests
    if (["POST", "PUT", "PATCH"].includes(method)) {
      headers["idempotency-key"] =
        options.idempotencyKey ?? generateIdempotencyKey();
    }

    if (options.apiVersion) {
      headers["solaris-version"] = options.apiVersion;
    }

    let body: BodyInit | undefined;

    if (options.formData) {
      body = options.formData;
      // Let fetch set the content-type with boundary for multipart
    } else if (options.body !== undefined) {
      headers["content-type"] = "application/json";
      body = JSON.stringify(options.body);
    }

    const fetchFn = this.config.fetch ?? fetch;
    let response: Response;

    try {
      response = await fetchFn(url, {
        method,
        headers,
        body,
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      throw SolarisError.fromNetworkError(err);
    } finally {
      clearTimeout(timer);
    }

    // Retry on transient errors
    if (
      RETRYABLE_STATUSES.has(response.status) &&
      attempt < this.config.maxRetries
    ) {
      const backoff = Math.min(
        500 * Math.pow(2, attempt) + Math.random() * 200,
        10_000,
      );
      await sleep(backoff);
      return this.request<T>(method, path, options, attempt + 1);
    }

    if (!response.ok) {
      const errBody = (await response
        .json()
        .catch(() => ({}) as Record<string, unknown>)) as Record<
        string,
        unknown
      >;
      throw SolarisError.fromResponse(
        response.status,
        errBody,
        response.headers,
      );
    }

    // 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    const responseText = await response.text();
    if (!responseText) return {} as T;

    return JSON.parse(responseText) as T;
  }

  // ── Convenience wrappers ─────────────────────────────────────────────────

  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("GET", path, options);
  }

  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("POST", path, { ...options, body });
  }

  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PATCH", path, { ...options, body });
  }

  put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PUT", path, { ...options, body });
  }

  delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("DELETE", path, options);
  }

  upload<T>(
    path: string,
    formData: FormData,
    options?: RequestOptions,
  ): Promise<T> {
    return this.request<T>("POST", path, { ...options, formData });
  }

  // ── Pagination helpers ───────────────────────────────────────────────────

  /**
   * Fetches a single page of results.
   */
  async listPage<T>(
    path: string,
    params: ListParams = {},
    options?: RequestOptions,
  ): Promise<PageResponse<T>> {
    const paginationQuery = buildPaginationQuery(params);
    const mergedQuery = { ...options?.query, ...paginationQuery };
    return this.get<PageResponse<T>>(path, {
      ...options,
      query: Object.keys(mergedQuery).length > 0 ? mergedQuery : undefined,
    });
  }

  /**
   * Auto-paginates through all pages and returns every item.
   * Warning: loads all data into memory. Use `paginate()` for lazy iteration.
   */
  async listAll<T>(
    path: string,
    params: ListParams = {},
    options?: RequestOptions,
  ): Promise<T[]> {
    const items: T[] = [];
    let cursor: string | null = null;

    for (;;) {
      const query = buildPaginationQuery({
        ...params,
        after: cursor ?? undefined,
      });
      const page = await this.get<PageResponse<T>>(path, { ...options, query });
      items.push(...page.data);
      cursor = page.meta.next_page;
      if (!cursor) break;
    }

    return items;
  }

  /**
   * Returns an async generator that lazily yields pages one at a time.
   *
   * @example
   * ```ts
   * for await (const page of client.http.paginate<Person>("/v1/persons")) {
   *   for (const person of page.data) {
   *     process(person);
   *   }
   * }
   * ```
   */
  async *paginate<T>(
    path: string,
    params: ListParams = {},
    options?: RequestOptions,
  ): AsyncGenerator<PageResponse<T>> {
    let cursor: string | null = null;

    for (;;) {
      const query = buildPaginationQuery({
        ...params,
        after: cursor ?? undefined,
      });
      const page = await this.get<PageResponse<T>>(path, { ...options, query });
      yield page;
      cursor = page.meta.next_page;
      if (!cursor) break;
    }
  }
}

// ─── Request options ─────────────────────────────────────────────────────────

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  formData?: FormData;
  idempotencyKey?: string;
  apiVersion?: string;
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function buildUrl(
  base: string,
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
): string {
  // URL constructor interprets an absolute path like /v1/persons as replacing
  // the base path rather than appending, so we concatenate manually.
  const fullUrl = base.replace(/\/$/, "") + path;
  if (!query) return fullUrl;

  const urlObj = new URL(fullUrl);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      urlObj.searchParams.set(key, String(value));
    }
  }
  return urlObj.toString();
}

function buildPaginationQuery(
  params: ListParams,
): Record<string, string | number | boolean | undefined> {
  const q: Record<string, string | number | boolean | undefined> = {};
  if (params.page !== undefined) q["page"] = params.page;
  if (params.per_page !== undefined) q["per_page"] = params.per_page;
  if (params.after !== undefined) q["after"] = params.after;
  if (params.before !== undefined) q["before"] = params.before;
  return q;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older Node
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
