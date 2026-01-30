import { NextResponse } from 'next/server'

export async function GET() {
  // VAPI public key is safe to expose - it's like Stripe's publishable key
  const publicKey = process.env.VAPI_PUBLIC_KEY

  if (!publicKey) {
    return NextResponse.json(
      { error: 'VAPI not configured' },
      { status: 503 }
    )
  }

  return NextResponse.json({ publicKey })
}
