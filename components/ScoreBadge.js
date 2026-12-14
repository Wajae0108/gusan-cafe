export default function ScoreBadge({ score, large = false }) {
  if (score == null) return <span className={`badge none ${large ? "large" : ""}`}>-</span>;
  const tone = score >= 85 ? "great" : score >= 75 ? "good" : score >= 65 ? "ok" : "bad";
  return (
    <span className={`badge ${tone} ${large ? "large" : ""}`}>
      {score}
      <small>점</small>
    </span>
  );
}
