import type { Metadata } from "next";
import { photoUrl } from "@/lib/photo-url";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { OnboardingForm } from "@/components/onboarding-form";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Onboarding" };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (user.onboardingDone) redirect("/receipts");
  return (
    <AppShell tabs={false}>
      <div className="pt-6">
        <p className="stamp mb-6">Welcome</p>
        <OnboardingForm
          initial={{ name: user.name ?? "", age: user.age, city: user.city ?? "", bio: user.bio ?? "" }}
          photos={user.photos.map((p) => ({ id: p.id, url: photoUrl(p.path) }))}
        />
      </div>
    </AppShell>
  );
}
