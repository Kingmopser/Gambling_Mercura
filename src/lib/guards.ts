import { redirect } from "next/navigation";
import { requireUser } from "./session";

/** Pages behind onboarding call this; unfinished profiles land in onboarding. */
export async function requireOnboardedUser() {
  const user = await requireUser();
  if (!user.onboardingDone) redirect("/onboarding");
  return user;
}
