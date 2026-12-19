
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

export async function GET() {
  try {
    const response = await fetch(`${BACKEND_URL}/collections`, {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    const collections = data.map((c: any) => ({
      id: c.id,
      binId: c.bin_id,
      collectorName: c.collector_name,
      collectedAt: c.collected_at,
      fillBefore: c.fill_before,
      fillAfter: c.fill_after,
      wasteKg: c.waste_kg,
      notes: c.notes,
    }));

    return NextResponse.json({ collections });
  } catch (error) {
    console.error("Collections GET error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body.binId) {
      return NextResponse.json(
        { error: "binId is required" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/collections?bin_id=${encodeURIComponent(body.binId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collector_name: body.collectorName || "Ravi Kumar",
          notes: body.notes || "Collected via dashboard",
        }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json({
      bin: data.bin,
      log: {
        id: data.log.id,
        binId: data.log.bin_id,
        collectorName: data.log.collector_name,
        collectedAt: data.log.collected_at,
        fillBefore: data.log.fill_before,
        fillAfter: data.log.fill_after,
        wasteKg: data.log.waste_kg,
        notes: data.log.notes,
      },
    });
  } catch (error) {
    console.error("Collections POST error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
