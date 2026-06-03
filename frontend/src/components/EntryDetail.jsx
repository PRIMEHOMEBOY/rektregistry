import { useAccount } from "wagmi";
import { useValidateEntry, useClaimValidatorReward, useValidatorInfo } from "../hooks/useRektRegistry";

const STATUS_LABELS = ["PENDING REVIEW","CONFIRMED REKT","REJECTED"];
const STATUS_BADGES = ["badge-pending","badge-confirmed","badge-rejected"];

export default function EntryDetail({ entry, onClose }) {
  const { address } = useAccount();
  const { validateEntry, isPending:isVoting, isConfirming:isVoteConfirming, isSuccess:voteSuccess } = useValidateEntry();
  const { claimReward, isPending:isClaiming, isSuccess:claimSuccess } = useClaimValidatorReward();
  const { data: validatorInfo } = useValidatorInfo(entry.id, address);

  const status = Number(entry.status);
  const myVote = validatorInfo ? Number(validatorInfo[0]) : 0;
  const myClaimed = validatorInfo ? validatorInfo[1] : false;
  const isSubmitter = entry.submitter?.toLowerCase() === address?.toLowerCase();
  const canValidate = status === 0 && !isSubmitter && myVote === 0;
  const canClaim = status !== 0 && myVote !== 0 && !myClaimed;
  const short = a => a ? `${a.slice(0,10)}...${a.slice(-8)}` : "—";
  const date  = ts => ts ? new Date(Number(ts)*1000).toLocaleString() : "—";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <button onClick={onClose} style={{position:"absolute",top:16,right:16,background:"transparent",border:"none",color:"var(--text-muted)",cursor:"pointer",fontSize:18}}>✕</button>

        {/* Header */}
        <div style={{marginBottom:20}}>
          <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginBottom:8}}>
            <span style={{fontFamily:"var(--font-display)",fontSize:18,fontWeight:700}}>{entry.name}</span>
            <span className={`badge ${STATUS_BADGES[status]}`}>{STATUS_LABELS[status]}</span>
          </div>
          <div className="label">Entry #{String(entry.id)} · Submitted {date(entry.submittedAt)}</div>
        </div>

        <hr className="divider"/>

        {/* Details */}
        {[
          ["Contract",    short(entry.contractAddress)],
          ["Chain ID",    String(entry.chainId)],
          ["Exploit Type",entry.exploitType],
          ["Amount Lost", Number(entry.amountLost) > 0 ? `$${Number(entry.amountLost).toLocaleString()}` : "Unknown"],
          ["Submitter",   short(entry.submitter)],
          ["Confirm Votes", String(entry.confirmVotes)],
          ["Reject Votes",  String(entry.rejectVotes)],
          ["Reward Paid",   entry.rewardPaid ? "Yes ✓" : "No"],
        ].map(([k,v]) => (
          <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid var(--border)"}}>
            <span style={{fontFamily:"var(--font-mono)",fontSize:10,color:"var(--text-dim)",letterSpacing:".1em"}}>{k}</span>
            <span style={{fontFamily:"var(--font-mono)",fontSize:11,color:"var(--text)"}}>{v}</span>
          </div>
        ))}

        {entry.description && (
          <div style={{marginTop:16,padding:14,background:"rgba(255,255,255,.02)",border:"1px solid var(--border)"}}>
            <div className="label" style={{marginBottom:8}}>Description</div>
            <div style={{fontFamily:"var(--font-mono)",fontSize:12,color:"var(--text-dim)",lineHeight:1.7}}>{entry.description}</div>
          </div>
        )}

        {entry.postMortemUrl && (
          <div style={{marginTop:12}}>
            <a href={entry.postMortemUrl} target="_blank" rel="noreferrer" style={{fontFamily:"var(--font-mono)",fontSize:11,color:"var(--red)",letterSpacing:".1em"}}>
              → VIEW POST-MORTEM ↗
            </a>
          </div>
        )}

        <hr className="divider"/>

        {/* My vote status */}
        {myVote !== 0 && (
          <div className={`alert ${myVote === 1 ? "alert-success" : "alert-danger"}`} style={{marginBottom:16}}>
            You voted: {myVote === 1 ? "✓ CONFIRM REKT" : "✕ REJECT"}
            {myClaimed ? " · Reward claimed" : status !== 0 ? " · Reward claimable" : ""}
          </div>
        )}

        {/* Actions */}
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {canValidate && (
            <div className="grid-2">
              <button className="btn btn-primary btn-full" onClick={()=>validateEntry(entry.id,true)} disabled={isVoting||isVoteConfirming}>
                {isVoting||isVoteConfirming ? <><span className="spinner"/> Voting...</> : "💀 CONFIRM REKT"}
              </button>
              <button className="btn btn-ghost btn-full" onClick={()=>validateEntry(entry.id,false)} disabled={isVoting||isVoteConfirming}>
                {isVoting||isVoteConfirming ? <><span className="spinner"/> Voting...</> : "✕ REJECT"}
              </button>
            </div>
          )}
          {canValidate && <div style={{fontFamily:"var(--font-mono)",fontSize:10,color:"var(--text-muted)",textAlign:"center"}}>Validation fee: 0.001 zkLTC · Refunded + bonus if honest</div>}
          {canClaim && (
            <button className="btn btn-success btn-full" onClick={()=>claimReward(entry.id)} disabled={isClaiming}>
              {isClaiming ? <><span className="spinner"/> Claiming...</> : "🏆 CLAIM VALIDATOR REWARD"}
            </button>
          )}
          {voteSuccess && <div className="alert alert-success">✓ Vote submitted successfully!</div>}
          {claimSuccess && <div className="alert alert-success">✓ Reward claimed!</div>}
          <button className="btn btn-ghost btn-full btn-sm" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
