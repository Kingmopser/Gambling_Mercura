import type { Metadata } from "next";
import Link from "next/link";
import { giveConsentAction } from "@/app/actions/profile";
import { AppShell } from "@/components/app-shell";
import { ReceiptUploader } from "@/components/receipt-uploader";
import { prisma } from "@/lib/db";
import { requireOnboardedUser } from "@/lib/guards";
import { isMercuraConfigured } from "@/lib/mercura";
import { MIN_RECEIPTS, personaFromJson } from "@/lib/persona";

export const metadata: Metadata = { title: "Belege" };

export default async function ReceiptsPage() {
  const user = await requireOnboardedUser();
  const receipts = await prisma.receipt.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const persona = personaFromJson(user.personaJson);
  const done = receipts.filter((r) => r.status === "DONE").length;

  if (!user.consentAt) {
    return (
      <AppShell title="Belege">
        <div className="bon mt-4">
          <div className="bon-title">Einwilligung</div>
          <hr className="bon-rule" />
          <div className="font-sans space-y-3 text-ink-soft">
            <p>Bevor du den ersten Beleg hochlädst:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Belege werden maschinell ausgelesen, bei konfiguriertem Key über die Mercura-API, sonst über einen lokalen Demo-Parser.</li>
              <li>Gespeichert werden nur abgeleitete Daten (Kategorien, Zeitpunkt, Summe, Anzahl Posten). Die Datei wird danach gelöscht.</li>
              <li>Posten aus Apotheke, Arztpraxis, Spenden, Parteien und religiösen Einrichtungen werden verworfen.</li>
              <li>Andere sehen nur deine Persona, Kategorien und selbst gewählte Abzeichen.</li>
              <li>Die Persona ist eine Spielerei, keine psychologische Einschätzung.</li>
            </ul>
            <p>
              <Link href="/datenschutz" className="underline font-bold text-ink">
                Alle Details
              </Link>
            </p>
          </div>
          <hr className="bon-rule" />
          <form action={giveConsentAction}>
            <button type="submit" className="btn btn-signal w-full font-sans">
              Einverstanden, weiter
            </button>
          </form>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Belege">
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
          Parser: {isMercuraConfigured() ? "Mercura-API, mit automatischem Mock-Fallback" : "Mock-Adapter (kein MERCURA_API_KEY gesetzt)"}.
        </p>
      </div>
    </AppShell>
  );
}

function ProgressNote({ done, hasPersona }: { done: number; hasPersona: boolean }) {
  if (hasPersona) {
    return (
      <p className="notice">
        Deine Persona basiert auf <span className="num font-bold">{done}</span> Belegen und wird mit jedem weiteren genauer.{" "}
        <Link href="/persona" className="underline font-bold">
          Persona ansehen
        </Link>
      </p>
    );
  }
  const left = Math.max(0, MIN_RECEIPTS - done);
  return (
    <p className="notice">
      Noch <span className="num font-bold">{left}</span> {left === 1 ? "Beleg" : "Belege"} bis zur Persona.
    </p>
  );
}
