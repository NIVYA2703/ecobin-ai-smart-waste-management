
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    const response = await fetch(`${BACKEND_URL}/simulate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: body.action || "tick",
        bin_id: body.binId ?? null,
        amount: Number(body.amount ?? 10),
        present: body.present !== false,
        faulty: body.faulty !== false,
        off: body.off ?? false,
        camera_id: body.cameraId || "CAM-01",
        object_class: body.objectClass || "bag / box (simulated)",
        confidence: Number(body.confidence ?? 0.85),
        duration_sec: Number(body.durationSec ?? 35),
      }),
      cache: "no-store",
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Simulation API error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
