import CafeExplorer from "@/components/CafeExplorer";

// 서버 컴포넌트: 고정된 소개 부분은 서버에서 그리고, 입력·API 호출이 필요한 부분만 클라이언트 컴포넌트로
export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-inner">
          <p className="eyebrow">EUNPYEONG · GUSAN STATION · LINE 6</p>
          <h1>
            구산역 카페,
            <br />
            <em>후기</em>로 골라 마시다
          </h1>
          <p className="hero-sub">
            주변 카페마다 블로그 방문 후기를 찾아 맛 · 분위기 · 서비스 · 가격 표현을 읽고 100점 만점으로 점수를 매겼어요.
          </p>
        </div>
      </section>
      <div className="container">
        <CafeExplorer />
      </div>
    </>
  );
}
