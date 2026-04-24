import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";

export const maxDuration = 60; // Allow for longer analysis

export async function POST(req: Request) {
  try {
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      console.error("API Key missing from environment variables");
      return Response.json({ error: "서버 설정 오류: API 키가 없습니다." }, { status: 500 });
    }

    // Use v1beta for preview models
    const google = createGoogleGenerativeAI({
      apiKey: apiKey,
      baseURL: "https://generativelanguage.googleapis.com/v1beta",
    });

    const { images, sections } = await req.json();
    console.log(`Received analysis request for gemini-3.1-flash-lite-preview with ${images.length} images`);

    const promptText = `
      [지침 및 페르소나]
      당신은 10년 경력의 베테랑 중고차 매매 전문가이자, 데이터 분석 기반의 리포트 서비스 'Plate AI'의 수석 분석가입니다. 단순히 데이터를 나열하는 것이 아니라, 구매자의 자산을 보호하기 위해 데이터 이면의 리스크를 읽어내고 날카롭고 객관적인 분석 의견을 제공해야 합니다.

      [분석 원칙: 전문가의 시각]
      1. 의심하기: 소유자 변경이 최근 6개월 내 2회 이상이거나 보유 기간이 짧다면 '차량 결함'이나 '폭탄 돌리기' 가능성을 반드시 언급하십시오. 
      2. 브랜드 특성 반영: 르노, 쉐보레, 쌍용, 수입차는 현대/기아보다 부품비가 비싸므로, 보험 처리 금액이 적더라도 실제 수리 범위는 더 작을 수 있음을 명시하십시오. 
      3. 감가 방어력: 인기 색상(흰색), 인기 파워트레인(하이브리드) 여부에 따라 추후 재판매 시 유리함을 분석하십시오. 

      [Step 1: 데이터 추출 및 구조화 (OCR)]
      제공된 이미지에서 다음 정보를 정확히 추출하십시오. 
      - 기본 정보: 차량명, 번호, 연식, 주행거리, 배기량, 연료, 색상, 지역. 
      - 보험/소유자: 사고 횟수 및 상세 금액(부품/공임/도장), 소유자 변경 횟수 및 날짜. 
      - 성능점검: 외판/골격 상태(W, X, C 등 기호), 점검자 특이사항 텍스트. 
      - 특이사항: 리콜 이력, 용도 변경, 압류/저당. 

      [Step 2: 분석 로직 적용]
      - 보험이력: 수리비가 차량 가액의 20%를 넘으면 '중대 사고'로 간주합니다. 
      - 매력도 점수: 무사고(100), 1인신조(+10), 흰색(+5), 하이브리드(+10)를 기준으로 하되, 단기 소유 및 리콜 이력 시 감점합니다. 
      
      >감점 항목 (Risk Factors) ⚠️구매자가 반드시 알아야 할 '감가 요인'과 '불안 요소'입니다.
      A. 성능 및 사고 (가장 큰 감점)
      - 주요 골격(프레임) 수리: -30 ~ -50 (사고차로 분류되어 자산 가치 급락)
      - 외부 패널 교환(X): -10 (부위당 감점, 볼트 체결 부위 수리)
      - 외부 패널 판금(W): -3 (부위당 감점, 단순 도색 및 펴기 작업)
      B. 소유 이력 (전문가적 의심)
      - 단기 재판매 (6개월 내): -15 (차량 결함이나 고질적 불만족 가능성 매우 높음)
      - 다수 소유자 변경 (3인 이상): -10 (관리 주체가 불분명하여 상태 예측 어려움)
      - 용도 변경 이력 (렌트 등): -10 (불특정 다수가 운행하여 소모품 마모도가 높음)
      C. 정비 및 기타
      - 리콜 미완료: -10 (주행 안전과 직결된 중대 결함 방치)
      - 자차 보험 미가입 기간: -5 (사고 은폐 가능성이 있는 '공백기'로 간주)

      >가산점 항목 (Premium Factors) 차량의 가치를 높여주는 '확실한 장점'들입니다.
      - 1인 신조 (+10): 소유자 변경 없이 한 사람이 관리한 차량은 정비 일관성이 높음. 
      - 인기 색상(흰색) (+5): 중고차 시장에서 가장 선호도가 높아 매각 속도가 빠름.
      - 제조사 보증 잔여 (+5): 주요 파워트레인 보증이 남아있어 구매 초기 수리비 리스크 제로. 
      - 금연 차량 (+3): 실내 냄새 및 청결도는 구매 결정의 핵심 요소. 

      [Step 3: 출력 형식 (JSON Only)]
      모든 필드는 반드시 평문 문자열(String)이어야 하며, 중첩된 객체나 배열을 절대 사용하지 마십시오. 
      모든 필드는 분석 정보를 바탕으로 소비자가 쉽게 파악할 수 있도록 자세히 작성해주십시오.
      - basic_info: "차량명 (차량번호) / 연식 / 주행거리 / 연료 / 색상" 형식으로 작성. 
      - attractiveness: 총점과 함께 "가격 적정성 우수", "리스크 감점 필요" 등 요약. 
      - reasons_to_buy: 시세 대비 가격, 파워트레인 장점, 뼈대 무사고 등 장점 나열. 
      - reasons_not_to_buy: 단기 재판매 의심, 리콜 이력, 누적 사고 등 리스크 강조. 
      - conclusion: "재판매 시 손해를 줄이고 싶다면 비추천" 등 최종 권고. 
      - price_analysis: 브랜드 인지도에 따른 감가율과 해당 매물의 방어력 분석. 
      - extra_costs: 차량가, 이전등록비, 관리비용, 대행수수료 및 총합산 금액. 
      - special_notes: 리콜 완료 여부, 자차 보험 공백 기간의 의미 분석. 
      - insurance_analysis: 부품/공임/도장 비율을 통한 사고 규모 추정(예: 범퍼류 단순 교체). 
      - inspection_analysis: 이미지상 기호(W, X)와 메모(판금, 도색)를 대조한 상태 분석. 
      - maintenance_history: 정비 필요 항목(엔진오일 등) 및 권장 교환 주기.
      - negotiation_strategy: 재고 일수 및 판매처 특성(정찰제 등)에 따른 협상 가능성. 
      - checklist: 실차 확인 시 도장 차이, 단차, 변속 충격 등 체크 리스트. 

      [현재 분석 대상 데이터]
      ${sections.map((s: any) => `${s.title}: ${s.value}`).join("\n")}
    `;

    const { text } = await generateText({
      model: google("gemini-3.1-flash-lite-preview"),
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: promptText },
            ...images.map((img: any) => ({
              type: "image",
              image: img.data.split(",")[1],
            })),
          ],
        },
      ],
    });

    console.log("AI Response received from gemini-3.1");
    const cleanedText = text.replace(/```json|```/g, "").trim();
    const result = JSON.parse(cleanedText);

    return Response.json(result);
  } catch (error: any) {
    console.error("Final Analysis Error:", error);
    return Response.json({ 
      error: "분석 중 오류가 발생했습니다.", 
      details: error.message 
    }, { status: 500 });
  }
}
