import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { errorSummary } from "@/lib/error-summary";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = session.user;

    if (!id) {
      return NextResponse.json(
        { error: "Missing required user information" },
        { status: 400 }
      );
    }

    const apiKey = process.env.BACKEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }
    const apiUrl = new URL(process.env.BACKEND_API_URL as string);
    apiUrl.pathname = "api/userinfo";
    apiUrl.searchParams.append("id", id);
    const response = await axios.get(apiUrl.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    });
    return NextResponse.json(response.data);
  } catch (error) {
    // someone who has not used the bot yet has no row in the backend: a balance of 0
    // Open: the backend has to send this 404 itself. While it throws there, its answer is a 500 like
    // for every other failure, and a 500 must not be read as a balance of 0.
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 404 &&
      error.response.data?.message === "User not found"
    ) {
      return NextResponse.json({ balance: 0 });
    }

    console.error("Error fetching user info:", errorSummary(error));

    if (axios.isAxiosError(error)) {
      const status = error.response?.status || 500;
      return NextResponse.json(
        { error: "Failed to fetch user info" },
        { status }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
