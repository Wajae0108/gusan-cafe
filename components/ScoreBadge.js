export function toneOf(score) {
  if (score == null) return "none";
  return score >= 85 ? "great" : score >= 75 ? "good" : score >= 65 ? "ok" : "bad";
}

// 원형 점수 링 (conic-gradient)
export default function ScoreBadge({ score, size = 56 }) {
  const tone = toneOf(score);
  return (
    <div
      className={`ring ${tone}`}
      style={{ "--p": score ?? 0, "--size": `${size}px` }}
      title={score == null ? "후기 부족" : `만족도 ${score}점`}
    >
      <div className="ring-inner">
        <b>{score ?? "–"}</b>
        {score != null && size >= 80 && <small>/ 100</small>}
      </div>
    </div>
  );
}
