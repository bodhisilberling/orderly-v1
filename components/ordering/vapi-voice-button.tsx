'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Vapi from '@vapi-ai/web'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Phone, PhoneOff, Loader2, Volume2, VolumeX, Sparkles, ShoppingBag } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MenuItem } from '@/lib/types'
import { UserPreferences } from '@/lib/types' // Declare UserPreferences import

interface UserMemory {
  displayName?: string | null
  dietaryPreferences?: string[]
  favoriteItems?: string[]
  // Rich memory fields
  topItems?: { name: string; timesOrdered: number; isFavorite?: boolean }[]
  dislikedItems?: string[]
  itemNotes?: { name: string; note: string }[]
  commonModifications?: string[]
  lastVisitItems?: string[]
  adventurousEater?: boolean
  avgOrderValue?: number
  typicalOrderSize?: number
}

interface VapiVoiceButtonProps {
  menuItems: MenuItem[]
  restaurantName: string
  tableCode: string
  sessionId: string | null
  userMemory?: UserMemory | null
  onAddToCart: (item: MenuItem, qty: number) => void
  onOrderPlaced: (orderId: string) => void
  disabled?: boolean
}

type CallStatus = 'idle' | 'connecting' | 'active' | 'ending'

interface TranscriptMessage {
  role: 'user' | 'assistant'
  text: string
  timestamp: Date
}

