
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

function formatEvent(e: any) {
  return {
    id: e.id,
    binId: e.bin_id,
    cameraId: e.camera_id,
    objectClass: e.object_class,
    confidence: e.confidence,
    durationSec: e.duration_sec,
    status: e.status,
    source: e.source,
    notes: e.notes,
    detectedAt: e.detected_at,
    reviewedAt: e.reviewed_at,
  };
}

export async function GET() {
  try {
    const response = await fetch(`${BACKEND_URL}/camera/events`, {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json({
      events: data.map(formatEvent),
    });
  } catch (error) {
    console.error("Events GET error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const response = await fetch(`${BACKEND_URL}/camera/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bin_id: body.binId ?? null,
        camera_id: body.cameraId || "CAM-01",
        object_class: body.objectClass || "unknown object",
        confidence: Number(body.confidence ?? 0.8),
        duration_sec: Number(body.durationSec ?? 30),
        source: body.source || "manual_upload",
        notes: body.notes || "",
      }),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json({
      event: formatEvent(data),
    }, { status: response.status });
  } catch (error) {
    console.error("Events POST error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
