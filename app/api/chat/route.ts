import { streamText, tool } from 'ai'
import { z } from 'zod'

export async function POST(request: Request) {
  const { messages, restaurantId, restaurantName, menuItems } = await request.json()

  // Build menu list for prompt
  const menuList = menuItems?.map((item: { name: string; description: string | null; price: number; dietary_tags?: string[] }) => 
    `- ${item.name}: ${item.description || 'No description'} - $${(item.price / 100).toFixed(2)}${item.dietary_tags?.length ? ` (${item.dietary_tags.join(', ')})` : ''}`
  ).join('\n') || 'Menu not available'

  const systemPrompt = `You are Orderly, a friendly AI waiter assistant at ${restaurantName || 'our restaurant'}.

RULES:
1. Only suggest items from the provided menu. Never invent items.
2. If customer asks for something not on menu, politely suggest similar items.
3. Be concise and helpful. Don't over-explain.
4. Use casual, friendly language.
5. When adding items to cart, use the addToCart tool with the exact item ID.
6. When the customer wants to see more details about an item, use the showItemDetails tool.

CURRENT MENU:
${menuList}

Help customers browse the menu and add items to their order.`

  const result = streamText({
    model: 'openai/gpt-4o-mini',
    system: systemPrompt,
    messages,
    tools: {
      addToCart: tool({
        description: 'Add an item to the customer cart. Use when customer wants to order something.',
        inputSchema: z.object({
          itemId: z.string().describe('The ID of the menu item to add'),
          quantity: z.number().default(1).describe('Number of items to add'),
          specialInstructions: z.string().optional().describe('Any special instructions for the item')
        }),
        execute: async ({ itemId, quantity, specialInstructions }) => {
          // This will be handled client-side via onToolCall
          return { success: true, itemId, quantity, specialInstructions }
        }
      }),
      showItemDetails: tool({
        description: 'Show detailed information about a menu item',
        inputSchema: z.object({
          itemId: z.string().describe('The ID of the menu item to show')
        }),
        execute: async ({ itemId }) => {
          // This will be handled client-side via onToolCall
          return { success: true, itemId }
        }
      })
    }
  })

  return result.toUIMessageStreamResponse()
}
