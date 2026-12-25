import { NextResponse } from "next/server";

/** The answer for an id that cannot belong to anything. */
export function notFound(what: string) {
  return NextResponse.json(
    { success: false, error: { message: `${what} not found`, status: 404 } },
    { status: 404 }
  );
}
