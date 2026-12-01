// 기획 후보는 원문을 어떻게 보여줄지 정해요. 이 문구를 제품 정보나 카드의 사실로 붙이지 않아요.
const lines = (value) => [...new Set([].concat(value || []).flatMap((item) => String(item).split('\n'))
  .map((line) => line.replace(/^\s*[-*]\s+/, '').trim()).filter(Boolean))];

function officePdfIdeas(values = {}) {
  const features = lines(values['주요 특징']);
  const usage = lines(values['사용 방법']);
  const from = (facts, i) => facts.length ? facts[i % facts.length] : null;
  return {
    features: [
      { title: '대표 특징 한 장', direction: '가장 구체적인 특징을 한 문장과 한 가지 시각 요소로 보여줘요.', evidence: from(features, 0) },
      { title: '제품 디테일 확대', direction: '원문에 있는 형태나 제형의 디테일을 확대하고, 근거가 부족하면 문장과 여백으로 설명해요.', evidence: from(features, 1) },
      { title: '궁금한 점에 바로 답하기', direction: '독자가 제품에 관해 할 질문 하나를 골라 자료에 있는 사실로 답해요.', evidence: from(features, 2) },
    ],
    usage: usage.length ? [
      { title: '자료에 적힌 순서', direction: '자료가 제시한 실제 순서를 단계로 나눠요. 순서가 없으면 번호 없이 보여줘요.', evidence: usage[0] },
      { title: '한 동작 자세히', direction: '원문에 나온 동작 하나를 크게 보여주고, 쓰는 양이나 횟수는 근거가 있을 때만 써요.', evidence: from(usage, 1) },
      { title: '짧은 사용 안내', direction: '자료의 방법을 한 줄 안내와 간단한 그림으로 풀어요.', evidence: from(usage, 2) },
    ] : [
      { title: '자료에서 확인한 구성', direction: '사용법 대신 원문에서 확인한 제품 구성이나 용기 특징을 소개해요.', evidence: from(features, 0) },
      { title: '제품 사진의 디테일', direction: '원본 사진이 있으면 보이는 디테일을 보여줘요. 사진이 없으면 원문 문장을 활용해요.', evidence: from(features, 1) },
      { title: '제품 한 줄 요약', direction: '사용 순서나 효과를 추측하지 않고 자료의 소개 내용을 간단한 문장으로 정리해요.', evidence: from(features, 2) },
    ],
    usage_missing: !usage.length,
  };
}

module.exports = { officePdfIdeas };
