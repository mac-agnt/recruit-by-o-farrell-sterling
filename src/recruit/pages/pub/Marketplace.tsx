import { useRef, useState, type FormEvent } from "react";
import { Badge, Button, Card, Chip, Empty, Section, Select } from "../../ui";
import { Icon } from "../../icons";
import { useNav } from "../../nav";
import { openDrawer, useRecruit } from "../../store";
import { employerVacancies } from "../../selectors";
import { EMPLOYERS, EMPLOYER_BY_ID, MARKET } from "../../data";
import { eurK, num } from "../../format";
import { cover, employerPhoto, type PhotoKey } from "../../media";

/* The job-board front page: search, open roles, sectors and the three ways in.
   Roles come from the shared store, so a vacancy created in the demo appears here. */

const SECTORS: { label: string; photo: PhotoKey; match: string[] }[] = [
  { label: "Hotels", photo: "hotelNight", match: ["Hotels", "Hotel group"] },
  { label: "Resorts", photo: "resort", match: ["Resorts"] },
  { label: "Restaurants", photo: "fineDining", match: ["Restaurants"] },
  { label: "Events and venues", photo: "banquet", match: ["Events", "Conference venue"] },
  { label: "Retail", photo: "counter", match: ["Retail"] },
];
const POPULAR = ["General Manager", "Revenue", "Events", "Operations"];
const PAGE = 6;

