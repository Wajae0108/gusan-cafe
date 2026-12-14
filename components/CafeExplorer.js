"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { findGusanStation, fetchCafesNear } from "@/lib/kakao";
import { getSatisfaction, saveCafes, mapLimit } from "@/lib/store";
import ScoreBadge from "./ScoreBadge";

const RADIUS_OPTIONS = [500, 1000, 1500];

export default function CafeExplorer() {
  // 서버에서 받아온 데이터
  const [station, setStation] = useState(null);
  const [cafes, setCafes] = useState([]);
  const [results, setResults] = useState({}); // { [cafeId]: 만족도 결과 }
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
      setFavs(JSON.parse(localStorage.getItem("gusan-favs") ?? "[]"));
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem("gusan-favs", JSON.stringify(favs));
  }, [favs]);

  // 반경이 바뀌면 카페 목록 + 리뷰 다시 가져오기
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

        // 카페마다 블로그 후기를 검색해 점수 계산 (5개씩 동시에)
        await mapLimit(list, 5, async (cafe) => {
          try {
            const r = await getSatisfaction(cafe);
            if (!cancelled) setResults((prev) => ({ ...prev, [cafe.id]: r }));
          } catch (e) {
            if (!cancelled) setResults((prev) => ({ ...prev, [cafe.id]: { error: e.message } }));
          }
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
  const visible = cafes
    .filter((c) => c.place_name.toLowerCase().includes(keyword.trim().toLowerCase()))
    .filter((c) => !onlyFav || favs.includes(c.id))
    .filter((c) => minScore === 0 || (results[c.id]?.score ?? -1) >= minScore)
    .toSorted((a, b) => {
      if (sortBy === "distance") return Number(a.distance) - Number(b.distance);
      if (sortBy === "reviews") return (results[b.id]?.reviewCount ?? -1) - (results[a.id]?.reviewCount ?? -1);
      return (results[b.id]?.score ?? -1) - (results[a.id]?.score ?? -1);
    });
  const scored = cafes.map((c) => results[c.id]?.score).filter((s) => s != null);
  const average = scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;

  return (
    <section>
      <div className="controls">
        <input
          type="search"
          placeholder="카페 이름 검색"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <select value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
          {RADIUS_OPTIONS.map((r) => (
            <option key={r} value={r}>
              반경 {r >= 1000 ? `${r / 1000}km` : `${r}m`}
            </option>
          ))}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="score">만족도 높은 순</option>
          <option value="distance">가까운 순</option>
          <option value="reviews">리뷰 많은 순</option>
        </select>
        <label className="range">
          최소 {minScore}점
          <input type="range" min="0" max="90" step="5" value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={onlyFav} onChange={(e) => setOnlyFav(e.target.checked)} /> 찜만 보기 ({favs.length})
        </label>
      </div>

      {status === "loading" && <p className="info">구산역 주변 카페를 찾는 중…</p>}
      {status === "error" && (
        <div className="info error">
          <p>{error}</p>
          <button onClick={() => setReloadKey((k) => k + 1)}>다시 시도</button>
        </div>
      )}

      {status === "ready" && (
        <>
          <div className="summary">
            <span>
              📍 {station?.name} 반경 {radius}m · 카페 <b>{cafes.length}</b>곳
            </span>
            <span>
              리뷰 분석 {done}/{cafes.length}
              {average != null && <> · 평균 만족도 <b>{average}점</b></>}
            </span>
          </div>
          <div className="progress">
            <div style={{ width: `${cafes.length ? (done / cafes.length) * 100 : 0}%` }} />
          </div>

          {visible.length === 0 ? (
            <p className="info">조건에 맞는 카페가 없습니다.</p>
          ) : (
            <ul className="grid">
              {visible.map((c, i) => {
                const r = results[c.id];
                return (
                  <li key={c.id} className="card">
                    <div className="card-top">
                      <span className="rank">{sortBy === "score" && r?.score != null ? `#${i + 1}` : ""}</span>
                      <button
                        className={favs.includes(c.id) ? "fav on" : "fav"}
                        onClick={() => toggleFav(c.id)}
                        aria-label="찜하기"
                      >
                        {favs.includes(c.id) ? "♥" : "♡"}
                      </button>
                    </div>
                    <Link href={`/cafe/${c.id}?name=${encodeURIComponent(c.place_name)}`} className="card-link">
                      <h3>{c.place_name}</h3>
                      <p className="meta">
                        {c.category_name.split(" > ").at(-1)} · {c.distance}m
                      </p>
                      <p className="addr">{c.road_address_name || c.address_name}</p>
                      {!r && <p className="pending">리뷰 분석 중…</p>}
                      {r?.error && <p className="pending">분석 실패: {r.error}</p>}
                      {r && !r.error && (
                        <div className="card-score">
                          <ScoreBadge score={r.score} />
                          <span className="small">
                            {r.grade} · 관련 후기 {r.reviewCount}건
                          </span>
                        </div>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
