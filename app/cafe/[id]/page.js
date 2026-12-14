import { notFound } from "next/navigation";
import CafeDetail from "@/components/CafeDetail";

// 주소의 [id] 값과 ?name= 값으로 탭 제목을 만든다
export async function generateMetadata({ params, searchParams }) {
  const { id } = await params;
  const { name } = await searchParams;
  return {
    title: name ? `${name} 만족도` : `카페 #${id}`,
  };
}

export default async function CafePage({ params }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound(); // 카카오 장소 ID는 숫자뿐
  return (
    <div className="container">
      <CafeDetail id={id} />
    </div>
  );
}