export function VapiVoiceButton({
  menuItems,
  restaurantName,
  tableCode,
  sessionId,
  userMemory,
  onAddToCart,
  onOrderPlaced,
  disabled,
  userPreferences // Use userPreferences prop
}: VapiVoiceButtonProps) {
  const [callStatus, setCallStatus] = useState<CallStatus>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([])
  const [currentSpeech, setCurrentSpeech] = useState<string>('')
  const [volumeLevel, setVolumeLevel] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [vapiKey, setVapiKey] = useState<string | null>(null)
  const [keyLoading, setKeyLoading] = useState(true)
  const [visualItems, setVisualItems] = useState<MenuItem[]>([]) // Items to show visually
  const [lastAddedItem, setLastAddedItem] = useState<MenuItem | null>(null) // Just added item
  const transcriptEndRef = useRef<HTMLDivElement>(null)
  const vapiRef = useRef<Vapi | null>(null)

  // Function to find menu items mentioned in text
  const findMentionedItems = useCallback((text: string): MenuItem[] => {
    const lowerText = text.toLowerCase()
    const foundItems: MenuItem[] = []
    
    for (const item of menuItems) {
      // Check if item name is mentioned
      const itemNameLower = item.name.toLowerCase()
      if (lowerText.includes(itemNameLower)) {
        foundItems.push(item)
        continue
      }
      
      // Check aliases
      if (item.aliases) {
        for (const alias of item.aliases) {
          if (lowerText.includes(alias.toLowerCase())) {
            foundItems.push(item)
            break
          }
        }
      }
      
      // Check for partial matches (e.g., "americano" matches "Cafe Americano")
      const words = itemNameLower.split(/[\s()]+/).filter(w => w.length > 3)
      for (const word of words) {
        if (lowerText.includes(word) && !foundItems.includes(item)) {
          foundItems.push(item)
          break
        }
      }
    }
    
    // Return unique items, max 3
    return foundItems.slice(0, 3)
  }, [menuItems])

  // Fetch VAPI public key from server
  useEffect(() => {
    fetch('/api/vapi/config')
      .then(res => res.json())
      .then(data => {
        if (data.publicKey) {
          setVapiKey(data.publicKey)
        }
      })
      .catch(() => {})
      .finally(() => setKeyLoading(false))
  }, [])

  // Build menu context for the AI
  const buildMenuContext = useCallback(() => {
    const categories = [...new Set(menuItems.map(item => item.category?.name || 'Other'))]
    
    let menuText = `Menu for ${restaurantName}:\n\n`
    
    categories.forEach(category => {
      const items = menuItems.filter(item => (item.category?.name || 'Other') === category)
      menuText += `${category}:\n`
      items.forEach(item => {
        const price = (item.base_price_cents / 100).toFixed(0)
        menuText += `- ${item.name}: ${price} pesos`
        if (item.aliases && item.aliases.length > 0) {
          menuText += ` (also called: ${item.aliases.join(', ')})`
        }
        menuText += '\n'
      })
      menuText += '\n'
    })
    
    return menuText
  }, [menuItems, restaurantName])

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcript, currentSpeech])

  const startCall = useCallback(async () => {
    if (!vapiKey) {
      setError('Voice service not configured')
      return
    }

    setCallStatus('connecting')
    setError(null)
    setTranscript([])

    try {
      const vapi = new Vapi(vapiKey)
      vapiRef.current = vapi

      // Set up event listeners
      vapi.on('call-start', () => {
        console.log('[v0] VAPI call started')
        setCallStatus('active')
        setError(null)
      })

      vapi.on('call-end', () => {
        console.log('[v0] VAPI call ended')
        setCallStatus('idle')
        setCurrentSpeech('')
        vapiRef.current = null
      })

      vapi.on('volume-level', (level: number) => {
        setVolumeLevel(level)
      })

      vapi.on('message', (message: any) => {
        console.log('[v0] VAPI message:', message.type)
        
        if (message.type === 'transcript') {
          if (message.transcriptType === 'final') {
            setTranscript(prev => [...prev, {
              role: message.role,
              text: message.transcript,
              timestamp: new Date()
            }])
            setCurrentSpeech('')
            
            // Find mentioned items and show them visually
            const mentioned = findMentionedItems(message.transcript)
            if (mentioned.length > 0) {
              setVisualItems(mentioned)
            }
          } else if (message.transcriptType === 'partial') {
            setCurrentSpeech(message.transcript)
            
            // Also check partial speech for items to show
            const mentioned = findMentionedItems(message.transcript)
            if (mentioned.length > 0) {
              setVisualItems(mentioned)
            }
          }
        }

        // Handle tool calls for adding items to cart and placing orders
        if (message.type === 'tool-calls') {
          message.toolCallList?.forEach(async (toolCall: any) => {
            if (toolCall.function?.name === 'addToCart') {
              try {
                const args = typeof toolCall.function.arguments === 'string'
                  ? JSON.parse(toolCall.function.arguments)
                  : toolCall.function.arguments

                console.log('[v0] Add to cart tool call:', args)

                const menuItem = menuItems.find(
                  item => item.name.toLowerCase() === args.itemName?.toLowerCase() ||
                    item.aliases?.some((alias: string) => alias.toLowerCase() === args.itemName?.toLowerCase())
                )

                if (menuItem) {
                  onAddToCart(menuItem, args.quantity || 1)
                  console.log('[v0] Added to cart:', menuItem.name, args.quantity || 1)
                  
                  // Show the added item prominently
                  setLastAddedItem(menuItem)
                  setVisualItems([menuItem])
                  
                  // Clear the "just added" highlight after 3 seconds
                  setTimeout(() => setLastAddedItem(null), 3000)
                }
              } catch (err) {
                console.error('[v0] Failed to parse tool call:', err)
              }
            }

            if (toolCall.function?.name === 'placeOrder') {
              try {
                const args = typeof toolCall.function.arguments === 'string'
                  ? JSON.parse(toolCall.function.arguments)
                  : toolCall.function.arguments

                console.log('[v0] Place order tool call:', args)

                if (!sessionId) {
                  console.error('[v0] No session ID for placing order')
                  return
                }

                // Call the order placement API
                const res = await fetch('/api/order/place', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ 
                    sessionId, 
                    notes: args.specialNotes || null 
                  })
                })

                if (res.ok) {
                  const data = await res.json()
                  console.log('[v0] Order placed:', data.orderId)
                  
                  // End the call after order is placed
                  setTimeout(() => {
                    if (vapiRef.current) {
                      vapiRef.current.stop()
                    }
                    onOrderPlaced(data.orderId)
                  }, 3000) // Give time for the AI to say goodbye
                } else {
                  console.error('[v0] Failed to place order:', await res.text())
                }
              } catch (err) {
                console.error('[v0] Failed to place order:', err)
              }
            }
          })
        }
      })

      vapi.on('error', (err: any) => {
        console.error('[v0] VAPI error:', JSON.stringify(err))
        setError(err?.errorMessage || err?.message || 'Voice call error')
        setCallStatus('idle')
      })

      const menuContext = buildMenuContext()
      
      // Build rich user memory context for deep personalization
      let userContext = ''
      if (userMemory?.displayName) {
        const topItemsStr = userMemory.topItems?.slice(0, 3)
          .map(i => `${i.name} (${i.timesOrdered}x${i.isFavorite ? ', favorite' : ''})`)
          .join('; ') || 'none yet'
        
        const dislikedStr = userMemory.dislikedItems?.join(', ') || 'none'
        const notesStr = userMemory.itemNotes?.map(n => `${n.name}: "${n.note}"`).join('; ') || 'none'
        const modsStr = userMemory.commonModifications?.join(', ') || 'none'
        const lastItemsStr = userMemory.lastVisitItems?.join(', ') || 'unknown'

        userContext = `
===== CUSTOMER MEMORY - USE THIS TO PERSONALIZE =====
Name: ${userMemory.displayName}
Dietary Restrictions: ${userMemory.dietaryPreferences?.join(', ') || 'None'}

ORDERING HISTORY:
- Frequently orders: ${topItemsStr}
- Dislikes/Avoids: ${dislikedStr}
- Last visit ordered: ${lastItemsStr}

KNOWN PREFERENCES:
- Item customizations: ${notesStr}
- Common requests: ${modsStr}

TASTE PROFILE:
- ${userMemory.adventurousEater ? 'Adventurous - likes trying new things' : 'Loyal customer - prefers familiar favorites'}
- Average order: ${userMemory.typicalOrderSize || 2} items, ~P${Math.round((userMemory.avgOrderValue || 0) / 100)}

PERSONALIZATION RULES:
1. Address them by name warmly: "${userMemory.displayName}"
2. NEVER suggest items they dislike or conflict with dietary restrictions
3. If they order something familiar, ask "The usual way?" or reference their preference
4. For regulars, acknowledge favorites: "Your usual [item]?" 
5. Suggest new items similar to their favorites
6. Match upsells to their taste and typical spend
===== END MEMORY =====
`
      }

      // Build personalized greeting
      let greeting = ''
      if (userMemory?.displayName) {
        const favoriteItem = userMemory.topItems?.[0]?.name
        if (favoriteItem) {
          greeting = `Hi ${userMemory.displayName}! Welcome back to ${restaurantName}! Would you like your usual ${favoriteItem}, or are you in the mood for something different today?`
        } else {
          greeting = `Hi ${userMemory.displayName}! Great to see you at ${restaurantName}. I'm here to help with your order at Table ${tableCode}. What sounds good today?`
        }
      } else {
        greeting = `Hi! Welcome to ${restaurantName}. I'm here to help you with your order at Table ${tableCode}. What would you like to have today?`
      }

      // Start the call with transient assistant configuration
      await vapi.start({
        name: `${restaurantName} Order Assistant`,
        firstMessage: greeting,
        model: {
          provider: 'openai',
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `You are a friendly and efficient voice ordering assistant for ${restaurantName}. You help customers at Table ${tableCode} place their food and drink orders.
${userContext}
IMPORTANT RULES:
1. Be warm, friendly, and conversational - like a real server
2. When a customer orders something, ALWAYS use the addToCart tool to add it
3. Confirm each item added: "I've added [item] to your order"
4. If an item isn't on the menu, politely suggest similar alternatives
5. Handle quantity requests naturally (e.g., "two lattes" = quantity 2)
6. UPSELLING: After adding items, naturally suggest ONE complementary item:
   - Coffee orders: "Would you like a pastry with that?"
   - Steak orders: "Can I get you a drink or appetizer to start?"
   - Pasta orders: "Our garlic bread goes great with that!"
   - Breakfast: "Can I get you a coffee or juice?"
7. After suggesting, ask if they'd like anything else
8. When they say they're done or want to place the order, summarize what's in their cart with the total, then ask for confirmation
9. When they confirm, use the placeOrder tool to submit their order
10. After placing the order, say goodbye and let them know their order has been sent to the kitchen
11. Keep responses concise and natural for voice conversation
12. Prices are in Philippine Pesos

${menuContext}

Remember: 
- Use addToCart when a customer wants to order something
- Use placeOrder when they confirm they want to submit their order
- Always confirm before placing the order`
            }
          ],
          tools: [
            {
              type: 'function',
              async: false,
              function: {
                name: 'addToCart',
                description: 'Add a menu item to the customer\'s cart. Call this whenever a customer orders something.',
                parameters: {
                  type: 'object',
                  properties: {
                    itemName: {
                      type: 'string',
                      description: 'The exact name of the menu item to add'
                    },
                    quantity: {
                      type: 'number',
                      description: 'How many of this item to add (default 1)'
                    }
                  },
                  required: ['itemName']
                }
              }
            },
            {
              type: 'function',
              async: false,
              function: {
                name: 'placeOrder',
                description: 'Submit the order to the kitchen. Call this when the customer confirms they want to place their order.',
                parameters: {
                  type: 'object',
                  properties: {
                    specialNotes: {
                      type: 'string',
                      description: 'Any special instructions or notes from the customer'
                    }
                  },
                  required: []
                }
              }
            }
          ]
        },
        voice: {
          provider: '11labs',
          voiceId: 'EXAVITQu4vr4xnSDxMaL'
        },
        transcriber: {
          provider: 'deepgram',
          model: 'nova-2',
          language: 'en'
        }
      })

      console.log('[v0] VAPI call starting...')
    } catch (err: any) {
      console.error('[v0] Failed to start call:', err)
      setError(err?.message || 'Failed to start voice call')
      setCallStatus('idle')
    }
  }, [buildMenuContext, restaurantName, tableCode, menuItems, onAddToCart, vapiKey, sessionId, onOrderPlaced, userMemory, findMentionedItems])

  const endCall = useCallback(() => {
    if (vapiRef.current) {
      setCallStatus('ending')
      vapiRef.current.stop()
    }
  }, [])

  const toggleMute = useCallback(() => {
    if (vapiRef.current) {
      const newMuted = !isMuted
      vapiRef.current.setMuted(newMuted)
      setIsMuted(newMuted)
    }
  }, [isMuted])

  if (keyLoading) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-6 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            Loading voice service...
          </p>
        </CardContent>
      </Card>
    )
  }

  if (!vapiKey) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Voice ordering requires VAPI configuration.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            Add VAPI_PUBLIC_KEY to enable voice ordering.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4 w-full max-w-md mx-auto">
      {/* Call Controls */}
      <div className="flex items-center justify-center gap-3">
        {callStatus === 'idle' ? (
          <Button
            size="lg"
            onClick={startCall}
            disabled={disabled}
            className="h-16 px-8 gap-3 text-lg"
          >
            <Phone className="h-6 w-6" />
            Start Voice Order
          </Button>
        ) : (
          <>
            <Button
              size="lg"
              variant="destructive"
              onClick={endCall}
              disabled={callStatus === 'ending'}
              className="h-16 px-6 gap-2"
            >
              {callStatus === 'ending' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <PhoneOff className="h-5 w-5" />
              )}
              End Call
            </Button>

            <Button
              size="lg"
              variant="outline"
              onClick={toggleMute}
              className={cn('h-16 w-16', isMuted && 'bg-destructive/10')}
            >
              {isMuted ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </Button>
          </>
        )}
      </div>

      {/* Status Badge */}
      <div className="flex justify-center">
        {callStatus === 'connecting' && (
          <Badge variant="secondary" className="gap-2">
            <Loader2 className="h-3 w-3 animate-spin" />
            Connecting...
          </Badge>
        )}
        {callStatus === 'active' && (
          <Badge variant="default" className="gap-2 bg-green-600">
            <div 
              className="h-2 w-2 rounded-full bg-white animate-pulse"
              style={{ transform: `scale(${1 + volumeLevel * 0.5})` }}
            />
            {volumeLevel > 0.1 ? 'Speaking...' : 'Listening...'}
          </Badge>
        )}
        {error && (
          <Badge variant="destructive">{error}</Badge>
        )}
      </div>

      {/* Visual Item Display */}
      {callStatus === 'active' && visualItems.length > 0 && (
        <Card className="overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              {lastAddedItem ? (
                <>
                  <ShoppingBag className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-600">Added to cart!</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium text-muted-foreground">
                    {visualItems.length === 1 ? 'Showing item' : 'Suggested items'}
                  </span>
                </>
              )}
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {visualItems.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex-shrink-0 w-32 rounded-lg overflow-hidden border transition-all",
                    lastAddedItem?.id === item.id 
                      ? "ring-2 ring-green-500 border-green-500" 
                      : "border-border"
                  )}
                >
                  {item.image_url ? (
                    <div className="relative w-full h-24 bg-muted">
                      <img
                        src={item.image_url || "/placeholder.svg"}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      {lastAddedItem?.id === item.id && (
                        <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
                          <div className="bg-green-500 text-white rounded-full p-1">
                            <ShoppingBag className="h-4 w-4" />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-full h-24 bg-muted flex items-center justify-center">
                      <span className="text-2xl">
                        {item.category?.name?.toLowerCase().includes('coffee') ? '☕' : '🍽️'}
                      </span>
                    </div>
                  )}
                  <div className="p-2">
                    <p className="text-xs font-medium truncate">{item.name}</p>
                    <p className="text-xs text-primary font-semibold">
                      P{(item.base_price_cents / 100).toFixed(0)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transcript */}
      {(transcript.length > 0 || currentSpeech) && (
        <Card className="max-h-64 overflow-hidden">
          <CardContent className="p-3">
            <div className="max-h-56 overflow-y-auto space-y-2">
              {transcript.map((msg, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'flex gap-2 text-sm',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[80%] rounded-lg px-3 py-2',
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {currentSpeech && (
                <div className="flex gap-2 text-sm justify-end">
                  <div className="max-w-[80%] rounded-lg px-3 py-2 bg-primary/50 text-primary-foreground">
                    {currentSpeech}
                    <span className="animate-pulse">...</span>
                  </div>
                </div>
              )}
              <div ref={transcriptEndRef} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      {callStatus === 'idle' && transcript.length === 0 && (
        <p className="text-sm text-muted-foreground text-center">
          Tap to start a voice conversation with our AI assistant.
          <br />
          Just speak naturally to place your order.
        </p>
      )}
    </div>
  )
}
