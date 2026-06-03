import { useState } from "react";
import { useEntryCount, useRecentEntries } from "../hooks/useRektRegistry";
import EntryCard from "./EntryCard";
import EntryDetail from "./EntryDetail";

const FILTERS = ["all","pending","confirmed","rejected"];

export default function Registry() {
  const { data: count = 0n } = useEntryCount();
  const { data: entries = [], isLoading } = useRecentEntries(50n);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const filtered = entries.filter(e => {
    const statusMatch = filter === "all" || ["pending","confirmed","rejected"][Number(e.status)] === filter;
    const searchMatch = !search || e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.contractAddress.toLowerCase().includes(search.toLowerCase()) ||
      e.description.toLowerCase().includes(search.toLowerCase());
    return statusMatch && searchMatch;
  });

  const confirmed = entries.filter(e => Number(e.status) === 1).length;
  const pending   = entries.filter(e => Number(e.status) === 0).length;

  return (
    <div className="fade-in">
      {/* Stats */}
      <div className="grid-3" style={{marginBottom:36}}>
        {[
          {label:"Total Entries",   value:String(count),  color:"var(--text)"},
          {label:"Confirmed Rekt",  value:String(confirmed), color:"var(--red)"},
          {label:"Pending Review",  value:String(pending),   color:"var(--amber)"},
        ].map((s,i) => (
          <div key={s.label} className="card fade-up" style={{animationDelay:`${i*0.08}s`,opacity:0}}>
            <div className="label" style={{marginBottom:10}}>{s.label}</div>
            <div style={{fontFamily:"var(--font-display)",fontSize:36,fontWeight:900,color:s.color,lineHeight:1,textShadow:`0 0 16px ${s.color}40`}}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Search + filter */}
      <div className="search-bar">
        <input className="search-input" placeholder="Search by name, address, or description..." value={search} onChange={e=>setSearch(e.target.value)}/>
        <div style={{display:"flex",gap:6}}>
          {FILTERS.map(f => <button key={f} className={`btn btn-sm ${filter===f?"btn-primary":"btn-ghost"}`} onClick={()=>setFilter(f)}>{f.toUpperCase()}</button>)}
        </div>
      </div>

      {/* Entries */}
      <div className="section-title">
        <span>💀</span> {filtered.length} ENTRIES {filter !== "all" && `· ${filter.toUpperCase()}`}
      </div>

      {isLoading && (
        <div style={{textAlign:"center",padding:"60px 0",color:"var(--text-muted)",fontFamily:"var(--font-mono)",fontSize:12}}>
          <span className="spinner" style={{marginRight:10}}/>LOADING FROM CHAIN...
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div style={{textAlign:"center",padding:"60px 0",color:"var(--text-muted)"}}>
          <div style={{fontSize:48,marginBottom:16}}>🪦</div>
          <div style={{fontFamily:"var(--font-display)",fontSize:14,letterSpacing:".1em",marginBottom:8}}>No entries found</div>
          <div style={{fontFamily:"var(--font-mono)",fontSize:11}}>Be the first to submit a rekt contract</div>
        </div>
      )}

      {filtered.map((entry, i) => (
        <EntryCard key={String(entry.id)} entry={entry} onClick={()=>setSelected(entry)} animDelay={i*0.05}/>
      ))}

      {selected && <EntryDetail entry={selected} onClose={()=>setSelected(null)}/>}
    </div>
  );
}
