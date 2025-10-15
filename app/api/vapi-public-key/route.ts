import { NextResponse } from "next/server"

export async function GET() {
  const key = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY
  if (!key) {
    return NextResponse.json({ error: "Missing VAPI public key" }, { status: 500 })
  }
  return NextResponse.json({ key })
}