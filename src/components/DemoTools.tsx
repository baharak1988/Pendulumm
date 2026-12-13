import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from "react";
import { SITE, type Site } from "@/src/data/site";
import { DEMOS, PRESETS } from "@/src/data/demos";
import { FONTS, type FontKey } from "@/src/data/fonts";

type Props = { site: Site; setSite: Dispatch<SetStateAction<Site>> };
const textOf = (q: Site["questions"][number]) => (typeof q === "string" ? q : q.text);

export function DemoTools({ site, setSite }: Props) {
  const [on, setOn] = useState(true);
  const [demo, setDemo] = useState("agency");
  const [open, setOpen] = useState(false);
  const [tour, setTour] = useState(false);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const r = row.current;
    const b = r?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (r && b) {
      r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
    }
  }, [demo, on]);

  const applyDemo = (id: string) => {
    const d = DEMOS.find((x) => x.id === id) ?? DEMOS[0];
    const nextSite: Site = {
      ...SITE,
      ...d.site,
      logo: d.id === "agency" ? SITE.logo : (d.site.logo ?? ""),
    };
    setDemo(d.id);
    setSite(nextSite);
    document.title = nextSite.title;
    const u = new URL(window.location.href);
    u.searchParams.set("demo", d.id);
    u.searchParams.delete("tour");
    window.history.replaceState(null, "", u.pathname + u.search);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("clean") === "1") {
      setOn(false);
      return;
    }
    const asked = params.get("demo");
    const t = params.get("tour");
    if (asked && asked !== "agency" && DEMOS.some((d) => d.id === asked)) {
      applyDemo(asked);
    }
    if (t === null) return;
    setTour(true);
    let i = Math.max(
      0,
      DEMOS.findIndex((d) => d.id === asked)
    );
    const id = window.setInterval(() => {
      i = (i + 1) % DEMOS.length;
      applyDemo(DEMOS[i].id);
    }, +t || 3400);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!on) return null;

  const set = (p: Partial<Site>) => setSite((s) => ({ ...s, ...p }));
  const setColor = (k: keyof Site["colors"], v: string) =>
    setSite((s) => ({ ...s, colors: { ...s.colors, [k]: v } }));

  return (
    <>
      <nav className="demos" aria-label="امتحان برای کسب‌وکارهای مختلف">
        <span>امتحان برای</span>
        <div ref={row}>
          {DEMOS.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={d.id === demo}
              onClick={() => applyDemo(d.id)}
              style={{ "--chip": d.site.colors?.bg ?? SITE.colors.bg } as CSSProperties}
            >
              {d.name}
            </button>
          ))}
        </div>
      </nav>

      {tour ? null : (
        <button className="edit-toggle" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 4h7M12 4h2M2 12h3M8 12h6" />
            <circle cx="10.5" cy="4" r="1.6" />
            <circle cx="6.5" cy="12" r="1.6" />
          </svg>
          شخصی‌سازی
        </button>
      )}

      {open ? (
        <aside className="edit" aria-label="شخصی‌سازی">
          <header>
            <b>شخصی‌سازی متن و ظاهر</b>
            <button type="button" aria-label="بستن" onClick={() => setOpen(false)}>
              ×
            </button>
          </header>
          <div className="edit-body">
            <fieldset>
              <legend>برند</legend>
              <label>
                نام برند
                <input value={site.brand} maxLength={24} onChange={(e) => set({ brand: e.target.value })} />
              </label>
              <label>
                کلمه دوم
                <input value={site.brandSub} maxLength={24} onChange={(e) => set({ brandSub: e.target.value })} />
              </label>
              <label>
                لوگوی روی کاشی
                <span className="logo-row">
                  <input
                    value={site.letters}
                    maxLength={3}
                    placeholder="حروف"
                    aria-label="حروف روی کاشی"
                    onChange={(e) => set({ letters: e.target.value, logo: "" })}
                  />
                  <label className="upload">
                    آپلود
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => set({ logo: String(r.result) });
                        r.readAsDataURL(f);
                      }}
                    />
                  </label>
                  <button type="button" className="mini" onClick={() => set({ logo: "", letters: "" })}>
                    نشان پیش‌فرض
                  </button>
                </span>
              </label>
            </fieldset>

            <fieldset>
              <legend>متن‌ها</legend>
              <label>
                پاسخ
                <input value={site.answer} maxLength={32} onChange={(e) => set({ answer: e.target.value })} />
              </label>
              <label>
                سوال‌ها <small>هر خط یک سوال</small>
                <textarea
                  rows={5}
                  defaultValue={site.questions.map(textOf).join("\n")}
                  key={demo}
                  onChange={(e) =>
                    set({
                      questions: e.target.value
                        .split("\n")
                        .filter((t) => t.trim())
                        .map((text) => ({ text: text.trim(), link: "#" })),
                    })
                  }
                />
              </label>
              <label>
                شعار پایین صفحه
                <input value={site.tagline} maxLength={60} onChange={(e) => set({ tagline: e.target.value })} />
              </label>
              <label>
                آدرس سایت
                <input
                  value={site.link.label}
                  maxLength={40}
                  onChange={(e) => set({ link: { ...site.link, label: e.target.value } })}
                />
              </label>
              <label>
                متن دکمه
                <input
                  value={site.cta.label}
                  maxLength={24}
                  onChange={(e) => set({ cta: { ...site.cta, label: e.target.value } })}
                />
              </label>
            </fieldset>

            <fieldset>
              <legend>ظاهر و رنگ</legend>
              <div className="swatches" aria-label="پالت‌های رنگ آماده">
                {PRESETS.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    title="استفاده از این پالت"
                    onClick={() => set({ colors: p })}
                    style={{
                      background: `linear-gradient(135deg, ${p.bg} 0 55%, ${p.ink} 55% 78%, ${p.paper} 78%)`,
                    }}
                  />
                ))}
              </div>
              {(
                [
                  ["bg", "پس‌زمینه"],
                  ["ink", "متن سوال"],
                  ["paper", "متن پاسخ"],
                  ["tile", "رنگ کاشی"],
                ] as const
              ).map(([k, name]) => (
                <label className="colour" key={k}>
                  {name}
                  <input
                    type="color"
                    value={site.colors[k]}
                    onChange={(e) => setColor(k, e.target.value)}
                  />
                </label>
              ))}
              <label className="check">
                <input type="checkbox" checked={!!site.wipe} onChange={(e) => set({ wipe: e.target.checked })} />
                تغییر پس‌زمینه با نخ
                <small>نخ آونگ رنگ پس‌زمینه را هم جابه‌جا کند</small>
              </label>
              <label className="colour">
                رنگ دوم پس‌زمینه
                <input
                  type="color"
                  value={site.colors.bg2}
                  onChange={(e) => setColor("bg2", e.target.value)}
                />
              </label>
              <label>
                فونت فارسی
                <select value={site.font} onChange={(e) => set({ font: e.target.value as FontKey })}>
                  {(Object.keys(FONTS) as FontKey[]).map((k) => (
                    <option key={k} value={k}>
                      {FONTS[k].name}
                    </option>
                  ))}
                </select>
              </label>
            </fieldset>

            <fieldset>
              <legend>حرکت</legend>
              <label>
                سرعت نوسان
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.05}
                  value={site.speed}
                  onChange={(e) => set({ speed: +e.target.value })}
                />
              </label>
              <label>
                اندازه کاشی
                <input
                  type="range"
                  min={0.7}
                  max={1.5}
                  step={0.05}
                  value={site.tileScale}
                  onChange={(e) => set({ tileScale: +e.target.value })}
                />
              </label>
            </fieldset>

            <button type="button" className="reset" onClick={() => applyDemo(demo)}>
              بازگشت به حالت پیش‌فرض
            </button>
          </div>
        </aside>
      ) : null}
    </>
  );
}
