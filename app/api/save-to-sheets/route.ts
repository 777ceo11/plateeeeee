import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const GAS_URL = process.env.NEXT_PUBLIC_GAS_URL;

    if (!GAS_URL) {
      return NextResponse.json({ error: "GAS_URL이 설정되지 않았습니다." }, { status: 500 });
    }

    const response = await fetch(GAS_URL, {
      method: "POST",
      body: JSON.stringify(data),
      headers: {
        "Content-Type": "application/json",
      },
    });

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Sheets Sync Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const GAS_URL = process.env.NEXT_PUBLIC_GAS_URL;

    if (!GAS_URL) {
      return NextResponse.json({ error: "GAS_URL이 설정되지 않았습니다." }, { status: 500 });
    }

    const response = await fetch(GAS_URL, {
      method: "GET",
    });

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Sheets Fetch Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
