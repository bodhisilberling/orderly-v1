import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export async function GET(request: Request) {
  const cookieStore = await cookies()
  const staffToken = cookieStore.get('staff_auth')
  const { searchParams } = new URL(request.url)
  const slug = searchParams.get('slug')
  
  if (staffToken?.value === 'authenticated') {
    // Fetch restaurant name if slug provided
    let restaurantName = ''
    if (slug) {
      const supabase = await createClient()
      const { data: restaurant } = await supabase
        .from('restaurants')
        .select('name')
        .eq('slug', slug)
        .single()
      restaurantName = restaurant?.name || ''
    }
    
    return NextResponse.json({ authenticated: true, restaurantName })
  }
  
  return NextResponse.json({ authenticated: false }, { status: 401 })
}
