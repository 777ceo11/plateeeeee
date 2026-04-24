import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";

export async function POST(req: Request) {
  try {
    const { sections, carTitle } = await req.json();
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    const google = createGoogleGenerativeAI({
      apiKey: apiKey,
      baseURL: "https://generativelanguage.googleapis.com/v1beta",
    });

    const promptText = `
      You are a professional PDF report designer. Your task is to generate a beautiful, 2-page HTML/CSS report for a vehicle analysis based on the provided data.
      The design MUST strictly follow the aesthetic of the provided reference images (clean, premium, grid-based, rounded corners, specific color coding).

      [Data Sections]
      ${sections.map((s: any) => `[${s.title}]\n${s.value}`).join("\n\n")}

      [Design Requirements]
      - Use Tailwind CSS (via CDN) for styling.
      - Page 1:
        - Title: "${carTitle} 리포트"
        - Sections: 차량 기본 정보 (Table), 매력도 지수 (5 boxes), 구매해야 할 이유 (Green box), 구매하지 말아야 할 이유 (Red box), 결론 코멘트 (Dark Navy box).
      - Page 2:
        - Title: "${carTitle} 상세 분석 리포트"
        - Sections: 가격 분석 및 부대비용 (Grid with analysis text and cost table), 보험이력 정밀 분석 (Cards), 중대 리콜 및 정비 정보 (Cards), 구매 전략 (Dark box), 현실 실차 체크리스트 (3-column checklist).
      - Use professional Korean typography.
      - Ensure each page fits on an A4 size (approx 210mm x 297mm).
      - Output ONLY the raw HTML code starting with <!DOCTYPE html>.
    `;

    const { text } = await generateText({
      model: google("gemini-3.1-flash-lite-preview"),
      messages: [{ role: "user", content: promptText }],
    });

    const cleanedHtml = text.replace(/```html|```/g, "").trim();
    return Response.json({ html: cleanedHtml });
  } catch (error: any) {
    console.error("PDF HTML Generation Error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
