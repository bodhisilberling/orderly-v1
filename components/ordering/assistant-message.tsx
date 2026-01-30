'use client'

import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Bot } from 'lucide-react'

interface AssistantMessageProps {
  message: string
  clarifyingQuestion?: string | null
  candidates?: { id: string; name: string; price: number }[]
  onSelectCandidate?: (candidate: { id: string; name: string; price: number }) => void
}

export function AssistantMessage({
  message,
  clarifyingQuestion,
  candidates,
  onSelectCandidate
}: AssistantMessageProps) {
  const formatPrice = (cents: number) => {
    return `P${(cents / 100).toFixed(0)}`
  }

  return (
    <Card className="p-4 bg-muted/50 border-muted">
      <div className="flex gap-3">
        <div className="shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
          <Bot className="h-4 w-4 text-primary" />
        </div>
        <div className="flex-1 space-y-3">
          <p className="text-sm text-foreground">{message}</p>
          
          {clarifyingQuestion && (
            <p className="text-sm font-medium text-foreground">{clarifyingQuestion}</p>
          )}
          
          {candidates && candidates.length > 0 && onSelectCandidate && (
            <div className="flex flex-wrap gap-2">
              {candidates.map((candidate) => (
                <Button
                  key={candidate.id}
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectCandidate(candidate)}
                  className="text-xs"
                >
                  {candidate.name} - {formatPrice(candidate.price)}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
