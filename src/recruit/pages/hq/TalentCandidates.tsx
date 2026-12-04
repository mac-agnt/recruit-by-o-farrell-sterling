import { useMemo, useState, type ReactNode } from "react";
import Shortlisting from "../../Shortlisting";
import { Avatar, Button, Card, Empty, Page, Segmented, Select, Table, TextInput, type Col } from "../../ui";
import { Icon } from "../../icons";
import { useNav } from "../../nav";
import { openDrawer, useRecruit } from "../../store";
import { candidate } from "../../selectors";
import { CANDIDATES, MARKET, STAGES, STAGE_ORDER } from "../../data";
import type { Candidate } from "../../data/types";
import { num } from "../../format";

/* Recruit HQ, Talent database: every sample professional record, with the
   candidate's own edits applied, so HQ sees the same people the candidate and
   employer portals show. HQ is the operator and sees real names; the
   visibility column says what employers see. */

type Tone = "accent" | "ok" | "warn" | "bad" | "neutral" | "teal";
type SortKey = "index" | "name" | "complete" | "years";

const BANDS: { id: string; label: string; test: (n: number) => boolean }[] = [
  { id: "all", label: "Any Recruit Index", test: () => true },
  { id: "900", label: "900 and above", test: n => n >= 900 },
  { id: "850", label: "850 to 899", test: n => n >= 850 && n < 900 },
  { id: "800", label: "800 to 849", test: n => n >= 800 && n < 850 },
  { id: "750", label: "750 to 799", test: n => n >= 750 && n < 800 },
  { id: "low", label: "Below 750", test: n => n < 750 },
];

const VIS: Record<Candidate["visibility"], { label: string; tone: Tone; icon: string }> = {
  discoverable: { label: "Discoverable", tone: "teal", icon: "eye" },
  anonymous: { label: "Anonymous", tone: "accent", icon: "eyeOff" },
  hidden: { label: "Hidden", tone: "neutral", icon: "lock" },
};
const STAGE_LABEL = Object.fromEntries(STAGES.map(st => [st.id, st.label])) as Record<string, string>;
const uniq = (list: string[]) => Array.from(new Set(list)).sort();

