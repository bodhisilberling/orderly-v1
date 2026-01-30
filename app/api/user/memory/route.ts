import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// GET - Fetch user's full memory context for AI
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ memory: null })
  }

  // Fetch all memory data in parallel
  const [
    { data: profile },
    { data: tasteProfile },
    { data: itemMemory },
    { data: recentVisits },
    { data: modifications },
    { data: conversationMemory }
  ] = await Promise.all([
    supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single(),
    supabase
      .from('user_taste_profile')
      .select('*')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('user_item_memory')
      .select('*')
      .eq('user_id', user.id)
      .order('times_ordered', { ascending: false })
      .limit(20),
    supabase
      .from('user_visits')
      .select('*, restaurant:restaurants(name, slug)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('user_modifications')
      .select('*')
      .eq('user_id', user.id)
      .order('times_used', { ascending: false })
      .limit(10),
    supabase
      .from('user_conversation_memory')
      .select('*')
      .eq('user_id', user.id)
      .or('expires_at.is.null,expires_at.gt.now()')
  ])

  // Build rich memory context
  const memory = {
    user: {
      id: user.id,
      email: user.email,
      displayName: profile?.display_name,
      phone: profile?.phone,
      dietaryPreferences: profile?.dietary_preferences || [],
    },
    taste: tasteProfile ? {
      flavorProfile: {
        sweet: tasteProfile.sweet_preference,
        savory: tasteProfile.savory_preference,
        spicy: tasteProfile.spicy_preference,
        bitter: tasteProfile.bitter_preference,
        sour: tasteProfile.sour_preference,
      },
      favoriteCategories: tasteProfile.favorite_categories || [],
      cuisinePreferences: tasteProfile.cuisine_preferences || [],
      avgOrderValue: tasteProfile.avg_order_value_cents,
      typicalOrderSize: tasteProfile.typical_order_size,
      prefersRecommendations: tasteProfile.prefers_recommendations,
      adventurousEater: tasteProfile.adventurous_eater,
      preferredTimes: tasteProfile.preferred_visit_times || [],
      preferredDays: tasteProfile.preferred_days || [],
      topItems: tasteProfile.top_items || [],
      recentItems: tasteProfile.recent_items || [],
      avoidedIngredients: tasteProfile.avoided_ingredients || [],
      preferredModifications: tasteProfile.preferred_modifications || [],
    } : null,
    items: (itemMemory || []).map(item => ({
      name: item.menu_item_name,
      timesOrdered: item.times_ordered,
      lastOrdered: item.last_ordered_at,
      isFavorite: item.is_favorite,
      isDisliked: item.is_disliked,
      notes: item.notes,
    })),
    recentVisits: (recentVisits || []).map(visit => ({
      restaurant: visit.restaurant?.name,
      date: visit.visit_date,
      timeOfDay: visit.time_of_day,
      itemsOrdered: visit.items_ordered,
      totalSpent: visit.total_spent_cents,
      specialRequests: visit.special_requests,
    })),
    commonModifications: (modifications || []).map(mod => ({
      text: mod.modification_text,
      timesUsed: mod.times_used,
      appliesTo: mod.applies_to_category,
    })),
    conversationContext: (conversationMemory || []).reduce((acc: Record<string, string>, mem) => {
      acc[mem.context_key] = mem.context_value
      return acc
    }, {}),
  }

  return NextResponse.json({ memory })
}

