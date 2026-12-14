"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { findGusanStation, fetchCafesNear } from "@/lib/kakao";
import { getSatisfaction, getImages, saveCafes, mapLimit } from "@/lib/store";
import ScoreBadge from "./ScoreBadge";
import CafeImage from "./CafeImage";

const RADIUS_OPTIONS = [500, 1000, 1500];
const SORTS = [
  { value: "score", label: "만족도순" },
  { value: "distance", label: "거리순" },
  { value: "reviews", label: "후기순" },
];

const detailHref = (c) => `/cafe/${c.id}?name=${encodeURIComponent(c.place_name)}`;
const shortCategory = (c) => c.category_name.split(" > ").at(-1);

export default function CafeExplorer() {
  // 서버에서 받아온 데이터
  const [station, setStation] = useState(null);
  const [cafes, setCafes] = useState([]);
  const [results, setResults] = useState({}); // { [cafeId]: 만족도 결과 }
  const [images, setImages] = useState({}); // { [cafeId]: 사진 목록 }
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");

  // 사용자 입력
  const [radius, setRadius] = useState(1000);
  const [keyword, setKeyword] = useState("");
  const [sortBy, setSortBy] = useState("score");
  const [minScore, setMinScore] = useState(0);
  const [onlyFav, setOnlyFav] = useState(false);
  const [favs, setFavs] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);

  // 찜 목록: 처음 한 번 localStorage에서 읽기 / 바뀔 때마다 저장
  useEffect(() => {
    try {
      // localStorage는 브라우저에만 있으므로, 서버 렌더링과 어긋나지 않게 화면이 뜬 뒤 한 번 읽는다
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFavs(JSON.parse(localStorage.getItem("gusan-favs") ?? "[]"));
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem("gusan-favs", JSON.stringify(favs));
  }, [favs]);

  // 반경이 바뀌면 카페 목록 + 리뷰 + 사진 다시 가져오기
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setStatus("loading");
      setError("");
      try {
        const st = await findGusanStation();
        const list = await fetchCafesNear({ x: st.x, y: st.y, radius });
        if (cancelled) return;
        setStation(st);
        setCafes(list);
        saveCafes(list);
        setStatus("ready");

        // 카페마다 블로그 후기·사진을 검색 (5곳씩 동시에)
        await mapLimit(list, 5, async (cafe) => {
          const [r, imgs] = await Promise.all([
            getSatisfaction(cafe).catch((e) => ({ error: e.message })),
            getImages(cafe),
          ]);
          if (cancelled) return;
          setResults((prev) => ({ ...prev, [cafe.id]: r }));
          setImages((prev) => ({ ...prev, [cafe.id]: imgs }));
        });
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
  }, [radius, reloadKey]);

  function toggleFav(id) {
    // 불변성: 기존 배열을 고치지 않고 새 배열을 만든다
    setFavs((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  }

  // 파생 데이터: state에서 계산만 하고 따로 저장하지 않음
  const done = cafes.filter((c) => results[c.id]).length;
  const scoreOf = (c) => results[c.id]?.score ?? -1;
  const visible = cafes
    .filter((c) => c.place_name.toLowerCase().includes(keyword.trim().toLowerCase()))
    .filter((c) => !onlyFav || favs.includes(c.id))
    .filter((c) => minScore === 0 || scoreOf(c) >= minScore)
    .toSorted((a, b) => {
      if (sortBy === "distance") return Number(a.distance) - Number(b.distance);
      if (sortBy === "reviews") return (results[b.id]?.reviewCount ?? -1) - (results[a.id]?.reviewCount ?? -1);
      return scoreOf(b) - scoreOf(a);
    });
  const scored = cafes.map((c) => results[c.id]?.score).filter((s) => s != null);
  const average = scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
  // TOP 3: 후기가 3건 이상인 카페 중에서
  const top3 = cafes
    .filter((c) => (results[c.id]?.reviewCount ?? 0) >= 3)
    .toSorted((a, b) => scoreOf(b) - scoreOf(a))
    .slice(0, 3);
  const finished = cafes.length > 0 && done === cafes.length;

  return (
    <>
      {/* ---------- 요약 숫자 ---------- */}
      <section className="stats">
        <div className="stat">
          <span>분석한 카페</span>
          <b>
            {done}
            <small> / {cafes.length || "–"}</small>
          </b>
        </div>
        <div className="stat">
          <span>평균 만족도</span>
          <b>{average ?? "–"}<small>점</small></b>
        </div>
        <div className="stat">
          <span>기준 위치</span>
          <b className="stat-text">{station?.name ?? "구산역"}</b>
        </div>
        <div className="stat-progress">
          <div style={{ width: `${cafes.length ? (done / cafes.length) * 100 : 0}%` }} />
        </div>
      </section>

      {/* ---------- TOP 3 ---------- */}
      {status === "ready" && top3.length === 3 && (
        <section className="top3">
          <div className="section-title">
            <h2>이 동네 베스트 3</h2>
            <span>{finished ? "분석 완료" : "분석 중 · 순위가 바뀔 수 있어요"}</span>
          </div>
          <div className="top3-grid">
            {top3.map((c, i) => (
              <Link key={c.id} href={detailHref(c)} className={`top-card top-${i + 1}`}>
                <CafeImage image={images[c.id]?.[0]} alt={c.place_name} className="top-img" />
                <div className="top-overlay" />
                <span className="top-rank">{i + 1}</span>
                <div className="top-info">
                  <p className="top-cat">{shortCategory(c)} · {c.distance}m</p>
                  <h3>{c.place_name}</h3>
                  <p className="top-grade">
                    {results[c.id].grade} · 후기 {results[c.id].reviewCount}건
                  </p>
                </div>
                <div className="top-score">
                  <ScoreBadge score={results[c.id].score} size={64} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- 필터 바 ---------- */}
      <div className="toolbar">
        <div className="search">
          <span aria-hidden>⌕</span>
          <input
            type="search"
            placeholder="카페 이름으로 찾기"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
        <div className="seg">
          {RADIUS_OPTIONS.map((r) => (
            <button key={r} className={radius === r ? "on" : ""} onClick={() => setRadius(r)}>
              {r >= 1000 ? `${r / 1000}km` : `${r}m`}
            </button>
          ))}
        </div>
        <div className="seg">
          {SORTS.map((s) => (
            <button key={s.value} className={sortBy === s.value ? "on" : ""} onClick={() => setSortBy(s.value)}>
              {s.label}
            </button>
          ))}
        </div>
        <label className="range">
          <span>{minScore === 0 ? "점수 전체" : `${minScore}점 이상`}</span>
          <input type="range" min="0" max="90" step="5" value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} />
        </label>
        <button className={`chip ${onlyFav ? "on" : ""}`} onClick={() => setOnlyFav((v) => !v)}>
          ♥ 찜 {favs.length}
        </button>
      </div>

      {status === "error" && (
        <div className="notice error">
          <p>{error}</p>
          <button className="btn" onClick={() => setReloadKey((k) => k + 1)}>
            다시 시도
          </button>
        </div>
      )}

      {/* ---------- 카드 목록 ---------- */}
      {status === "loading" && (
        <ul className="grid">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="card skeleton">
              <div className="card-media" />
              <div className="card-body">
                <div className="sk-line w60" />
                <div className="sk-line w40" />
              </div>
            </li>
          ))}
        </ul>
      )}

      {status === "ready" &&
        (visible.length === 0 ? (
          <div className="notice">조건에 맞는 카페가 없어요. 필터를 바꿔 보세요.</div>
        ) : (
          <ul className="grid">
            {visible.map((c, i) => {
              const r = results[c.id];
              const fav = favs.includes(c.id);
              return (
                <li key={c.id} className="card">
                  <Link href={detailHref(c)} className="card-link">
                    <div className="card-media">
                      {images[c.id] ? (
                        <CafeImage image={images[c.id][0]} alt={c.place_name} className="card-img" />
                      ) : (
                        <div className="shimmer" />
                      )}
                      {sortBy === "score" && r?.score != null && <span className="card-rank">#{i + 1}</span>}
                      <span className="card-dist">{c.distance}m</span>
                    </div>
                    <div className="card-body">
                      <div className="card-text">
                        <p className="card-cat">{shortCategory(c)}</p>
                        <h3>{c.place_name}</h3>
                        {!r && <p className="card-sub muted">후기 분석 중…</p>}
                        {r?.error && <p className="card-sub muted">분석 실패</p>}
                        {r && !r.error && (
                          <p className="card-sub">
                            <span className={`grade ${r.score == null ? "none" : ""}`}>{r.grade}</span> · 후기 {r.reviewCount}건
                          </p>
                        )}
                      </div>
                      {r && !r.error && <ScoreBadge score={r.score} />}
                    </div>
                  </Link>
                  <button
                    className={`fav ${fav ? "on" : ""}`}
                    onClick={() => toggleFav(c.id)}
                    aria-label={fav ? "찜 해제" : "찜하기"}
                  >
                    {fav ? "♥" : "♡"}
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
    </>
  );
}
