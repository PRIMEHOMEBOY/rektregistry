import { useState } from "react";
import Background   from "./components/Background";
import Header       from "./components/Header";
import Registry     from "./components/Registry";
import SubmitEntry  from "./components/SubmitEntry";
import ValidatePage from "./components/ValidatePage";
import LookupPage   from "./components/LookupPage";
import { CONTRACT_ADDRESS } from "./utils/config";

export default function App() {
  const [tab, setTab] = useState("Registry");
  const noContract = !CONTRACT_ADDRESS || CONTRACT_ADDRESS === "";
  return (
    <>
      <Background/>
      {noContract && (
        <div style={{position:"fixed",top:0,left:0,right:0,zIndex:50,background:"rgba(245,158,11,.12)",borderBottom:"1px solid rgba(245,158,11,.4)",padding:"10px 20px",textAlign:"center",fontFamily:"var(--font-mono)",fontSize:11,letterSpacing:".15em",color:"#fcd34d"}}>
          ⚠ CONTRACT NOT CONFIGURED — add VITE_CONTRACT_ADDRESS to frontend/.env after deployment
        </div>
      )}
      <div className="page-wrap" style={{paddingTop:noContract?44:0}}>
        <Header activeTab={tab} onTabChange={setTab}/>
        {tab === "Registry"      && <Registry/>}
        {tab === "Submit Entry"  && <SubmitEntry/>}
        {tab === "Validate"      && <ValidatePage/>}
        {tab === "Lookup"        && <LookupPage/>}
        <div style={{marginTop:60,paddingTop:20,borderTop:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}>
          <div style={{fontFamily:"var(--font-mono)",fontSize:10,letterSpacing:".2em",color:"var(--text-muted)"}}>💀 REKTREGISTRY · LITVM LITEFORGE TESTNET · CHAIN ID 4441</div>
          <div style={{fontFamily:"var(--font-mono)",fontSize:10,color:"var(--text-muted)"}}>{CONTRACT_ADDRESS ? `Contract: ${CONTRACT_ADDRESS.slice(0,10)}...${CONTRACT_ADDRESS.slice(-6)}` : "Contract: not deployed"}</div>
        </div>
      </div>
    </>
  );
}
