"use client"; // 에러 화면은 클라이언트 컴포넌트여야 한다

export default function Error({ error, retry }) {
  return (
    <div className="container notice error">
      <h1>문제가 생겼습니다</h1>
      <p>{error instanceof Error ? error.message : "알 수 없는 오류"}</p>
      <button className="btn" onClick={() => retry()}>다시 시도</button>
    </div>
  );
}
