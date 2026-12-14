// 목록 → 상세 페이지로 이동할 때 다시 호출하지 않도록 브라우저에 잠시 보관
import { fetchBlogReviews, fetchCafeImages } from "./kakao";
import { computeSatisfaction } from "./score";

const scoreCache = new Map(); // 페이지 이동(클라이언트 내비게이션) 동안 유지
const imageCache = new Map();

export async function getImages(cafe) {
  if (imageCache.has(cafe.id)) return imageCache.get(cafe.id);
  let images = [];
  try {
    images = await fetchCafeImages(cafe);
    // 고화질 원본 → 가로 사진 순으로 앞에 (카드 대표 사진이 선명하도록)
    const rank = (i) => (i.original ? 0 : 2) + (i.landscape ? 0 : 1);
    images = images.toSorted((a, b) => rank(a) - rank(b));
  } catch {
    // 사진이 없어도 점수 계산은 계속
  }
  imageCache.set(cafe.id, images);
  return images;
}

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
