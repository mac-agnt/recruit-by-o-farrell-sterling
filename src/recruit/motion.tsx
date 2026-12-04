import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";

/* Shared interaction layer: in-app menus, exit transitions, press rings,
   counting figures and the fly-into-target move. */

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const portalRoot = () => document.getElementById("rc-portal-root") || document.body;

export interface MenuItem { id: string; label: string; icon?: string; hint?: string; selected?: boolean; danger?: boolean; heading?: string; sub?: MenuItem[]; onSelect?: () => void }

/** Popover menu anchored to a trigger. Blurs in, staggers its rows, slides submenus out. */
export function Menu({ anchor, items, onClose, minWidth = 200, label }: { anchor: RefObject<HTMLElement>; items: MenuItem[]; onClose: () => void; minWidth?: number; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>({ visibility: "hidden", top: 0, left: 0 });
  const [active, setActive] = useState(() => Math.max(0, items.findIndex(i => i.selected)));
  const [openSub, setOpenSub] = useState<number | null>(null);
  const [subActive, setSubActive] = useState(-1);
  const [closing, setClosing] = useState(false);
  const typed = useRef({ text: "", at: 0 });

  const close = (focus = true) => {
    if (focus) anchor.current?.focus({ preventScroll: true });
    if (reducedMotion()) return onClose();
    setClosing(true); window.setTimeout(onClose, 140);
  };
  const pick = (it: MenuItem) => { if (it.sub) return; it.onSelect?.(); close(); };

  useLayoutEffect(() => {
    const a = anchor.current?.getBoundingClientRect(); const m = box.current;
    if (!a || !m) return;
    const w = Math.max(minWidth, a.width), h = Math.min(m.scrollHeight, 340);
    const up = a.bottom + 8 + h > window.innerHeight && a.top > window.innerHeight - a.bottom;
    const left = Math.max(8, Math.min(a.left, window.innerWidth - w - 8));
    setPos({ left, width: w, ...(up ? { bottom: window.innerHeight - a.top + 6, transformOrigin: "bottom left", maxHeight: Math.min(340, a.top - 14) } : { top: a.bottom + 6, transformOrigin: "top left", maxHeight: Math.min(340, window.innerHeight - a.bottom - 14) }) });
  }, []);

  useEffect(() => {
    if (pos.visibility !== "hidden") box.current?.focus({ preventScroll: true });
  }, [pos]);

  useEffect(() => {
    const out = (e: Event) => { const t = e.target as Element; if (!t.closest?.(".rc-menu") && !anchor.current?.contains(t)) close(false); };
    const away = (e: Event) => { if (!(e.target as Element).closest?.(".rc-menu")) onClose(); };
    document.addEventListener("pointerdown", out, true);
    window.addEventListener("resize", onClose);
    document.addEventListener("scroll", away, true);
    return () => { document.removeEventListener("pointerdown", out, true); window.removeEventListener("resize", onClose); document.removeEventListener("scroll", away, true); };
  }, []);

  useEffect(() => { box.current?.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" }); }, [active]);

  const sub = openSub === null ? null : items[openSub]?.sub || null;

  const key = (e: React.KeyboardEvent) => {
    const inSub = !!sub && subActive >= 0;
    const n = inSub ? sub!.length : items.length;
    const step = (d: number) => inSub ? setSubActive(i => (i + d + n) % n) : (setActive(i => (i + d + n) % n), setOpenSub(null));
    if (e.key === "ArrowDown") step(1);
    else if (e.key === "ArrowUp") step(-1);
    else if (e.key === "Home") inSub ? setSubActive(0) : setActive(0);
    else if (e.key === "End") inSub ? setSubActive(n - 1) : setActive(n - 1);
    else if (e.key === "ArrowRight" && items[active]?.sub) { setOpenSub(active); setSubActive(0); }
    else if (e.key === "ArrowLeft" && sub) { setOpenSub(null); setSubActive(-1); }
    else if (e.key === "Enter" || e.key === " ") { if (inSub) pick(sub![subActive]); else if (items[active]?.sub) { setOpenSub(active); setSubActive(0); } else if (items[active]) pick(items[active]); }
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") { close(); return; }
    else if (e.key.length === 1) {
      const now = Date.now(); typed.current = { text: (now - typed.current.at < 600 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const hit = items.findIndex(i => i.label.toLowerCase().startsWith(typed.current.text)); if (hit > -1) setActive(hit);
    } else return;
    e.preventDefault(); e.stopPropagation(); e.nativeEvent.stopPropagation();
  };

  const row = (it: MenuItem, i: number, on: boolean, hover: () => void) => (
    <div key={it.id}>
      {it.heading && <div className="rc-menu-head">{it.heading}</div>}
      <div role="option" aria-selected={!!it.selected} data-active={on ? "" : undefined} className={"rc-menu-item" + (it.danger ? " danger" : "")} style={{ ["--i" as string]: Math.min(i, 10) } as CSSProperties}
        onPointerMove={hover} onClick={() => it.sub ? (setOpenSub(i), setSubActive(-1)) : pick(it)}>
        {it.icon && <Icon name={it.icon} size={14} />}
        <span className="rc-grow rc-ellipsis">{it.label}</span>
        {it.hint && <span className="rc-menu-hint">{it.hint}</span>}
        {it.selected && <Icon name="check" size={13} stroke={2.4} />}
        {it.sub && <span className="rc-menu-caret" />}
      </div>
    </div>
  );

  return createPortal(
    <div onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
      <div ref={box} role="listbox" aria-label={label} tabIndex={-1} onKeyDown={key} className={"rc-menu" + (closing ? " closing" : "")} style={pos}>
        {items.map((it, i) => row(it, i, i === active, () => { setActive(i); setOpenSub(it.sub ? i : null); setSubActive(-1); }))}
        {!items.length && <div className="rc-menu-head">Nothing to choose</div>}
      </div>
      {sub && <SubMenu parent={box} index={openSub!} closing={closing}>{sub.map((it, i) => row(it, i, i === subActive, () => setSubActive(i)))}</SubMenu>}
    </div>,
    portalRoot()
  );
}

function SubMenu({ parent, index, closing, children }: { parent: RefObject<HTMLDivElement>; index: number; closing: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>({ visibility: "hidden" });
  useLayoutEffect(() => {
    const p = parent.current?.getBoundingClientRect(); const r = parent.current?.querySelectorAll(".rc-menu-item")[index]?.getBoundingClientRect(); const m = ref.current;
    if (!p || !r || !m) return;
    const w = 280, flip = p.right + w + 12 > window.innerWidth;
    setPos({ width: w, left: flip ? p.left - w - 6 : p.right + 6, top: Math.max(8, Math.min(r.top - 6, window.innerHeight - Math.min(m.scrollHeight, 340) - 8)), maxHeight: 340, transformOrigin: flip ? "top right" : "top left" });
  }, [index]);
  return <div ref={ref} role="listbox" className={"rc-menu sub" + (closing ? " closing" : "")} style={pos}>{children}</div>;
}

/** Keeps a closing overlay on screen long enough to animate out, however it was unmounted. */
export function useExitGhost(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!open || !node) return;
    return () => {
      if (reducedMotion()) return;
      const parent = node.parentElement; const ghost = node.cloneNode(true) as HTMLElement;
      queueMicrotask(() => {
        if (node.isConnected || !parent) return;
        ghost.classList.add("rc-ghost"); ghost.setAttribute("aria-hidden", "true"); parent.appendChild(ghost);
        window.setTimeout(() => ghost.remove(), 280);
      });
    };
  }, [open]);
  return ref;
}

/** A soft ring where a control was pressed. */
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", e => {
    if (reducedMotion() || !(e.target as Element).closest?.("button, [role=option], .rc-click, .rc-rowhover")) return;
    const dot = document.createElement("span"); dot.className = "rc-ping"; dot.style.left = e.clientX + "px"; dot.style.top = e.clientY + "px";
    document.body.appendChild(dot); window.setTimeout(() => dot.remove(), 520);
  }, { passive: true, capture: true });
}

