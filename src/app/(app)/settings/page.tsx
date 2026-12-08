import type { Metadata } from "next";
import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { AppShell } from "@/components/app-shell";
import { DeleteAccount } from "@/components/delete-account";
import { PhotoManager } from "@/components/photo-manager";
import { SettingsForm } from "@/components/settings-form";
import { requireOnboardedUser } from "@/lib/guards";

export const metadata: Metadata = { title: "Einstellungen" };

export default async function SettingsPage() {
  const user = await requireOnboardedUser();
  return (
    <AppShell title="Einstellungen">
      <div className="space-y-8 mt-2">
        <section className="space-y-3">
          <h2 className="label">Fotos</h2>
          <PhotoManager initial={user.photos.map((p) => ({ id: p.id, url: `/api/files/photos/${p.path}` }))} />
        </section>
        <section className="space-y-3">
          <h2 className="label">Profil</h2>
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
          <h2 className="label">Belege</h2>
          <Link href="/receipts" className="btn w-full">
            Belege verwalten
          </Link>
        </section>
        <section className="space-y-3">
          <h2 className="label">Konto</h2>
          <p className="text-sm text-ink-soft">Angemeldet als {user.email}</p>
          <form action={logoutAction}>
            <button type="submit" className="btn w-full">
              Abmelden
            </button>
          </form>
          <DeleteAccount />
        </section>
      </div>
    </AppShell>
  );
}
