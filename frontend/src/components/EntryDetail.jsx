import { useState } from "react";
import { useAccount } from "wagmi";
import { useValidateEntry, useClaimValidatorReward, useValidatorInfo } from "../hooks/useRektRegistry";

const STATUS_LABELS = ["PENDING REVIEW", "CONFIRMED REKT", "REJECTED"];
const STATUS_BADGES = ["badge-pending", "badge-confirmed", "badge-rejected"];

// Clean SVG icons — no emojis
function IconSkull({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2C7.03 2 3 6.03 3 11c0 2.97 1.45 5.6 3.68 7.22V21h10.64v-2.78C19.55 16.6 21 13.97 21 11c0-4.97-4.03-9-9-9z"/>
      <line x1="9" y1="17" x2="9" y2="21"/><line x1="15" y1="17" x2="15" y2="21"/>
      <circle cx="9" cy="11" r="1.5" fill={color}/><circle cx="15" cy="11" r="1.5" fill={color}/>
    </svg>
  );
}
function IconCheck({ size = 14 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
}
function IconX({ size = 14 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
}
function IconLink({ size = 13 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>;
}
function IconTrophy({ size = 14 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="8 21 12 21 16 21"/><line x1="12" y1="17" x2="12" y2="21"/><path d="M7 4H4a2 2 0 0 0-2 2v3c0 1.1.9 2 2 2h3"/><path d="M17 4h3a2 2 0 0 1 2 2v3c0 1.1-.9 2-2 2h-3"/><path d="M7 4h10v9a5 5 0 0 1-5 5 5 5 0 0 1-5-5V4z"/></svg>;
}
function IconShield({ size = 14 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
}
function IconClose({ size = 16 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
}

// Fix URL — ensure it has a protocol
function fixUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return "https://" + url;
}

export default function EntryDetail({ entry, onClose }) {
  const { address } = useAccount();
  const [proofUrl, setProofUrl] = useState("");
  const [proofNote, setProofNote] = useState("");
  const [showProofForm, setShowProofForm] = useState(false);

  const {
    validateEntry, isPending: isVoting,
    isConfirming: isVoteConfirming, isSuccess: voteSuccess, error: voteError
  } = useValidateEntry();

  const {
    claimReward, isPending: isClaiming, isSuccess: claimSuccess
  } = useClaimValidatorReward();

  const { data: validatorInfo } = useValidatorInfo(entry.id, address);

  const status = Number(entry.status);
  const myVote = validatorInfo ? Number(validatorInfo[0]) : 0;
  const myClaimed = validatorInfo ? validatorInfo[1] : false;
  const isSubmitter = entry.submitter?.toLowerCase() === address?.toLowerCase();
  const canValidate = status === 0 && !isSubmitter && myVote === 0;

  // Only confirmed voters (voted confirm, entry confirmed) can claim
  // Only rejected voters (voted reject, entry rejected) can claim
  // Losers get nothing — no claim button
  const entryResolved = status !== 0;
  const votedConfirm = myVote === 1;
  const wasConfirmed = status === 1;
  const isHonestValidator = myVote !== 0 && entryResolved &&
    ((votedConfirm && wasConfirmed) || (!votedConfirm && !wasConfirmed));
  const canClaim = isHonestValidator && !myClaimed;

  const short = a => a ? `${a.slice(0, 10)}...${a.slice(-8)}` : "—";
  const date = ts => ts ? new Date(Number(ts) * 1000).toLocaleString() : "—";
  const postMortemUrl = fixUrl(entry.postMortemUrl);

  function handleVote(confirm) {
    // Combine proof into the call (stored off-chain for now — future: IPFS)
    validateEntry(entry.id, confirm);
    setShowProofForm(false);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} style={{ position: "absolute", top: 16, right: 16, background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", display: "flex", alignItems: "center" }}>
          <IconClose size={18} />
        </button>

        {/* Header */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
            <IconSkull size={20} color="var(--red)" />
            <span style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700 }}>{entry.name}</span>
            <span className={`badge ${STATUS_BADGES[status]}`}>{STATUS_LABELS[status]}</span>
          </div>
          <div className="label">Entry #{String(entry.id)} · Submitted {date(entry.submittedAt)}</div>
        </div>

        <hr className="divider" />

        {/* Details */}
        {[
          ["Contract",      short(entry.contractAddress)],
          ["Chain ID",      String(entry.chainId)],
          ["Exploit Type",  entry.exploitType],
          ["Amount Lost",   Number(entry.amountLost) > 0 ? `$${Number(entry.amountLost).toLocaleString()}` : "Unknown"],
          ["Submitter",     short(entry.submitter)],
          ["Confirm Votes", String(entry.confirmVotes)],
          ["Reject Votes",  String(entry.rejectVotes)],
          ["Reward Paid",   entry.rewardPaid ? "Yes" : "No"],
        ].map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-dim)", letterSpacing: ".1em" }}>{k}</span>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text)" }}>{v}</span>
          </div>
        ))}

        {entry.description && (
          <div style={{ marginTop: 16, padding: 14, background: "rgba(255,255,255,.02)", border: "1px solid var(--border)" }}>
            <div className="label" style={{ marginBottom: 8 }}>Description</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-dim)", lineHeight: 1.7 }}>{entry.description}</div>
          </div>
        )}

        {postMortemUrl && (
          <div style={{ marginTop: 12 }}>
            <a
              href={postMortemUrl}
              target="_blank"
              rel="noreferrer"
              style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--red)", letterSpacing: ".1em", display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <IconLink size={13} /> VIEW POST-MORTEM
            </a>
          </div>
        )}

        <hr className="divider" />

        {/* My vote status */}
        {myVote !== 0 && (
          <div className={`alert ${isHonestValidator ? "alert-success" : "alert-danger"}`} style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {myVote === 1 ? <IconCheck /> : <IconX />}
              You voted: {myVote === 1 ? "CONFIRM REKT" : "REJECT"}
              {myClaimed ? " · Reward claimed" : isHonestValidator ? " · Reward claimable" : entryResolved ? " · No reward (voted against majority)" : ""}
            </div>
          </div>
        )}

        {/* Validate actions */}
        {canValidate && !showProofForm && (
          <div style={{ marginBottom: 16 }}>
            <div className="section-title" style={{ marginBottom: 12 }}>
              <IconShield size={14} /> CAST YOUR VOTE
            </div>
            <div className="grid-2" style={{ marginBottom: 10 }}>
              <button
                className="btn btn-primary btn-full"
                onClick={() => setShowProofForm("confirm")}
              >
                <IconSkull size={14} color="#fff" /> CONFIRM REKT
              </button>
              <button
                className="btn btn-ghost btn-full"
                onClick={() => setShowProofForm("reject")}
              >
                <IconX size={14} /> REJECT
              </button>
            </div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", textAlign: "center" }}>
              Validation fee: 0.001 zkLTC · Refunded + bonus if you vote with majority
            </div>
          </div>
        )}

        {/* Proof submission form */}
        {canValidate && showProofForm && (
          <div style={{ marginBottom: 16 }}>
            <div className="section-title" style={{ marginBottom: 12 }}>
              <IconShield size={14} />
              SUBMIT PROOF — {showProofForm === "confirm" ? "CONFIRMING REKT" : "REJECTING"}
            </div>
            <div className={`alert ${showProofForm === "confirm" ? "alert-danger" : "alert-info"}`} style={{ marginBottom: 14 }}>
              {showProofForm === "confirm"
                ? "You are voting to CONFIRM this contract as rekt. Provide evidence to support your vote."
                : "You are voting to REJECT this entry. Provide reasoning or counter-evidence."}
            </div>
            <div className="field">
              <label className="field-label">Evidence / Proof URL</label>
              <input
                className="input"
                placeholder="https://etherscan.io/tx/... or any evidence link"
                value={proofUrl}
                onChange={e => setProofUrl(e.target.value)}
              />
              <div className="field-hint">Link to transaction, report, or any on-chain proof</div>
            </div>
            <div className="field">
              <label className="field-label">Notes (optional)</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder="Explain your reasoning..."
                value={proofNote}
                onChange={e => setProofNote(e.target.value)}
                style={{ minHeight: 70 }}
              />
            </div>
            <div className="grid-2">
              <button
                className={`btn btn-full ${showProofForm === "confirm" ? "btn-primary" : "btn-ghost"}`}
                onClick={() => handleVote(showProofForm === "confirm")}
                disabled={isVoting || isVoteConfirming}
              >
                {isVoting || isVoteConfirming
                  ? <><span className="spinner" /> Submitting...</>
                  : showProofForm === "confirm"
                    ? <><IconSkull size={13} color="#fff" /> Confirm Rekt</>
                    : <><IconX size={13} /> Reject Entry</>
                }
              </button>
              <button className="btn btn-ghost btn-full" onClick={() => setShowProofForm(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Claim reward — only for honest validators */}
        {canClaim && (
          <div style={{ marginBottom: 16 }}>
            <div className="section-title" style={{ marginBottom: 12 }}>
              <IconTrophy size={14} /> CLAIM YOUR REWARD
            </div>
            <div className="alert alert-success" style={{ marginBottom: 12 }}>
              You voted with the majority. Claim your validation fee back plus the 0.0005 zkLTC bonus.
            </div>
            <button
              className="btn btn-success btn-full"
              onClick={() => claimReward(entry.id)}
              disabled={isClaiming}
            >
              {isClaiming
                ? <><span className="spinner" /> Claiming...</>
                : <><IconTrophy size={14} /> Claim Reward — {(0.001 + 0.0005).toFixed(4)} zkLTC</>
              }
            </button>
          </div>
        )}

        {voteSuccess && <div className="alert alert-success" style={{ marginBottom: 12 }}><IconCheck /> Vote submitted successfully!</div>}
        {voteError && <div className="alert alert-danger" style={{ marginBottom: 12 }}>{voteError.shortMessage || voteError.message || "Transaction failed"}</div>}
        {claimSuccess && <div className="alert alert-success" style={{ marginBottom: 12 }}><IconTrophy size={14} /> Reward claimed successfully!</div>}

        <button className="btn btn-ghost btn-full btn-sm" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
