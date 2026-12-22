import { useEffect, useRef, useState } from "react";
import { content, products, destinations, origin, type Lang } from "./content";
import { WORLD_DOTS } from "./worldDots";

const img = (name: string) => `img/${name}.jpg`;

/* ------------------------------------------------------------------ hooks */

function useStoredState<T extends string>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      return (localStorage.getItem(key) as T) || initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setP(max > 0 ? h.scrollTop / max : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return p;
}

/* ------------------------------------------------------------- primitives */

function Counter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const run = () => {
      if (started.current) return;
      started.current = true;
      const dur = 1400;
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - k, 3);
        setN(Math.round(value * eased));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      (e) => e[0].isIntersecting && run(),
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [value]);

  return (
    <span ref={ref} className="stat-value">
      {n.toLocaleString("en-US")}
      <span className="stat-suffix">{suffix}</span>
    </span>
  );
}

function SectionHead({
  num,
  kicker,
  title,
  intro,
}: {
  num: string;
  kicker: string;
  title: string;
  intro: string;
}) {
  return (
    <header className="sec-head reveal">
      <div className="sec-num">
        <span>{num}</span>
        <span className="sec-kicker">{kicker}</span>
      </div>
      <div className="sec-body">
        <h2 className="sec-title">{title}</h2>
        <p className="sec-intro">{intro}</p>
      </div>
    </header>
  );
}

/* -------------------------------------------------------------------- map */

