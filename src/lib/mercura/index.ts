import { createHash } from "node:crypto";
import { MOCK_RECEIPTS, templateToReceipt } from "./mock-data";
import type { ParsedLineItem, ParsedReceipt, ParseResult, ReceiptFile, ReceiptParser } from "./types";

export type { ParsedReceipt, ParsedLineItem, ParseResult, ReceiptFile, ReceiptParser, ParserSource } from "./types";

/**
 * Mock adapter. Deterministic: the same file always yields the same sample
 * receipt, so uploads are reproducible. Adds a short delay so the UI shows
 * the "wird gelesen" state.
 */
export class MockReceiptParser implements ReceiptParser {
  readonly source = "mock" as const;
  constructor(private readonly delayMs = 1200) {}

  async parse(file: ReceiptFile): Promise<ParsedReceipt> {
    const hash = createHash("sha1").update(file.buffer).digest();
    const index = hash.readUInt32BE(0) % MOCK_RECEIPTS.length;
    if (this.delayMs > 0) await new Promise((r) => setTimeout(r, this.delayMs));
    return templateToReceipt(MOCK_RECEIPTS[index]);
  }
}

export interface MercuraConfig {
  apiKey: string;
  /** e.g. https://prod-euapi.mercura.ai/api/public/v1 */
  baseUrl: string;
  requestTimeoutMs: number;
  pollIntervalMs: number;
  maxWaitMs: number;
}

export const MERCURA_DEFAULT_BASE_URL = "https://prod-euapi.mercura.ai/api/public/v1";

interface JobAck {
  job_id: string;
  status_url: string;
}
interface JobStatus {
  job_id: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  error_message?: string | null;
  result?: { request_id?: string } | null;
}
interface TenderPosition {
  name?: string | null;
  description?: string;
  specification_title?: string | null;
  specification_text?: string | null;
  quantity?: number | null;
  unit?: string | null;
  list_price?: string | null;
  net_price?: string | null;
  line_net?: string | null;
  line_gross?: string | null;
  line_type?: string;
  is_deleted?: boolean;
  is_counted_in_total?: boolean;
}
interface TenderChapter {
  name?: string;
  chapters?: TenderChapter[];
  positions?: TenderPosition[];
}
interface TenderOut {
  id: string;
  status: string;
  chapters?: TenderChapter[];
  totals?: { net_total?: string; gross_total?: string; positions_subtotal?: string };
  created_at?: string;
}

/**
 * HTTP adapter for the Mercura public API, following docs.mercura.ai:
 *   1. POST /tenders (multipart `files`) -> 202 JobAck
 *   2. GET  /jobs/{job_id} until COMPLETED | FAILED
 *   3. GET  /tenders/{result.request_id} -> chapters[].positions[]
 * Auth: `Authorization: Bearer <key>`.
 */
