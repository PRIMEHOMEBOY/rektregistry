import { useState } from "react";
import { useAccount } from "wagmi";
import { useRecentEntries } from "../hooks/useRektRegistry";
import EntryCard from "./EntryCard";
import EntryDetail from "./EntryDetail";

export default function ValidatePage() {
  const { isConnected } = useAccount();
  const { data: entries = [], isLoading } = useRecentEntries(20n);
  const [selected, setSelected] = useState(null);
  const pending = entries.filter(e => Number(e.status) === 0);

  if (!isConnected) return (
    <div style={{textAlign:"center",padding:"60px 0",color:"var(--text-muted)"}}>
      <div style={{fontSize:48,marginBottom:16}}>🔌</div>
      <div style={{fontFamily:"var(--font-display)",fontSize:14,letterSpacing:".1em"}}>Connect wallet to validate</div>
    </div>
  );

  return (
    <div className="fade-in">
      <div className="alert alert-warn" style={{marginBottom:32}}>
        ⚖ Validation fee: <strong>0.001 zkLTC</strong> per vote. Vote with the majority to earn back your fee + bonus.
        Vote against the majority and lose your fee. Honesty is incentivised.
      </div>

      <div className="section-title"><span>💀</span> {pending.length} ENTRIES AWAITING VALIDATION</div>

      {isLoading && <div style={{textAlign:"center",padding:"40px 0",color:"var(--text-muted)",fontFamily:"var(--font-mono)",fontSize:12}}><span className="spinner" style={{marginRight:10}}/>Loading...</div>}

      {!isLoading && pending.length === 0 && (
        <div style={{textAlign:"center",padding:"60px 0",color:"var(--text-muted)"}}>
          <div style={{fontSize:48,marginBottom:16}}>✅</div>
          <div style={{fontFamily:"var(--font-display)",fontSize:14,letterSpacing:".1em"}}>No pending entries</div>
        </div>
      )}

      {pending.map((entry, i) => (
        <EntryCard key={String(entry.id)} entry={entry} onClick={()=>setSelected(entry)} animDelay={i*0.06}/>
      ))}

      {selected && <EntryDetail entry={selected} onClose={()=>setSelected(null)}/>}
    </div>
  );
}
