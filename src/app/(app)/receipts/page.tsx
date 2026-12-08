import type { Metadata } from "next";
import Link from "next/link";
import { giveConsentAction } from "@/app/actions/profile";
import { AppShell } from "@/components/app-shell";
import { ReceiptUploader } from "@/components/receipt-uploader";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/guards";
import { isMercuraConfigured } from "@/lib/mercura";
import { MIN_RECEIPTS, personaFromJson } from "@/lib/persona";

export const metadata: Metadata = { title: "Receipts" };

export default async function ReceiptsPage() {
  const user = await requireOnboardedUser();
  const receipts = await prisma.receipt.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const persona = personaFromJson(user.personaJson);
  const done = receipts.filter((r) => r.status === "DONE").length;

  if (!user.consentAt) {
    return (
      <AppShell title="Receipts">
        <div className="bon mt-4">
          <div className="bon-title">Consent</div>
          <hr className="bon-rule" />
          <div className="font-sans space-y-3 text-ink-soft">
            <p>Before you upload your first receipt:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Receipts are read automatically, via the Mercura API when a key is configured, otherwise via a local demo parser.</li>
              <li>Only derived data is stored (categories, time, total, number of items). The file itself is never kept.</li>
              <li>Items from pharmacies, medical practices, donations, political parties and religious institutions are discarded.</li>
              <li>Others only see your persona, categories and badges you choose yourself.</li>
              <li>The persona is just for fun, not a psychological assessment.</li>
            </ul>
            <p>
              <Link href="/privacy" className="underline font-bold text-ink">
                All details
              </Link>
            </p>
          </div>
          <hr className="bon-rule" />
          <form action={giveConsentAction}>
            <button type="submit" className="btn btn-signal w-full font-sans">
              I agree, continue
            </button>
          </form>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Receipts">
      <div className="space-y-5 mt-2">
        <ProgressNote done={done} hasPersona={!!persona} />
        <ReceiptUploader
          initial={receipts.map((r) => ({
            id: r.id,
            status: r.status as "UPLOADED" | "PARSING" | "DONE" | "ERROR" | "DISCARDED",
            source: r.source,
            fileName: r.fileName,
            error: r.error,
            createdAt: r.createdAt.toISOString(),
            purchasedAt: r.purchasedAt?.toISOString() ?? null,
            itemCount: r.itemCount,
            total: r.total,
            merchantCategory: r.merchantCategory,
            categories: r.categoriesJson ? JSON.parse(r.categoriesJson) : {},
          }))}
        />
        <p className="text-xs text-muted">
          Parser: {isMercuraConfigured() ? "Mercura API with automatic mock fallback" : "mock adapter (no MERCURA_API_KEY set)"}.
        </p>
      </div>
    </AppShell>
  );
}

function ProgressNote({ done, hasPersona }: { done: number; hasPersona: boolean }) {
  if (hasPersona) {
    return (
      <p className="notice">
        Your persona is based on <span className="num font-bold">{done}</span> receipts and gets sharper with every new one.{" "}
        <Link href="/persona" className="underline font-bold">
          View persona
        </Link>
      </p>
    );
  }
  const left = Math.max(0, MIN_RECEIPTS - done);
  return (
    <p className="notice">
      <span className="num font-bold">{left}</span> more {left === 1 ? "receipt" : "receipts"} until your persona is printed.
    </p>
  );
}
