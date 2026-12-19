
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

export async function GET() {
  try {
    const response = await fetch(`${BACKEND_URL}/`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json(
        { ok: false },
        { status: 503 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Health check error:", error);

    return NextResponse.json(
      { ok: false },
      { status: 503 }
    );
  }
}
