// 리뷰 텍스트 → 만족도 점수 계산 (사전 기반 감성 분석)

export const ASPECTS = {
  taste: {
    label: "맛·메뉴",
    pos: ["맛있", "맛집", "고소", "진하", "부드럽", "달달", "촉촉", "풍미", "향긋", "신선", "존맛", "꿀맛", "바삭"],
    neg: ["맛없", "싱겁", "밍밍", "텁텁", "비리", "느끼", "시큼", "탄맛"],
  },
  mood: {
    label: "분위기·공간",
    pos: ["분위기", "아늑", "예쁘", "예뻐", "감성", "인테리어", "넓", "쾌적", "조용", "채광", "편안", "깔끔", "깨끗", "포토존", "힐링", "카공"],
    neg: ["좁", "시끄럽", "시끄러", "더럽", "지저분", "답답", "불편"],
  },
  service: {
    label: "서비스",
    pos: ["친절", "상냥", "세심", "빠르게", "금방 나"],
    neg: ["불친절", "느리", "오래 걸", "무례", "퉁명"],
  },
  price: {
    label: "가격",
    pos: ["가성비", "저렴", "합리적", "착한 가격", "혜자", "푸짐", "양이 많"],
    neg: ["비싸", "비쌈", "비싼", "양이 적"],
  },
};

const GENERAL_POS = ["추천", "재방문", "또 가", "또 올", "만족", "좋았", "좋아요", "좋은", "최고", "강추", "단골", "완벽", "훌륭"];
const GENERAL_NEG = ["실망", "아쉽", "아쉬웠", "아쉬운", "별로", "비추", "후회", "최악", "그닥"];

const NEGATION = /^.{0,6}?(지\s?않|진\s?않|지\s?못|없었|없어|없더)/;
const SPONSORED = /협찬|제공받|원고료|소정의|지원받|체험단/;

export const PRIOR = 0.6; // 리뷰가 적을 때 끌어당길 기준값(60점)
export const K = 3; // 기준값의 가중치(리뷰 3개 분량)

export function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'");
}

function countWords(text, pos, neg, hits) {
  let p = 0;
  let n = 0;
  let rest = text;
  // 부정어를 먼저 세고 지운다 ("불친절" 안의 "친절"이 긍정으로 잡히지 않도록)
  for (const w of neg) {
    const parts = rest.split(w);
    if (parts.length > 1) {
      n += parts.length - 1;
      hits.neg.push(w);
      rest = parts.join(" ");
    }
  }
  for (const w of pos) {
    let idx = rest.indexOf(w);
    while (idx !== -1) {
      const after = rest.slice(idx + w.length, idx + w.length + 10);
      if (NEGATION.test(after)) {
        n += 1;
        hits.neg.push(`${w}(부정)`);
      } else {
        p += 1;
        hits.pos.push(w);
      }
      idx = rest.indexOf(w, idx + w.length);
    }
  }
  return { p, n };
}

// 카페 이름의 핵심어("메가MGC커피 구산역점" → "메가MGC커피")
function coreName(name) {
  const core = name.replace(/\s*\S+점$/, "").replace(/\s/g, "");
  return core.length >= 2 ? core : name.replace(/\s/g, "");
}

export function analyzeReview(doc) {
  const text = stripTags(`${doc.title} ${doc.contents}`);
  const hits = { pos: [], neg: [] };
  const aspects = {};
  let pos = 0;
  let neg = 0;
  for (const [key, a] of Object.entries(ASPECTS)) {
    const { p, n } = countWords(text, a.pos, a.neg, hits);
    aspects[key] = { p, n };
    pos += p;
    neg += n;
  }
  const g = countWords(text, GENERAL_POS, GENERAL_NEG, hits);
  pos += g.p;
  neg += g.n;

  const sponsored = SPONSORED.test(text);
  const label = pos > neg ? "긍정" : neg > pos ? "부정" : "중립";
  return {
    title: stripTags(doc.title),
    snippet: stripTags(doc.contents),
    url: doc.url,
    blogname: doc.blogname,
    thumbnail: doc.thumbnail ? doc.thumbnail.replace(/^http:/, "https:") : "",
    datetime: doc.datetime,
    pos,
    neg,
    aspects,
    hits,
    sponsored,
    weight: sponsored ? 0.5 : 1, // 협찬 글은 절반만 반영
    label,
  };
}

export function gradeOf(score) {
  if (score == null) return "리뷰 부족";
  if (score >= 85) return "매우 만족";
  if (score >= 75) return "만족";
  if (score >= 65) return "보통";
  if (score >= 50) return "아쉬움";
  return "불만";
}

export function computeSatisfaction(cafe, documents, total = 0) {
  const core = coreName(cafe.place_name);
  const reviews = documents
    .filter((d) => stripTags(d.title + d.contents).replace(/\s/g, "").includes(core)) // 이 카페 이야기인 글만
    .map(analyzeReview);

  let P = 0;
  let N = 0;
  let n = 0;
  const aspectSum = Object.fromEntries(Object.keys(ASPECTS).map((k) => [k, { p: 0, n: 0 }]));
  for (const r of reviews) {
    P += r.pos * r.weight;
    N += r.neg * r.weight;
    if (r.pos + r.neg > 0) n += r.weight; // 평가 표현이 있는 후기만 신뢰도에 반영
    for (const k of Object.keys(ASPECTS)) {
      aspectSum[k].p += r.aspects[k].p * r.weight;
      aspectSum[k].n += r.aspects[k].n * r.weight;
    }
  }

  // 1) 긍정 비율(라플라스 보정)  2) 리뷰 수가 적으면 기준값(60점) 쪽으로 당김
  const sentiment = (P + 1) / (P + N + 2);
  const score = reviews.length === 0 ? null : Math.round(((n * sentiment + K * PRIOR) / (n + K)) * 100);

  const aspects = Object.entries(ASPECTS).map(([k, a]) => {
    const { p, n: neg } = aspectSum[k];
    const mentions = p + neg;
    return {
      key: k,
      label: a.label,
      mentions: Math.round(mentions * 10) / 10,
      score: mentions === 0 ? null : Math.round(((p + 1) / (mentions + 2)) * 100),
    };
  });

  return {
    score,
    stars: score == null ? null : Math.round(score / 2) / 10,
    grade: gradeOf(score),
    total,
    reviewCount: reviews.length,
    positive: reviews.filter((r) => r.label === "긍정").length,
    negative: reviews.filter((r) => r.label === "부정").length,
    neutral: reviews.filter((r) => r.label === "중립").length,
    aspects,
    reviews,
  };
}
