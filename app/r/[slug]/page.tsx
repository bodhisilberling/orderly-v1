import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Coffee, Users, ClipboardList, ArrowLeft, MapPin } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { ThemeToggle } from '@/components/theme-toggle'
import { Logo } from '@/components/logo'

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function RestaurantPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  // Fetch restaurant
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!restaurant) {
    notFound()
  }

  // Fetch tables for this restaurant
  const { data: tables } = await supabase
    .from('tables')
    .select('code, display_name')
    .eq('restaurant_id', restaurant.id)
    .eq('active', true)
    .order('code')

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-primary text-primary-foreground py-8 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <Link 
              href="/" 
              className="inline-flex items-center gap-1 text-sm opacity-80 hover:opacity-100"
            >
              <ArrowLeft className="h-4 w-4" />
              All Restaurants
            </Link>
            <ThemeToggle />
          </div>
          <div className="flex items-center gap-3">
            <Logo size="xl" showText={false} />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{restaurant.name}</h1>
              {restaurant.address && (
                <p className="text-sm opacity-80 flex items-center gap-1 mt-1">
                  <MapPin className="h-3 w-3" />
                  {restaurant.address}
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Diner access */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Diner Access</CardTitle>
            </div>
            <CardDescription>
              Select your table to start ordering
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {tables && tables.length > 0 ? (
                tables.map((table) => (
                  <Link key={table.code} href={`/r/${slug}/t/${table.code}`}>
                    <Button variant="outline">{table.display_name || table.code}</Button>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No tables available. Please contact staff.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Staff access */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Staff Dashboard</CardTitle>
            </div>
            <CardDescription>
              View and manage incoming orders
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href={`/r/${slug}/staff/login`}>
              <Button>Open Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-sm text-muted-foreground">
        <p>{restaurant.name}</p>
      </footer>
    </div>
  )
}
