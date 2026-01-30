import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params
  const supabase = await createClient()

  // Get order with items
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select(`
      *,
      table:tables(*)
    `)
    .eq('id', orderId)
    .single()

  if (orderError || !order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  }

  // Get order items with modifiers
  const { data: orderItems, error: itemsError } = await supabase
    .from('order_items')
    .select(`
      *,
      modifiers:order_item_modifiers(*)
    `)
    .eq('order_id', orderId)

  if (itemsError) {
    return NextResponse.json({ error: 'Failed to fetch order items' }, { status: 500 })
  }

  // Get restaurant
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('*')
    .eq('id', order.restaurant_id)
    .single()

  return NextResponse.json({
    order: { 
      ...order, 
      items: orderItems || [],
      restaurant: restaurant || null
    },
    restaurant
  })
}
