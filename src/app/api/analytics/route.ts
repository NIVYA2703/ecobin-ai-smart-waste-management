
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const binId = url.searchParams.get("binId");

    const readingsUrl = new URL(
      `${BACKEND_URL}/sensor-readings`
    );

    if (binId) {
      readingsUrl.searchParams.set("bin_id", binId);
    }

    const [readingsResponse, collectionsResponse] =
      await Promise.all([
        fetch(readingsUrl.toString(), { cache: "no-store" }),
        fetch(`${BACKEND_URL}/collections`, {
          cache: "no-store",
        }),
      ]);

    if (!readingsResponse.ok || !collectionsResponse.ok) {
      return NextResponse.json(
        { error: "Failed to fetch analytics data from backend." },
        { status: 502 }
      );
    }

    const readingsData = await readingsResponse.json();
    const collectionsData = await collectionsResponse.json();

    const readings = readingsData.map((r: any) => ({
      id: r.id,
      binId: r.bin_id,
      fillLevel: r.fill_level,
      distanceCm: r.distance_cm,
      proximityCm: r.proximity_cm,
      lidOpen: r.lid_open,
      locked: r.locked,
      sensorHealth: r.sensor_health,
      source: r.source,
      recordedAt: r.recorded_at,
    })).reverse();

    const collections = collectionsData.map((c: any) => ({
      id: c.id,
      binId: c.bin_id,
      collectorName: c.collector_name,
      collectedAt: c.collected_at,
      fillBefore: c.fill_before,
      fillAfter: c.fill_after,
      wasteKg: c.waste_kg,
      notes: c.notes,
    }));

    return NextResponse.json({ readings, collections });
  } catch (error) {
    console.error("Analytics API error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
