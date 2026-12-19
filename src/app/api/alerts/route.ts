
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

export async function GET() {
  try {
    const response = await fetch(`${BACKEND_URL}/alerts`, {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    const alerts = data.map((alert: any) => ({
      id: alert.id,
      binId: alert.bin_id,
      type: alert.type,
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
      status: alert.status,
      createdAt: alert.created_at,
      resolvedAt: alert.resolved_at,
    }));

    return NextResponse.json({ alerts });
  } catch (error) {
    console.error("Alerts API error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
