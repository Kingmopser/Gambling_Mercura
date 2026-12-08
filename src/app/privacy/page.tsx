import type { Metadata } from "next";
import { PublicShell } from "@/components/public-shell";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <PublicShell title="Privacy">
      <div className="space-y-6 text-ink-soft">
        <section>
          <h2 className="font-black text-ink text-lg mb-1">What is stored</h2>
          <p>Per receipt only derived data: date and time, number of items, total, the merchant&apos;s category and how the items spread across categories. No item names, no merchant names, no addresses, no payment details.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Original files</h2>
          <p>The uploaded file is held in memory only while it is being read and never written to permanent storage.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">What others see</h2>
          <p>Only your receipt persona (label, tagline, four trait scores), your three strongest categories and badges you actively choose. Nobody can see your receipts.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">What is discarded</h2>
          <p>Receipts and items from pharmacies, medical practices, donations, political parties and religious institutions are detected and discarded. They feed into nothing, not even statistics.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Just for fun</h2>
          <p>The persona is a playful profile built from shopping habits, not a psychological assessment.</p>
        </section>
        <section>
          <h2 className="font-black text-ink text-lg mb-1">Deleting</h2>
          <p>In settings you can delete all your data at any time, account included. Immediately and permanently.</p>
        </section>
      </div>
    </PublicShell>
  );
}
