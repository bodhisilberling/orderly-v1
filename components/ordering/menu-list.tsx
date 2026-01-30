'use client'

import { useState, useEffect } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, Coffee, Pizza, Salad, Drumstick, UtensilsCrossed, ImageOff } from 'lucide-react'
import type { MenuCategory, MenuItem } from '@/lib/types'
import { useCart } from '@/lib/cart-context'
import { MenuItemDialog } from './menu-item-dialog'

interface MenuListProps {
  categories: (MenuCategory & { items: MenuItem[] })[]
}

function getCategoryIcon(name: string) {
  const lower = name.toLowerCase()
  if (lower.includes('coffee') || lower.includes('frappe') || lower.includes('tea') || lower.includes('signature') || lower.includes('soda') || lower.includes('affogato')) {
    return <Coffee className="h-4 w-4" />
  }
  if (lower.includes('pizza')) {
    return <Pizza className="h-4 w-4" />
  }
  if (lower.includes('salad')) {
    return <Salad className="h-4 w-4" />
  }
  if (lower.includes('wing')) {
    return <Drumstick className="h-4 w-4" />
  }
  return <UtensilsCrossed className="h-4 w-4" />
}

export function MenuList({ categories }: MenuListProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const { addItem } = useCart()

  useEffect(() => {
    if (categories.length > 0 && !activeCategory) {
      setActiveCategory(categories[0].id)
    }
  }, [categories, activeCategory])

  const formatPrice = (cents: number) => {
    return `P${(cents / 100).toFixed(0)}`
  }

  const handleQuickAdd = async (item: MenuItem) => {
    // If item has modifier groups, open dialog
    if (item.modifier_groups && item.modifier_groups.length > 0) {
      setSelectedItem(item)
      return
    }
    await addItem(item)
  }

  const handleAddWithModifiers = async (item: MenuItem, modifiers: { optionId: string }[]) => {
    await addItem(item, 1, modifiers)
    setSelectedItem(null)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Category tabs */}
      <ScrollArea className="w-full whitespace-nowrap border-b border-border">
        <div className="flex gap-2 p-3">
          {categories.map((category) => (
            <Button
              key={category.id}
              variant={activeCategory === category.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveCategory(category.id)}
              className="flex items-center gap-1.5 shrink-0"
            >
              {getCategoryIcon(category.name)}
              <span className="text-xs">{category.name}</span>
            </Button>
          ))}
        </div>
      </ScrollArea>

      {/* Menu items */}
      <ScrollArea className="flex-1">
        <div className="p-4 grid gap-3">
          {categories
            .filter((c) => c.id === activeCategory)
            .map((category) =>
              category.items.map((item) => (
                <Card
                  key={item.id}
                  className="p-3 flex gap-3 hover:bg-muted/50 transition-colors"
                >
                  {/* Item image */}
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-muted shrink-0">
                    {item.image_url ? (
                      <img
                        src={item.image_url || "/placeholder.svg"}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageOff className="h-6 w-6 text-muted-foreground/50" />
                      </div>
                    )}
                  </div>
                  
                  {/* Item details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <h4 className="font-medium text-sm text-foreground truncate">
                      {item.name}
                    </h4>
                    {item.description && (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {item.description}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge variant="secondary" className="text-xs font-semibold">
                        {formatPrice(item.base_price_cents)}
                      </Badge>
                      {item.modifier_groups && item.modifier_groups.length > 0 && (
                        <span className="text-xs text-muted-foreground">
                          +options
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Add button */}
                  <Button
                    size="icon"
                    variant="outline"
                    className="shrink-0 h-8 w-8 bg-transparent self-center"
                    onClick={() => handleQuickAdd(item)}
                  >
                    <Plus className="h-4 w-4" />
                    <span className="sr-only">Add {item.name}</span>
                  </Button>
                </Card>
              ))
            )}
        </div>
      </ScrollArea>

      {/* Modifier dialog */}
      <MenuItemDialog
        item={selectedItem}
        open={!!selectedItem}
        onOpenChange={(open) => !open && setSelectedItem(null)}
        onAdd={handleAddWithModifiers}
      />
    </div>
  )
}
