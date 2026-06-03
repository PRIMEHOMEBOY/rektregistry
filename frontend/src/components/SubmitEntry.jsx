import { useState } from "react";
import { useAccount } from "wagmi";
import { useSubmitEntry } from "../hooks/useRektRegistry";

const EXPLOIT_TYPES = [
  {key:"hack",      icon:"⚡", label:"Hack / Exploit"},
  {key:"rug",       icon:"🏃", label:"Rug Pull"},
  {key:"deprecated",icon:"🪦", label:"Deprecated"},
  {key:"scam",      icon:"🎭", label:"Scam"},
  {key:"other",     icon:"❓", label:"Other"},
];

export default function SubmitEntry() {
  const { isConnected } = useAccount();
  const { submitEntry, isPending, isConfirming, isSuccess, error } = useSubmitEntry();
  const [contractAddress, setContractAddress] = useState("");
  const [chainId, setChainId] = useState("4441");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [exploitType, setExploitType] = useState("hack");
  const [amountLost, setAmountLost] = useState("");
  const [postMortemUrl, setPostMortemUrl] = useState("");
  const [errors, setErrors] = useState({});

  if (!isConnected) return (
    <div style={{textAlign:"center",padding:"60px 0",color:"var(--text-muted)"}}>
      <div style={{fontSize:48,marginBottom:16}}>🔌</div>
      <div style={{fontFamily:"var(--font-display)",fontSize:14,letterSpacing:".1em"}}>Connect wallet to submit</div>
    </div>
  );

  if (isSuccess) return (
    <div style={{textAlign:"center",padding:"60px 0"}}>
      <div style={{fontSize:48,marginBottom:16}}>💀</div>
      <div style={{fontFamily:"var(--font-display)",fontSize:18,fontWeight:700,color:"var(--red)",marginBottom:12}}>Entry Submitted!</div>
      <div style={{fontFamily:"var(--font-mono)",fontSize:12,color:"var(--text-dim)",marginBottom:28}}>Your entry is now pending validation. 5 community votes needed to confirm.</div>
      <button className="btn btn-ghost" onClick={()=>window.location.reload()}>Submit Another</button>
    </div>
  );

  function validate() {
    const e = {};
    if (!contractAddress || !contractAddress.startsWith("0x") || contractAddress.length !== 42) e.contractAddress = "Invalid contract address";
    if (!name.trim()) e.name = "Name is required";
    if (!description.trim()) e.description = "Description is required";
    if (!chainId || isNaN(Number(chainId))) e.chainId = "Invalid chain ID";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    submitEntry(contractAddress, Number(chainId), name, description, exploitType, Number(amountLost)||0, postMortemUrl);
  }

  return (
    <div className="fade-in" style={{maxWidth:640,margin:"0 auto"}}>
      <div className="alert alert-danger" style={{marginBottom:32}}>
        💀 Submission fee: <strong>0.01 zkLTC</strong> (non-refundable). Only submit verifiable rekt contracts.
        False submissions will be rejected and your fee forfeited.
      </div>

      <div className="section-title"><span>01</span> CONTRACT DETAILS</div>

      <div className="field">
        <label className="field-label">Contract Address *</label>
        <input className="input" placeholder="0x..." value={contractAddress} onChange={e=>setContractAddress(e.target.value)}/>
        {errors.contractAddress && <div className="field-error">{errors.contractAddress}</div>}
      </div>

      <div className="grid-2">
        <div className="field">
          <label className="field-label">Chain ID *</label>
          <input className="input" placeholder="e.g. 1 for Ethereum" value={chainId} onChange={e=>setChainId(e.target.value)}/>
          {errors.chainId && <div className="field-error">{errors.chainId}</div>}
        </div>
        <div className="field">
          <label className="field-label">Amount Lost (USD)</label>
          <input className="input" type="number" placeholder="e.g. 1000000" value={amountLost} onChange={e=>setAmountLost(e.target.value)}/>
          <div className="field-hint">Enter 0 if unknown</div>
        </div>
      </div>

      <div className="field">
        <label className="field-label">Project / Contract Name *</label>
        <input className="input" placeholder="e.g. BadProtocol Finance" value={name} onChange={e=>setName(e.target.value)}/>
        {errors.name && <div className="field-error">{errors.name}</div>}
      </div>

      <div className="section-title" style={{marginTop:28}}><span>02</span> INCIDENT TYPE</div>
      <div className="grid-4" style={{marginBottom:20}}>
        {EXPLOIT_TYPES.map(t => (
          <div key={t.key} onClick={()=>setExploitType(t.key)} style={{padding:"14px 10px",textAlign:"center",cursor:"pointer",border:`1px solid ${exploitType===t.key?"var(--red)":"var(--border)"}`,background:exploitType===t.key?"var(--red-subtle)":"rgba(255,255,255,.02)",transition:"all var(--transition)"}}>
            <div style={{fontSize:22,marginBottom:6}}>{t.icon}</div>
            <div style={{fontFamily:"var(--font-mono)",fontSize:9,letterSpacing:".1em",color:exploitType===t.key?"var(--red)":"var(--text-muted)"}}>{t.label}</div>
          </div>
        ))}
      </div>

      <div className="section-title"><span>03</span> INCIDENT DETAILS</div>

      <div className="field">
        <label className="field-label">Description *</label>
        <textarea className="textarea" placeholder="What happened? How was it exploited? What was the impact?" value={description} onChange={e=>setDescription(e.target.value)}/>
        {errors.description && <div className="field-error">{errors.description}</div>}
      </div>

      <div className="field">
        <label className="field-label">Post-Mortem URL</label>
        <input className="input" placeholder="https://rekt.news/... or any report link" value={postMortemUrl} onChange={e=>setPostMortemUrl(e.target.value)}/>
        <div className="field-hint">Optional but strongly recommended for validation</div>
      </div>

      {error && <div className="alert alert-danger">{error.shortMessage||error.message||"Transaction failed"}</div>}

      <button className="btn btn-primary btn-full btn-lg" style={{marginTop:24}} onClick={handleSubmit} disabled={isPending||isConfirming}>
        {isPending && <><span className="spinner"/> Confirm in Wallet...</>}
        {isConfirming && <><span className="spinner"/> Submitting...</>}
        {!isPending && !isConfirming && "💀 Submit to Registry — 0.01 zkLTC"}
      </button>
    </div>
  );
}
