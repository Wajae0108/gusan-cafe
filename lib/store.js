// 목록 → 상세 페이지로 이동할 때 다시 호출하지 않도록 브라우저에 잠시 보관
import { fetchBlogReviews } from "./kakao";
import { computeSatisfaction } from "./score";

const scoreCache = new Map(); // 페이지 이동(클라이언트 내비게이션) 동안 유지

export async function getSatisfaction(cafe) {
  if (scoreCache.has(cafe.id)) return scoreCache.get(cafe.id);
  const { total, documents } = await fetchBlogReviews(cafe);
  const result = computeSatisfaction(cafe, documents, total);
  scoreCache.set(cafe.id, result);
  return result;
}

export function saveCafes(cafes) {
  try {
    sessionStorage.setItem("gusan-cafes", JSON.stringify(cafes));
  } catch {}
}

export function loadCafe(id) {
  try {
    const list = JSON.parse(sessionStorage.getItem("gusan-cafes") ?? "[]");
    return list.find((c) => c.id === id) ?? null;
  } catch {
    return null;
  }
}

// 동시에 limit개씩만 요청
export async function mapLimit(items, limit, fn) {
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
}
