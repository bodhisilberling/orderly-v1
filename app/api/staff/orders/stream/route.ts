import { createClient } from '@/lib/supabase/server'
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
    return new Response('Unauthorized', { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const slug = searchParams.get('slug') || 'rbrewery'

  const supabase = await createClient()

  // Get restaurant by slug
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!restaurant) {
    return new Response('Restaurant not found', { status: 404 })
  }

  const encoder = new TextEncoder()
  let lastOrderCount = 0

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial connection message
      controller.enqueue(encoder.encode('data: {"type":"connected"}\n\n'))

      // Poll for new orders every 2 seconds
      const interval = setInterval(async () => {
        try {
          const { data: orders, error } = await supabase
            .from('orders')
            .select('id, status, created_at')
            .eq('restaurant_id', restaurant.id)
            .order('created_at', { ascending: false })
            .limit(50)

          if (error) {
            console.error('SSE poll error:', error)
            return
          }

          const newCount = orders?.filter(o => o.status === 'NEW').length || 0
          
          // Send update if there are changes
          if (orders && orders.length !== lastOrderCount) {
            lastOrderCount = orders.length
            controller.enqueue(
              encoder.encode(`data: {"type":"orders_updated","newCount":${newCount}}\n\n`)
            )
          }
        } catch (err) {
          console.error('SSE error:', err)
        }
      }, 2000)

      // Cleanup on close
      return () => {
        clearInterval(interval)
      }
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive'
    }
  })
}