/** Lifts copies of the given elements and drops them into the target, one by one. Resolves per arrival. */
export function flyTo(sources: Element[], target: Element, onArrive?: (i: number) => void) {
  if (reducedMotion()) { sources.forEach((_, i) => onArrive?.(i)); return Promise.resolve(); }
  const t = target.getBoundingClientRect();
  return Promise.all(sources.map((el, i) => {
    const r = el.getBoundingClientRect(); const c = el.cloneNode(true) as HTMLElement; c.className += " rc-flyer";
    Object.assign(c.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", margin: "0", zIndex: "130", pointerEvents: "none" });
    portalRoot().appendChild(c);
    const dx = t.left + t.width / 2 - (r.left + r.width / 2), dy = t.top + t.height / 2 - (r.top + r.height / 2);
    const a = c.animate([
      { transform: "none", opacity: 1, boxShadow: "0 0 0 rgba(0,0,0,0)" },
      { transform: "translate(" + dx * .08 + "px," + (dy * .08 - 16) + "px) scale(1.5)", opacity: 1, boxShadow: "0 14px 30px rgba(0,0,0,.45)", offset: .22 },
      { transform: "translate(" + dx + "px," + dy + "px) scale(.5)", opacity: .2 },
    ], { duration: 680, delay: i * 80, easing: "cubic-bezier(.5,0,.2,1)", fill: "both" });
    return a.finished.then(() => { c.remove(); onArrive?.(i); });
  }));
}

export function sparkle(target: Element) {
  if (reducedMotion()) return;
  const r = target.getBoundingClientRect();
  for (let i = 0; i < 10; i++) {
    const p = document.createElement("span"); p.className = "rc-spark"; p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + r.height / 2 + "px";
    const a = (i / 10) * Math.PI * 2; p.style.setProperty("--x", Math.cos(a) * (46 + (i % 3) * 14) + "px"); p.style.setProperty("--y", Math.sin(a) * (34 + (i % 3) * 10) + "px");
    portalRoot().appendChild(p); window.setTimeout(() => p.remove(), 700);
  }
}

/** Figures count to their value, on arrival and on change. */
export function CountUp({ value }: { value: string | number }) {
  const m = /^(\D*?)(\d[\d,]*)(\D*)$/.exec(String(value));
  const end = m ? Number(m[2].replace(/,/g, "")) : 0;
  const [n, setN] = useState(() => (reducedMotion() ? end : 0));
  const from = useRef(n);
  useEffect(() => {
    if (!m || reducedMotion()) { setN(end); return; }
    const a = from.current, t0 = performance.now(); let raf = 0;
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / 700), v = Math.round(a + (end - a) * (1 - Math.pow(1 - k, 4))); from.current = v; setN(v); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    const done = window.setTimeout(() => { from.current = end; setN(end); }, 900);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(done); };
  }, [end]);
  if (!m) return <>{value}</>;
  return <>{m[1]}{m[2].includes(",") || (typeof value === "string" && end >= 10000) ? n.toLocaleString("en-IE") : n}{m[3]}</>;
}
