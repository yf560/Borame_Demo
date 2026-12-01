import { handleDemoAuth } from "../../../../lib/demo-auth.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) { return handleDemoAuth(request); }
export async function POST(request: Request) { return handleDemoAuth(request); }