// POST - Update user memory after an order or interaction
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const body = await request.json()
  const { type, data } = body

  switch (type) {
    case 'order_completed': {
      const { orderId, restaurantId, tableCode, items, totalCents, specialRequests } = data
      
      // Determine time of day
      const hour = new Date().getHours()
      let timeOfDay = 'morning'
      if (hour >= 11 && hour < 14) timeOfDay = 'lunch'
      else if (hour >= 14 && hour < 17) timeOfDay = 'afternoon'
      else if (hour >= 17 && hour < 21) timeOfDay = 'evening'
      else if (hour >= 21 || hour < 6) timeOfDay = 'night'

      const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'lowercase' })

      // Record visit
      await supabase.from('user_visits').insert({
        user_id: user.id,
        restaurant_id: restaurantId,
        order_id: orderId,
        table_code: tableCode,
        time_of_day: timeOfDay,
        day_of_week: dayOfWeek,
        party_size: Math.ceil(items.length / 2), // estimate
        total_spent_cents: totalCents,
        items_ordered: items.map((i: any) => i.name),
        special_requests: specialRequests,
      })

      // Update item memory for each item
      for (const item of items) {
        await supabase.rpc('upsert_item_memory', {
          p_user_id: user.id,
          p_item_name: item.name,
          p_restaurant_id: restaurantId,
        }).catch(() => {
          // Fallback if RPC doesn't exist
          supabase.from('user_item_memory').upsert({
            user_id: user.id,
            menu_item_name: item.name,
            restaurant_id: restaurantId,
            times_ordered: 1,
            last_ordered_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id,menu_item_name,restaurant_id',
          })
        })
      }

      // Update taste profile
      await updateTasteProfile(supabase, user.id)
      
      break
    }

    case 'item_feedback': {
      const { itemName, restaurantId, isFavorite, isDisliked, rating, notes } = data
      
      await supabase.from('user_item_memory').upsert({
        user_id: user.id,
        menu_item_name: itemName,
        restaurant_id: restaurantId,
        is_favorite: isFavorite,
        is_disliked: isDisliked,
        avg_rating: rating,
        notes: notes,
      }, {
        onConflict: 'user_id,menu_item_name,restaurant_id',
      })
      
      break
    }

    case 'modification_used': {
      const { modificationText, category } = data
      
      await supabase.from('user_modifications').upsert({
        user_id: user.id,
        modification_text: modificationText,
        applies_to_category: category,
        times_used: 1,
        last_used_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,modification_text',
      })
      
      break
    }

    case 'conversation_context': {
      const { key, value, source, expiresIn } = data
      
      await supabase.from('user_conversation_memory').upsert({
        user_id: user.id,
        context_type: 'preference_stated',
        context_key: key,
        context_value: value,
        source: source,
        expires_at: expiresIn ? new Date(Date.now() + expiresIn).toISOString() : null,
      }, {
        onConflict: 'user_id,context_key',
      })
      
      break
    }

    case 'dietary_preference': {
      const { preferences } = data
      
      await supabase.from('user_profiles').update({
        dietary_preferences: preferences,
      }).eq('id', user.id)
      
      break
    }
  }

  return NextResponse.json({ success: true })
}

async function updateTasteProfile(supabase: any, userId: string) {
  // Fetch recent orders to compute taste profile
  const { data: itemMemory } = await supabase
    .from('user_item_memory')
    .select('*')
    .eq('user_id', userId)
    .order('times_ordered', { ascending: false })

  const { data: visits } = await supabase
    .from('user_visits')
    .select('*')
    .eq('user_id', userId)

  if (!itemMemory || itemMemory.length === 0) return

  // Compute top items
  const topItems = itemMemory
    .slice(0, 5)
    .map((i: any) => i.menu_item_name)

  // Compute recent items
  const recentItems = [...itemMemory]
    .sort((a: any, b: any) => new Date(b.last_ordered_at).getTime() - new Date(a.last_ordered_at).getTime())
    .slice(0, 5)
    .map((i: any) => i.menu_item_name)

  // Compute average order value and typical size
  let avgOrderValue = 0
  let typicalOrderSize = 2
  if (visits && visits.length > 0) {
    avgOrderValue = Math.round(
      visits.reduce((sum: number, v: any) => sum + (v.total_spent_cents || 0), 0) / visits.length
    )
    typicalOrderSize = Math.round(
      visits.reduce((sum: number, v: any) => sum + (v.items_ordered?.length || 0), 0) / visits.length
    )
  }

  // Compute preferred times and days
  const timeCounts: Record<string, number> = {}
  const dayCounts: Record<string, number> = {}
  visits?.forEach((v: any) => {
    if (v.time_of_day) timeCounts[v.time_of_day] = (timeCounts[v.time_of_day] || 0) + 1
    if (v.day_of_week) dayCounts[v.day_of_week] = (dayCounts[v.day_of_week] || 0) + 1
  })

  const preferredTimes = Object.entries(timeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([time]) => time)

  const preferredDays = Object.entries(dayCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([day]) => day)

  // Determine if adventurous (orders many different items vs repeats)
  const uniqueItems = new Set(itemMemory.map((i: any) => i.menu_item_name)).size
  const totalOrders = itemMemory.reduce((sum: number, i: any) => sum + i.times_ordered, 0)
  const adventurousEater = uniqueItems / totalOrders > 0.7

  // Compute common modifications
  const { data: mods } = await supabase
    .from('user_modifications')
    .select('modification_text')
    .eq('user_id', userId)
    .order('times_used', { ascending: false })
    .limit(5)

  const preferredModifications = mods?.map((m: any) => m.modification_text) || []

  // Update taste profile
  await supabase.from('user_taste_profile').upsert({
    user_id: userId,
    top_items: topItems,
    recent_items: recentItems,
    avg_order_value_cents: avgOrderValue,
    typical_order_size: typicalOrderSize,
    preferred_visit_times: preferredTimes,
    preferred_days: preferredDays,
    adventurous_eater: adventurousEater,
    preferred_modifications: preferredModifications,
    updated_at: new Date().toISOString(),
  }, {
    onConflict: 'user_id',
  })
}
