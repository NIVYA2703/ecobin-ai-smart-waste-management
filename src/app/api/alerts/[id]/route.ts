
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
    const { status } = await req.json();

    if (!["open", "acknowledged", "resolved"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid alert status" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/alerts/${id}?status=${encodeURIComponent(status)}`,
      {
        method: "PATCH",
        cache: "no-store",
      }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Update alert error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
