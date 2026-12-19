
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

export async function GET() {
  try {
    const response = await fetch(`${BACKEND_URL}/bins`, {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json({ bins: data });
  } catch (error) {
    console.error("Bins GET error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body.name || !body.code) {
      return NextResponse.json(
        { error: "name and code required" },
        { status: 400 }
      );
    }

    const response = await fetch(`${BACKEND_URL}/bins`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: body.code,
        name: body.name,
        location_name: body.locationName || "Campus",
        lat: Number(body.lat ?? 12.9716),
        lng: Number(body.lng ?? 77.5946),
        capacity_litres: Number(body.capacityLitres ?? 120),
        fill_level: Number(body.fillLevel ?? 10),
        zone: body.zone || "Central",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json({ bin: data });
  } catch (error) {
    console.error("Bins POST error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
