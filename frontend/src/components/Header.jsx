import { ConnectButton } from "@rainbow-me/rainbowkit";
const TABS = ["Registry","Submit Entry","Validate","Lookup"];
export default function Header({ activeTab, onTabChange }) {
  return (
    <header style={{position:"relative",zIndex:10}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"24px 0 18px",borderBottom:"1px solid rgba(230,57,70,.15)"}}>
        <div style={{display:"flex",alignItems:"center",gap:14}}>
          <div style={{width:40,height:40,background:"linear-gradient(135deg,#1a0a0a,#7f1d1d)",border:"1px solid rgba(230,57,70,.4)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,animation:"flicker 8s infinite"}}>💀</div>
          <div>
            <div style={{fontFamily:"var(--font-display)",fontSize:18,fontWeight:700,letterSpacing:".15em",color:"var(--red)",textShadow:"0 0 20px rgba(230,57,70,.5)"}}>REKTREGISTRY</div>
            <div style={{fontFamily:"var(--font-mono)",fontSize:9,letterSpacing:".28em",color:"var(--text-muted)",textTransform:"uppercase"}}>The Smart Contract Graveyard · LitVM</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:14}}>
          <div style={{display:"flex",alignItems:"center",gap:7,padding:"6px 12px",border:"1px solid rgba(230,57,70,.2)",background:"rgba(230,57,70,.05)"}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:"var(--red)",boxShadow:"0 0 6px var(--red)",animation:"pulse-red 2s infinite"}}/>
            <span style={{fontFamily:"var(--font-mono)",fontSize:9,letterSpacing:".2em",color:"rgba(230,57,70,.8)",textTransform:"uppercase"}}>LiteForge Testnet</span>
          </div>
          <ConnectButton showBalance={false} chainStatus="icon" accountStatus="address"/>
        </div>
      </div>
      <nav style={{display:"flex",borderBottom:"1px solid rgba(255,255,255,.05)",marginBottom:36}}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => onTabChange(tab)} style={{background:"transparent",border:"none",borderBottom:activeTab===tab?"2px solid var(--red)":"2px solid transparent",color:activeTab===tab?"var(--red)":"var(--text-muted)",padding:"14px 22px",fontFamily:"var(--font-mono)",fontSize:"10px",letterSpacing:".2em",textTransform:"uppercase",cursor:"pointer",transition:"all var(--transition)",marginBottom:"-1px"}}>{tab}</button>
        ))}
      </nav>
    </header>
  );
}
