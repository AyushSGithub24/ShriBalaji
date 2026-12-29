import type { Tier } from "@/lib/items";
export function BulkNote({
  tiers,
  packs = false,
}: {
  tiers: Tier[];
  packs?: boolean;
}) {
  if (!tiers.length) return null;
  return (
    <div className="bulk-note">
      <strong>Automatic discounts in your bag</strong>
      <div>
        {tiers.map((t) => (
          <span key={t.min}>
            {t.min}+ {packs ? "packs" : "units"} · {t.percent}% off
          </span>
        ))}
      </div>
    </div>
  );
}
