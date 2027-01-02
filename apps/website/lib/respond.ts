import { NextResponse } from "next/server";

export const problem = (status: number, message: string, details: Record<string, unknown> = {}) =>
  NextResponse.json({ message, status, ...details }, { status });
