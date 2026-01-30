import type { MenuItem } from './types'

interface MenuIndex {
  id: string
  name: string
  category: string
  price: number
  aliases: string[]
}

interface ResolveResult {
  item: MenuIndex | null
  confidence: number
  candidates: MenuIndex[]
}

// Normalize text for matching
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Calculate similarity score (simple Levenshtein-based)
function similarity(a: string, b: string): number {
  const aNorm = normalize(a)
  const bNorm = normalize(b)
  
  // Exact match
  if (aNorm === bNorm) return 1.0
  
  // Contains match
  if (aNorm.includes(bNorm) || bNorm.includes(aNorm)) return 0.8
  
  // Word overlap
  const aWords = new Set(aNorm.split(' '))
  const bWords = new Set(bNorm.split(' '))
  const intersection = new Set([...aWords].filter(x => bWords.has(x)))
  const union = new Set([...aWords, ...bWords])
  
  return intersection.size / union.size
}

// Build menu index from items
export function buildMenuIndex(items: MenuItem[], categories: { id: string; name: string }[]): MenuIndex[] {
  const categoryMap = new Map(categories.map(c => [c.id, c.name]))
  
  return items.map(item => ({
    id: item.id,
    name: item.name,
    category: categoryMap.get(item.category_id) || 'Unknown',
    price: item.base_price_cents,
    aliases: item.aliases || []
  }))
}

// Resolve a query to a menu item
export function resolveMenuItem(query: string, menuIndex: MenuIndex[]): ResolveResult {
  const queryNorm = normalize(query)
  
  // Score each item
  const scored = menuIndex.map(item => {
    // Check name
    let score = similarity(queryNorm, item.name)
    
    // Check aliases
    for (const alias of item.aliases) {
      const aliasScore = similarity(queryNorm, alias)
      if (aliasScore > score) {
        score = aliasScore
      }
    }
    
    return { item, score }
  })
  
  // Sort by score
  scored.sort((a, b) => b.score - a.score)
  
  // Get top candidates
  const top = scored.slice(0, 4)
  
  // If top score is high enough, return as match
  if (top[0] && top[0].score >= 0.7) {
    // Check if there are close alternatives
    const closeAlternatives = top.filter(s => s.score > top[0].score - 0.15)
    
    if (closeAlternatives.length > 1) {
      // Multiple good matches - need clarification
      return {
        item: null,
        confidence: top[0].score,
        candidates: closeAlternatives.map(s => s.item)
      }
    }
    
    return {
      item: top[0].item,
      confidence: top[0].score,
      candidates: []
    }
  }
  
  // No good match
  return {
    item: null,
    confidence: top[0]?.score || 0,
    candidates: top.filter(s => s.score > 0.3).map(s => s.item)
  }
}

// Extract quantities from text
export function extractQuantity(text: string): { quantity: number; remainder: string } {
  const wordNumbers: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10
  }
  
  // Check for word numbers
  for (const [word, num] of Object.entries(wordNumbers)) {
    const regex = new RegExp(`\\b${word}\\b`, 'i')
    if (regex.test(text)) {
      return {
        quantity: num,
        remainder: text.replace(regex, '').trim()
      }
    }
  }
  
  // Check for digit numbers
  const digitMatch = text.match(/^(\d+)\s*x?\s*/i) || text.match(/\b(\d+)\s*(?:pieces?|pcs?|orders?)?\b/i)
  if (digitMatch) {
    return {
      quantity: parseInt(digitMatch[1], 10),
      remainder: text.replace(digitMatch[0], '').trim()
    }
  }
  
  return { quantity: 1, remainder: text }
}

// Parse order items from a list of requests
export function parseOrderItems(requests: string[], menuIndex: MenuIndex[]) {
  const items: { itemId: string; name: string; qty: number; price: number }[] = []
  const errors: string[] = []
  const clarifications: { query: string; candidates: MenuIndex[] }[] = []
  
  for (const request of requests) {
    const { quantity, remainder } = extractQuantity(request)
    const resolved = resolveMenuItem(remainder, menuIndex)
    
    if (resolved.item) {
      items.push({
        itemId: resolved.item.id,
        name: resolved.item.name,
        qty: quantity,
        price: resolved.item.price
      })
    } else if (resolved.candidates.length > 0) {
      clarifications.push({ query: remainder, candidates: resolved.candidates })
    } else {
      errors.push(`Could not find "${request}" on the menu`)
    }
  }
  
  return { items, errors, clarifications }
}
