import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: {
    default: "구산역 카페 만족도",
    template: "%s | 구산역 카페 만족도",
  },
  description: "구산역 주변 카페의 블로그 방문 후기를 검색해 만족도 점수를 계산합니다.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <header className="site-header">
          <Link href="/" className="logo">
            ☕ 구산역 카페 만족도
          </Link>
          <nav>
            <Link href="/">카페 목록</Link>
            <Link href="/about">계산 방식</Link>
          </nav>
        </header>
        <main className="container">{children}</main>
        <footer className="site-footer">데이터: Kakao 로컬 · 블로그 검색 API · 점수는 후기 문장을 자동 분석한 참고용입니다.</footer>
      </body>
    </html>
  );
}
