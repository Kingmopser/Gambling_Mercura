import type { Metadata } from "next";
import { PublicShell } from "@/components/public-shell";

export const metadata: Metadata = { title: "Datenschutz" };

export default function PrivacyPage() {
  return (
    <PublicShell title="Datenschutz">
      <div className="space-y-6 text-ink-soft">
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Was gespeichert wird</h2>
          <p>Pro Beleg nur abgeleitete Daten: Datum und Uhrzeit, Anzahl der Posten, Gesamtsumme, Kategorie des Geschäfts und die Verteilung der Posten auf Kategorien. Keine Artikelnamen, keine Händlernamen, keine Adressen, keine Kontodaten.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Originaldateien</h2>
          <p>Die hochgeladene Datei wird nur zum Auslesen zwischengespeichert und direkt danach gelöscht.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Was andere sehen</h2>
          <p>Nur deine Bon-Persona (Label, Kurztext, vier Trait-Werte), deine drei stärksten Kategorien und Abzeichen, die du aktiv auswählst. Deine Belege sind für niemanden einsehbar.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Was verworfen wird</h2>
          <p>Belege und Posten aus Apotheken, Arztpraxen, Spenden, Parteien und religiösen Einrichtungen werden erkannt und verworfen. Sie fließen nirgends ein, auch nicht in Statistiken.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Spielerei</h2>
          <p>Die Persona ist ein spielerisches Profil aus Kaufgewohnheiten, keine psychologische Einschätzung.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Löschen</h2>
          <p>In den Einstellungen löschst du jederzeit alle Daten, Konto inklusive. Sofort und endgültig.</p>
        </section>
      </div>
    </PublicShell>
  );
}
