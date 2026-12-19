
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://127.0.0.1:8000";

type Context = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_: Request, { params }: Context) {
  try {
    const { id } = await params;

    const response = await fetch(`${BACKEND_URL}/bins/${id}`, {
      method: "DELETE",
      cache: "no-store",
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Delete bin error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}

export async function PATCH(req: Request, { params }: Context) {
  try {
    const { id } = await params;
    const body = await req.json();

    const response = await fetch(`${BACKEND_URL}/bins/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Update bin error:", error);

    return NextResponse.json(
      { error: "Cannot connect to EcoBin AI backend." },
      { status: 503 }
    );
  }
}
