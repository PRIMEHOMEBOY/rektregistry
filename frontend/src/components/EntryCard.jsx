const STATUS = ["pending", "confirmed", "rejected"];
const STATUS_LABELS = ["PENDING", "CONFIRMED REKT", "REJECTED"];
const STATUS_BADGES = ["badge-pending", "badge-confirmed", "badge-rejected"];
const EXPLOIT_CLASSES = { hack: "exploit-hack", rug: "exploit-rug", deprecated: "exploit-deprecated", scam: "exploit-scam", other: "exploit-other" };

function SkullRating({ count, max = 5 }) {
  return (
    <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} width="13" height="13" viewBox="0 0 24 24" fill={i < count ? "var(--red)" : "none"} stroke={i < count ? "var(--red)" : "var(--border)"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: i < count ? 1 : 0.3 }}>
          <path d="M12 2C7.03 2 3 6.03 3 11c0 2.97 1.45 5.6 3.68 7.22V21h10.64v-2.78C19.55 16.6 21 13.97 21 11c0-4.97-4.03-9-9-9z"/>
          <circle cx="9" cy="11" r="1.2" fill={i < count ? "var(--red)" : "var(--border)"}/><circle cx="15" cy="11" r="1.2" fill={i < count ? "var(--red)" : "var(--border)"}/>
        </svg>
      ))}
    </div>
  );
}

export default function EntryCard({ entry, onClick, animDelay = 0 }) {
  if (!entry) return null;
  const status = Number(entry.status);
  const amountLost = Number(entry.amountLost);
  const confirmVotes = Number(entry.confirmVotes);
  const rejectVotes = Number(entry.rejectVotes);
  const totalVotes = confirmVotes + rejectVotes;
  const confirmPct = totalVotes > 0 ? (confirmVotes / totalVotes) * 100 : 0;
  const short = a => a ? `${a.slice(0, 8)}...${a.slice(-6)}` : "—";
  const date = ts => ts ? new Date(Number(ts) * 1000).toLocaleDateString() : "—";
  const score = status === 1 ? 5 : confirmVotes;

  return (
    <div className={`entry-row ${STATUS[status]} fade-up`} style={{ animationDelay: `${animDelay}s`, opacity: 0, marginBottom: 8 }} onClick={onClick}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 14, fontWeight: 700, letterSpacing: ".06em" }}>{entry.name}</span>
          <span className={`badge ${STATUS_BADGES[status]}`}>{STATUS_LABELS[status]}</span>
          <span className={`exploit-tag ${EXPLOIT_CLASSES[entry.exploitType] || "exploit-other"}`}>{entry.exploitType}</span>
        </div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-dim)", marginBottom: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.description}</div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <span className="label">#{String(entry.id)}</span>
          <span className="label">{short(entry.contractAddress)}</span>
          <span className="label">Chain {String(entry.chainId)}</span>
          {amountLost > 0 && <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--red)", letterSpacing: ".1em" }}>${amountLost.toLocaleString()} LOST</span>}
          <span className="label">{date(entry.submittedAt)}</span>
        </div>
        {totalVotes > 0 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--green)", letterSpacing: ".1em" }}>{confirmVotes} CONFIRM</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--red)", letterSpacing: ".1em" }}>{rejectVotes} REJECT</span>
            </div>
            <div className="vote-bar"><div className="vote-confirm" style={{ width: `${confirmPct}%` }} /></div>
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8, flexShrink: 0 }}>
        <SkullRating count={score} />
        {entry.rewardPaid && <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--green)", letterSpacing: ".1em" }}>REWARDED</span>}
      </div>
    </div>
  );
}
