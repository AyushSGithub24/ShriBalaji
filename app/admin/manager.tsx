"use client";
import { useCatalog } from "@/components/live-catalog";
import HomeControls from "./home-controls";
import Orders from "./orders";
import Products from "./products";
import Traffic from "./traffic";
import "./manage.css";
import { useEffect, useState } from "react";
import { UploadCloud, Plus, Trash2 } from "lucide-react";
import { artGroups } from "@/app/wallpaper/collections";
import {
  materials,
  cost,
  money,
  asset,
  designs,
} from "@/app/wallpaper/catalog";
import type { read } from "@/lib/inventory";
type Data = Awaited<ReturnType<typeof read>>;
export default function Admin() {
  const { designs: allArt } = useCatalog();
  const [artId, selectArt] = useState("");
  const active = allArt.find((d) => d.slug === artId);
  const [data, set] = useState<Data | null>(null),
    [busy, wait] = useState(true),
    [msg, say] = useState(""),
    [preview, show] = useState(""),
    [tab, pick] = useState(3);
  async function run(action = "", body?: BodyInit) {
    wait(true);
    say("");
    try {
      const r = await fetch("/api/owner?action=" + action, {
        method: action ? "POST" : "GET",
        cache: "no-store",
        headers: { "x-princorr": "admin" },
        body,
      });
      const d = await r.json();
      if (!r.ok) {
        if (r.status === 401) {
          window.location.replace("/admin/login");
          return;
        }
        say(d.message);
        return;
      }
      if (action === "logout") {
        window.location.replace("/admin/login");
        return;
      }
      set(d);
      if (action === "featured-prints") {
        say("Featured prints saved.");
      }
      if (action === "home") {
        document.documentElement.dataset.palette = d.palette;
        say("Storefront saved. Refresh any open shop pages.");
        window.scrollTo(0, 0);
      }
      if (action === "upload") {
        location.assign("/wallpaper/" + (artId || d.uploads.at(-1).slug));
        return;
      }
      if (action === "product")
        say("Product saved. Open the shop to see your changes.");
      if (action === "settings")
        say("Saved. Refresh any open product pages to see your changes.");
    } catch {
      say("Unable to reach your store. Try again.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  if (!data)
    return (
      <section className="commerce owner">
        <form
          className="sheet login-key"
          onSubmit={(e) => {
            e.preventDefault();
            run("login", String(new FormData(e.currentTarget).get("key")));
          }}
        >
          <span className="eyebrow">Princorr / Admin</span>
          <h1>Store access</h1>
          <label>
            Owner key
            <input
              name="key"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button className="buy" disabled={busy}>
            Sign in
          </button>
          <p role="status">{msg}</p>
        </form>
      </section>
    );
  const update = (patch: Partial<Data>) => {
    set({ ...data, ...patch });
    say("");
  };
  return (
    <section className="commerce owner">
      <div className="spread">
        <h1>Store manager</h1>
        <button onClick={() => run("logout")}>Sign out</button>
      </div>
      <nav>
        {[3, 4, 0, 1, 2, 5, 6].map((i) => {
          const n = [
            "Artwork",
            "Material rates",
            "Discounts",
            "Orders",
            "Products",
            "Storefront",
            "Analytics",
          ][i];
          return (
            <button
              key={n}
              aria-pressed={i === tab}
              onClick={() => {
                pick(i);
                say("");
              }}
            >
              {n}
            </button>
          );
        })}
      </nav>
      <p role="status">{msg}</p>
      <form
        key={artId}
        hidden={tab !== 0}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          f.set("version", String(data.version));
          run("upload", f);
        }}
      >
        <div className="split">
          <div className="sheet">
            <h2>Artwork details</h2>
            <label>
              Choose artwork
              <select
                name="editSlug"
                value={artId}
                onChange={(e) => {
                  show("");
                  selectArt(e.target.value);
                }}
              >
                <option value="">＋ New artwork</option>
                {allArt.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input
                name="name"
                defaultValue={active?.name}
                required
                maxLength={80}
                placeholder="e.g. Midnight in Kyoto"
              />
            </label>
            <label>
              Description
              <textarea
                name="description"
                maxLength={3000}
                defaultValue={active?.description}
              />
            </label>
            {artGroups
              .filter((_, i) => i !== 1)
              .map((g, i) => (
                <fieldset key={g.title}>
                  <legend>
                    {i === 0 ? "Themes · choose at least one" : g.title}
                  </legend>
                  <div className="tags">
                    {g.groups.map((a) => (
                      <label key={a.slug}>
                        <input
                          type="checkbox"
                          name="tags"
                          defaultChecked={active?.tags.includes(a.slug)}
                          value={a.slug}
                        />
                        {a.title}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
          </div>
          <div className="sheet">
            {active ? (
              <img
                className="max-h-80 mx-auto"
                src={asset(active.id)}
                alt={active.name}
              />
            ) : (
              <label className="drop">
                {preview ? (
                  <img src={preview} alt="Upload preview" />
                ) : (
                  <>
                    <UploadCloud size={38} />
                    Choose artwork<small>JPEG, PNG or WebP · up to 12 MB</small>
                  </>
                )}
                <input
                  required
                  type="file"
                  name="image"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    show(
                      e.target.files?.length
                        ? URL.createObjectURL(e.target.files[0])
                        : "",
                    )
                  }
                />
              </label>
            )}
            <p>
              Available on all four materials. Uploading adds the print to the
              homepage, menu and wall studio.
            </p>
            <button className="buy" disabled={busy}>
              {busy ? "Saving…" : active ? "Save artwork" : "Publish artwork"}
            </button>
          </div>
        </div>
        {!!data.uploads.length && (
          <div className="sheet">
            <h2>Uploaded artwork</h2>
            {data.uploads.map((d, i) => (
              <a className="line" href={"/wallpaper/" + d.slug} key={d.slug}>
                <img src={asset(designs.length + i)} alt="" />
                {allArt[designs.length + i]?.name} ↗
              </a>
            ))}
          </div>
        )}
      </form>
      {tab === 5 && <HomeControls data={data} run={run} busy={busy} />}
      {tab === 6 && <Traffic />}
      {tab === 3 && <Orders />}
      {tab === 4 && <Products version={data.version} run={run} busy={busy} />}
      {(tab === 1 || tab === 2) && (
        <form
          className="sheet settings"
          onSubmit={(e) => {
            e.preventDefault();
            run("settings", JSON.stringify(data));
          }}
        >
          {tab === 1 ? (
            <>
              <h2>Wall art · ₹ per sq ft</h2>
              <p>
                Prices use the rectangular sheet needed for each shape. Frames
                are extra. Example prices are for 12 × 16 inch portraits.
              </p>
              {materials.map((m, i) => (
                <div className="rate" key={m}>
                  <b>{m}</b>
                  <input
                    type="number"
                    required
                    aria-label={m}
                    min={1}
                    step=".01"
                    max={100000}
                    value={data.rates[i] || ""}
                    onChange={(e) =>
                      update({
                        rates: data.rates.map((n, j) =>
                          j === i ? +e.target.value : n,
                        ),
                      })
                    }
                  />
                  <span>{money(cost(i, 1, 0, data.rates).print)}</span>
                </div>
              ))}
            </>
          ) : (
            <>
              <h2>Automatic bulk discounts</h2>
              <p>
                Mix wall prints across materials. The highest eligible tier
                applies to prints only, including frames.
              </p>
              {data.tiers.map((v, i) => (
                <div className="rate" key={i}>
                  <label>
                    Min. prints
                    <input
                      required
                      type="number"
                      min={2}
                      max={999}
                      value={v.min || ""}
                      onChange={(e) =>
                        update({
                          tiers: data.tiers.map((t, j) =>
                            i === j ? { ...t, min: +e.target.value } : t,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    % off
                    <input
                      required
                      type="number"
                      min={1}
                      max={90}
                      value={v.percent || ""}
                      onChange={(e) =>
                        update({
                          tiers: data.tiers.map((t, j) =>
                            i === j ? { ...t, percent: +e.target.value } : t,
                          ),
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Remove tier"
                    onClick={() =>
                      update({ tiers: data.tiers.filter((_, j) => i !== j) })
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="inline-flex gap-2"
                onClick={() =>
                  update({ tiers: [...data.tiers, { min: 0, percent: 0 }] })
                }
              >
                <Plus size={18} />
                Add tier
              </button>
              <h2 className="mt-8">Coupon codes</h2>
              <p>
                One code per order, applied to the remaining subtotal after bulk
                savings.
              </p>
              {data.coupons.map((v, i) => (
                <div className="rate" key={i}>
                  <label>
                    Code
                    <input
                      required
                      pattern="[A-Za-z0-9_\-]{3,24}"
                      value={v.code}
                      onChange={(e) =>
                        update({
                          coupons: data.coupons.map((t, j) =>
                            i === j
                              ? { ...t, code: e.target.value.toUpperCase() }
                              : t,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    % off
                    <input
                      required
                      type="number"
                      min={1}
                      max={90}
                      value={v.percent || ""}
                      onChange={(e) =>
                        update({
                          coupons: data.coupons.map((t, j) =>
                            i === j ? { ...t, percent: +e.target.value } : t,
                          ),
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Remove coupon"
                    onClick={() =>
                      update({
                        coupons: data.coupons.filter((_, j) => i !== j),
                      })
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="inline-flex gap-2"
                onClick={() =>
                  update({
                    coupons: [...data.coupons, { code: "", percent: 0 }],
                  })
                }
              >
                <Plus size={18} />
                Add coupon
              </button>
            </>
          )}
          <button className="buy" disabled={busy}>
            Save rates & discounts
          </button>
        </form>
      )}
    </section>
  );
}
