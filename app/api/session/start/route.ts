import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  
  const { tableCode, slug } = await request.json()

  if (!tableCode) {
    return NextResponse.json({ error: 'Table code is required' }, { status: 400 })
  }

  // Get restaurant by slug or default to rbrewery
  const { data: restaurant, error: restaurantError } = await supabase
    .from('restaurants')
    .select('*')
    .eq('slug', slug || 'rbrewery')
    .single()

  if (restaurantError || !restaurant) {
    return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
  }

  // Get table
  const { data: table, error: tableError } = await supabase
    .from('tables')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .eq('code', tableCode.toUpperCase())
    .eq('active', true)
    .single()

  if (tableError || !table) {
    return NextResponse.json({ error: 'Table not found or inactive' }, { status: 404 })
  }

  // Create session
  const { data: session, error: sessionError } = await supabase
    .from('sessions')
    .insert({
      restaurant_id: restaurant.id,
      table_id: table.id
    })
    .select()
    .single()

  if (sessionError || !session) {
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
  }

  // Create empty cart
  const { data: cart, error: cartError } = await supabase
    .from('carts')
    .insert({
      session_id: session.id,
      subtotal_cents: 0,
      total_cents: 0
    })
    .select()
    .single()

  if (cartError || !cart) {
    return NextResponse.json({ error: 'Failed to create cart' }, { status: 500 })
  }

  return NextResponse.json({
    sessionId: session.id,
    cart: { ...cart, items: [] },
    restaurant,
    table
  })
}
