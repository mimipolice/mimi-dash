import { NextResponse } from "next/server";
import { SHARE_NEWS } from "@/lib/share";

export const runtime = "edge";

/** Links shared before the picture became a file still ask here. */
export async function GET(request: Request) {
  return NextResponse.redirect(new URL(SHARE_NEWS.url, process.env.NEXTAUTH_URL || request.url), 302);
}
