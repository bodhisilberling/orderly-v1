import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export async function POST(request: Request) {
  const { password } = await request.json()
  
  const staffPassword = process.env.STAFF_PASSWORD || 'orderly123'

  if (password !== staffPassword) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 })
  }

  // Set auth cookie
  const cookieStore = await cookies()
  cookieStore.set('staff_auth', 'authenticated', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 // 24 hours
  })

  return NextResponse.json({ success: true })
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete('staff_auth')
  return NextResponse.json({ success: true })
}
