import { CATEGORY_LABELS, type Category } from "@/lib/categories";
import { whoPaysLabel } from "@/lib/bon";
import type { PublicProfile } from "@/lib/profiles";
import { TraitBars } from "./trait-bars";

export function ProfileCardBody({ profile, score }: { profile: PublicProfile; score?: number }) {
  const photo = profile.photos[0];
  return (
    <div className="h-full overflow-y-auto">
      <div className="relative">
        <div className="photo-frame border-0 border-b-2 !aspect-[4/3]">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={`Foto von ${profile.name}`} draggable={false} />
          ) : (
            <div className="h-full flex items-center justify-center text-muted font-black text-5xl">{profile.name.slice(0, 1)}</div>
          )}
        </div>
        {score !== undefined && (
          <span className="absolute bottom-3 right-3 bon !py-1 !px-3 text-sm font-black">
            <span className="num">{score} %</span> ÄHNLICH
          </span>
        )}
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-2xl font-black truncate">
            {profile.name}, <span className="num">{profile.age}</span>
          </h2>
          <span className="text-sm text-ink-soft truncate">{profile.city}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="chip chip-signal">{profile.persona.label}</span>
          {profile.guiltyPleasure && <span className="chip">Guilty Pleasure: {CATEGORY_LABELS[profile.guiltyPleasure as Category]}</span>}
        </div>
        <p className="text-sm text-ink-soft">{profile.persona.tagline}</p>
        {profile.bio && <p className="text-base">{profile.bio}</p>}
        <TraitBars traits={profile.persona.traits} compact />
        <div className="flex flex-wrap gap-1">
          {profile.persona.topCategories.map((c) => (
            <span key={c} className="chip !text-xs">
              {CATEGORY_LABELS[c]}
            </span>
          ))}
        </div>
        {profile.whoPays && (
          <p className="text-sm">
            <span className="label">Wer zahlt?</span> <span className="font-bold">{whoPaysLabel(profile.whoPays)}</span>
          </p>
        )}
      </div>
    </div>
  );
}
