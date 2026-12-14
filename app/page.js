import CafeExplorer from "@/components/CafeExplorer";

// 서버 컴포넌트: 고정된 소개 부분은 서버에서 그리고, 입력·API 호출이 필요한 부분만 클라이언트 컴포넌트로
export default function HomePage() {
  return (
    <>
      <section className="hero">
        <h1>구산역 근처 카페, 후기로 매긴 만족도</h1>
        <p>
          6호선 구산역 주변 카페를 찾고, 카페마다 블로그 방문 후기를 검색해 긍정·부정 표현을 세어 100점 만점으로 점수를 매깁니다.
        </p>
      </section>
      <CafeExplorer />
    </>
  );
}
