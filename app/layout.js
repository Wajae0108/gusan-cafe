import Link from "next/link";
import { Noto_Serif_KR } from "next/font/google";
import "./globals.css";

const serif = Noto_Serif_KR({
  weight: ["700", "900"],
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata = {
  title: {
    default: "구산역 카페 만족도",
    template: "%s | 구산역 카페 만족도",
  },
  description: "구산역 주변 카페의 블로그 방문 후기를 검색해 만족도 점수를 계산합니다.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko" className={serif.variable}>
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        <header className="site-header">
          <Link href="/" className="logo">
            <span className="logo-mark">G</span>
            <span>
              Gusan <b>Café</b> Score
            </span>
          </Link>
          <nav>
            <Link href="/">카페</Link>
            <Link href="/about">계산 방식</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>데이터 · Kakao 로컬 / 블로그 / 이미지 검색 API</p>
          <p>점수는 블로그 후기 문장을 자동 분석한 참고용이에요. 사진 저작권은 각 출처에 있습니다.</p>
        </footer>
      </body>
    </html>
  );
}