function ExportMap({ lang }: { lang: Lang }) {
  const t = content[lang].markets;
  const [active, setActive] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.width * 0.5 * dpr;
      canvas.style.height = `${rect.width * 0.5}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.width * 0.5);
      const sx = rect.width / 1000;
      const sy = (rect.width * 0.5) / 500;
      const styles = getComputedStyle(document.documentElement);
      ctx.fillStyle = styles.getPropertyValue("--map-dot").trim() || "#8d9483";
      const r = Math.max(0.75, 1.5 * sx);
      for (let i = 0; i < WORLD_DOTS.length; i++) {
        const [x, y] = WORLD_DOTS[i];
        ctx.beginPath();
        ctx.arc(x * sx, y * sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [lang]);

  const project = (lat: number, lon: number) => ({
    x: ((lon + 180) / 360) * 100,
    y: ((90 - lat) / 180) * 100,
  });

  const o = project(origin.lat, origin.lon);

  return (
    <div className="map-card reveal" ref={wrapRef}>
      <div className="map-top">
        <h3>{t.mapTitle}</h3>
        <p>{t.mapNote}</p>
      </div>
      <div className="map-stage">
        <canvas ref={canvasRef} className="map-canvas" />
        <svg className="map-arcs" viewBox="0 0 100 50" preserveAspectRatio="none">
          {destinations.map((d, i) => {
            const p = project(d.lat, d.lon);
            const x1 = o.x / 2;
            const y1 = o.y / 2;
            const x2 = p.x / 2;
            const y2 = p.y / 2;
            const mx = (x1 + x2) / 2;
            const dist = Math.abs(x2 - x1);
            const my = Math.min(y1, y2) - dist * 0.35 - 1.5;
            return (
              <path
                key={d.id}
                pathLength={1}
                d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                className={"arc" + (active === d.id ? " hot" : "")}
                style={{ animationDelay: `${0.35 + i * 0.11}s` }}
              />
            );
          })}
        </svg>
        <div
          className="map-origin"
          style={{ left: `${o.x}%`, top: `${o.y}%` }}
          title={origin[lang]}
        >
          <span className="pulse" />
          <span className="pin" />
          <span className="map-label">{origin[lang]}</span>
        </div>
        {destinations.map((d) => {
          const p = project(d.lat, d.lon);
          return (
            <button
              key={d.id}
              type="button"
              className={"map-dot" + (active === d.id ? " hot" : "")}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              onMouseEnter={() => setActive(d.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(d.id)}
              onBlur={() => setActive(null)}
              aria-label={d[lang]}
            >
              <span className="map-label">{d[lang]}</span>
            </button>
          );
        })}
      </div>
      <div className="map-legend">
        <span className="lg origin">{t.origin}</span>
        <span className="lg">{lang === "en" ? "Destination port" : "ميناء وصول"}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- page */

export default function App() {
  const [lang, setLang] = useStoredState<Lang>("hasad-lang", "en");
  const [theme, setTheme] = useStoredState<"light" | "dark">("hasad-theme", "light");
  const [filter, setFilter] = useState("all");
  const [menu, setMenu] = useState(false);
  const [stuck, setStuck] = useState(false);
  const progress = useScrollProgress();
  const t = content[lang];

  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useReveal([lang, filter]);

  const filtered = filter === "all" ? products : products.filter((p) => p.cat === filter);

  const [form, setForm] = useState({
    company: "",
    name: "",
    email: "",
    country: "",
    volume: "",
    incoterm: "FOB",
    notes: "",
  });
  const [picked, setPicked] = useState<string[]>(["orange"]);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const togglePick = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company || !form.name || !form.email || !form.country || !form.volume || picked.length === 0) {
      setError(true);
      return;
    }
    setError(false);
    const ref = `HASAD-RFQ-2026-${String(Math.floor(1000 + Math.random() * 8999))}`;
    setSent(ref);
  };

  const year = new Date().getFullYear();

  return (
    <div className="app">
      <div className="grain" aria-hidden="true" />
      <div className="progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />

      <header className={"nav" + (stuck ? " stuck" : "")}>
        <div className="wrap nav-inner">
          <a className="brand" href="#top" aria-label={t.brand}>
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="30" height="30">
                <path d="M16 27V13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M16 15c0-5 3.6-8 8-8.6-.6 5.4-3.6 8.6-8 8.6Z" fill="var(--clay)" />
                <path d="M16 20c0-4.2-3-7.2-7.2-7.8.6 4.8 3 7.8 7.2 7.8Z" fill="var(--wheat)" />
              </svg>
            </span>
            <span className="brand-text">
              <strong>{t.brand}</strong>
              <em>{t.brandSub}</em>
            </span>
          </a>

          <nav className={"nav-links" + (menu ? " open" : "")}>
            {t.nav.map((n) => (
              <a key={n.id} href={`#${n.id}`} onClick={() => setMenu(false)}>
                {n.label}
              </a>
            ))}
          </nav>

          <div className="nav-tools">
            <button
              className="icon-btn"
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              aria-label="Switch language"
              title={lang === "en" ? "العربية" : "English"}
            >
              <span className="lang-label">{lang === "en" ? "ع" : "EN"}</span>
            </button>
            <button
              className="icon-btn"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label="Toggle dark mode"
            >
              {theme === "light" ? (
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11Z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="12" r="4.2" />
                  <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" />
                </svg>
              )}
            </button>
            <a className="btn btn-solid btn-sm nav-cta" href="#contact">
              {t.cta}
            </a>
            <button className="burger" onClick={() => setMenu(!menu)} aria-label="Menu">
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* ---------------------------------------------------------- hero */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow">
                <span className="eyebrow-dot" />
                {t.hero.eyebrow}
              </p>
              <h1 className="hero-title">
                <span className="line">
                  <span style={{ animationDelay: "0.08s" }}>{t.hero.title1}</span>
                </span>
                <span className="line">
                  <span style={{ animationDelay: "0.2s" }}>{t.hero.title2}</span>
                </span>
                <span className="line">
                  <em style={{ animationDelay: "0.32s" }}>{t.hero.title3}</em>
                </span>
              </h1>
              <p className="hero-lead">{t.hero.lead}</p>
              <div className="hero-actions">
                <a className="btn btn-solid" href="#contact">
                  {t.hero.primary}
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M5 12h13M12 5l7 7-7 7" />
                  </svg>
                </a>
                <a className="btn btn-ghost" href="#products">
                  {t.hero.secondary}
                </a>
              </div>
            </div>

            <figure className="hero-figure">
              <div className="hero-img-wrap">
                <img src={img("hero-orchard")} alt={t.hero.note} />
              </div>
              <figcaption>
                <span className="cap-line" />
                {t.hero.note}
              </figcaption>
              <div className="hero-stamp" aria-hidden="true">
                <span>EST.</span>
                <strong>2011</strong>
                <span>DAMIETTA</span>
              </div>
            </figure>
          </div>

          <div className="wrap">
            <div className="hero-stats">
              {t.hero.stats.map((s, i) => (
                <div className="stat" key={i} style={{ animationDelay: `${0.5 + i * 0.09}s` }}>
                  <Counter value={s.value} suffix={s.suffix} />
                  <span className="stat-label">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------- ticker */}
        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[...t.ticker, ...t.ticker].map((w, i) => (
              <span key={i}>
                {w}
                <i>✳</i>
              </span>
            ))}
          </div>
        </div>

        {/* ----------------------------------------------------- products */}
        <section className="section" id="products">
          <div className="wrap">
            <SectionHead
              num={t.products.num}
              kicker={t.products.kicker}
              title={t.products.title}
              intro={t.products.intro}
            />

            <div className="chips reveal">
              {(["all", "citrus", "fruit", "vegetables", "dates"] as const).map((c) => (
                <button
                  key={c}
                  className={"chip" + (filter === c ? " on" : "")}
                  onClick={() => setFilter(c)}
                >
                  {t.products.filters[c]}
                  <span className="chip-count">
                    {c === "all" ? products.length : products.filter((p) => p.cat === c).length}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid-products">
              {filtered.map((p, i) => (
                <article className="pcard reveal" key={p.id} style={{ transitionDelay: `${(i % 4) * 0.06}s` }}>
                  <div className="pcard-media">
                    <img src={img(p.img)} alt={p[lang].name} loading="lazy" />
                    <span className="pcard-tag">{p[lang].season}</span>
                  </div>
                  <div className="pcard-body">
                    <div className="pcard-head">
                      <h3>{p[lang].name}</h3>
                      <span className="pcard-arrow" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <path d="M7 17 17 7M9 7h8v8" />
                        </svg>
                      </span>
                    </div>
                    <dl className="pcard-specs">
                      <div>
                        <dt>{t.products.spec}</dt>
                        <dd>{p[lang].spec}</dd>
                      </div>
                      <div>
                        <dt>{t.products.packing}</dt>
                        <dd>{p[lang].packing}</dd>
                      </div>
                    </dl>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------- chain */}
        <section className="section section-alt" id="chain">
          <div className="wrap">
            <SectionHead num={t.chain.num} kicker={t.chain.kicker} title={t.chain.title} intro={t.chain.intro} />

            <ol className="chain">
              <div className="chain-rule" aria-hidden="true">
                <span className="chain-fill" />
              </div>
              {t.chain.steps.map((s, i) => (
                <li className="step reveal" key={i} style={{ transitionDelay: `${i * 0.07}s` }}>
                  <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                  <span className="step-meta">{s.meta}</span>
                </li>
              ))}
            </ol>

            <div className="chain-media reveal">
              <img src={img("packhouse")} alt={t.facility.caption} loading="lazy" />
              <div className="chain-media-copy">
                <span className="kicker">{t.facility.kicker}</span>
                <h3>{t.facility.title}</h3>
                <p>{t.facility.body}</p>
                <div className="facts">
                  {t.facility.facts.map((f) => (
                    <div key={f.v}>
                      <strong>{f.k}</strong>
                      <span>{f.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="qc-band reveal">
              <figure className="qc-media">
                <img src={img("quality-lab")} alt={t.qc.caption} loading="lazy" />
                <figcaption>{t.qc.caption}</figcaption>
              </figure>
              <div className="qc-copy">
                <span className="kicker">{t.qc.kicker}</span>
                <h3>{t.qc.title}</h3>
                <p>{t.qc.body}</p>
                <ul className="qc-points">
                  {t.qc.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------- certs */}
        <section className="section" id="certifications">
          <div className="wrap">
            <SectionHead
              num={t.certifications.num}
              kicker={t.certifications.kicker}
              title={t.certifications.title}
              intro={t.certifications.intro}
            />

            <div className="certs">
              {t.certifications.items.map((c, i) => (
                <article className="cert reveal" key={c.name} style={{ transitionDelay: `${i * 0.05}s` }}>
                  <div className="cert-seal" aria-hidden="true">
                    <svg viewBox="0 0 64 64" width="46" height="46" fill="none" stroke="currentColor">
                      <circle cx="32" cy="32" r="25" strokeWidth="1.2" strokeDasharray="2 3" />
                      <circle cx="32" cy="32" r="19" strokeWidth="1" />
                      <path d="m24 32 6 6 11-13" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="cert-body">
                    <h3>{c.name}</h3>
                    <span className="cert-code">{c.code}</span>
                    <p>{c.body}</p>
                  </div>
                </article>
              ))}
            </div>
            <p className="note reveal">{t.certifications.note}</p>
          </div>
        </section>

        {/* ---------------------------------------------------- markets */}
        <section className="section section-dark" id="markets">
          <div className="wrap">
            <SectionHead num={t.markets.num} kicker={t.markets.kicker} title={t.markets.title} intro={t.markets.intro} />

            <div className="markets">
              <div className="market-list">
                {t.markets.regions.map((r, i) => (
                  <div className="market-row reveal" key={r.name} style={{ transitionDelay: `${i * 0.05}s` }}>
                    <div className="market-name">
                      <h3>{r.name}</h3>
                      <span className="market-ports">{r.ports}</span>
                    </div>
                    <div className="market-bar">
                      <span
                        style={
                          { "--w": `${r.share * 2.6}%`, transitionDelay: `${0.2 + i * 0.06}s` } as React.CSSProperties
                        }
                      />
                      <em>{r.share}%</em>
                    </div>
                    <span className="market-lines">{r.lines}</span>
                  </div>
                ))}
              </div>

              <ExportMap lang={lang} />
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------- band */}
        <div className="imgband">
          <img src={img("port-reefers")} alt={t.qc.band} loading="lazy" />
          <div className="imgband-cap">
            <span className="cap-line" />
            {t.qc.band}
          </div>
        </div>

        {/* ----------------------------------------------------- quote */}
        <section className="section" id="contact">
          <div className="wrap quote-grid">
            <div className="quote-copy">
              <div className="sec-num reveal">
                <span>{t.quote.num}</span>
                <span className="sec-kicker">{t.quote.kicker}</span>
              </div>
              <h2 className="sec-title reveal">{t.quote.title}</h2>
              <p className="sec-intro reveal">{t.quote.intro}</p>

              <div className="quote-aside reveal">
                <div className="qa-item">
                  <span className="qa-k">{t.footer.colContact}</span>
                  <span className="qa-v">export@hasad-eg.example</span>
                </div>
                <div className="qa-item">
                  <span className="qa-k">{t.footer.address.split(":")[0]}</span>
                  <span className="qa-v">{t.footer.address.split(":").slice(1).join(":").trim()}</span>
                </div>
                <div className="qa-item">
                  <span className="qa-k">{lang === "en" ? "Desk hours" : "ساعات المكتب"}</span>
                  <span className="qa-v">{t.footer.hours}</span>
                </div>
              </div>
            </div>

            <div className="quote-form-wrap reveal">
              {sent ? (
                <div className="success">
                  <div className="success-mark" aria-hidden="true">
                    <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <circle cx="32" cy="32" r="28" />
                      <path d="m21 33 8 8 15-18" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <h3>{t.quote.successTitle}</h3>
                  <p>{t.quote.successBody.replace("{ref}", sent)}</p>
                  <button className="btn btn-ghost" onClick={() => setSent(null)}>
                    {t.quote.another}
                  </button>
                </div>
              ) : (
                <form className="form" onSubmit={submit} noValidate>
                  <div className="field-row">
                    <label className="field">
                      <span>{t.quote.company}</span>
                      <input
                        value={form.company}
                        onChange={(e) => setForm({ ...form, company: e.target.value })}
                        placeholder={lang === "en" ? "Nordfresh Import BV" : "شركة الاستيراد"}
                      />
                    </label>
                    <label className="field">
                      <span>{t.quote.name}</span>
                      <input
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder={lang === "en" ? "Full name" : "الاسم بالكامل"}
                      />
                    </label>
                  </div>

                  <div className="field-row">
                    <label className="field">
                      <span>{t.quote.email}</span>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="name@company.com"
                      />
                    </label>
                    <label className="field">
                      <span>{t.quote.country}</span>
                      <input
                        value={form.country}
                        onChange={(e) => setForm({ ...form, country: e.target.value })}
                        placeholder={lang === "en" ? "Netherlands" : "هولندا"}
                      />
                    </label>
                  </div>

                  <div className="field">
                    <span>{t.quote.product}</span>
                    <div className="pick-row">
                      {products.map((p) => (
                        <button
                          type="button"
                          key={p.id}
                          className={"pick" + (picked.includes(p.id) ? " on" : "")}
                          onClick={() => togglePick(p.id)}
                        >
                          {p[lang].name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-row">
                    <label className="field">
                      <span>{t.quote.volume}</span>
                      <input
                        value={form.volume}
                        onChange={(e) => setForm({ ...form, volume: e.target.value })}
                        placeholder="40"
                        inputMode="numeric"
                      />
                    </label>
                    <label className="field">
                      <span>{t.quote.incoterm}</span>
                      <select
                        value={form.incoterm}
                        onChange={(e) => setForm({ ...form, incoterm: e.target.value })}
                      >
                        {["FOB", "CFR", "CIF", "DAP", "EXW"].map((x) => (
                          <option key={x} value={x}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="field">
                    <span>{t.quote.notes}</span>
                    <textarea
                      rows={3}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder={lang === "en" ? "Calibre, labelling, loading week…" : "المقاس، الملصقات، أسبوع التحميل…"}
                    />
                  </label>

                  {error && <p className="form-error">{t.quote.required}</p>}

                  <div className="form-foot">
                    <button className="btn btn-solid" type="submit">
                      {t.quote.submit}
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M5 12h13M12 5l7 7-7 7" />
                      </svg>
                    </button>
                    <p className="form-demo">{t.quote.demo}</p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap footer-grid">
          <div className="footer-brand">
            <span className="brand-text">
              <strong>{t.brand}</strong>
              <em>{t.brandSub}</em>
            </span>
            <p>{t.footer.blurb}</p>
          </div>
          <div className="footer-col">
            <h4>{t.footer.colLines}</h4>
            {products.slice(0, 5).map((p) => (
              <a key={p.id} href="#products">
                {p[lang].name}
              </a>
            ))}
          </div>
          <div className="footer-col">
            <h4>{t.footer.colCompany}</h4>
            {t.nav.map((n) => (
              <a key={n.id} href={`#${n.id}`}>
                {n.label}
              </a>
            ))}
          </div>
          <div className="footer-col">
            <h4>{t.footer.colContact}</h4>
            <span>{t.footer.address}</span>
            <span>{t.footer.hours}</span>
            <span>export@hasad-eg.example</span>
          </div>
        </div>
        <div className="wrap footer-bottom">
          <span>
            © {year} {t.footer.rights.replace("© 2026 ", "")}
          </span>
          <a href="#top" className="to-top">
            {t.footer.top} ↑
          </a>
        </div>
        <div className="wrap disclaimer">{t.footer.disclaimer}</div>
      </footer>
    </div>
  );
}
