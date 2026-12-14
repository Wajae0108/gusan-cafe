import { ASPECTS, PRIOR, K } from "@/lib/score";

export const metadata = { title: "계산 방식" };

export default function AboutPage() {
  return (
    <article className="container about">
      <h1>만족도는 이렇게 계산합니다</h1>

      <section className="panel">
        <h2>1. 카페 찾기</h2>
        <p>Kakao 로컬 API로 구산역(6호선) 좌표를 찾고, 반경 500m~1.5km 안의 카페(최대 45곳)를 가까운 순으로 가져옵니다.</p>
      </section>

      <section className="panel">
        <h2>2. 방문 후기 모으기</h2>
        <p>
          Kakao는 &lsquo;방문자 리뷰&rsquo; API를 제공하지 않아서, 카페 이름으로 <b>블로그 검색</b>을 해 상위 30건을 가져옵니다. 그중
          카페 이름이 실제로 들어간 글만 후기로 인정합니다. 협찬·체험단 표시가 있는 글은 절반(×0.5)만 반영합니다.
        </p>
      </section>

      <section className="panel">
        <h2>3. 긍정·부정 표현 세기</h2>
        <p>후기 제목과 요약문에서 아래 표현을 셉니다. &ldquo;친절하지 않았다&rdquo;처럼 뒤에 부정어가 붙으면 부정으로 셉니다.</p>
        <table className="words">
          <thead>
            <tr>
              <th>항목</th>
              <th>긍정 표현</th>
              <th>부정 표현</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(ASPECTS).map((a) => (
              <tr key={a.label}>
                <td>{a.label}</td>
                <td>{a.pos.join(", ")}</td>
                <td>{a.neg.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>4. 점수 공식</h2>
        <pre className="formula">
{`긍정비율 = (긍정 수 + 1) / (긍정 수 + 부정 수 + 2)
만족도   = (후기 수 × 긍정비율 + ${K} × ${PRIOR}) / (후기 수 + ${K}) × 100`}
        </pre>
        <p>
          후기가 1~2건뿐인 카페가 100점을 받지 않도록, 후기가 적을수록 기준값 {PRIOR * 100}점 쪽으로 당깁니다. 별점은 만족도 ÷ 20입니다.
        </p>
        <ul>
          <li>85점 이상 매우 만족 · 75점 이상 만족 · 65점 이상 보통 · 50점 이상 아쉬움 · 그 아래 불만</li>
        </ul>
      </section>

      <section className="panel">
        <h2>한계</h2>
        <p>
          블로그 검색 결과는 글 전체가 아니라 짧은 요약문만 주기 때문에 점수는 참고용입니다. 블로그 후기는 대체로 긍정적이라 점수가
          높게 나오는 편이니, 카페끼리 <b>상대적으로</b> 비교하는 데 쓰세요.
        </p>
      </section>
    </article>
  );
}
