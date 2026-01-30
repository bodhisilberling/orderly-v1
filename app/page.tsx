import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/server'
import { 
  Mic, 
  MessageSquare, 
  QrCode, 
  Clock, 
  Sparkles,
  ChefHat,
  ArrowRight,
  User,
  Coffee,
  UtensilsCrossed,
  Zap
} from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
import { Logo } from '@/components/logo'

export default async function HomePage() {
  const supabase = await createClient()
  
  // Check if user is logged in
  const { data: { user } } = await supabase.auth.getUser()
  
  // Get user profile if logged in
  let profile = null
  if (user) {
    const { data } = await supabase
      .from('user_profiles')
      .select('display_name')
      .eq('id', user.id)
      .single()
    profile = data
  }
  
  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, slug, name, currency')
    .order('name')

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo size="md" />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              {user ? (
                <>
                  <Link href="/account">
                    <Button variant="ghost" size="sm">
                      <User className="h-4 w-4 mr-2" />
                      {profile?.display_name || user.email?.split('@')[0] || 'Account'}
                    </Button>
                  </Link>
                  <Link href="#restaurants">
                    <Button size="sm">
                      Order Now
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/auth/login">
                    <Button variant="ghost" size="sm">
                      <User className="h-4 w-4 mr-2" />
                      Sign In
                    </Button>
                  </Link>
                  <Link href="#restaurants">
                    <Button size="sm">
                      Order Now
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto">
            <Badge variant="secondary" className="mb-6">
              <Sparkles className="h-3 w-3 mr-1" />
              Voice-First Ordering
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-balance mb-6">
              Order with your voice.
              <span className="text-primary block mt-2">Skip the wait.</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground text-pretty mb-8 max-w-2xl mx-auto">
              Scan the QR code at your table, speak your order naturally, and let AI handle the rest. 
              No apps to download. No waiting for service.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="#restaurants">
                <Button size="lg" className="w-full sm:w-auto">
                  <QrCode className="h-5 w-5 mr-2" />
                  Find a Restaurant
                </Button>
              </Link>
              <Link href="/auth/sign-up">
                <Button variant="outline" size="lg" className="w-full sm:w-auto bg-transparent">
                  Create Account
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20">
            <Card className="bg-card/50 border-border/50 hover:border-primary/50 transition-colors">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <Mic className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Voice Ordering</h3>
                <p className="text-muted-foreground text-sm">
                  Just speak naturally. Our AI understands what you want and handles complex orders with ease.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-card/50 border-border/50 hover:border-primary/50 transition-colors">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <MessageSquare className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Chat Assistant</h3>
                <p className="text-muted-foreground text-sm">
                  Prefer typing? Chat with our AI assistant to browse the menu and place your order.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-card/50 border-border/50 hover:border-primary/50 transition-colors">
              <CardContent className="pt-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Instant Delivery</h3>
                <p className="text-muted-foreground text-sm">
                  Orders go directly to the kitchen. Track your order status in real-time on your phone.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              From scan to sip in under a minute. Here is how Orderly makes dining effortless.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: '1', icon: QrCode, title: 'Scan QR Code', desc: 'Find the code on your table' },
              { step: '2', icon: Mic, title: 'Speak Your Order', desc: 'Or chat if you prefer' },
              { step: '3', icon: ChefHat, title: 'Kitchen Receives', desc: 'Order sent instantly' },
              { step: '4', icon: Coffee, title: 'Enjoy!', desc: 'Track status on your phone' },
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="relative inline-flex">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                    <item.icon className="h-8 w-8 text-primary" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                    {item.step}
                  </div>
                </div>
                <h3 className="font-semibold mb-1">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Restaurants Section */}
      <section id="restaurants" className="py-20 px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Partner Restaurants</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Find a restaurant near you and experience the future of dining.
            </p>
          </div>

          {!restaurants || restaurants.length === 0 ? (
            <Card className="max-w-md mx-auto">
              <CardContent className="p-8 text-center">
                <UtensilsCrossed className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">No Restaurants Yet</h3>
                <p className="text-sm text-muted-foreground">
                  We are onboarding partner restaurants. Check back soon!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {restaurants.map(restaurant => (
                <Link key={restaurant.id} href={`/r/${restaurant.slug}`}>
                  <Card className="group hover:border-primary/50 transition-all hover:shadow-lg cursor-pointer h-full">
                    <CardContent className="p-6">
                      <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                        <Coffee className="h-7 w-7 text-primary" />
                      </div>
                      <h3 className="font-semibold text-lg mb-1 group-hover:text-primary transition-colors">
                        {restaurant.name}
                      </h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Badge variant="secondary" className="text-xs">
                          {restaurant.currency}
                        </Badge>
                        <span>Voice & Chat Ordering</span>
                      </div>
                      <div className="mt-4 flex items-center text-sm text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                        View Menu
                        <ArrowRight className="h-4 w-4 ml-1" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Benefits for Restaurants */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="outline" className="mb-4">For Restaurants</Badge>
              <h2 className="text-3xl font-bold mb-4">Boost efficiency. Delight customers.</h2>
              <p className="text-muted-foreground mb-8">
                Orderly helps restaurants serve more customers with fewer errors. 
                Orders go directly to your kitchen, reducing wait times and improving accuracy.
              </p>
              <ul className="space-y-4">
                {[
                  { icon: Clock, text: 'Reduce order wait times by 60%' },
                  { icon: Sparkles, text: 'AI-powered upselling increases average order value' },
                  { icon: ChefHat, text: 'Direct kitchen integration with real-time updates' },
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <item.icon className="h-4 w-4 text-primary" />
                    </div>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl p-8 lg:p-12">
              <div className="bg-background rounded-xl p-6 shadow-lg">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Mic className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Voice Assistant</p>
                    <p className="text-xs text-muted-foreground">Active conversation</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-sm">&quot;I&apos;d like a Spanish Latte and the T-Bone Steak, medium rare please&quot;</p>
                  </div>
                  <div className="bg-primary/10 rounded-lg p-3">
                    <p className="text-sm">Perfect! I&apos;ve added a Spanish Latte and T-Bone Steak (medium rare) to your order. Would you like to add our signature garlic bread? It pairs wonderfully with the steak!</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to experience the future of dining?</h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Create an account to save your preferences, track your orders, and get personalized recommendations.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/sign-up">
              <Button size="lg" className="w-full sm:w-auto">
                Create Free Account
              </Button>
            </Link>
            <Link href="#restaurants">
              <Button variant="outline" size="lg" className="w-full sm:w-auto bg-transparent">
                Browse Restaurants
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-border/50">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <Mic className="h-3 w-3 text-primary-foreground" />
            </div>
            <span className="font-semibold">Orderly</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Made with ❤️ from San Francisco, CA
          </p>
        </div>
      </footer>
    </div>
  )
}
