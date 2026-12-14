"use client";
/* eslint-disable @next/next/no-img-element -- 검색으로 얻은 외부 이미지라 도메인을 미리 알 수 없음 */

import { useState } from "react";

// 원본 → 카카오 썸네일 → 기본 그림 순서로 대체
export default function CafeImage({ image, alt, className = "" }) {
  const [step, setStep] = useState(0);
  const src = step === 0 ? image?.src : step === 1 ? image?.fallback : null;

  if (!src) {
    return (
      <div className={`img-placeholder ${className}`} aria-label={alt}>
        <span>☕</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setStep((s) => (s === 0 && image.fallback && image.fallback !== image.src ? 1 : 2))}
    />
  );
}
