# 구산역 카페 만족도

구산역(6호선) 주변 카페를 Kakao 로컬 API로 찾고, 카페마다 블로그 방문 후기를 검색해 긍정·부정 표현으로 만족도(100점)를 계산하는 Next.js 앱입니다.

## 로컬 실행

```bash
npm install
npm run dev   # http://localhost:5173 (Kakao 콘솔에 등록된 도메인이라 포트 고정)
```

`.env.local`

```
NEXT_PUBLIC_KAKAO_JS_KEY=발급받은_JavaScript_키
```

## Vercel 배포

1. GitHub에 push → Vercel에서 **Add New Project**로 저장소 가져오기 (또는 `npx vercel`)
2. Vercel 프로젝트 **Settings → Environment Variables**에 `NEXT_PUBLIC_KAKAO_JS_KEY` 추가 후 재배포
3. **Kakao Developers → 내 애플리케이션 → 플랫폼 → Web → 사이트 도메인**에 배포 주소 추가
   (예: `https://gusan-cafe.vercel.app`). 추가하지 않으면 화면에 "도메인이 등록되어 있지 않습니다" 오류가 뜹니다.

## 구조

| 경로 | 역할 |
| --- | --- |
| `app/page.js` | 홈 (서버 컴포넌트) + `CafeExplorer` |
| `app/cafe/[id]/page.js` | 카페 상세 — 동적 라우트, `generateMetadata`, `notFound()` |
| `app/about/page.js` | 점수 계산 방식 |
| `app/loading.js`, `error.js`, `not-found.js` | 로딩 / 에러 / 404 화면 |
| `components/CafeExplorer.js` | 검색·정렬·필터·찜 (`'use client'`, useState, useEffect) |
| `components/CafeDetail.js` | 항목별 점수, 후기 목록 |
| `lib/kakao.js` | Kakao API 호출 |
| `lib/score.js` | 만족도 계산 |