export class MercuraReceiptParser implements ReceiptParser {
  readonly source = "mercura" as const;
  constructor(private readonly config: MercuraConfig) {}

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.requestTimeoutMs);
    try {
      const res = await fetch(`${this.config.baseUrl}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          Accept: "application/json",
          ...(init.headers ?? {}),
        },
        signal: controller.signal,
      });
      if (!res.ok) {
        let detail = "";
        try {
          const body = (await res.json()) as { error?: { code?: string; message?: string } };
          detail = body?.error?.code ? ` ${body.error.code}: ${body.error.message ?? ""}` : "";
        } catch {
          /* ignore body */
        }
        throw new Error(`Mercura ${init.method ?? "GET"} ${path} -> ${res.status}${detail}`);
      }
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async parse(file: ReceiptFile): Promise<ParsedReceipt> {
    const form = new FormData();
    form.append("files", new Blob([new Uint8Array(file.buffer)], { type: file.mimeType }), file.fileName);
    form.append("name", `Receipt ${file.fileName}`);
    form.append(
      "context",
      "Kassenbon / Quittung eines Endkunden. Bitte jede Zeile als Position mit Beschreibung, Menge und Preis erfassen. Kein Artikelabgleich nötig.",
    );

    const ack = await this.request<JobAck>("/tenders", {
      method: "POST",
      body: form,
      headers: { "Idempotency-Key": createHash("sha256").update(file.buffer).digest("hex").slice(0, 64) },
    });

    const started = Date.now();
    let job: JobStatus;
    for (;;) {
      job = await this.request<JobStatus>(`/jobs/${encodeURIComponent(ack.job_id)}`);
      if (job.status === "COMPLETED" || job.status === "FAILED") break;
      if (Date.now() - started > this.config.maxWaitMs) throw new Error("Mercura job timed out");
      await new Promise((r) => setTimeout(r, this.config.pollIntervalMs));
    }
    if (job.status === "FAILED") throw new Error(`Mercura job failed: ${job.error_message ?? "unknown"}`);
    const requestId = job.result?.request_id;
    if (!requestId) throw new Error("Mercura job finished without request_id");

    const tender = await this.request<TenderOut>(`/tenders/${encodeURIComponent(requestId)}?include_all_positions=true`);
    return normalizeTender(tender, file.fileName);
  }
}

const money = (v: string | number | null | undefined): number | null => {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

function flattenPositions(chapters: TenderChapter[] | undefined, out: TenderPosition[] = []): TenderPosition[] {
  for (const ch of chapters ?? []) {
    for (const p of ch.positions ?? []) out.push(p);
    flattenPositions(ch.chapters, out);
  }
  return out;
}

/** Maps a Mercura tender onto the normalized receipt. Single place to adjust. */
export function normalizeTender(tender: TenderOut, fileName: string): ParsedReceipt {
  const positions = flattenPositions(tender.chapters).filter((p) => !p.is_deleted);
  const items: ParsedLineItem[] = positions
    .map((p) => {
      const description = (p.specification_title || p.name || p.description || "").trim();
      const quantity = p.quantity && p.quantity > 0 ? p.quantity : 1;
      const unit = money(p.net_price) ?? money(p.list_price);
      const lineTotal = money(p.line_net) ?? money(p.line_gross);
      const unitPrice = unit ?? (lineTotal !== null ? lineTotal / quantity : 0);
      const total = lineTotal ?? unitPrice * quantity;
      return { description: description || "Posten", quantity, unitPrice, total };
    })
    .filter((i) => i.description !== "Posten" || i.total > 0);

  const firstChapter = tender.chapters?.find((c) => c.name)?.name;
  const total = money(tender.totals?.gross_total) ?? money(tender.totals?.net_total) ?? items.reduce((s, i) => s + i.total, 0);
  return {
    merchant: { name: firstChapter?.trim() || fileName.replace(/\.[a-z0-9]+$/i, "") },
    purchasedAt: tender.created_at ?? null,
    currency: "EUR",
    total,
    items,
  };
}

function readConfig(): MercuraConfig | null {
  const apiKey = process.env.MERCURA_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: (process.env.MERCURA_BASE_URL?.trim() || MERCURA_DEFAULT_BASE_URL).replace(/\/+$/, ""),
    requestTimeoutMs: 30_000,
    pollIntervalMs: 3_000,
    maxWaitMs: 120_000,
  };
}

export function isMercuraConfigured(): boolean {
  return readConfig() !== null;
}

/**
 * Parses a receipt with Mercura when a key is configured and falls back to
 * the mock adapter when the key is missing or the API rejects / times out.
 */
export async function parseReceipt(file: ReceiptFile, opts: { mockDelayMs?: number } = {}): Promise<ParseResult> {
  const mock = new MockReceiptParser(opts.mockDelayMs);
  const config = readConfig();
  if (!config) {
    return { receipt: await mock.parse(file), source: "mock" };
  }
  try {
    const receipt = await new MercuraReceiptParser(config).parse(file);
    return { receipt, source: "mercura" };
  } catch (err) {
    // Never log the key. The message is enough to diagnose connectivity.
    console.warn("[mercura] falling back to mock adapter:", err instanceof Error ? err.message : String(err));
    return { receipt: await mock.parse(file), source: "mock" };
  }
}
