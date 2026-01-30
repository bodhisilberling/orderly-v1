'use client'

import React from "react"

import { useState } from 'react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { 
  Clock, 
  ChefHat, 
  Bell, 
  Check, 
  X, 
  MoreVertical, 
  Printer,
  Copy,
  Loader2
} from 'lucide-react'
import type { Order, OrderStatus } from '@/lib/types'
import { formatDistanceToNow } from 'date-fns'

interface OrderCardProps {
  order: Order
  onStatusChange: (orderId: string, status: OrderStatus) => Promise<void>
}

const statusColors: Record<OrderStatus, string> = {
  NEW: 'bg-blue-500 text-white',
  ACCEPTED: 'bg-amber-500 text-white',
  IN_PROGRESS: 'bg-orange-500 text-white',
  READY: 'bg-green-500 text-white',
  SERVED: 'bg-muted text-muted-foreground',
  CANCELLED: 'bg-destructive text-destructive-foreground'
}

const nextStatus: Partial<Record<OrderStatus, { status: OrderStatus; label: string; icon: React.ElementType }>> = {
  NEW: { status: 'ACCEPTED', label: 'Accept', icon: Check },
  ACCEPTED: { status: 'IN_PROGRESS', label: 'Start Preparing', icon: ChefHat },
  IN_PROGRESS: { status: 'READY', label: 'Mark Ready', icon: Bell },
  READY: { status: 'SERVED', label: 'Mark Served', icon: Check }
}

export function OrderCard({ order, onStatusChange }: OrderCardProps) {
  const [loading, setLoading] = useState(false)

  const formatPrice = (cents: number) => {
    return `P${(cents / 100).toFixed(0)}`
  }

  const handleStatusChange = async (status: OrderStatus) => {
    setLoading(true)
    await onStatusChange(order.id, status)
    setLoading(false)
  }

  const handleCopyOrder = () => {
    const text = [
      order.table?.display_name || 'Unknown Table',
      '',
      ...(order.items?.map(item => {
        let line = `${item.qty}x ${item.name_snapshot}`
        if (item.modifiers && item.modifiers.length > 0) {
          line += ` (${item.modifiers.map(m => m.name_snapshot).join(', ')})`
        }
        return line
      }) || []),
      '',
      order.notes ? `Notes: ${order.notes}` : '',
      '',
      `Total: ${formatPrice(order.total_cents)}`
    ].filter(Boolean).join('\n')

    navigator.clipboard.writeText(text)
  }

  const handlePrint = () => {
    window.open(`/staff/orders/${order.id}/print`, '_blank')
  }

  const next = nextStatus[order.status]
  const timeAgo = formatDistanceToNow(new Date(order.created_at), { addSuffix: true })

  return (
    <Card className="overflow-hidden">
      <CardHeader className="py-3 px-4 flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge className={statusColors[order.status]}>
            {order.status.replace('_', ' ')}
          </Badge>
          <span className="text-sm font-medium text-foreground">
            {order.table?.display_name || 'Unknown'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {timeAgo}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleCopyOrder}>
                <Copy className="h-4 w-4 mr-2" />
                Copy Order
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                Print
              </DropdownMenuItem>
              {order.status !== 'CANCELLED' && order.status !== 'SERVED' && (
                <DropdownMenuItem 
                  onClick={() => handleStatusChange('CANCELLED')}
                  className="text-destructive"
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel Order
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="py-3 px-4">
        <div className="space-y-2">
          {order.items?.map((item) => (
            <div key={item.id} className="flex justify-between gap-2">
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  {item.qty}x {item.name_snapshot}
                </p>
                {item.modifiers && item.modifiers.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {item.modifiers.map(m => m.name_snapshot).join(', ')}
                  </p>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {formatPrice(item.unit_price_cents * item.qty)}
              </p>
            </div>
          ))}
        </div>

        {order.notes && (
          <div className="mt-3 p-2 bg-muted rounded-md">
            <p className="text-xs text-muted-foreground">Notes:</p>
            <p className="text-sm text-foreground">{order.notes}</p>
          </div>
        )}

        <div className="mt-3 pt-2 border-t border-border flex justify-between items-center">
          <span className="text-sm font-medium text-foreground">Total</span>
          <span className="text-sm font-semibold text-foreground">
            {formatPrice(order.total_cents)}
          </span>
        </div>
      </CardContent>

      {next && (
        <>
          <Separator />
          <CardFooter className="py-2 px-4">
            <Button 
              className="w-full" 
              onClick={() => handleStatusChange(next.status)}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <next.icon className="h-4 w-4 mr-2" />
              )}
              {next.label}
            </Button>
          </CardFooter>
        </>
      )}
    </Card>
  )
}
