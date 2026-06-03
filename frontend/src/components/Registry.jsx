import { useState } from "react";
import { useEntryCount, useRecentEntries } from "../hooks/useRektRegistry";
import EntryCard from "./EntryCard";
import EntryDetail from "./EntryDetail";

const FILTERS = ["all", "pending", "confirmed", "rejected"];

function IconSearch({ size = 14 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
}
function IconGrave({ size = 40 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="2" width="12" height="16" rx="6"/><line x1="12" y1="8" x2="12" y2="13"/><line x1="9.5" y1="10.5" x2="14.5" y2="10.5"/><line x1="4" y1="22" x2="20" y2="22"/><line x1="8" y1="22" x2="8" y2="18"/><line x1="16" y1="22" x2="16" y2="18"/></svg>;
}

export default function Registry() {
  const { data: count = 0n } = useEntryCount();
  const { data: entries = [], isLoading } = useRecentEntries(50n);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const filtered = entries.filter(e => {
    const statusMatch = filter === "all" || ["pending", "confirmed", "rejected"][Number(e.status)] === filter;
    const searchMatch = !search || e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.contractAddress.toLowerCase().includes(search.toLowerCase()) ||
      e.description.toLowerCase().includes(search.toLowerCase());
    return statusMatch && searchMatch;
  });

  const confirmed = entries.filter(e => Number(e.status) === 1).length;
  const pending = entries.filter(e => Number(e.status) === 0).length;

  return (
    <div className="fade-in">
      <div className="grid-3" style={{ marginBottom: 36 }}>
        {[
          { label: "Total Entries",   value: String(count),     color: "var(--text)" },
          { label: "Confirmed Rekt",  value: String(confirmed), color: "var(--red)" },
          { label: "Pending Review",  value: String(pending),   color: "var(--amber)" },
        ].map((s, i) => (
          <div key={s.label} className="card fade-up" style={{ animationDelay: `${i * 0.08}s`, opacity: 0 }}>
            <div className="label" style={{ marginBottom: 10 }}>{s.label}</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 36, fontWeight: 900, color: s.color, lineHeight: 1, textShadow: `0 0 16px ${s.color}40` }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="search-bar">
        <div style={{ position: "relative", flex: 1 }}>
          <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }}>
            <IconSearch size={14} />
          </div>
          <input className="search-input" style={{ paddingLeft: 36 }} placeholder="Search by name, address, or description..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {FILTERS.map(f => (
            <button key={f} className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-ghost"}`} onClick={() => setFilter(f)}>{f.toUpperCase()}</button>
          ))}
        </div>
      </div>

      <div className="section-title">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2C7.03 2 3 6.03 3 11c0 2.97 1.45 5.6 3.68 7.22V21h10.64v-2.78C19.55 16.6 21 13.97 21 11c0-4.97-4.03-9-9-9z"/><circle cx="9" cy="11" r="1.5" fill="currentColor"/><circle cx="15" cy="11" r="1.5" fill="currentColor"/></svg>
        {filtered.length} ENTRIES {filter !== "all" && `· ${filter.toUpperCase()}`}
      </div>

      {isLoading && (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)", fontFamily: "var(--font-mono)", fontSize: 12 }}>
          <span className="spinner" style={{ marginRight: 10 }} />LOADING FROM CHAIN...
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16, color: "var(--text-muted)" }}><IconGrave size={40} /></div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 14, letterSpacing: ".1em", marginBottom: 8 }}>No entries found</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11 }}>Be the first to submit a rekt contract</div>
        </div>
      )}

      {filtered.map((entry, i) => (
        <EntryCard key={String(entry.id)} entry={entry} onClick={() => setSelected(entry)} animDelay={i * 0.05} />
      ))}

      {selected && <EntryDetail entry={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
