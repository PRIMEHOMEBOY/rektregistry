import { useState } from "react";
import { useIsRekt } from "../hooks/useRektRegistry";

export default function LookupPage() {
  const [contractInput, setContractInput] = useState("");
  const [chainInput, setChainInput] = useState("1");
  const [query, setQuery] = useState(null);

  const { data: result, isLoading } = useIsRekt(
    query?.contract || null,
    query?.chainId ? BigInt(query.chainId) : null
  );

  function handleLookup() {
    if (!contractInput || contractInput.length !== 42) return;
    setQuery({ contract: contractInput, chainId: Number(chainInput) });
  }

  const isRekt = result ? result[0] : false;
  const entryId = result ? result[1] : 0n;

  return (
    <div className="fade-in" style={{maxWidth:600,margin:"0 auto"}}>
      <div style={{marginBottom:32}}>
        <div style={{fontFamily:"var(--font-display)",fontSize:22,fontWeight:700,marginBottom:8}}>Contract Lookup</div>
        <div style={{fontFamily:"var(--font-mono)",fontSize:12,color:"var(--text-dim)"}}>Check if a contract address is flagged in RektRegistry</div>
      </div>

      <div className="card" style={{marginBottom:24}}>
        <div className="field">
          <label className="field-label">Contract Address</label>
          <input className="input" placeholder="0x..." value={contractInput} onChange={e=>setContractInput(e.target.value)}/>
        </div>
        <div className="field">
          <label className="field-label">Chain ID</label>
          <input className="input" placeholder="1 = Ethereum, 4441 = LitVM..." value={chainInput} onChange={e=>setChainInput(e.target.value)}/>
        </div>
        <button className="btn btn-primary btn-full" onClick={handleLookup} disabled={isLoading||!contractInput}>
          {isLoading ? <><span className="spinner"/> Checking...</> : "🔍 CHECK REGISTRY"}
        </button>
      </div>

      {query && result && (
        <div className={`card ${isRekt ? "fade-up" : "fade-up"}`} style={{opacity:0,animationDelay:"0.1s",borderColor:isRekt?"var(--red)":"rgba(34,197,94,.3)"}}>
          {isRekt ? (
            <div style={{textAlign:"center",padding:"24px 0"}}>
              <div style={{fontSize:48,marginBottom:12}}>☠️</div>
              <div style={{fontFamily:"var(--font-display)",fontSize:20,fontWeight:700,color:"var(--red)",marginBottom:8}}>CONTRACT IS REKT</div>
              <div style={{fontFamily:"var(--font-mono)",fontSize:12,color:"var(--text-dim)",marginBottom:16}}>This contract has been confirmed as rekt by the community</div>
              <div style={{fontFamily:"var(--font-mono)",fontSize:11,color:"var(--text-muted)"}}>Entry ID: #{String(entryId)}</div>
            </div>
          ) : (
            <div style={{textAlign:"center",padding:"24px 0"}}>
              <div style={{fontSize:48,marginBottom:12}}>✅</div>
              <div style={{fontFamily:"var(--font-display)",fontSize:20,fontWeight:700,color:"var(--green)",marginBottom:8}}>NOT IN REGISTRY</div>
              <div style={{fontFamily:"var(--font-mono)",fontSize:12,color:"var(--text-dim)"}}>This contract has not been flagged as rekt</div>
            </div>
          )}
        </div>
      )}

      <div className="alert alert-warn" style={{marginTop:24}}>
        ⚠ RektRegistry is community-driven. Always do your own research. A contract not in the registry does not mean it is safe.
      </div>
    </div>
  );
}
