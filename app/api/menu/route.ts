import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  const slug = searchParams.get('slug') || 'rbrewery'

  // Get restaurant by slug
  const { data: restaurant, error: restaurantError } = await supabase
    .from('restaurants')
    .select('*')
    .eq('slug', slug)
    .single()

  if (restaurantError || !restaurant) {
    return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
  }

  // Get categories with items
  const { data: categories, error: categoriesError } = await supabase
    .from('menu_categories')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .order('sort_order')

  if (categoriesError) {
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 })
  }

  // Get all menu items
  const { data: items, error: itemsError } = await supabase
    .from('menu_items')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .eq('available', true)
    .order('name')

  if (itemsError) {
    return NextResponse.json({ error: 'Failed to fetch menu items' }, { status: 500 })
  }

  // Get modifier groups with options
  const { data: modifierGroups, error: modifierGroupsError } = await supabase
    .from('modifier_groups')
    .select(`
      *,
      options:modifier_options(*)
    `)
    .eq('restaurant_id', restaurant.id)

  if (modifierGroupsError) {
    return NextResponse.json({ error: 'Failed to fetch modifier groups' }, { status: 500 })
  }

  // Get menu item modifier group links
  const { data: itemModifierLinks, error: linksError } = await supabase
    .from('menu_item_modifier_groups')
    .select('*')

  if (linksError) {
    return NextResponse.json({ error: 'Failed to fetch modifier links' }, { status: 500 })
  }

  // Build the menu structure
  const categoriesWithItems = categories.map(category => {
    const categoryItems = items
      .filter(item => item.category_id === category.id)
      .map(item => {
        // Find modifier groups for this item
        const itemLinks = itemModifierLinks.filter(link => link.menu_item_id === item.id)
        const itemModifierGroups = itemLinks
          .map(link => modifierGroups.find(mg => mg.id === link.modifier_group_id))
          .filter(Boolean)

        return {
          ...item,
          modifier_groups: itemModifierGroups
        }
      })

    return {
      ...category,
      items: categoryItems
    }
  })

  return NextResponse.json({
    restaurant,
    categories: categoriesWithItems
  })
}
