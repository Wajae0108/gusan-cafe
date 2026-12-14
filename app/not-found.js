import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container notice">
      <h1>페이지를 찾을 수 없습니다</h1>
      <p>주소가 잘못되었거나 없는 카페입니다.</p>
      <Link href="/" className="btn">카페 목록으로</Link>
    </div>
  );
}