export default function TalentCandidates() {
  const s = useRecruit();
  const nav = useNav();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [vis, setVis] = useState("all");
  const [avail, setAvail] = useState("all");
  const [region, setRegion] = useState("all");
  const [band, setBand] = useState("all");
  const [sector, setSector] = useState("all");
  const [sort, setSort] = useState<SortKey>("index");
  const [view, setView] = useState<"all" | "segment">("all");
  const [layout, setLayout] = useState<"table" | "cards">("table");
  const [showFilters, setShowFilters] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  const all = useMemo(() => CANDIDATES.map(c => candidate(s, c.id)), [s]);
  const regions = useMemo(() => uniq(all.map(c => c.region)), [all]);
  const sectors = useMemo(() => uniq(all.map(c => c.sector)), [all]);

  const pipelineOf = (id: string) => s.pipeline.filter(p => p.candidateId === id);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const bandTest = (BANDS.find(b => b.id === band) || BANDS[0]).test;
    const list = all.filter(c => {
      if (status !== "all" && c.status !== status) return false;
      if (vis !== "all" && c.visibility !== vis) return false;
      if (avail !== "all" && c.availability !== avail) return false;
      if (region !== "all" && c.region !== region) return false;
      if (sector !== "all" && c.sector !== sector) return false;
      if (!bandTest(c.recruitIndex)) return false;
      if (needle) {
        const hay = [c.name, c.title, c.location, c.currentOrg, c.sector, ...c.skills.map(k => k.name)].join(" ").toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const by: Record<SortKey, (a: Candidate, b: Candidate) => number> = {
      index: (a, b) => b.recruitIndex - a.recruitIndex,
      name: (a, b) => a.name.localeCompare(b.name),
      complete: (a, b) => b.completeness - a.completeness,
      years: (a, b) => b.years - a.years,
    };
    return list.slice().sort(by[sort]);
  }, [all, q, status, vis, avail, region, sector, band, sort]);

  const filtered = q || [status, vis, avail, region, sector, band].some(v => v !== "all");
  const reset = () => { setQ(""); setStatus("all"); setVis("all"); setAvail("all"); setRegion("all"); setSector("all"); setBand("all"); };
  const avgIndex = rows.length ? Math.round(rows.reduce((t, c) => t + c.recruitIndex, 0) / rows.length) : 0;
  const active = rows.filter(c => c.availability === "Actively looking").length;
  const inPipeline = rows.filter(c => pipelineOf(c.id).length > 0);

  const dot = (color: string, square?: boolean) => <span style={{ width: 8, height: 8, flex: "none", borderRadius: square ? 2 : 99, background: color }} />;
  const health = (n: number) => n >= 850 ? { color: "var(--ok)", label: "Strong" } : n >= 780 ? { color: "var(--warn)", label: "Building" } : { color: "var(--bad)", label: "Early" };
  const one = (text: ReactNode, color?: string) => <span className="rc-ellipsis" style={{ display: "block", color }}>{text}</span>;

  const cols: Col<Candidate>[] = [
    { key: "name", label: "Professional", width: "minmax(190px, 1.4fr)", render: c => (
      <div className="rc-row" style={{ gap: 10 }}><Avatar initials={c.initials} tint={c.tint} size={24} /><span className="rc-ellipsis" style={{ color: "var(--ink)" }}>{c.name}</span></div>
    ) },
    { key: "title", label: "Title", width: "minmax(170px, 1.5fr)", render: c => one(c.title) },
    { key: "loc", label: "Location", width: "minmax(140px, 1fr)", render: c => (
      <div className="rc-row" style={{ gap: 8 }}>
        <span style={{ flex: "none", padding: "1px 5px", borderRadius: 4, background: "var(--surface-2)", border: "1px solid var(--border)", fontSize: 9.5, fontWeight: 600, color: "var(--dim)" }}>{c.region.slice(0, 3).toUpperCase()}</span>
        <span className="rc-ellipsis">{c.location}</span>
      </div>
    ) },
    { key: "vis", label: "Visibility", width: "130px", render: c => (
      <div className="rc-row" style={{ gap: 8 }}>{dot(c.visibility === "discoverable" ? "var(--accent)" : c.visibility === "anonymous" ? "var(--teal)" : "var(--neutral)", true)}{VIS[c.visibility].label}</div>
    ) },
    { key: "years", label: "Years", width: "68px", render: c => <span style={{ fontVariantNumeric: "tabular-nums" }}>{c.years}</span> },
    { key: "idx", label: "Recruit Index", width: "142px", render: c => (
      <div className="rc-row" style={{ gap: 8 }}>{dot(health(c.recruitIndex).color)}<b style={{ fontWeight: 600, color: "var(--ink)", fontVariantNumeric: "tabular-nums" }}>{c.recruitIndex}</b><span style={{ color: "var(--faint)" }}>{health(c.recruitIndex).label}</span></div>
    ) },
    { key: "avail", label: "Availability", width: "140px", render: c => one(c.status === "placed" ? "Placed" : c.availability, "var(--dim)") },
    { key: "pipe", label: "Pipeline", width: "150px", render: c => {
      const far = pipelineOf(c.id).reduce((best, p) => Math.max(best, STAGE_ORDER.indexOf(p.stage)), -1);
      return one(far < 0 ? "None" : STAGE_LABEL[STAGE_ORDER[far]], far < 0 ? "var(--faint)" : undefined);
    } },
    { key: "cred", label: "Verified", width: "90px", render: c => <span style={{ color: "var(--ink)" }}>{c.verifiedCredentials}<span style={{ color: "var(--faint)" }}> checks</span></span> },
    { key: "comp", label: "Complete", width: "90px", render: c => <span style={{ fontVariantNumeric: "tabular-nums" }}>{c.completeness}%</span> },
  ];

  const open = (c: Candidate) => openDrawer("candidate", c.id, { from: "hq" });
  const empty = <Empty icon="search" title="No sample profiles match" body="Loosen a filter or clear the search to see the full sample." action={<Button size="sm" onClick={reset}>Clear filters</Button>} />;
  const caption = "Showing " + rows.length + " sample profiles of " + num(MARKET.registeredProfessionals) + " (illustrative). The Recruit Index is evidence-based decision support: not a credit score, not a judgement of a person, and it never rejects anyone.";
  const segments = view === "segment" ? sectors.map(x => ({ name: x, list: rows.filter(c => c.sector === x) })).filter(g => g.list.length) : [{ name: "", list: rows }];

  return (
    <Page wide eyebrow="RECRUIT HQ · TALENT" title="Talent database"
      sub={num(MARKET.registeredProfessionals) + " registered professionals · " + avgIndex + " average Recruit Index · " + active + " actively looking · " + inPipeline.length + " in a live pipeline"}
      actions={<>
        <Button icon="verified" onClick={() => nav.setTab("verification")}>Verification queue</Button>
        <Button variant="primary" icon="chart" onClick={() => nav.setTab("overview")}>Marketplace totals</Button>
      </>}>

      <Card pad={0} style={{ overflow: "hidden" }}>
        <div className="rc-viewtabs" role="tablist">
          <button role="tab" aria-selected={view === "all"} onClick={() => setView("all")}><Icon name="talent" size={14} />All professionals</button>
          <button role="tab" aria-selected={view === "segment"} onClick={() => setView("segment")}><Icon name="layers" size={14} />By sector</button>
        </div>
        <div className="rc-row rc-wrap" style={{ gap: 8, padding: 14 }}>
          <div style={{ position: "relative", flex: "0 1 300px", minWidth: 200 }}>
            <span style={{ position: "absolute", left: 11, top: 0, bottom: 0, display: "flex", alignItems: "center", color: "var(--faint)", pointerEvents: "none" }}><Icon name="search" size={14} /></span>
            <TextInput value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, title, employer or skill" style={{ paddingLeft: 34 }} />
          </div>
          <Button icon="settings" onClick={() => setShowFilters(v => !v)}>Filter</Button>
          <div style={{ flex: "0 0 220px" }}>
            <Select value={sort} onChange={v => setSort(v as SortKey)} options={[{ value: "index", label: "Sort: Recruit Index" }, { value: "complete", label: "Sort: Completeness" }, { value: "years", label: "Sort: Experience" }, { value: "name", label: "Sort: Name" }]} />
          </div>
          {filtered && <Button size="sm" variant="ghost" icon="x" onClick={reset}>Clear filters</Button>}
          <span className="rc-grow" />
          <span style={{ fontSize: 12.5, color: "var(--faint)" }}>{rows.length} of {all.length} profiles</span>
          <Segmented size="sm" value={layout} onChange={setLayout} options={[{ id: "table", label: "Table" }, { id: "cards", label: "Cards" }]} />
        </div>
        {showFilters && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(168px, 1fr))", gap: 8, padding: "0 14px 14px" }}>
            <Select value={status} onChange={setStatus} options={[{ value: "all", label: "Any status" }, { value: "active", label: "Active" }, { value: "placed", label: "Placed" }]} />
            <Select value={vis} onChange={setVis} options={[{ value: "all", label: "Any visibility" }, { value: "discoverable", label: "Discoverable" }, { value: "anonymous", label: "Anonymous" }, { value: "hidden", label: "Hidden" }]} />
            <Select value={avail} onChange={setAvail} options={[{ value: "all", label: "Any availability" }, "Actively looking", "Open to offers", "Passive", "Not looking"]} />
            <Select value={region} onChange={setRegion} options={[{ value: "all", label: "Any region" }, ...regions]} />
            <Select value={band} onChange={setBand} options={BANDS.map(b => ({ value: b.id, label: b.label }))} />
            <Select value={sector} onChange={setSector} options={[{ value: "all", label: "Any sector" }, ...sectors]} />
          </div>
        )}
      </Card>

      <Shortlisting picked={picked} onClear={() => setPicked([])} />

      {!rows.length ? <Card>{empty}</Card> : layout === "table" ? segments.map(g => (
        <div key={g.name || "all"} className="rc-col" style={{ gap: 8 }}>
          {g.name && <div style={{ fontSize: 13, fontWeight: 600 }}>{g.name} <span style={{ color: "var(--faint)", fontWeight: 500 }}>{g.list.length}</span></div>}
          <Table cols={cols} rows={g.list} onRow={open} select={{ ids: picked, onChange: setPicked }} caption={g.name ? undefined : caption} />
        </div>
      )) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
          {rows.map(c => (
            <Card key={c.id} pad={16} onClick={() => open(c)}>
              <div className="rc-row" style={{ gap: 11 }}><Avatar initials={c.initials} tint={c.tint} size={36} /><div className="rc-grow"><div className="rc-ellipsis" style={{ fontWeight: 600, fontSize: 13.5 }}>{c.name}</div><div className="rc-ellipsis" style={{ fontSize: 12, color: "var(--dim)", marginTop: 2 }}>{c.title}</div></div></div>
              <div className="rc-row" style={{ gap: 8, marginTop: 14, fontSize: 12.5 }}>{dot(health(c.recruitIndex).color)}<b style={{ fontWeight: 600 }}>{c.recruitIndex}</b><span style={{ color: "var(--faint)" }}>{health(c.recruitIndex).label}</span><span className="rc-grow" /><span style={{ color: "var(--dim)" }}>{c.location}</span></div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
