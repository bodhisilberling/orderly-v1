'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { OrderCard } from '@/components/staff/order-card'
import { Coffee, LogOut, RefreshCw, Loader2, Bell, QrCode, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import type { Order, OrderStatus } from '@/lib/types'

const statusFilters: { value: string; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'NEW', label: 'New' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'READY', label: 'Ready' },
  { value: 'SERVED', label: 'Served' }
]

export default function StaffOrdersPage() {
  const router = useRouter()
  const params = useParams()
  const slug = params.slug as string
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')
  const [authenticated, setAuthenticated] = useState(false)
  const [newOrderCount, setNewOrderCount] = useState(0)
  const [restaurantName, setRestaurantName] = useState('')

  // Check auth
  useEffect(() => {
    const checkAuth = async () => {
      const res = await fetch(`/api/staff/auth?slug=${slug}`)
      if (!res.ok) {
        router.push(`/r/${slug}/staff/login`)
        return
      }
      const data = await res.json()
      setRestaurantName(data.restaurantName || '')
      setAuthenticated(true)
    }
    checkAuth()
  }, [router, slug])

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    if (!authenticated) return
    
    try {
      const res = await fetch(`/api/staff/orders?status=${filter}&slug=${slug}`)
      if (res.ok) {
        const data = await res.json()
        setOrders(data.orders)
        setNewOrderCount(data.orders.filter((o: Order) => o.status === 'NEW').length)
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err)
    } finally {
      setLoading(false)
    }
  }, [filter, authenticated, slug])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  // SSE for real-time updates
  useEffect(() => {
    if (!authenticated) return

    const eventSource = new EventSource(`/api/staff/orders/stream?slug=${slug}`)
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === 'orders_updated') {
          fetchOrders()
          // Play sound for new orders
          if (data.newCount > newOrderCount) {
            const audio = new Audio('/notification.mp3')
            audio.play().catch(() => {}) // Ignore if audio fails
          }
        }
      } catch (err) {
        console.error('SSE parse error:', err)
      }
    }

    eventSource.onerror = () => {
      // Reconnect after 5 seconds
      setTimeout(() => {
        eventSource.close()
      }, 5000)
    }

    return () => eventSource.close()
  }, [authenticated, fetchOrders, newOrderCount, slug])

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await fetch(`/api/staff/orders/${orderId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })

      if (res.ok) {
        await fetchOrders()
      }
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  const handleLogout = async () => {
    await fetch('/api/staff/login', { method: 'DELETE' })
    router.push(`/r/${slug}/staff/login`)
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href={`/r/${slug}`} className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <Coffee className="h-6 w-6 text-primary" />
            <div>
              <span className="font-semibold text-lg text-foreground">{restaurantName || 'ORDERLY'}</span>
              <Badge variant="secondary" className="ml-2">Staff</Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {newOrderCount > 0 && (
              <Badge variant="default" className="animate-pulse">
                <Bell className="h-3 w-3 mr-1" />
                {newOrderCount} New
              </Badge>
            )}
            <Link href={`/r/${slug}/staff/qr-codes`}>
              <Button variant="ghost" size="icon" title="QR Codes">
                <QrCode className="h-4 w-4" />
              </Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={fetchOrders}>
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Filter tabs */}
      <div className="px-4 py-3 border-b border-border bg-card">
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="w-full justify-start overflow-x-auto">
            {statusFilters.map((s) => (
              <TabsTrigger key={s.value} value={s.value} className="text-xs">
                {s.label}
                {s.value === 'NEW' && newOrderCount > 0 && (
                  <Badge variant="destructive" className="ml-1 h-5 w-5 p-0 justify-center">
                    {newOrderCount}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Orders */}
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-12">
              <Coffee className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-muted-foreground">No orders yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Orders will appear here in real-time
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {orders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
