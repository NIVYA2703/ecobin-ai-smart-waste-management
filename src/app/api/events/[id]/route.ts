
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

type Context = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  req: Request,
  { params }: Context
) {
  try {
    const { id } = await params;
    const body = await req.json();

    if (!["confirmed", "rejected"].includes(body.status)) {
      return NextResponse.json(
        { error: "Status must be confirmed or rejected." },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/camera/events/${id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: body.status,
          notes: body.notes ?? null,
        }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, {
        status: response.status,
      });
    }

    const e = data;

    return NextResponse.json({
      event: {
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
      },
    });
  } catch (error) {
    console.error("Event review error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
