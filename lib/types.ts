export interface Restaurant {
  id: string
  slug: string
  name: string
  description: string | null
  logo_url: string | null
  banner_url: string | null
  address: string | null
  phone: string | null
  timezone: string
  currency: string
  created_at: string
}

export interface Table {
  id: string
  restaurant_id: string
  code: string
  display_name: string
  active: boolean
}

export interface MenuCategory {
  id: string
  restaurant_id: string
  name: string
  description: string | null
  sort_order: number
}

export interface MenuItem {
  id: string
  restaurant_id: string
  category_id: string
  name: string
  description: string | null
  base_price_cents: number
  available: boolean
  image_url: string | null
  aliases: string[]
  dietary_tags: string[]
  category?: MenuCategory
  modifier_groups?: ModifierGroup[]
}

export interface ModifierGroup {
  id: string
  restaurant_id: string
  name: string
  min_select: number
  max_select: number
  required: boolean
  options?: ModifierOption[]
}

export interface ModifierOption {
  id: string
  group_id: string
  name: string
  price_delta_cents: number
  available: boolean
}

export interface Session {
  id: string
  restaurant_id: string
  table_id: string
  created_at: string
  last_active_at: string
}

export interface Cart {
  id: string
  session_id: string
  subtotal_cents: number
  total_cents: number
  updated_at: string
  items?: CartItem[]
}

export interface CartItem {
  id: string
  cart_id: string
  menu_item_id: string
  name_snapshot: string
  unit_price_cents: number
  qty: number
  modifiers?: CartItemModifier[]
}

export interface CartItemModifier {
  id: string
  cart_item_id: string
  modifier_group_id: string
  modifier_option_id: string
  name_snapshot: string
  price_delta_cents: number
}

export type OrderStatus = 'NEW' | 'ACCEPTED' | 'IN_PROGRESS' | 'READY' | 'SERVED' | 'CANCELLED'

export interface Order {
  id: string
  restaurant_id: string
  table_id: string
  session_id: string
  status: OrderStatus
  created_at: string
  notes: string | null
  total_cents: number
  items?: OrderItem[]
  table?: Table
}

export interface OrderItem {
  id: string
  order_id: string
  menu_item_id: string
  name_snapshot: string
  unit_price_cents: number
  qty: number
  modifiers?: OrderItemModifier[]
}

export interface OrderItemModifier {
  id: string
  order_item_id: string
  name_snapshot: string
  price_delta_cents: number
}

export interface MenuWithCategories {
  categories: (MenuCategory & { items: MenuItem[] })[]
}

export interface CartWithItems extends Cart {
  items: (CartItem & { modifiers: CartItemModifier[] })[]
}

export interface SessionData {
  session: Session
  cart: CartWithItems
  restaurant: Restaurant
  table: Table
}

// LLM Action types
export type ActionType =
  | 'ADD_ITEM'
  | 'REMOVE_ITEM'
  | 'UPDATE_QTY'
  | 'SET_SIZE'
  | 'SET_MODIFIER'
  | 'CLEAR_ITEM'
  | 'ASK_CLARIFYING_QUESTION'
  | 'START_CHECKOUT'
  | 'PLACE_ORDER'

export interface LLMAction {
  type: ActionType
  payload: Record<string, unknown>
}

export interface LLMResponse {
  assistant_message: string
  actions: LLMAction[]
  clarifying_question: string | null
  confidence: number
}

export interface ChatTurnResponse {
  transcript: string
  assistantMessage: string
  clarifyingQuestion: string | null
  cart: CartWithItems
  appliedActions: LLMAction[]
  errors: string[]
  candidates?: { id: string; name: string; price: number }[]
  upsellSuggestion?: string | null
  orderId?: string | null
}

export interface UserProfile {
  id: string
  email: string
  display_name: string | null
  phone: string | null
  favorite_items: string[]
  dietary_preferences: string[]
  created_at: string
}

// Alias for components that use the simpler preferences interface
export interface UserPreferences {
  displayName?: string | null
  dietaryPreferences?: string[]
  favoriteItems?: string[]
}
