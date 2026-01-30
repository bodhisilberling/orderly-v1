'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import type { MenuItem, ModifierGroup } from '@/lib/types'

interface MenuItemDialogProps {
  item: MenuItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd: (item: MenuItem, modifiers: { optionId: string }[]) => void
}

export function MenuItemDialog({ item, open, onOpenChange, onAdd }: MenuItemDialogProps) {
  const [selectedModifiers, setSelectedModifiers] = useState<Record<string, string>>({})

  // Reset selections when item changes
  useEffect(() => {
    if (item?.modifier_groups) {
      const defaults: Record<string, string> = {}
      item.modifier_groups.forEach((group: ModifierGroup) => {
        if (group.required && group.options && group.options.length > 0) {
          defaults[group.id] = group.options[0].id
        }
      })
      setSelectedModifiers(defaults)
    } else {
      setSelectedModifiers({})
    }
  }, [item])

  if (!item) return null

  const formatPrice = (cents: number) => {
    return `P${(cents / 100).toFixed(0)}`
  }

  const handleAdd = () => {
    const modifiers = Object.entries(selectedModifiers).map(([_, optionId]) => ({
      optionId
    }))
    onAdd(item, modifiers)
  }

  const isValid = () => {
    if (!item.modifier_groups) return true
    
    for (const group of item.modifier_groups) {
      if (group.required && !selectedModifiers[group.id]) {
        return false
      }
    }
    return true
  }

  // Calculate total price
  let totalPrice = item.base_price_cents
  if (item.modifier_groups) {
    for (const group of item.modifier_groups) {
      const selectedOptionId = selectedModifiers[group.id]
      if (selectedOptionId && group.options) {
        const option = group.options.find(o => o.id === selectedOptionId)
        if (option) {
          totalPrice += option.price_delta_cents
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item.name}</DialogTitle>
          <DialogDescription>
            {item.description || 'Select your options below'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {item.modifier_groups?.map((group: ModifierGroup) => (
            <div key={group.id}>
              <Label className="text-sm font-medium flex items-center gap-2">
                {group.name}
                {group.required && (
                  <span className="text-xs text-destructive">Required</span>
                )}
              </Label>
              <RadioGroup
                value={selectedModifiers[group.id] || ''}
                onValueChange={(value) =>
                  setSelectedModifiers((prev) => ({ ...prev, [group.id]: value }))
                }
                className="mt-2 space-y-2"
              >
                {group.options?.map((option) => (
                  <div
                    key={option.id}
                    className="flex items-center justify-between p-2 rounded-lg border border-border hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value={option.id} id={option.id} />
                      <Label htmlFor={option.id} className="text-sm cursor-pointer">
                        {option.name}
                      </Label>
                    </div>
                    {option.price_delta_cents > 0 && (
                      <span className="text-xs text-muted-foreground">
                        +{formatPrice(option.price_delta_cents)}
                      </span>
                    )}
                  </div>
                ))}
              </RadioGroup>
            </div>
          ))}
        </div>

        <DialogFooter className="flex items-center justify-between gap-2">
          <span className="text-lg font-semibold text-foreground">
            {formatPrice(totalPrice)}
          </span>
          <Button onClick={handleAdd} disabled={!isValid()}>
            Add to Cart
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
