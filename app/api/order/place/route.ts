import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  
  const { sessionId, notes } = await request.json()

  console.log('[v0] Place order - sessionId:', sessionId)

  if (!sessionId) {
    return NextResponse.json({ error: 'Session ID required' }, { status: 400 })
  }

  // Get session
  const { data: session, error: sessionError } = await supabase
    .from('sessions')
    .select('*')
    .eq('id', sessionId)
    .single()

  console.log('[v0] Session lookup:', { session, sessionError })

  if (sessionError || !session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 })
  }

  // Get cart with items
  const { data: cart, error: cartError } = await supabase
    .from('carts')
    .select('*')
    .eq('session_id', sessionId)
    .single()

  console.log('[v0] Cart lookup:', { cart, cartError })

  if (cartError || !cart) {
    return NextResponse.json({ error: 'Cart not found' }, { status: 404 })
  }

  // Get cart items
  const { data: cartItems, error: itemsError } = await supabase
    .from('cart_items')
    .select(`
      *,
      modifiers:cart_item_modifiers(*)
    `)
    .eq('cart_id', cart.id)

  console.log('[v0] Cart items:', { cartItems, itemsError })

  if (itemsError) {
    return NextResponse.json({ error: 'Failed to fetch cart items' }, { status: 500 })
  }

  if (!cartItems || cartItems.length === 0) {
    return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
  }

  // Create order (total_cents is not in the orders table - it's calculated from order_items)
  const orderInsert = {
    restaurant_id: session.restaurant_id,
    table_id: session.table_id,
    session_id: sessionId,
    status: 'NEW',
    notes: notes || null
  }
  console.log('[v0] Creating order with:', orderInsert)

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert(orderInsert)
    .select()
    .single()

  console.log('[v0] Order creation result:', { order, orderError })

  if (orderError || !order) {
    return NextResponse.json({ error: 'Failed to create order', details: orderError?.message }, { status: 500 })
  }

  // Create order items
  for (const cartItem of cartItems) {
    const { data: orderItem, error: orderItemError } = await supabase
      .from('order_items')
      .insert({
        order_id: order.id,
        menu_item_id: cartItem.menu_item_id,
        name_snapshot: cartItem.name_snapshot,
        unit_price_cents: cartItem.unit_price_cents,
        qty: cartItem.qty
      })
      .select()
      .single()

    if (orderItemError || !orderItem) {
      continue
    }

    // Create order item modifiers
    if (cartItem.modifiers && cartItem.modifiers.length > 0) {
      const modifierInserts = cartItem.modifiers.map((mod: { name_snapshot: string; price_delta_cents: number }) => ({
        order_item_id: orderItem.id,
        name_snapshot: mod.name_snapshot,
        price_delta_cents: mod.price_delta_cents
      }))

      await supabase.from('order_item_modifiers').insert(modifierInserts)
    }
  }

  // Create order event
  await supabase.from('order_events').insert({
    order_id: order.id,
    type: 'ORDER_PLACED',
    payload_json: { total_cents: cart.total_cents, item_count: cartItems.length }
  })

  // Clear cart items (but keep cart for potential future orders)
  for (const cartItem of cartItems) {
    await supabase.from('cart_item_modifiers').delete().eq('cart_item_id', cartItem.id)
    await supabase.from('cart_items').delete().eq('id', cartItem.id)
  }

  // Reset cart totals
  await supabase
    .from('carts')
    .update({
      subtotal_cents: 0,
      total_cents: 0,
      updated_at: new Date().toISOString()
    })
    .eq('id', cart.id)

  return NextResponse.json({
    orderId: order.id,
    status: order.status
  })
}
