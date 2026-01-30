'use client'

import { useEffect, useState, use } from 'react'
import type { Order, Restaurant } from '@/lib/types'

interface PageProps {
  params: Promise<{ orderId: string }>
}

export default function PrintOrderPage({ params }: PageProps) {
  const { orderId } = use(params)
  const [order, setOrder] = useState<Order | null>(null)
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/order/${orderId}`)
        if (res.ok) {
          const data = await res.json()
          setOrder(data.order)
          setRestaurant(data.restaurant)
        }
      } finally {
        setLoading(false)
      }
    }

    fetchOrder()
  }, [orderId])

  useEffect(() => {
    if (!loading && order) {
      // Auto print
      window.print()
    }
  }, [loading, order])

  const formatPrice = (cents: number) => {
    return `P${(cents / 100).toFixed(0)}`
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString()
  }

  if (loading) {
    return <div className="p-4">Loading...</div>
  }

  if (!order) {
    return <div className="p-4">Order not found</div>
  }

  return (
    <div className="p-4 max-w-[80mm] mx-auto font-mono text-sm">
      <style jsx global>{`
        @media print {
          body {
            width: 80mm;
            margin: 0;
            padding: 0;
          }
          @page {
            size: 80mm auto;
            margin: 0;
          }
        }
      `}</style>

      {/* Header */}
      <div className="text-center border-b border-dashed border-black pb-2 mb-2">
        <h1 className="font-bold text-base">{restaurant?.name}</h1>
        <p className="text-xs">Order #{orderId.slice(-8).toUpperCase()}</p>
        <p className="text-xs">{formatDate(order.created_at)}</p>
      </div>

      {/* Table */}
      <div className="text-center font-bold text-lg py-2 border-b border-dashed border-black mb-2">
        {order.table?.display_name || 'Unknown Table'}
      </div>

      {/* Items */}
      <div className="space-y-2 pb-2 border-b border-dashed border-black mb-2">
        {order.items?.map((item) => (
          <div key={item.id}>
            <div className="flex justify-between">
              <span className="font-bold">{item.qty}x {item.name_snapshot}</span>
              <span>{formatPrice(item.unit_price_cents * item.qty)}</span>
            </div>
            {item.modifiers && item.modifiers.length > 0 && (
              <div className="text-xs pl-4">
                {item.modifiers.map((m, i) => (
                  <span key={i}>- {m.name_snapshot}</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Notes */}
      {order.notes && (
        <div className="pb-2 border-b border-dashed border-black mb-2">
          <p className="font-bold">Notes:</p>
          <p>{order.notes}</p>
        </div>
      )}

      {/* Total */}
      <div className="flex justify-between font-bold text-base">
        <span>TOTAL</span>
        <span>{formatPrice(order.total_cents)}</span>
      </div>

      {/* Footer */}
      <div className="text-center text-xs mt-4 pt-2 border-t border-dashed border-black">
        <p>Thank you for your order!</p>
        <p>Powered by ORDERLY</p>
      </div>
    </div>
  )
}
