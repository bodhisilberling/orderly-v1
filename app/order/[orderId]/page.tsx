'use client'

import React from "react"

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { CheckCircle2, Clock, ChefHat, Bell, Coffee, Loader2, ArrowLeft, Wallet } from 'lucide-react'
import type { Order, Restaurant, OrderStatus } from '@/lib/types'

const statusConfig: Record<OrderStatus, { label: string; icon: React.ElementType; color: string }> = {
  NEW: { label: 'Order Received', icon: CheckCircle2, color: 'text-primary' },
  ACCEPTED: { label: 'Order Confirmed', icon: Clock, color: 'text-blue-500' },
  IN_PROGRESS: { label: 'Being Prepared', icon: ChefHat, color: 'text-amber-500' },
  READY: { label: 'Ready for Pickup', icon: Bell, color: 'text-green-500' },
  SERVED: { label: 'Served', icon: Coffee, color: 'text-muted-foreground' },
  CANCELLED: { label: 'Cancelled', icon: Clock, color: 'text-destructive' }
}

export default function OrderConfirmationPage() {
  const params = useParams()
  const orderId = params.orderId as string
  const [order, setOrder] = useState<Order | null>(null)
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [paymentLoading, setPaymentLoading] = useState(false)

  const handlePayWithGCash = () => {
    // Implementation for handling GCash payment
  }

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/order/${orderId}`)
        if (!res.ok) throw new Error('Order not found')
        
        const data = await res.json()
        setOrder(data.order)
        setRestaurant(data.restaurant)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load order')
      } finally {
        setLoading(false)
      }
    }

    fetchOrder()

    // Poll for status updates every 5 seconds
    const interval = setInterval(fetchOrder, 5000)
    return () => clearInterval(interval)
  }, [orderId])

  const formatPrice = (cents: number) => {
    return `₱${(cents / 100).toFixed(0)}`
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-foreground mb-2">Order Not Found</h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Link href="/">
            <Button>Go Home</Button>
          </Link>
        </div>
      </div>
    )
  }

  const StatusIcon = statusConfig[order.status].icon

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href={order.table ? `/r/rbrewery/t/${order.table.code}` : '/'}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="font-semibold text-lg text-foreground">
              {restaurant?.name || 'Order'}
            </h1>
            <p className="text-sm text-muted-foreground">
              Order #{orderId.slice(-8).toUpperCase()}
            </p>
          </div>
        </div>
      </header>

      <main className="p-4 max-w-lg mx-auto space-y-4">
        {/* Status card */}
        <Card className="border-2 border-primary/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className={`w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 ${statusConfig[order.status].color}`}>
                <StatusIcon className="h-8 w-8" />
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-1">
                {statusConfig[order.status].label}
              </h2>
              <p className="text-muted-foreground text-sm">
                {order.status === 'NEW' && 'Your order has been sent to the kitchen'}
                {order.status === 'ACCEPTED' && 'Staff has confirmed your order'}
                {order.status === 'IN_PROGRESS' && 'Your food is being prepared'}
                {order.status === 'READY' && 'Your order is ready! Please collect it.'}
                {order.status === 'SERVED' && 'Enjoy your meal!'}
                {order.status === 'CANCELLED' && 'This order has been cancelled'}
              </p>
              
              {order.table && (
                <Badge variant="secondary" className="mt-3">
                  {order.table.display_name}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Order details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {order.items?.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <div className="flex-1">
                  <p className="text-sm text-foreground">
                    {item.qty}x {item.name_snapshot}
                  </p>
                  {item.modifiers && item.modifiers.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {item.modifiers.map(m => m.name_snapshot).join(', ')}
                    </p>
                  )}
                </div>
                <p className="text-sm font-medium text-foreground">
                  {formatPrice(item.unit_price_cents * item.qty)}
                </p>
              </div>
            ))}

            <Separator />

            <div className="flex justify-between items-center">
              <span className="font-semibold text-foreground">Total</span>
              <span className="font-semibold text-lg text-foreground">
                {formatPrice(order.total_cents)}
              </span>
            </div>

            {order.notes && (
              <>
                <Separator />
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm text-foreground">{order.notes}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Help note */}
        <Card className="bg-muted/50">
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-muted-foreground text-center">
              Need help? Please call a staff member or visit the counter.
            </p>
          </CardContent>
        </Card>

        {/* Order again */}
        {order.table && (
          <Link href={`/r/rbrewery/t/${order.table.code}`} className="block">
            <Button variant="outline" className="w-full bg-transparent">
              Order More Items
            </Button>
          </Link>
        )}
      </main>
    </div>
  )
}
