'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter
} from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { ShoppingCart, Minus, Plus, Trash2, Loader2 } from 'lucide-react'
import { useCart } from '@/lib/cart-context'

export function CartDrawer() {
  const router = useRouter()
  const { cart, table, updateQty, removeItem, placeOrder, isLoading } = useCart()
  const [notes, setNotes] = useState('')
  const [isPlacing, setIsPlacing] = useState(false)

  const itemCount = cart?.items?.reduce((sum, item) => sum + item.qty, 0) || 0
  const total = cart?.total_cents || 0

  const formatPrice = (cents: number) => {
    return `P${(cents / 100).toFixed(0)}`
  }

  const handlePlaceOrder = async () => {
    setIsPlacing(true)
    const result = await placeOrder(notes)
    setIsPlacing(false)
    
    if (result?.orderId) {
      router.push(`/order/${result.orderId}`)
    }
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="default"
          size="lg"
          className="fixed bottom-4 right-4 h-14 px-6 shadow-lg z-50"
        >
          <ShoppingCart className="h-5 w-5 mr-2" />
          <span className="font-semibold">Cart</span>
          {itemCount > 0 && (
            <Badge
              variant="secondary"
              className="ml-2 bg-primary-foreground text-primary"
            >
              {itemCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Your Order
            {table && (
              <Badge variant="outline" className="ml-auto">
                {table.display_name}
              </Badge>
            )}
          </SheetTitle>
        </SheetHeader>

        {itemCount === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <ShoppingCart className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Your cart is empty</p>
              <p className="text-sm mt-1">Add items from the menu</p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4 py-4">
                {cart?.items?.map((item) => (
                  <div key={item.id} className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm text-foreground">
                          {item.name_snapshot}
                        </h4>
                        {item.modifiers && item.modifiers.length > 0 && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {item.modifiers.map((m) => m.name_snapshot).join(', ')}
                          </p>
                        )}
                        <p className="text-sm font-medium text-foreground mt-1">
                          {formatPrice(item.unit_price_cents * item.qty)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 bg-transparent"
                          onClick={() => updateQty(item.id, item.qty - 1)}
                          disabled={isLoading}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center text-sm font-medium">
                          {item.qty}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 bg-transparent"
                          onClick={() => updateQty(item.id, item.qty + 1)}
                          disabled={isLoading}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => removeItem(item.id)}
                          disabled={isLoading}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <Separator />
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="space-y-4 pt-4 border-t border-border">
              <Textarea
                placeholder="Special instructions or notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="resize-none h-20"
              />

              <div className="flex items-center justify-between text-lg font-semibold">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>

              <SheetFooter>
                <Button
                  size="lg"
                  className="w-full"
                  onClick={handlePlaceOrder}
                  disabled={isPlacing || itemCount === 0}
                >
                  {isPlacing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Placing Order...
                    </>
                  ) : (
                    `Place Order - ${formatPrice(total)}`
                  )}
                </Button>
              </SheetFooter>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
