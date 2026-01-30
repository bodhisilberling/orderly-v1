import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

// Simple staff auth check
async function isStaffAuthenticated() {
  const cookieStore = await cookies()
  const staffToken = cookieStore.get('staff_auth')
  return staffToken?.value === 'authenticated'
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const authenticated = await isStaffAuthenticated()
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { orderId } = await params
  const supabase = await createClient()
  const { status } = await request.json()

  const validStatuses = ['NEW', 'ACCEPTED', 'IN_PROGRESS', 'READY', 'SERVED', 'CANCELLED']
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  // Update order status
  const { data: order, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select()
    .single()

  if (error || !order) {
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
  }

  // Log the event
  await supabase.from('order_events').insert({
    order_id: orderId,
    type: 'STATUS_CHANGED',
    payload_json: { status, timestamp: new Date().toISOString() }
  })

  return NextResponse.json({ order })
}
