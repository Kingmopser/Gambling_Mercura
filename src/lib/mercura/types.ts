/** Normalized output of any receipt parser (Mercura or mock). */
export interface ParsedLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface ParsedReceipt {
  merchant: { name: string; address?: string };
  purchasedAt: string | null; // ISO date-time
  currency: string;
  total: number;
  items: ParsedLineItem[];
  paymentMethod?: string;
}

export interface ReceiptFile {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
}

export type ParserSource = "mock" | "mercura";

export interface ParseResult {
  receipt: ParsedReceipt;
  source: ParserSource;
}

export interface ReceiptParser {
  readonly source: ParserSource;
  parse(file: ReceiptFile): Promise<ParsedReceipt>;
}
