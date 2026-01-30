import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params
  const supabase = await createClient()

  // Get session
  const { data: session, error: sessionError } = await supabase
    .from('sessions')
    .select('*')
    .eq('id', sessionId)
    .single()

  if (sessionError || !session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 })
  }

  // Get restaurant
  const { data: restaurant, error: restaurantError } = await supabase
    .from('restaurants')
    .select('*')
    .eq('id', session.restaurant_id)
    .single()

  if (restaurantError || !restaurant) {
    return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
  }

  // Get table
  const { data: table, error: tableError } = await supabase
    .from('tables')
    .select('*')
    .eq('id', session.table_id)
    .single()

  if (tableError || !table) {
    return NextResponse.json({ error: 'Table not found' }, { status: 404 })
  }

  // Get cart with items
  const { data: cart, error: cartError } = await supabase
    .from('carts')
    .select('*')
    .eq('session_id', sessionId)
    .single()

  if (cartError || !cart) {
    return NextResponse.json({ error: 'Cart not found' }, { status: 404 })
  }

  // Get cart items with modifiers
  const { data: cartItems, error: itemsError } = await supabase
    .from('cart_items')
    .select(`
      *,
      modifiers:cart_item_modifiers(*)
    `)
    .eq('cart_id', cart.id)

  if (itemsError) {
    return NextResponse.json({ error: 'Failed to fetch cart items' }, { status: 500 })
  }

  // Update session last active time
  await supabase
    .from('sessions')
    .update({ last_active_at: new Date().toISOString() })
    .eq('id', sessionId)

  return NextResponse.json({
    session,
    cart: { ...cart, items: cartItems || [] },
    restaurant,
    table
  })
}
