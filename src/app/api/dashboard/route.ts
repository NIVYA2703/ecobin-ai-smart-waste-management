
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:8000";

export async function GET() {
  try {
    const response = await fetch(`${BACKEND_URL}/dashboard`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "FastAPI backend request failed" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Dashboard API error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend. Check that FastAPI is running." },
      { status: 503 }
    );
  }
}
