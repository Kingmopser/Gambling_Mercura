import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/session";
import { PublicShell } from "@/components/public-shell";
import { Barcode } from "@/components/barcode";

export default async function LandingPage() {
  if (await currentUserId()) redirect("/discover");
  return (
    <PublicShell>
      <section className="mt-8">
        <p className="stamp mb-4">Beta</p>
        <h1 className="text-5xl font-black leading-[0.95] tracking-tight">
          Zeig mir deine Belege, ich sag dir, wer zu dir passt.
        </h1>
        <p className="mt-5 text-lg text-ink-soft">
          Lade Kassenbons hoch. Daraus entsteht deine Bon-Persona, ein spielerisches Profil, das zeigt, wie du lebst, und dich mit Menschen zusammenbringt, die ähnlich ticken.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Link href="/register" className="btn btn-signal">
            Konto anlegen
          </Link>
          <Link href="/login" className="btn">
            Ich habe schon ein Konto
          </Link>
        </div>
      </section>

      <section className="bon mt-14">
        <div className="bon-title">So funktioniert es</div>
        <hr className="bon-rule" />
        <div className="bon-row">
          <span>1 BELEGE HOCHLADEN</span>
          <span>PDF/JPG</span>
        </div>
        <div className="bon-row">
          <span>2 PERSONA ENTSTEHT</span>
          <span>AB 3</span>
        </div>
        <div className="bon-row">
          <span>3 ENTDECKEN &amp; MATCHEN</span>
          <span>%</span>
        </div>
        <div className="bon-row">
          <span>4 MATCH-BON &amp; DATE</span>
          <span>1x</span>
        </div>
        <hr className="bon-rule" />
        <div className="bon-row font-black">
          <span>SUMME</span>
          <span className="font-sans">Dein Typ</span>
        </div>
        <hr className="bon-rule" />
        <Barcode value="receipts-landing" />
      </section>

      <section className="mt-12 space-y-3 text-ink-soft">
        <h2 className="text-xl font-black text-ink">Datenschutz, kurz</h2>
        <p>Andere sehen nur deine Persona, Kategorien und Abzeichen, die du selbst wählst. Nie einzelne Posten, Beträge, Händler oder Adressen.</p>
        <p>Originaldateien werden nach dem Auslesen gelöscht. Belege aus Apotheke, Arztpraxis, Spenden, Parteien und religiösen Einrichtungen werden verworfen.</p>
        <p>
          <Link href="/datenschutz" className="font-bold underline text-ink">
            Alle Details
          </Link>
        </p>
      </section>
    </PublicShell>
  );
}
