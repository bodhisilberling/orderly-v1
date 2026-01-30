'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useCart } from '@/lib/cart-context'
import { MenuList } from '@/components/ordering/menu-list'
import { CartDrawer } from '@/components/ordering/cart-drawer'
import { ChatInput } from '@/components/ordering/chat-input'
import { VoiceButton } from '@/components/ordering/voice-button'
import { VapiVoiceButton } from '@/components/ordering/vapi-voice-button'
import { AssistantMessage } from '@/components/ordering/assistant-message'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Loader2, Coffee, MessageSquare, Mic } from 'lucide-react'
import type { MenuCategory, MenuItem, ChatTurnResponse, UserPreferences } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { ThemeToggle } from '@/components/theme-toggle'
import { Logo } from '@/components/logo'

interface UserMemory {
  displayName?: string | null
  dietaryPreferences?: string[]
  favoriteItems?: string[]
  topItems?: { name: string; timesOrdered: number; isFavorite?: boolean }[]
  dislikedItems?: string[]
  itemNotes?: { name: string; note: string }[]
  commonModifications?: string[]
  lastVisitItems?: string[]
  adventurousEater?: boolean
  avgOrderValue?: number
  typicalOrderSize?: number
}

export default function OrderingPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string
  const tableCode = params.tableCode as string
  const { session, restaurant, table, isLoading, error, initSession, loadSession, refreshCart } = useCart()
  const [menu, setMenu] = useState<{ categories: (MenuCategory & { items: MenuItem[] })[] } | null>(null)
  const [menuLoading, setMenuLoading] = useState(true)
  const [assistantMessage, setAssistantMessage] = useState<ChatTurnResponse | null>(null)
  const [orderMode, setOrderMode] = useState<'voice' | 'menu' | 'chat'>('voice')
  const [userMemory, setUserMemory] = useState<UserMemory | null>(null)

  // Initialize or load session
  useEffect(() => {
    const init = async () => {
      // Check for existing session
      const savedSessionId = typeof window !== 'undefined' 
        ? localStorage.getItem(`orderly_session_${slug}_${tableCode}`) 
        : null
      
      if (savedSessionId) {
        await loadSession(savedSessionId)
      } else {
        const newSession = await initSession(tableCode, slug)
        if (newSession?.id && typeof window !== 'undefined') {
          localStorage.setItem(`orderly_session_${slug}_${tableCode}`, newSession.id)
        }
      }
    }
    
    init()
  }, [tableCode, slug, initSession, loadSession])

  // Fetch rich user memory if logged in
  useEffect(() => {
    const fetchUserMemory = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        // Fetch all memory data in parallel
        const [
          { data: profile },
          { data: tasteProfile },
          { data: itemMemory },
          { data: recentVisits },
          { data: modifications }
        ] = await Promise.all([
          supabase
            .from('user_profiles')
            .select('display_name, dietary_preferences, favorite_items')
            .eq('id', user.id)
            .single(),
          supabase
            .from('user_taste_profile')
            .select('*')
            .eq('user_id', user.id)
            .single(),
          supabase
            .from('user_item_memory')
            .select('menu_item_name, times_ordered, is_favorite, is_disliked, notes')
            .eq('user_id', user.id)
            .order('times_ordered', { ascending: false })
            .limit(10),
          supabase
            .from('user_visits')
            .select('items_ordered')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1),
          supabase
            .from('user_modifications')
            .select('modification_text')
            .eq('user_id', user.id)
            .order('times_used', { ascending: false })
            .limit(5)
        ])
        
        if (profile) {
          setUserMemory({
            displayName: profile.display_name,
            dietaryPreferences: profile.dietary_preferences || [],
            favoriteItems: profile.favorite_items || [],
            topItems: (itemMemory || [])
              .filter((i: any) => !i.is_disliked)
              .map((i: any) => ({
                name: i.menu_item_name,
                timesOrdered: i.times_ordered,
                isFavorite: i.is_favorite
              })),
            dislikedItems: (itemMemory || [])
              .filter((i: any) => i.is_disliked)
              .map((i: any) => i.menu_item_name),
            itemNotes: (itemMemory || [])
              .filter((i: any) => i.notes)
              .map((i: any) => ({ name: i.menu_item_name, note: i.notes })),
            commonModifications: (modifications || []).map((m: any) => m.modification_text),
            lastVisitItems: recentVisits?.[0]?.items_ordered || [],
            adventurousEater: tasteProfile?.adventurous_eater ?? false,
            avgOrderValue: tasteProfile?.avg_order_value_cents || 0,
            typicalOrderSize: tasteProfile?.typical_order_size || 2
          })
        }
      }
    }
    
    fetchUserMemory()
  }, [])

  // Load menu
  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const res = await fetch(`/api/menu?slug=${slug}`)
        if (res.ok) {
          const data = await res.json()
          setMenu(data)
        }
      } catch (err) {
        console.error('Failed to load menu:', err)
      } finally {
        setMenuLoading(false)
      }
    }
    
    fetchMenu()
  }, [slug])

  const handleChatSend = async (message: string) => {
    if (!session) return

    try {
      const res = await fetch('/api/chat/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.id, text: message })
      })

      if (res.ok) {
        const data: ChatTurnResponse = await res.json()
        setAssistantMessage(data)
        await refreshCart()
        
        // If order was placed, redirect to confirmation
        if (data.orderId) {
          router.push(`/order/${data.orderId}`)
        }
      }
    } catch (err) {
      console.error('Chat error:', err)
    }
  }

  const handleVoiceSend = async (audioBlob: Blob) => {
    if (!session) return

    const formData = new FormData()
    formData.append('sessionId', session.id)
    formData.append('audio', audioBlob, 'recording.webm')

    try {
      const res = await fetch('/api/voice/turn', {
        method: 'POST',
        body: formData
      })

      if (res.ok) {
        const data: ChatTurnResponse = await res.json()
        setAssistantMessage(data)
        await refreshCart()
      }
    } catch (err) {
      console.error('Voice error:', err)
    }
  }

  const handleSelectCandidate = async (candidate: { id: string; name: string; price: number }) => {
    await handleChatSend(`I meant: ${candidate.name}`)
  }

  if (isLoading || menuLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="mt-3 text-muted-foreground">Loading menu...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <Coffee className="h-8 w-8 text-destructive" />
          </div>
          <h1 className="text-xl font-semibold text-foreground mb-2">Unable to Load</h1>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo size="sm" showText={false} />
            <div>
              <h1 className="font-semibold text-lg text-foreground">
                {restaurant?.name || 'Restaurant'}
              </h1>
              <p className="text-sm text-muted-foreground">
                {userMemory?.displayName 
                  ? `Welcome back, ${userMemory.displayName}!` 
                  : 'Welcome! Ready to take your order.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {table && (
              <Badge variant="secondary" className="text-sm">
                {table.display_name}
              </Badge>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex flex-col">
        <Tabs 
          value={orderMode} 
          onValueChange={(v) => setOrderMode(v as 'voice' | 'menu' | 'chat')}
          className="flex-1 flex flex-col"
        >
          {/* Voice is primary - show hero when active */}
          <TabsContent value="voice" className="flex-1 flex flex-col mt-0">
            <div className="flex-1 flex flex-col">
              {/* Hero voice section */}
              <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-b from-primary/5 to-background">
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                    <Mic className="h-8 w-8 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground mb-2">
                    Just tell me what you want
                  </h2>
                  <p className="text-muted-foreground max-w-xs mx-auto">
                    Tap the mic and say your order. I'll remember your preferences and help you find the perfect meal.
                  </p>
                </div>
                
                {menu && (
                  <VapiVoiceButton
                    menuItems={menu.categories.flatMap(c => c.items)}
                    restaurantName={restaurant?.name || 'Restaurant'}
                    tableCode={table?.display_name || tableCode}
                    sessionId={session?.id || null}
                    userMemory={userMemory}
                    onAddToCart={async (item, qty) => {
                      if (!session) return
                      try {
                        await fetch('/api/cart', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            sessionId: session.id,
                            menuItemId: item.id,
                            qty
                          })
                        })
                        await refreshCart()
                      } catch (err) {
                        console.error('Failed to add to cart:', err)
                      }
                    }}
                    onOrderPlaced={(orderId) => {
                      router.push(`/order/${orderId}`)
                    }}
                  />
                )}
              </div>
              
              {/* Secondary options at bottom */}
              <div className="p-4 border-t border-border bg-card">
                <p className="text-xs text-center text-muted-foreground mb-3">
                  Or choose another way to order
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setOrderMode('menu')}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                  >
                    <Coffee className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Browse Menu</span>
                  </button>
                  <button
                    onClick={() => setOrderMode('chat')}
                    className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                  >
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Type to Chat</span>
                  </button>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="menu" className="flex-1 flex flex-col mt-0">
            {/* Back to voice option */}
            <div className="px-4 pt-4 pb-2">
              <button
                onClick={() => setOrderMode('voice')}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors"
              >
                <Mic className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-primary">Switch to Voice Ordering</span>
              </button>
            </div>
            {menu && <MenuList categories={menu.categories} />}
          </TabsContent>

          <TabsContent value="chat" className="flex-1 flex flex-col p-4 mt-0">
            {/* Back to voice option */}
            <button
              onClick={() => setOrderMode('voice')}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors mb-4"
            >
              <Mic className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary">Switch to Voice Ordering</span>
            </button>
            
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              {/* Voice button */}
              <VoiceButton onRecordingComplete={handleVoiceSend} />
              
              {/* Assistant message */}
              {assistantMessage && (
                <div className="w-full max-w-md">
                  <AssistantMessage
                    message={assistantMessage.assistantMessage}
                    clarifyingQuestion={assistantMessage.clarifyingQuestion}
                    candidates={assistantMessage.candidates}
                    onSelectCandidate={handleSelectCandidate}
                  />
                </div>
              )}

              {/* Transcript preview */}
              {assistantMessage?.transcript && (
                <p className="text-sm text-muted-foreground text-center">
                  You said: "{assistantMessage.transcript}"
                </p>
              )}
            </div>

            {/* Chat input */}
            <div className="mt-auto pt-4">
              <ChatInput onSend={handleChatSend} />
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Cart drawer */}
      <CartDrawer />
    </div>
  )
}
