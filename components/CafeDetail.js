"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { findGusanStation, fetchCafesNear } from "@/lib/kakao";
import { getSatisfaction, getImages, loadCafe } from "@/lib/store";
import ScoreBadge, { toneOf } from "./ScoreBadge";
import CafeImage from "./CafeImage";

const FILTERS = ["전체", "긍정", "중립", "부정"];
const ASPECT_ICON = { taste: "☕", mood: "🛋️", service: "🙋", price: "💰" };

export default function CafeDetail({ id }) {
  const [cafe, setCafe] = useState(null);
  const [result, setResult] = useState(null);
  const [images, setImages] = useState([]);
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
        const [r, imgs] = await Promise.all([getSatisfaction(found), getImages(found)]);
        if (cancelled) return;
        setResult(r);
        setImages(imgs);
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
      <div className="notice">
        <p>구산역 반경 1.5km 안에서 이 카페를 찾지 못했어요.</p>
        <Link href="/" className="btn">
          목록으로
        </Link>
      </div>
    );
  }
  if (status === "error") return <div className="notice error">{error}</div>;

  const reviews = result ? result.reviews.filter((r) => filter === "전체" || r.label === filter) : [];
  const count = (f) => (f === "전체" ? result?.reviews.length : result?.reviews.filter((r) => r.label === f).length) ?? 0;

  return (
    <article className="detail">
      {/* ---------- 배너 ---------- */}
      <header className="banner">
        <div className="banner-bg">{images[0] && <CafeImage image={images[0]} alt="" className="banner-img" />}</div>
        <div className="banner-shade" />
        <div className="banner-content">
          <Link href="/" className="back">
            ← 전체 카페
          </Link>
          {cafe ? (
            <div className="banner-row">
              <div>
                <p className="eyebrow">{cafe.category_name.split(" > ").slice(1).join(" · ")}</p>
                <h1>{cafe.place_name}</h1>
                <p className="banner-addr">
                  {cafe.road_address_name || cafe.address_name}
                  {cafe.distance && ` · 구산역 ${cafe.distance}m`}
                  {cafe.phone && ` · ${cafe.phone}`}
                </p>
                <div className="banner-actions">
                  <a className="btn light" href={cafe.place_url} target="_blank" rel="noreferrer">
                    카카오맵 ↗
                  </a>
                  <a
                    className="btn ghost"
                    href={`https://map.kakao.com/link/to/${encodeURIComponent(cafe.place_name)},${cafe.y},${cafe.x}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    길찾기
                  </a>
                </div>
              </div>
              <div className="banner-score">
                {result ? (
                  <>
                    <ScoreBadge score={result.score} size={128} />
                    <p className={`grade-pill ${toneOf(result.score)}`}>{result.grade}</p>
                    {result.stars != null && (
                      <p className="stars">
                        <span style={{ "--w": `${(result.stars / 5) * 100}%` }}>★★★★★</span> {result.stars}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="ring-loading">분석 중…</div>
                )}
              </div>
            </div>
          ) : (
            <div className="sk-line w40 dark" />
          )}
        </div>
      </header>

      {/* ---------- 사진 ---------- */}
      {images.length > 1 && (
        <section className="gallery">
          {/* 큰 사진 1장이 4칸을 차지하므로 9장 또는 5장이면 빈칸 없이 채워진다 */}
          {images.slice(0, images.length >= 9 ? 9 : 5).map((img, i) => (
            <a key={i} href={img.link} target="_blank" rel="noreferrer" className={`g-item ${i === 0 ? "wide" : ""}`}>
              <CafeImage image={img} alt={`${cafe?.place_name} 사진 ${i + 1}`} />
            </a>
          ))}
        </section>
      )}

      {result && (
        <div className="detail-cols">
          {/* ---------- 항목별 ---------- */}
          <section className="panel">
            <h2>항목별 만족도</h2>
            <div className="aspects">
              {result.aspects.map((a) => (
                <div key={a.key} className="aspect">
                  <span className="aspect-icon">{ASPECT_ICON[a.key]}</span>
                  <div className="aspect-main">
                    <div className="aspect-row">
                      <span>{a.label}</span>
                      <b>{a.score == null ? "언급 없음" : `${a.score}점`}</b>
                    </div>
                    <div className="bar">
                      <div className={toneOf(a.score)} style={{ width: `${a.score ?? 0}%` }} />
                    </div>
                    <span className="muted small">{a.mentions}번 언급</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="sentiment">
              <div className="sent-bar">
                {["positive", "neutral", "negative"].map((k) => (
                  <div key={k} className={k} style={{ flex: result[k] || 0 }} />
                ))}
              </div>
              <p className="small muted">
                긍정 {result.positive} · 중립 {result.neutral} · 부정 {result.negative} — 블로그 글 {result.total.toLocaleString()}건 중 상위
                30건에서 이 카페 이야기 {result.reviewCount}건 분석
              </p>
            </div>
          </section>

          {/* ---------- 후기 ---------- */}
          <section className="panel">
            <div className="panel-head">
              <h2>분석한 후기</h2>
              <div className="seg small-seg">
                {FILTERS.map((f) => (
                  <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
                    {f} {count(f)}
                  </button>
                ))}
              </div>
            </div>
            {reviews.length === 0 && <p className="muted">해당하는 후기가 없어요.</p>}
            <ul className="reviews">
              {reviews.map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noreferrer" className="review">
                    {r.thumbnail ? (
                      <CafeImage image={{ src: r.thumbnail }} alt="" className="review-thumb" />
                    ) : (
                      <div className="review-thumb img-placeholder">
                        <span>✍️</span>
                      </div>
                    )}
                    <div className="review-body">
                      <div className="review-top">
                        <span className={`tag ${r.label}`}>{r.label}</span>
                        {r.sponsored && <span className="tag sponsored">협찬 ×0.5</span>}
                        <b>{r.title}</b>
                      </div>
                      <p className="snippet">{r.snippet}</p>
                      <p className="small muted">
                        {r.blogname} · {r.datetime.slice(0, 10)}
                      </p>
                      <div className="hits">
                        {[...new Set(r.hits.pos)].map((w) => (
                          <span key={`p${w}`} className="hit pos">
                            {w}
                          </span>
                        ))}
                        {[...new Set(r.hits.neg)].map((w) => (
                          <span key={`n${w}`} className="hit neg">
                            {w}
                          </span>
                        ))}
                      </div>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </article>
  );
}
