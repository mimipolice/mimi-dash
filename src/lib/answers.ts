import { NextResponse } from "next/server";

/** The answer for an id that cannot belong to anything. */
export function notFound(what: string) {
  return NextResponse.json(
    { success: false, error: { message: `${what} not found`, status: 404 } },
    { status: 404 }
  );
}

/** The backend answers with objects. Anything else, such as the page of a host in between, is not passed on. */
export function backendAnswer(data: unknown) {
  return data !== null && typeof data === "object"
    ? data
    : { error: "Internal server error" };
}
