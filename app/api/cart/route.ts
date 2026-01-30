import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Add item to cart
export async function POST(request: Request) {
  const supabase = await createClient()
  
  const { sessionId, menuItemId, qty, modifiers } = await request.json()

  if (!sessionId || !menuItemId) {
    return NextResponse.json({ error: 'Session ID and menu item ID required' }, { status: 400 })
  }

  // Get cart
  const { data: cart, error: cartError } = await supabase
    .from('carts')
    .select('*')
    .eq('session_id', sessionId)
    .single()

  if (cartError || !cart) {
    return NextResponse.json({ error: 'Cart not found' }, { status: 404 })
  }

  // Get menu item
  const { data: menuItem, error: menuItemError } = await supabase
    .from('menu_items')
    .select('*')
    .eq('id', menuItemId)
    .single()

  if (menuItemError || !menuItem) {
    return NextResponse.json({ error: 'Menu item not found' }, { status: 404 })
  }

  // Calculate item price with modifiers
  let unitPrice = menuItem.base_price_cents
  const modifierSnapshots: { group_id: string; option_id: string; name: string; price_delta: number }[] = []

  if (modifiers && Array.isArray(modifiers)) {
    for (const mod of modifiers) {
      const { data: option } = await supabase
        .from('modifier_options')
        .select('*')
        .eq('id', mod.optionId)
        .single()

      if (option) {
        unitPrice += option.price_delta_cents
        modifierSnapshots.push({
          group_id: option.group_id,
          option_id: option.id,
          name: option.name,
          price_delta: option.price_delta_cents
        })
      }
    }
  }

  // Add cart item
  const { data: cartItem, error: insertError } = await supabase
    .from('cart_items')
    .insert({
      cart_id: cart.id,
      menu_item_id: menuItemId,
      name_snapshot: menuItem.name,
      unit_price_cents: unitPrice,
      qty: qty || 1
    })
    .select()
    .single()

  if (insertError || !cartItem) {
    return NextResponse.json({ error: 'Failed to add item to cart' }, { status: 500 })
  }

  // Add modifiers
  if (modifierSnapshots.length > 0) {
    const modifierInserts = modifierSnapshots.map(mod => ({
      cart_item_id: cartItem.id,
      modifier_group_id: mod.group_id,
      modifier_option_id: mod.option_id,
      name_snapshot: mod.name,
      price_delta_cents: mod.price_delta
    }))

    await supabase.from('cart_item_modifiers').insert(modifierInserts)
  }

  // Recalculate cart totals
  const { data: allItems } = await supabase
    .from('cart_items')
    .select('unit_price_cents, qty')
    .eq('cart_id', cart.id)

  const subtotal = allItems?.reduce((sum, item) => sum + (item.unit_price_cents * item.qty), 0) || 0

  // Update cart totals
  await supabase
    .from('carts')
    .update({
      subtotal_cents: subtotal,
      total_cents: subtotal,
      updated_at: new Date().toISOString()
    })
    .eq('id', cart.id)

  // Return updated cart
  const { data: updatedCart } = await supabase
    .from('carts')
    .select('*')
    .eq('id', cart.id)
    .single()

  const { data: cartItems } = await supabase
    .from('cart_items')
    .select(`
      *,
      modifiers:cart_item_modifiers(*)
    `)
    .eq('cart_id', cart.id)

  return NextResponse.json({
    cart: { ...updatedCart, items: cartItems || [] }
  })
}

// Update cart item quantity
export async function PATCH(request: Request) {
  const supabase = await createClient()
  
  const { cartItemId, qty } = await request.json()

  if (!cartItemId) {
    return NextResponse.json({ error: 'Cart item ID required' }, { status: 400 })
  }

  // Get cart item to find cart
  const { data: cartItem, error: itemError } = await supabase
    .from('cart_items')
    .select('*')
    .eq('id', cartItemId)
    .single()

  if (itemError || !cartItem) {
    return NextResponse.json({ error: 'Cart item not found' }, { status: 404 })
  }

  if (qty <= 0) {
    // Delete item
    await supabase.from('cart_item_modifiers').delete().eq('cart_item_id', cartItemId)
    await supabase.from('cart_items').delete().eq('id', cartItemId)
  } else {
    // Update quantity
    await supabase
      .from('cart_items')
      .update({ qty })
      .eq('id', cartItemId)
  }

  // Recalculate cart totals
  const { data: allItems } = await supabase
    .from('cart_items')
    .select('unit_price_cents, qty')
    .eq('cart_id', cartItem.cart_id)

  const subtotal = allItems?.reduce((sum, item) => sum + (item.unit_price_cents * item.qty), 0) || 0

  await supabase
    .from('carts')
    .update({
      subtotal_cents: subtotal,
      total_cents: subtotal,
      updated_at: new Date().toISOString()
    })
    .eq('id', cartItem.cart_id)

  // Return updated cart
  const { data: updatedCart } = await supabase
    .from('carts')
    .select('*')
    .eq('id', cartItem.cart_id)
    .single()

  // Get cart's session to return
  const { data: cart } = await supabase
    .from('carts')
    .select('session_id')
    .eq('id', cartItem.cart_id)
    .single()

  const { data: cartItems } = await supabase
    .from('cart_items')
    .select(`
      *,
      modifiers:cart_item_modifiers(*)
    `)
    .eq('cart_id', cartItem.cart_id)

  return NextResponse.json({
    cart: { ...updatedCart, items: cartItems || [] }
  })
}

// Remove item from cart
export async function DELETE(request: Request) {
  const supabase = await createClient()
  
  const { searchParams } = new URL(request.url)
  const cartItemId = searchParams.get('cartItemId')

  if (!cartItemId) {
    return NextResponse.json({ error: 'Cart item ID required' }, { status: 400 })
  }

  // Get cart item to find cart
  const { data: cartItem, error: itemError } = await supabase
    .from('cart_items')
    .select('*')
    .eq('id', cartItemId)
    .single()

  if (itemError || !cartItem) {
    return NextResponse.json({ error: 'Cart item not found' }, { status: 404 })
  }

  // Delete modifiers first
  await supabase.from('cart_item_modifiers').delete().eq('cart_item_id', cartItemId)
  
  // Delete item
  await supabase.from('cart_items').delete().eq('id', cartItemId)

  // Recalculate cart totals
  const { data: allItems } = await supabase
    .from('cart_items')
    .select('unit_price_cents, qty')
    .eq('cart_id', cartItem.cart_id)

  const subtotal = allItems?.reduce((sum, item) => sum + (item.unit_price_cents * item.qty), 0) || 0

  await supabase
    .from('carts')
    .update({
      subtotal_cents: subtotal,
      total_cents: subtotal,
      updated_at: new Date().toISOString()
    })
    .eq('id', cartItem.cart_id)

  // Return updated cart
  const { data: updatedCart } = await supabase
    .from('carts')
    .select('*')
    .eq('id', cartItem.cart_id)
    .single()

  const { data: cartItems } = await supabase
    .from('cart_items')
    .select(`
      *,
      modifiers:cart_item_modifiers(*)
    `)
    .eq('cart_id', cartItem.cart_id)

  return NextResponse.json({
    cart: { ...updatedCart, items: cartItems || [] }
  })
}
