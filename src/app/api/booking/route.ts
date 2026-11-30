import { NextResponse } from "next/server";
import { createBookingRequest } from "@/actions/booking";
import { assertSameOriginJson } from "@/lib/booking-token";

type Body = {
  serviceSlug?: string;
  name?: string;
  phone?: string;
  email?: string;
  preferredDate?: string;
  preferredTime?: string;
  cohortId?: string;
  notes?: string;
};

export async function POST(request: Request) {
  const csrfError = assertSameOriginJson(request);
  if (csrfError) {
    return NextResponse.json({ error: csrfError }, { status: 403 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const result = await createBookingRequest({
    serviceSlug: body.serviceSlug ?? "",
    name: body.name ?? "",
    email: body.email ?? "",
    phone: body.phone ?? "",
    preferredDate: body.preferredDate,
    preferredTime: body.preferredTime,
    cohortId: body.cohortId,
    notes: body.notes,
  });

  if ("error" in result) {
    const status = result.error?.includes("Too many requests") ? 429 : 400;
    return NextResponse.json(
      { error: result.error },
      { status, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  return NextResponse.json(result, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
