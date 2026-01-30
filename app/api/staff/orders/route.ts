import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

// Simple staff auth check
async function isStaffAuthenticated() {
  const cookieStore = await cookies()
  const staffToken = cookieStore.get('staff_auth')
  return staffToken?.value === 'authenticated'
}

export async function GET(request: Request) {
  const authenticated = await isStaffAuthenticated()
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const slug = searchParams.get('slug') || 'rbrewery'

  // Get restaurant by slug
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!restaurant) {
    return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
  }

  // Build query
  let query = supabase
    .from('orders')
    .select(`
      *,
      table:tables(*)
    `)
    .eq('restaurant_id', restaurant.id)
    .order('created_at', { ascending: false })

  // Filter by status if provided
  if (status && status !== 'ALL') {
    query = query.eq('status', status)
  }

  const { data: orders, error } = await query

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 })
  }

  // Get order items for each order
  const ordersWithItems = await Promise.all(
    (orders || []).map(async (order) => {
      const { data: items } = await supabase
        .from('order_items')
        .select(`
          *,
          modifiers:order_item_modifiers(*)
        `)
        .eq('order_id', order.id)

      return { ...order, items: items || [] }
    })
  )

  return NextResponse.json({ orders: ordersWithItems })
}
