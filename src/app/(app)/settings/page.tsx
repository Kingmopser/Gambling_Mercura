import type { Metadata } from "next";
import { photoUrl } from "@/lib/photo-url";
import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { AppShell } from "@/components/app-shell";
import { DeleteAccount } from "@/components/delete-account";
import { PhotoManager } from "@/components/photo-manager";
import { SettingsForm } from "@/components/settings-form";
import { requireOnboardedUser } from "@/lib/guards";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireOnboardedUser();
  return (
    <AppShell title="Settings">
      <div className="space-y-8 mt-2">
        <section className="space-y-3">
          <h2 className="label">Photos</h2>
          <PhotoManager initial={user.photos.map((p) => ({ id: p.id, url: photoUrl(p.path) }))} />
        </section>
        <section className="space-y-3">
          <h2 className="label">Profile</h2>
          <SettingsForm
            values={{
              name: user.name ?? "",
              age: user.age,
              city: user.city ?? "",
              bio: user.bio ?? "",
              gender: user.gender,
              lookingFor: user.lookingFor,
              whoPays: user.whoPays,
              guiltyPleasure: user.guiltyPleasure,
            }}
          />
        </section>
        <section className="space-y-3">
          <h2 className="label">Receipts</h2>
          <Link href="/receipts" className="btn w-full">
            Manage receipts
          </Link>
        </section>
        <section className="space-y-3">
          <h2 className="label">Account</h2>
          <p className="text-sm text-ink-soft">Signed in as {user.email}</p>
          <form action={logoutAction}>
            <button type="submit" className="btn w-full">
              Sign out
            </button>
          </form>
          <DeleteAccount />
        </section>
      </div>
    </AppShell>
  );
}
