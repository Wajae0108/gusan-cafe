"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { findGusanStation, fetchCafesNear } from "@/lib/kakao";
import { getSatisfaction, loadCafe } from "@/lib/store";
import ScoreBadge from "./ScoreBadge";

const FILTERS = ["전체", "긍정", "중립", "부정"];

export default function CafeDetail({ id }) {
  const [cafe, setCafe] = useState(null);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | missing | error
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("전체");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        // 목록에서 넘어왔으면 저장된 정보 사용, 주소로 바로 들어왔으면 다시 검색
        let found = loadCafe(id);
        if (!found) {
          const st = await findGusanStation();
          const list = await fetchCafesNear({ x: st.x, y: st.y, radius: 1500 });
          found = list.find((c) => c.id === id) ?? null;
        }
        if (cancelled) return;
        if (!found) {
          setStatus("missing");
          return;
        }
        setCafe(found);
        const r = await getSatisfaction(found);
        if (cancelled) return;
        setResult(r);
        setStatus("ready");
      } catch (e) {
        if (!cancelled) {
          setError(e.message);
          setStatus("error");
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (status === "missing") {
    return (
      <div className="info">
        <p>구산역 반경 1.5km 안에서 이 카페를 찾지 못했습니다.</p>
        <Link href="/">목록으로</Link>
      </div>
    );
  }
  if (status === "error") return <p className="info error">{error}</p>;

  const reviews = result ? result.reviews.filter((r) => filter === "전체" || r.label === filter) : [];

  return (
    <article className="detail">
      <Link href="/" className="back">
        ← 목록으로
      </Link>

      {cafe ? (
        <header className="detail-head">
          <div>
            <h1>{cafe.place_name}</h1>
            <p className="meta">
              {cafe.category_name} · 구산역에서 {cafe.distance ? `${cafe.distance}m` : "-"}
            </p>
            <p className="addr">
              {cafe.road_address_name || cafe.address_name} {cafe.phone && `· ${cafe.phone}`}
            </p>
            <a href={cafe.place_url} target="_blank" rel="noreferrer">
              카카오맵에서 보기 ↗
            </a>
          </div>
          {result && (
            <div className="detail-score">
              <ScoreBadge score={result.score} large />
              <p>
                {result.stars != null && <span className="stars">{"★".repeat(Math.round(result.stars))}</span>}{" "}
                {result.stars ?? "-"} / 5 · {result.grade}
              </p>
            </div>
          )}
        </header>
      ) : (
        <p className="info">카페 정보를 불러오는 중…</p>
      )}

      {cafe && !result && <p className="info">블로그 후기를 분석하는 중…</p>}

      {result && (
        <>
          <section className="panel">
            <h2>항목별 만족도</h2>
            <div className="aspects">
              {result.aspects.map((a) => (
                <div key={a.key} className="aspect">
                  <span className="aspect-label">{a.label}</span>
                  <div className="bar">
                    <div style={{ width: `${a.score ?? 0}%` }} />
                  </div>
                  <span className="aspect-val">{a.score == null ? "언급 없음" : `${a.score}점 (${a.mentions}회)`}</span>
                </div>
              ))}
            </div>
            <p className="small">
              검색된 블로그 글 {result.total.toLocaleString()}건 중 상위 30건 → 이 카페 이름이 들어간 후기 {result.reviewCount}건 분석 ·
              긍정 {result.positive} / 중립 {result.neutral} / 부정 {result.negative}
            </p>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>분석한 후기</h2>
              <div className="tabs">
                {FILTERS.map((f) => (
                  <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
                    {f}
                  </button>
                ))}
              </div>
            </div>
            {reviews.length === 0 && <p className="info">해당하는 후기가 없습니다.</p>}
            <ul className="reviews">
              {reviews.map((r) => (
                <li key={r.url}>
                  <div className="review-top">
                    <span className={`tag ${r.label}`}>{r.label}</span>
                    {r.sponsored && <span className="tag sponsored">협찬 ×0.5</span>}
                    <a href={r.url} target="_blank" rel="noreferrer">
                      {r.title}
                    </a>
                  </div>
                  <p className="snippet">{r.snippet}</p>
                  <p className="small">
                    {r.blogname} · {r.datetime.slice(0, 10)}
                    {r.hits.pos.length > 0 && <span className="hit pos"> +{[...new Set(r.hits.pos)].join(", ")}</span>}
                    {r.hits.neg.length > 0 && <span className="hit neg"> −{[...new Set(r.hits.neg)].join(", ")}</span>}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </article>
  );
}
