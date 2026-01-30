'use client'

import React from "react"
import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Coffee, Loader2, Lock, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function StaffLoginPage() {
  const router = useRouter()
  const params = useParams()
  const slug = params.slug as string
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [restaurantName, setRestaurantName] = useState('')

  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        const res = await fetch(`/api/restaurant?slug=${slug}`)
        if (res.ok) {
          const data = await res.json()
          setRestaurantName(data.name)
        }
      } catch (err) {
        console.error('Failed to fetch restaurant:', err)
      }
    }
    fetchRestaurant()
  }, [slug])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/staff/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, slug })
      })

      if (!res.ok) {
        throw new Error('Invalid password')
      }

      router.push(`/r/${slug}/staff/orders`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Link 
            href={`/r/${slug}`} 
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 mx-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {restaurantName || 'Restaurant'}
          </Link>
          <div className="flex items-center justify-center gap-2 mb-2">
            <Coffee className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-foreground">ORDERLY</span>
          </div>
          <CardTitle>Staff Login</CardTitle>
          <CardDescription>
            {restaurantName ? `Access ${restaurantName} dashboard` : 'Enter your staff password to access the dashboard'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter staff password"
                  className="pl-10"
                  autoFocus
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Logging in...
                </>
              ) : (
                'Login'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
