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
        <h1 className="text-5xl font-black leading-[0.95] tracking-tight">Show me your receipts and I&apos;ll tell you who&apos;s right for you.</h1>
        <p className="mt-5 text-lg text-ink-soft">
          Upload your receipts. They turn into your receipt persona, a playful profile of how you actually live, and match you with people who tick the same way.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Link href="/register" className="btn btn-signal">
            Create account
          </Link>
          <Link href="/login" className="btn">
            I already have an account
          </Link>
        </div>
      </section>

      <section className="bon mt-14">
        <div className="bon-title">How it works</div>
        <hr className="bon-rule" />
        <div className="bon-row">
          <span>1 UPLOAD OR SCAN RECEIPTS</span>
          <span>PDF/JPG</span>
        </div>
        <div className="bon-row">
          <span>2 PERSONA GETS PRINTED</span>
          <span>FROM 3</span>
        </div>
        <div className="bon-row">
          <span>3 DISCOVER &amp; MATCH</span>
          <span>%</span>
        </div>
        <div className="bon-row">
          <span>4 MATCH RECEIPT &amp; DATE</span>
          <span>1x</span>
        </div>
        <hr className="bon-rule" />
        <div className="bon-row font-black">
          <span>TOTAL</span>
          <span className="font-sans">Your type</span>
        </div>
        <hr className="bon-rule" />
        <Barcode value="receipts-landing" />
      </section>

      <section className="mt-12 space-y-3 text-ink-soft">
        <h2 className="text-xl font-black text-ink">Privacy, in short</h2>
        <p>Others only see your persona, your categories and the badges you choose yourself. Never single items, amounts, merchants or addresses.</p>
        <p>Original files are deleted right after reading. Receipts from pharmacies, medical practices, donations, political parties and religious institutions are discarded.</p>
        <p>
          <Link href="/privacy" className="font-bold underline text-ink">
            All details
          </Link>
        </p>
      </section>
    </PublicShell>
  );
}
