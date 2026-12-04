import { useRef, useState } from "react";
import { Button } from "./ui";
import { Icon } from "./icons";
import { addToPipeline, allVacancies, pipelineFor, useRecruit } from "./store";
import { Menu, flyTo, sparkle } from "./motion";

/** Vacancy folders plus the selection pill: picked people lift out of the table and drop into a shortlist. */
export default function Shortlisting({ picked, onClear }: { picked: string[]; onClear: () => void }) {
  const s = useRecruit();
  const [menu, setMenu] = useState(false);
  const [hit, setHit] = useState<string | null>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const cards = useRef<Record<string, HTMLDivElement | null>>({});
  const vacancies = allVacancies(s).filter(v => v.status === "open").slice(0, 4);
  const count = (id: string) => s.pipeline.filter(p => p.vacancyId === id).length;

  const move = (vid: string) => {
    const target = cards.current[vid];
    const ids = picked.filter(id => !pipelineFor(vid, id));
    onClear();
    if (!target) return;
    setHit(vid);
    const avatars = ids.slice(0, 12).map(id => document.querySelector('[data-row="' + id + '"] > div:nth-child(2) .rc-row > :first-child')).filter((x): x is Element => !!x);
    const icon = target.querySelector(".rc-folder-icon") || target;
    let landed = 0;
    flyTo(avatars, icon, i => { if (ids[i]) addToPipeline(vid, ids[i]); landed++; }).then(() => {
      ids.slice(landed).forEach(id => addToPipeline(vid, id));
      sparkle(icon); window.setTimeout(() => setHit(null), 1800);
    });
  };

  if (!vacancies.length) return null;
  return (
    <>
      <div className="rc-folders">
        {vacancies.map(v => (
          <div key={v.id} ref={el => { cards.current[v.id] = el; }} className="rc-folder" data-hit={hit === v.id ? "" : undefined}>
            <span className="rc-folder-icon"><Icon name="layers" size={16} /></span>
            <div className="rc-grow">
              <div className="rc-ellipsis" style={{ fontSize: 13, fontWeight: 600 }}>{v.title}</div>
              <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 2 }}><span key={count(v.id)} className="rc-tickup">{count(v.id)}</span> in shortlist</div>
            </div>
          </div>
        ))}
      </div>
      {picked.length > 0 && (
        <div className="rc-selbar">
          <span style={{ fontVariantNumeric: "tabular-nums" }}><b key={picked.length} className="rc-tickup">{picked.length}</b> selected</span>
          <i />
          <button ref={pill} aria-haspopup="listbox" aria-expanded={menu} onClick={() => setMenu(v => !v)}>Actions<span className="rc-select-caret" /></button>
          <Button size="sm" variant="ghost" icon="x" title="Clear selection" onClick={onClear} />
          {menu && <Menu anchor={pill} minWidth={230} onClose={() => setMenu(false)} items={[
            { id: "add", label: "Add to shortlist", icon: "layers", sub: vacancies.map((v, i) => ({ id: v.id, label: v.title, icon: "layers", hint: String(count(v.id)), heading: i ? undefined : "Move to", onSelect: () => move(v.id) })) },
            { id: "copy", label: "Copy names", icon: "talent", onSelect: () => { navigator.clipboard?.writeText(picked.map(id => document.querySelector('[data-row="' + id + '"] > div:nth-child(2)')?.textContent).join("\n")); onClear(); } },
            { id: "clear", label: "Clear selection", icon: "x", hint: "Esc", onSelect: onClear },
          ]} />}
        </div>
      )}
    </>
  );
}