export default function Marketplace() {
  const s = useRecruit();
  const nav = useNav();
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("");
  const [sector, setSector] = useState("");
  const [all, setAll] = useState(false);
  const results = useRef<HTMLDivElement>(null);

  const open = EMPLOYERS.flatMap(e => employerVacancies(s, e.id)).filter(v => v.status === "open").sort((a, b) => a.postedDays - b.postedDays);
  const regions = Array.from(new Set(open.map(v => v.region))).sort();
  const inSector = (employerId: string, label: string) => !!SECTORS.find(x => x.label === label)?.match.includes(EMPLOYER_BY_ID[employerId]?.sector || "");
  const q = query.trim().toLowerCase();
  const found = open.filter(v => {
    const emp = EMPLOYER_BY_ID[v.employerId];
    return (!region || v.region === region) && (!sector || inSector(v.employerId, sector))
      && (!q || [v.title, v.department, v.location, emp?.name, emp?.sector].join(" ").toLowerCase().includes(q));
  });
  const shown = all ? found : found.slice(0, PAGE);
  const filtered = !!(q || region || sector);

  const show = () => results.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  const submit = (e: FormEvent) => { e.preventDefault(); show(); };
  const view = (id: string) => { nav.switchRole("candidate"); openDrawer("vacancy", id, { role: "candidate" }); };

  return (
    <>
      {/* Hero */}
      <div style={{ minHeight: 470, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "clamp(22px, 4vw, 52px)", borderRadius: "var(--card-r, 18px)",
        background: cover("palmCourt", 2000, "linear-gradient(90deg, rgba(7,10,20,.92) 0%, rgba(7,10,20,.68) 52%, rgba(7,10,20,.2) 100%)") }}>
        <h1 style={{ margin: 0, maxWidth: "15ch", fontSize: "clamp(36px, 5vw, 64px)", fontWeight: 600, letterSpacing: "-2.2px", lineHeight: 1.03, color: "#fff" }}>
          Your career is worth more than your CV.
        </h1>
        <p style={{ margin: "16px 0 0", maxWidth: "52ch", fontSize: 16, lineHeight: 1.6, color: "rgba(255,255,255,.86)" }}>
          Management careers in hospitality, with verified talent, clear salaries and a fairer fee for employers.
        </p>
        <form className="rc-hero-search" onSubmit={submit} role="search" style={{ marginTop: 26, maxWidth: 820, padding: 8, borderRadius: 18, background: "rgba(255,255,255,.16)", border: "1px solid rgba(255,255,255,.28)", backdropFilter: "blur(16px)" }}>
          <input aria-label="Job title, employer or town" placeholder="Job title, employer or town" value={query} onChange={e => setQuery(e.target.value)} />
          <Select label="Region" className="rc-hero-select" value={region} onChange={setRegion} options={[{ value: "", label: "All regions" }, ...regions]} />
          <Button type="submit" variant="primary" size="lg" icon="search" style={{ height: 46, justifyContent: "center" }}>Search jobs</Button>
        </form>
        <div className="rc-row rc-wrap" style={{ gap: 8, marginTop: 14 }}>
          <span style={{ fontSize: 12.5, color: "rgba(255,255,255,.72)" }}>Popular:</span>
          {POPULAR.map(p => <Chip key={p} onClick={() => { setQuery(p); show(); }} style={{ background: "rgba(255,255,255,.14)", border: "1px solid rgba(255,255,255,.28)", color: "#fff", cursor: "pointer" }}>{p}</Chip>)}
        </div>
      </div>

      {/* Sectors */}
      <Section title="Browse by sector">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
          {SECTORS.map(x => {
            const n = open.filter(v => inSector(v.employerId, x.label)).length;
            const on = sector === x.label;
            return (
              <button key={x.label} className="rc-click rc-focus" aria-pressed={on} onClick={() => { setSector(on ? "" : x.label); if (!on) show(); }}
                style={{ position: "relative", height: 150, padding: 0, overflow: "hidden", borderRadius: 18, cursor: "pointer", textAlign: "left", border: "2px solid " + (on ? "var(--accent)" : "transparent"), background: "none" }}>
                <span className="rc-photo" style={{ position: "absolute", inset: 0, background: cover(x.photo, 600) }} />
                <span style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(7,10,20,.05) 30%, rgba(7,10,20,.86) 100%)" }} />
                <span style={{ position: "absolute", left: 14, bottom: 12, right: 14, color: "#fff" }}>
                  <span style={{ display: "block", fontSize: 15, fontWeight: 600 }}>{x.label}</span>
                  <span style={{ display: "block", fontSize: 12, opacity: .82, marginTop: 2 }}>{n} open {n === 1 ? "role" : "roles"}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      {/* Roles */}
      <div ref={results} style={{ scrollMarginTop: 90 }}>
        <Section title={filtered ? found.length + (found.length === 1 ? " role found" : " roles found") : "Latest roles"}
          sub={"Sample listings. The illustrative marketplace carries " + num(MARKET.openVacancies) + " open roles."}
          action={filtered ? <Button size="sm" variant="ghost" icon="x" onClick={() => { setQuery(""); setRegion(""); setSector(""); }}>Clear search</Button> : undefined}>
          {found.length === 0 ? <Card><Empty icon="search" title="No roles match that search" body="Try a broader title or all regions." /></Card> : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
              {shown.map(v => {
                const emp = EMPLOYER_BY_ID[v.employerId];
                return (
                  <Card key={v.id} pad={0} onClick={() => view(v.id)} style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
                    <div style={{ position: "relative", height: 150, overflow: "hidden" }}>
                      <div className="rc-photo" style={{ position: "absolute", inset: 0, background: cover(employerPhoto(v.employerId), 800) }} />
                    </div>
                    <div style={{ padding: "16px 18px 18px", display: "flex", flexDirection: "column", flex: 1 }}>
                      <div className="rc-row" style={{ gap: 6, fontSize: 12.5, color: "var(--dim)" }}>
                        <span className="rc-ellipsis">{emp?.name}</span>
                        {emp?.verified && <Icon name="verified" size={13} style={{ color: "var(--teal, var(--ok))" }} />}
                      </div>
                      <button className="rc-focus" onClick={e => { e.stopPropagation(); view(v.id); }} style={{ background: "none", border: 0, padding: 0, marginTop: 6, textAlign: "left", cursor: "pointer", fontSize: 17, fontWeight: 600, letterSpacing: "-.4px", lineHeight: 1.3, color: "var(--ink)" }}>{v.title}</button>
                      <div style={{ fontSize: 12.5, color: "var(--dim)", marginTop: 6 }}>{v.location}, {v.type}</div>
                      <div className="rc-row rc-wrap" style={{ gap: 8, marginTop: "auto", paddingTop: 14 }}>
                        <span style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)" }}>{eurK(v.salary[0])} to {eurK(v.salary[1])}</span>
                        <span style={{ marginLeft: "auto" }}><Badge tone={v.postedDays <= 3 ? "teal" : "neutral"}>{v.postedDays <= 0 ? "New today" : v.postedDays + (v.postedDays === 1 ? " day ago" : " days ago")}</Badge></span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
          {found.length > PAGE && <div style={{ display: "flex", justifyContent: "center" }}><Button onClick={() => setAll(a => !a)}>{all ? "Show fewer" : "Show all " + found.length + " roles"}</Button></div>}
        </Section>
      </div>

      {/* Ways in */}
      <Section title="Three ways in" sub="Connected experiences over one set of sample data. A change made in one shows up in the others.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
          <Way photo="meeting" title="Explore as a candidate" body="Market value, matches and career paths, seen as a deputy general manager." onClick={() => nav.switchRole("candidate")} />
          <Way photo="chef" title="Explore as an employer" body="Search verified talent and hire as Harbourview Grand Hotel." onClick={() => nav.switchRole("employer")} />
          <Way photo="conference" title="Explore Recruit HQ" body="Run the marketplace: talent, employers, revenue and agents." onClick={() => nav.switchRole("hq")} />
        </div>
      </Section>
    </>
  );
}

function Way({ photo, title, body, onClick }: { photo: PhotoKey; title: string; body: string; onClick: () => void }) {
  return (
    <button className="rc-click rc-focus" onClick={onClick} style={{ position: "relative", minHeight: 260, padding: 0, overflow: "hidden", borderRadius: 22, border: 0, cursor: "pointer", textAlign: "left", background: "none", display: "flex", alignItems: "flex-end" }}>
      <span className="rc-photo" style={{ position: "absolute", inset: 0, background: cover(photo, 900) }} />
      <span style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(7,10,20,.1) 20%, rgba(7,10,20,.92) 100%)" }} />
      <span style={{ position: "relative", display: "block", padding: 20, color: "#fff" }}>
        <span className="rc-row" style={{ gap: 8, fontSize: 19, fontWeight: 600, letterSpacing: "-.4px" }}>{title}<Icon name="arrowRight" size={16} /></span>
        <span style={{ display: "block", fontSize: 13, lineHeight: 1.55, opacity: .85, marginTop: 6 }}>{body}</span>
      </span>
    </button>
  );
}
