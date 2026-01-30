'use client'

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import type { CartWithItems, Restaurant, Table, Session, MenuItem } from './types'

interface CartContextType {
  cart: CartWithItems | null
  session: Session | null
  restaurant: Restaurant | null
  table: Table | null
  isLoading: boolean
  error: string | null
  initSession: (tableCode: string, slug?: string) => Promise<Session | null>
  loadSession: (sessionId: string) => Promise<void>
  addItem: (menuItem: MenuItem, qty?: number, modifiers?: { optionId: string }[]) => Promise<void>
  updateQty: (cartItemId: string, qty: number) => Promise<void>
  removeItem: (cartItemId: string) => Promise<void>
  placeOrder: (notes?: string) => Promise<{ orderId: string } | null>
  refreshCart: () => Promise<void>
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartWithItems | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [table, setTable] = useState<Table | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const initSession = useCallback(async (tableCode: string, slug?: string): Promise<Session | null> => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableCode, slug })
      })
      
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to start session')
      }

      const data = await res.json()
      const newSession = { id: data.sessionId, ...data.session } as Session
      setSession(newSession)
      setCart(data.cart)
      setRestaurant(data.restaurant)
      setTable(data.table)

      return newSession
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start session')
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadSession = useCallback(async (sessionId: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/session/${sessionId}`)
      
      if (!res.ok) {
        throw new Error('Session not found')
      }

      const data = await res.json()
      setSession(data.session)
      setCart(data.cart)
      setRestaurant(data.restaurant)
      setTable(data.table)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session')
      // Clear invalid session
      if (typeof window !== 'undefined') {
        localStorage.removeItem('orderly_session_id')
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const refreshCart = useCallback(async () => {
    if (!session) return
    
    try {
      const res = await fetch(`/api/session/${session.id}`)
      if (res.ok) {
        const data = await res.json()
        setCart(data.cart)
      }
    } catch (err) {
      console.error('Failed to refresh cart:', err)
    }
  }, [session])

  const addItem = useCallback(async (menuItem: MenuItem, qty = 1, modifiers?: { optionId: string }[]) => {
    if (!session) return
    
    setIsLoading(true)
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: session.id,
          menuItemId: menuItem.id,
          qty,
          modifiers
        })
      })

      if (!res.ok) {
        throw new Error('Failed to add item')
      }

      const data = await res.json()
      setCart(data.cart)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add item')
    } finally {
      setIsLoading(false)
    }
  }, [session])

  const updateQty = useCallback(async (cartItemId: string, qty: number) => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/cart', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cartItemId, qty })
      })

      if (!res.ok) {
        throw new Error('Failed to update quantity')
      }

      const data = await res.json()
      setCart(data.cart)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update quantity')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const removeItem = useCallback(async (cartItemId: string) => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/cart?cartItemId=${cartItemId}`, {
        method: 'DELETE'
      })

      if (!res.ok) {
        throw new Error('Failed to remove item')
      }

      const data = await res.json()
      setCart(data.cart)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove item')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const placeOrder = useCallback(async (notes?: string) => {
    if (!session) return null
    
    setIsLoading(true)
    try {
      const res = await fetch('/api/order/place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.id, notes })
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to place order')
      }

      const data = await res.json()
      
      // Refresh cart (should be empty now)
      await refreshCart()
      
      return { orderId: data.orderId }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order')
      return null
    } finally {
      setIsLoading(false)
    }
  }, [session, refreshCart])

  return (
    <CartContext.Provider
      value={{
        cart,
        session,
        restaurant,
        table,
        isLoading,
        error,
        initSession,
        loadSession,
        addItem,
        updateQty,
        removeItem,
        placeOrder,
        refreshCart
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
