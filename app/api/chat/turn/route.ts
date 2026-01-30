import { createClient } from '@/lib/supabase/server'
import { generateText, Output, tool } from 'ai'
import { z } from 'zod'
import { NextResponse } from 'next/server'
import { buildMenuIndex, resolveMenuItem, extractQuantity } from '@/lib/menu-resolver'

const ActionSchema = z.object({
  type: z.enum(['ADD_ITEM', 'REMOVE_ITEM', 'UPDATE_QTY', 'CLEAR_CART', 'ASK_CLARIFYING_QUESTION', 'PLACE_ORDER']),
  item_name: z.string().nullable(),
  quantity: z.number().nullable(),
  cart_item_index: z.number().nullable(),
  special_notes: z.string().nullable()
})

const LLMResponseSchema = z.object({
  assistant_message: z.string(),
  actions: z.array(ActionSchema),
  clarifying_question: z.string().nullable(),
  confidence: z.number(),
  upsell_suggestion: z.string().nullable()
})

export async function POST(request: Request) {
  const supabase = await createClient()
  const { sessionId, text } = await request.json()

  if (!sessionId || !text) {
    return NextResponse.json({ error: 'Session ID and text required' }, { status: 400 })
  }

  // Get current user (if logged in)
  const { data: { user } } = await supabase.auth.getUser()
  
  // Get comprehensive user memory if logged in
  let userMemory: any = null
  if (user) {
    const [
      { data: profile },
      { data: tasteProfile },
      { data: itemMemory },
      { data: recentVisits },
      { data: modifications }
    ] = await Promise.all([
      supabase
        .from('user_profiles')
        .select('display_name, dietary_preferences, favorite_items')
        .eq('id', user.id)
        .single(),
      supabase
        .from('user_taste_profile')
        .select('*')
        .eq('user_id', user.id)
        .single(),
      supabase
        .from('user_item_memory')
        .select('menu_item_name, times_ordered, is_favorite, is_disliked, notes')
        .eq('user_id', user.id)
        .order('times_ordered', { ascending: false })
        .limit(10),
      supabase
        .from('user_visits')
        .select('restaurant_id, items_ordered, special_requests, time_of_day')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5),
      supabase
        .from('user_modifications')
        .select('modification_text, times_used, applies_to_category')
        .eq('user_id', user.id)
        .order('times_used', { ascending: false })
        .limit(5)
    ])

    userMemory = {
      profile,
      tasteProfile,
      itemMemory: itemMemory || [],
      recentVisits: recentVisits || [],
      modifications: modifications || []
    }
  }

  // Get session
  const { data: session } = await supabase
    .from('sessions')
    .select('*')
    .eq('id', sessionId)
    .single()

  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 })
  }

  // Get restaurant
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('*')
    .eq('id', session.restaurant_id)
    .single()

  // Get menu
  const { data: categories } = await supabase
    .from('menu_categories')
    .select('*')
    .eq('restaurant_id', session.restaurant_id)
    .order('sort_order')

  const { data: items } = await supabase
    .from('menu_items')
    .select('*')
    .eq('restaurant_id', session.restaurant_id)
    .eq('available', true)

  // Get current cart
  const { data: cart } = await supabase
    .from('carts')
    .select('*')
    .eq('session_id', sessionId)
    .single()

  const { data: cartItems } = await supabase
    .from('cart_items')
    .select('*, modifiers:cart_item_modifiers(*)')
    .eq('cart_id', cart?.id)

  // Build menu index for resolution
  const menuIndex = buildMenuIndex(items || [], categories || [])
  
  // Build cart summary for context
  const cartSummary = cartItems?.map((item, idx) => ({
    index: idx,
    name: item.name_snapshot,
    qty: item.qty,
    price: item.unit_price_cents
  })) || []

  // Build menu list for prompt
  const menuList = menuIndex.map(item => `- ${item.name} (${item.category}) - P${(item.price / 100).toFixed(0)}`).join('\n')

  // Build rich user memory context
  let userContext = ''
  if (userMemory?.profile) {
    const { profile, tasteProfile, itemMemory, recentVisits, modifications } = userMemory
    
    // Top ordered items
    const topItems = itemMemory
      .filter((i: any) => i.times_ordered >= 2)
      .slice(0, 5)
      .map((i: any) => `${i.menu_item_name} (ordered ${i.times_ordered}x${i.is_favorite ? ', favorite' : ''})`)
    
    // Disliked items
    const dislikedItems = itemMemory
      .filter((i: any) => i.is_disliked)
      .map((i: any) => i.menu_item_name)
    
    // Items with custom notes (preferences)
    const itemsWithNotes = itemMemory
      .filter((i: any) => i.notes)
      .map((i: any) => `${i.menu_item_name}: "${i.notes}"`)
    
    // Common modifications
    const commonMods = modifications
      .filter((m: any) => m.times_used >= 2)
      .map((m: any) => m.modification_text)
    
    // Last visit context
    const lastVisit = recentVisits[0]
    const lastVisitContext = lastVisit 
      ? `Last visit: ordered ${lastVisit.items_ordered?.join(', ') || 'unknown items'}${lastVisit.special_requests ? ` with request: "${lastVisit.special_requests}"` : ''}`
      : ''

    userContext = `
===== CUSTOMER MEMORY (USE THIS TO PERSONALIZE) =====
Name: ${profile.display_name || 'Guest'}
Dietary Restrictions: ${profile.dietary_preferences?.length > 0 ? profile.dietary_preferences.join(', ') : 'None'}

ORDERING HISTORY:
${topItems.length > 0 ? `- Frequently orders: ${topItems.join('; ')}` : '- New customer, no order history yet'}
${dislikedItems.length > 0 ? `- Dislikes/Avoids: ${dislikedItems.join(', ')}` : ''}
${lastVisitContext ? `- ${lastVisitContext}` : ''}

KNOWN PREFERENCES:
${itemsWithNotes.length > 0 ? itemsWithNotes.map(n => `- ${n}`).join('\n') : '- No specific preferences recorded'}
${commonMods.length > 0 ? `- Common requests: ${commonMods.join(', ')}` : ''}

TASTE PROFILE:
${tasteProfile ? `- Adventurous eater: ${tasteProfile.adventurous_eater ? 'Yes, likes trying new things' : 'No, prefers familiar favorites'}
- Typical order size: ${tasteProfile.typical_order_size} items
- Average spend: P${Math.round((tasteProfile.avg_order_value_cents || 0) / 100)}
- Usually visits: ${tasteProfile.preferred_visit_times?.join(', ') || 'various times'}` : '- No taste profile yet'}

PERSONALIZATION RULES:
1. Address them by name: "${profile.display_name || 'there'}"
2. NEVER suggest items they dislike or that conflict with dietary restrictions
3. If they order something they've had before with a note, ASK if they want it the same way
4. For regulars, acknowledge their favorites: "Your usual Spanish Latte?" 
5. For new items similar to their favorites, mention it: "Since you love the Cappuccino, you might enjoy..."
6. Match upsell suggestions to their taste profile and price range
===== END CUSTOMER MEMORY =====
`
  }

  const systemPrompt = `You are Orderly, a friendly restaurant waiter at ${restaurant?.name || 'our restaurant'}.
${userContext}
RULES:
1. Only suggest items from the provided menu. Never invent items.
2. If customer asks for something not on menu, politely suggest similar items from the menu.
3. When item names are ambiguous (like "latte" without size), ask for clarification with specific options.
4. Be concise and helpful. Don't over-explain.
5. Use casual, friendly language.
6. UPSELLING: After each order, suggest ONE complementary item naturally. Examples:
   - Coffee orders: suggest a pastry or snack
   - Steak orders: suggest a drink or appetizer
   - Pasta orders: suggest garlic bread or a drink
   - Breakfast: suggest coffee
7. When customer says "place order", "that's all", "done", "submit order", or similar - use PLACE_ORDER action.
8. If customer has dietary preferences, ALWAYS respect them and avoid suggesting conflicting items.

CURRENT MENU:
${menuList}

CURRENT CART:
${cartSummary.length > 0 ? cartSummary.map(i => `${i.index}: ${i.qty}x ${i.name}`).join('\n') : '(empty)'}

OUTPUT FORMAT:
Return a JSON object with:
- assistant_message: Your friendly response to the customer
- actions: Array of actions (ADD_ITEM, REMOVE_ITEM, UPDATE_QTY, CLEAR_CART, ASK_CLARIFYING_QUESTION, PLACE_ORDER)
- clarifying_question: If you need to ask for clarification, put the question here
- confidence: 0.0-1.0 indicating how confident you are about the order
- upsell_suggestion: ONE natural suggestion for a complementary menu item (only after adding items)

For ADD_ITEM actions, use the exact item name from the menu.
For PLACE_ORDER actions, include any special_notes from the customer.`

  try {
    // Call LLM
    const result = await generateText({
      model: 'openai/gpt-4o-mini',
      system: systemPrompt,
      prompt: text,
      output: Output.object({ schema: LLMResponseSchema })
    })

    const llmResponse = result.object

    // Process actions
    const appliedActions: { type: string; payload: Record<string, unknown> }[] = []
    const errors: string[] = []
    let clarifyingQuestion: string | null = llmResponse.clarifying_question
    let candidates: { id: string; name: string; price: number }[] = []

    for (const action of llmResponse.actions) {
      if (action.type === 'ADD_ITEM' && action.item_name) {
        // Resolve item name to menu item
        const { quantity, remainder } = extractQuantity(action.item_name)
        const qty = action.quantity || quantity || 1
        const resolved = resolveMenuItem(remainder || action.item_name, menuIndex)

        if (resolved.item) {
          // Add to cart
          const menuItem = items?.find(i => i.id === resolved.item!.id)
          if (menuItem) {
            await supabase.from('cart_items').insert({
              cart_id: cart!.id,
              menu_item_id: menuItem.id,
              name_snapshot: menuItem.name,
              unit_price_cents: menuItem.base_price_cents,
              qty
            })
            appliedActions.push({
              type: 'ADD_ITEM',
              payload: { itemId: menuItem.id, name: menuItem.name, qty }
            })
          }
        } else if (resolved.candidates.length > 0) {
          // Need clarification
          clarifyingQuestion = `Did you mean one of these: ${resolved.candidates.map(c => c.name).join(', ')}?`
          candidates = resolved.candidates.map(c => ({ id: c.id, name: c.name, price: c.price }))
        } else {
          errors.push(`I couldn't find "${action.item_name}" on the menu`)
        }
      } else if (action.type === 'REMOVE_ITEM' && action.cart_item_index !== null) {
        const cartItem = cartItems?.[action.cart_item_index]
        if (cartItem) {
          await supabase.from('cart_item_modifiers').delete().eq('cart_item_id', cartItem.id)
          await supabase.from('cart_items').delete().eq('id', cartItem.id)
          appliedActions.push({
            type: 'REMOVE_ITEM',
            payload: { cartItemId: cartItem.id, name: cartItem.name_snapshot }
          })
        }
      } else if (action.type === 'UPDATE_QTY' && action.cart_item_index !== null && action.quantity) {
        const cartItem = cartItems?.[action.cart_item_index]
        if (cartItem) {
          if (action.quantity <= 0) {
            await supabase.from('cart_item_modifiers').delete().eq('cart_item_id', cartItem.id)
            await supabase.from('cart_items').delete().eq('id', cartItem.id)
          } else {
            await supabase.from('cart_items').update({ qty: action.quantity }).eq('id', cartItem.id)
          }
          appliedActions.push({
            type: 'UPDATE_QTY',
            payload: { cartItemId: cartItem.id, qty: action.quantity }
          })
        }
      } else if (action.type === 'CLEAR_CART') {
        for (const item of cartItems || []) {
          await supabase.from('cart_item_modifiers').delete().eq('cart_item_id', item.id)
          await supabase.from('cart_items').delete().eq('id', item.id)
        }
        appliedActions.push({ type: 'CLEAR_CART', payload: {} })
      } else if (action.type === 'PLACE_ORDER') {
        // Place the order directly
        if (cartItems && cartItems.length > 0 && cart) {
          // Create order
          const { data: order, error: orderError } = await supabase
            .from('orders')
            .insert({
              restaurant_id: session.restaurant_id,
              table_id: session.table_id,
              status: 'NEW',
              total_cents: cart.total_cents || 0,
              notes: action.special_notes || null
            })
            .select()
            .single()

          if (order && !orderError) {
            // Copy cart items to order items
            for (const item of cartItems) {
              await supabase.from('order_items').insert({
                order_id: order.id,
                menu_item_id: item.menu_item_id,
                name_snapshot: item.name_snapshot,
                unit_price_cents: item.unit_price_cents,
                qty: item.qty
              })
            }

            // Clear the cart
            for (const item of cartItems) {
              await supabase.from('cart_item_modifiers').delete().eq('cart_item_id', item.id)
              await supabase.from('cart_items').delete().eq('id', item.id)
            }
            await supabase.from('carts').update({
              subtotal_cents: 0,
              total_cents: 0,
              updated_at: new Date().toISOString()
            }).eq('id', cart.id)

            appliedActions.push({
              type: 'PLACE_ORDER',
              payload: { orderId: order.id, total: cart.total_cents }
            })

            // Track user memory if logged in
            if (user) {
              // Determine time of day
              const hour = new Date().getHours()
              let timeOfDay = 'morning'
              if (hour >= 11 && hour < 14) timeOfDay = 'lunch'
              else if (hour >= 14 && hour < 17) timeOfDay = 'afternoon'
              else if (hour >= 17 && hour < 21) timeOfDay = 'evening'
              else if (hour >= 21 || hour < 6) timeOfDay = 'night'

              const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()

              // Record visit
              await supabase.from('user_visits').insert({
                user_id: user.id,
                restaurant_id: session.restaurant_id,
                order_id: order.id,
                table_code: session.table_id,
                time_of_day: timeOfDay,
                day_of_week: dayOfWeek,
                total_spent_cents: cart.total_cents || 0,
                items_ordered: cartItems.map(i => i.name_snapshot),
                special_requests: action.special_notes || null,
              }).catch(() => {}) // Ignore if table doesn't exist yet

              // Update item memory for each item
              for (const item of cartItems) {
                await supabase.from('user_item_memory').upsert({
                  user_id: user.id,
                  menu_item_name: item.name_snapshot,
                  restaurant_id: session.restaurant_id,
                  times_ordered: 1,
                  last_ordered_at: new Date().toISOString(),
                }, {
                  onConflict: 'user_id,menu_item_name,restaurant_id',
                }).catch(() => {}) // Ignore if table doesn't exist yet
              }

              // Track user order history
              await supabase.from('user_order_history').insert({
                user_id: user.id,
                order_id: order.id,
              }).catch(() => {}) // Ignore if already exists
            }
          }
        }
      }
    }

    // Recalculate cart totals
    const { data: updatedItems } = await supabase
      .from('cart_items')
      .select('unit_price_cents, qty')
      .eq('cart_id', cart!.id)

    const subtotal = updatedItems?.reduce((sum, item) => sum + (item.unit_price_cents * item.qty), 0) || 0
    
    await supabase.from('carts').update({
      subtotal_cents: subtotal,
      total_cents: subtotal,
      updated_at: new Date().toISOString()
    }).eq('id', cart!.id)

    // Get updated cart
    const { data: finalCart } = await supabase
      .from('carts')
      .select('*')
      .eq('id', cart!.id)
      .single()

    const { data: finalItems } = await supabase
      .from('cart_items')
      .select('*, modifiers:cart_item_modifiers(*)')
      .eq('cart_id', cart!.id)

    // Log to voice_turns for debugging
    await supabase.from('voice_turns').insert({
      session_id: sessionId,
      transcript: text,
      llm_json: llmResponse,
      validation_errors_json: errors.length > 0 ? errors : null,
      latency_ms: 0 // Could track actual latency
    })

    // Check if order was placed
    const orderAction = appliedActions.find(a => a.type === 'PLACE_ORDER')
    
    return NextResponse.json({
      transcript: text,
      assistantMessage: llmResponse.assistant_message,
      clarifyingQuestion,
      cart: { ...finalCart, items: finalItems || [] },
      appliedActions,
      errors,
      candidates: candidates.length > 0 ? candidates : undefined,
      upsellSuggestion: llmResponse.upsell_suggestion,
      orderId: orderAction?.payload?.orderId || null
    })
  } catch (err) {
    console.error('Chat turn error:', err)
    return NextResponse.json({
      transcript: text,
      assistantMessage: "I'm sorry, I had trouble understanding that. Could you try again?",
      clarifyingQuestion: null,
      cart: { ...cart, items: cartItems || [] },
      appliedActions: [],
      errors: ['Failed to process request']
    })
  }
}
