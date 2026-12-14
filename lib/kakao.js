// Kakao 검색 API 호출 모듈 (브라우저 전용)
// 이 프로젝트의 키는 "JavaScript 키"라서 브라우저에서, Kakao 콘솔에 등록된 도메인에서만 동작합니다.
// 로컬: http://localhost:5173 / 배포: Vercel 도메인(https://xxx.vercel.app)을 콘솔에 등록해야 합니다.

const BASE = "https://dapi.kakao.com";

// 구산역(6호선) 좌표 — 역 검색이 실패했을 때 쓰는 기본값
export const GUSAN_FALLBACK = { name: "구산역 6호선", x: "126.917339", y: "37.611455" };

export async function kakaoGet(path, params) {
  const key = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
  if (!key) {
    throw new Error("NEXT_PUBLIC_KAKAO_JS_KEY 환경변수가 없습니다. .env.local 또는 Vercel 환경변수를 확인하세요.");
  }
  const url = new URL(path, BASE);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));

  const res = await fetch(url, {
    headers: {
      Authorization: `KakaoAK ${key}`,
      KA: `sdk/1.0 os/javascript lang/ko origin/${window.location.origin}`,
    },
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      message = (await res.json()).message ?? message;
    } catch {}
    if (message.includes("domain mismatched")) {
      throw new Error(
        `Kakao 콘솔에 현재 도메인(${window.location.origin})이 등록되어 있지 않습니다. ` +
          "Kakao Developers > 앱 > 플랫폼 > Web 사이트 도메인에 추가하세요."
      );
    }
    throw new Error(`Kakao API 오류: ${message}`);
  }
  return res.json();
}

// 구산역 좌표 찾기
export async function findGusanStation() {
  const data = await kakaoGet("/v2/local/search/keyword.json", {
    query: "구산역",
    category_group_code: "SW8",
    size: 1,
  });
  const st = data.documents[0];
  return st ? { name: st.place_name, x: st.x, y: st.y } : GUSAN_FALLBACK;
}

// 반경 내 카페(CE7) 최대 45곳 (15개 × 3페이지)
export async function fetchCafesNear({ x, y, radius }) {
  const cafes = [];
  for (let page = 1; page <= 3; page++) {
    const data = await kakaoGet("/v2/local/search/category.json", {
      category_group_code: "CE7",
      x,
      y,
      radius,
      sort: "distance",
      size: 15,
      page,
    });
    cafes.push(...data.documents);
    if (data.meta.is_end) break;
  }
  return cafes;
}

// 매장 사진 검색 — 다른 사이트 표시를 막는 이미지(네이버)나 http 주소는 카카오 썸네일로 대체
const HOTLINK_BLOCKED = /pstatic\.net|naver\.net|naver\.com/;
const bigThumb = (url) => url?.replace(/\/argon\/[^/]+\//, "/argon/0x200_85_hr/").replace(/^http:/, "https:");

export async function fetchCafeImages(cafe, size = 15) {
  const query = cafe.place_name.includes("구산") ? cafe.place_name : `${cafe.place_name} 은평`;
  const data = await kakaoGet("/v2/search/image", { query, sort: "accuracy", size });
  return data.documents.map((d) => {
    const fallback = bigThumb(d.thumbnail_url);
    const usable = d.image_url.startsWith("https://") && !HOTLINK_BLOCKED.test(d.image_url);
    return {
      src: usable ? d.image_url : fallback,
      fallback,
      link: d.doc_url,
      landscape: d.width >= d.height,
      original: usable, // 고화질 원본을 그대로 쓸 수 있는지
    };
  });
}

// 블로그 방문 후기 검색 — 카카오는 "방문자 리뷰" API를 제공하지 않으므로 블로그 후기를 리뷰로 사용
export async function fetchBlogReviews(cafe) {
  const query = cafe.place_name.includes("구산") ? cafe.place_name : `${cafe.place_name} 은평`;
  const data = await kakaoGet("/v2/search/blog", { query, sort: "accuracy", size: 30 });
  return { total: data.meta.total_count, documents: data.documents };
}
