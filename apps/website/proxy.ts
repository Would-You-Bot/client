import { type NextRequest, NextResponse } from "next/server";
import { twins } from "@/lib/agentside";

export const proxy = (request: NextRequest) => twins.handle(request, async () => NextResponse.next());

export const config = {
  matcher: ["/((?!_next/|api/|login|logout|favicon.ico).*)"],
};
