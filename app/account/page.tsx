import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import Link from 'next/link'
import { 
  Coffee, User, History, Heart, Settings, MapPin, 
  Calendar, TrendingUp, Star, Clock, ChevronRight,
  Utensils, Phone, Mail, Shield, Bell, CreditCard,
  Sparkles, ThumbsDown, MessageSquare, Zap, Target,
  Sun, Moon, Sunrise, Sunset
} from 'lucide-react'
import { SignOutButton } from '@/components/auth/sign-out-button'
import { ThemeToggle } from '@/components/theme-toggle'
import { Logo } from '@/components/logo'

export default async function AccountPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/auth/login')
  }

  // Fetch all user data in parallel
  const [
    { data: profile },
    { data: tasteProfile },
    { data: itemMemory },
    { data: visits },
    { data: modifications },
    { data: historyRecords }
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', user.id).single(),
    supabase.from('user_taste_profile').select('*').eq('user_id', user.id).single(),
    supabase.from('user_item_memory').select('*').eq('user_id', user.id).order('times_ordered', { ascending: false }).limit(20),
    supabase.from('user_visits').select('*, restaurant:restaurants(name, slug)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
    supabase.from('user_modifications').select('*').eq('user_id', user.id).order('times_used', { ascending: false }).limit(10),
    supabase.from('user_order_history').select('order_id').eq('user_id', user.id)
  ])

  // Fetch full order details
  let orderHistory: any[] = []
  if (historyRecords && historyRecords.length > 0) {
    const orderIds = historyRecords.map(h => h.order_id)
    const { data: orders } = await supabase
      .from('orders')
      .select(`id, status, total_cents, created_at, table:tables(display_name), restaurant:restaurants(id, name, slug)`)
      .in('id', orderIds)
      .order('created_at', { ascending: false })
    orderHistory = orders || []
  }

  // Calculate stats
  const totalOrders = historyRecords?.length || 0
  const totalSpent = tasteProfile?.total_spent_cents || orderHistory.reduce((sum: number, o: any) => sum + (o.total_cents || 0), 0)
  const restaurantsVisited = new Set(visits?.map((v: any) => v.restaurant_id)).size || 0

  // Separate favorites and dislikes
  const favoriteItems = (itemMemory || []).filter((i: any) => i.is_favorite)
  const frequentItems = (itemMemory || []).filter((i: any) => i.times_ordered >= 2 && !i.is_disliked)
  const dislikedItems = (itemMemory || []).filter((i: any) => i.is_disliked)
  const itemsWithNotes = (itemMemory || []).filter((i: any) => i.notes)
  const dietaryPreferences = profile?.dietary_preferences || []

  // Time of day insights
  const visitTimes = visits?.reduce((acc: any, v: any) => {
    acc[v.time_of_day] = (acc[v.time_of_day] || 0) + 1
    return acc
  }, {}) || {}
  const favoriteTime = Object.entries(visitTimes).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || 'morning'

  const formatPrice = (cents: number) => `₱${(cents / 100).toLocaleString()}`
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
  const formatTime = (date: string) => new Date(date).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })

  const timeIcons: any = { morning: Sunrise, lunch: Sun, afternoon: Sun, evening: Sunset, night: Moon }
  const TimeIcon = timeIcons[favoriteTime] || Sun

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
<Link href="/">
    <Logo size="md" />
  </Link>
  <div className="flex items-center gap-2">
    <ThemeToggle />
    <SignOutButton />
  </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 pb-20 space-y-6">
        {/* Profile Header */}
        <Card className="overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent" />
          <CardContent className="-mt-12 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="h-24 w-24 rounded-full bg-card border-4 border-card flex items-center justify-center shadow-lg">
                <User className="h-12 w-12 text-primary" />
              </div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold">
                  {profile?.display_name || user.email?.split('@')[0] || 'Guest'}
                </h1>
                <p className="text-muted-foreground">{user.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  {tasteProfile?.adventurous_eater ? (
                    <Badge variant="secondary" className="text-xs"><Sparkles className="h-3 w-3 mr-1" /> Adventurous Eater</Badge>
                  ) : totalOrders > 3 ? (
                    <Badge variant="secondary" className="text-xs"><Heart className="h-3 w-3 mr-1" /> Loyal Regular</Badge>
                  ) : null}
                  {favoriteTime && (
                    <Badge variant="outline" className="text-xs"><TimeIcon className="h-3 w-3 mr-1" /> {favoriteTime.charAt(0).toUpperCase() + favoriteTime.slice(1)} person</Badge>
                  )}
                </div>
              </div>
            </div>
            
            {/* Stats Row */}
            <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{totalOrders}</p>
                <p className="text-xs text-muted-foreground">Orders</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{formatPrice(totalSpent)}</p>
                <p className="text-xs text-muted-foreground">Spent</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{restaurantsVisited}</p>
                <p className="text-xs text-muted-foreground">Places</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{favoriteItems.length}</p>
                <p className="text-xs text-muted-foreground">Favorites</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Memory Summary Card */}
        {(frequentItems.length > 0 || itemsWithNotes.length > 0) && (
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Your Orderly Memory
              </CardTitle>
              <CardDescription>
                Here is what our AI remembers about you for personalized recommendations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {frequentItems.length > 0 && (
                <div className="flex items-start gap-2">
                  <Target className="h-4 w-4 text-primary mt-0.5" />
                  <p className="text-sm">
                    <span className="font-medium">Usually orders:</span>{' '}
                    {frequentItems.slice(0, 3).map((i: any) => i.menu_item_name).join(', ')}
                  </p>
                </div>
              )}
              {itemsWithNotes.length > 0 && (
                <div className="flex items-start gap-2">
                  <MessageSquare className="h-4 w-4 text-primary mt-0.5" />
                  <p className="text-sm">
                    <span className="font-medium">Remembers:</span>{' '}
                    {itemsWithNotes.slice(0, 2).map((i: any) => `${i.menu_item_name} - "${i.notes}"`).join('; ')}
                  </p>
                </div>
              )}
              {modifications && modifications.length > 0 && (
                <div className="flex items-start gap-2">
                  <Zap className="h-4 w-4 text-primary mt-0.5" />
                  <p className="text-sm">
                    <span className="font-medium">Common requests:</span>{' '}
                    {modifications.slice(0, 3).map((m: any) => m.modification_text).join(', ')}
                  </p>
                </div>
              )}
              {dietaryPreferences.length > 0 && (
                <div className="flex items-start gap-2">
                  <Shield className="h-4 w-4 text-primary mt-0.5" />
                  <p className="text-sm">
                    <span className="font-medium">Dietary needs:</span>{' '}
                    {dietaryPreferences.join(', ')}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Main Content Tabs */}
        <Tabs defaultValue="history" className="space-y-4">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="history" className="text-xs sm:text-sm">
              <History className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">History</span>
            </TabsTrigger>
            <TabsTrigger value="favorites" className="text-xs sm:text-sm">
              <Heart className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Favorites</span>
            </TabsTrigger>
            <TabsTrigger value="preferences" className="text-xs sm:text-sm">
              <Utensils className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Taste</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-xs sm:text-sm">
              <Settings className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
          </TabsList>

          {/* Order History Tab */}
          <TabsContent value="history" className="space-y-4">
            {/* Recent Visits */}
            {visits && visits.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Recent Visits
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {visits.slice(0, 5).map((visit: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Coffee className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{visit.restaurant?.name || 'Restaurant'}</p>
                            <p className="text-xs text-muted-foreground">
                              {visit.items_ordered?.slice(0, 2).join(', ')}{visit.items_ordered?.length > 2 ? '...' : ''}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">{formatPrice(visit.total_spent_cents || 0)}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(visit.created_at)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Full Order History */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Order History
                </CardTitle>
                <CardDescription>
                  Your complete dining history across all restaurants
                </CardDescription>
              </CardHeader>
              <CardContent>
                {orderHistory.length > 0 ? (
                  <div className="space-y-3">
                    {orderHistory.map((order: any) => (
                      <Link key={order.id} href={`/order/${order.id}`} className="block">
                        <div className="flex items-center gap-4 p-4 rounded-lg border hover:bg-accent/50 transition-colors">
                          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Coffee className="h-6 w-6 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{order.restaurant?.name || 'Restaurant'}</p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {formatDate(order.created_at)} at {formatTime(order.created_at)}
                              {order.table && (<><span>•</span><MapPin className="h-3 w-3" />{order.table.display_name}</>)}
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <Badge variant={order.status === 'SERVED' ? 'secondary' : 'default'} className="mb-1">{order.status}</Badge>
                            <p className="text-sm font-semibold">{formatPrice(order.total_cents || 0)}</p>
                          </div>
                          <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <History className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-1">No orders yet</h3>
                    <p className="text-sm text-muted-foreground mb-4">Your order history will appear here</p>
                    <Link href="/"><Button>Browse Restaurants</Button></Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Favorites Tab */}
          <TabsContent value="favorites" className="space-y-4">
            {/* Favorite Items */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-red-500" />
                  Favorite Items
                </CardTitle>
                <CardDescription>Items you love - we will suggest these first</CardDescription>
              </CardHeader>
              <CardContent>
                {favoriteItems.length > 0 ? (
                  <div className="grid gap-3">
                    {favoriteItems.map((item: any) => (
                      <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg border bg-red-50/50 dark:bg-red-950/20">
                        <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                          <Heart className="h-5 w-5 text-red-500" fill="currentColor" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{item.menu_item_name}</p>
                          <p className="text-xs text-muted-foreground">Ordered {item.times_ordered}x{item.notes ? ` • "${item.notes}"` : ''}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Heart className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-sm text-muted-foreground">Mark items as favorites while ordering</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Frequently Ordered */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Frequently Ordered
                </CardTitle>
                <CardDescription>Your go-to items based on order history</CardDescription>
              </CardHeader>
              <CardContent>
                {frequentItems.length > 0 ? (
                  <div className="grid gap-3">
                    {frequentItems.map((item: any) => (
                      <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg border">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-sm font-bold text-primary">{item.times_ordered}x</span>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{item.menu_item_name}</p>
                          {item.notes && <p className="text-xs text-muted-foreground">Usually: "{item.notes}"</p>}
                        </div>
                        <Button variant="ghost" size="sm" className="text-xs">Reorder</Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-sm text-muted-foreground">Order more to build your frequent items</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Disliked Items */}
            {dislikedItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ThumbsDown className="h-5 w-5" />
                    Items to Avoid
                  </CardTitle>
                  <CardDescription>We will never suggest these to you</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {dislikedItems.map((item: any) => (
                      <Badge key={item.id} variant="outline" className="px-3 py-1 bg-muted">
                        {item.menu_item_name}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Taste Preferences Tab */}
          <TabsContent value="preferences" className="space-y-4">
            {/* Dietary Preferences */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Dietary Preferences
                </CardTitle>
                <CardDescription>We will always respect these when making suggestions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {dietaryPreferences.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {dietaryPreferences.map((pref: string) => (
                        <Badge key={pref} className="px-3 py-1">{pref}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No dietary preferences set</p>
                  )}
                  <Separator />
                  <div>
                    <h4 className="text-sm font-medium mb-3">Add Preferences</h4>
                    <div className="flex flex-wrap gap-2">
                      {['Vegetarian', 'Vegan', 'Halal', 'Gluten-Free', 'Dairy-Free', 'Nut Allergy', 'Seafood Allergy', 'No Pork', 'No Beef', 'Low Sodium', 'Spicy Lover'].map((option) => (
                        <Badge 
                          key={option} 
                          variant={dietaryPreferences.includes(option) ? 'default' : 'outline'}
                          className="cursor-pointer px-3 py-1 hover:bg-primary/10"
                        >
                          {option}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Taste Profile */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5" />
                  Your Taste Profile
                </CardTitle>
                <CardDescription>Computed from your ordering patterns</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {tasteProfile ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-muted/50 text-center">
                        <p className="text-3xl font-bold text-primary">{tasteProfile.typical_order_size || 2}</p>
                        <p className="text-xs text-muted-foreground">Items per order</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50 text-center">
                        <p className="text-3xl font-bold text-primary">{formatPrice(tasteProfile.avg_order_value_cents || 0)}</p>
                        <p className="text-xs text-muted-foreground">Avg. order value</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Sweet Tooth</span>
                          <span className="text-muted-foreground">{tasteProfile.sweet_preference || 50}%</span>
                        </div>
                        <Progress value={tasteProfile.sweet_preference || 50} />
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Spice Tolerance</span>
                          <span className="text-muted-foreground">{tasteProfile.spicy_preference || 50}%</span>
                        </div>
                        <Progress value={tasteProfile.spicy_preference || 50} />
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Coffee Lover</span>
                          <span className="text-muted-foreground">{tasteProfile.caffeine_preference || 50}%</span>
                        </div>
                        <Progress value={tasteProfile.caffeine_preference || 50} />
                      </div>
                    </div>

                    <div className="p-4 rounded-lg border bg-muted/30">
                      <div className="flex items-center gap-2 mb-2">
                        {tasteProfile.adventurous_eater ? (
                          <><Sparkles className="h-4 w-4 text-primary" /><span className="font-medium">Adventurous Eater</span></>
                        ) : (
                          <><Heart className="h-4 w-4 text-primary" /><span className="font-medium">Comfort Food Lover</span></>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {tasteProfile.adventurous_eater 
                          ? "You love trying new dishes! We'll suggest chef's specials and seasonal items."
                          : "You know what you like! We'll prioritize your favorites and similar items."}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <Star className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-sm text-muted-foreground">Order more to build your taste profile</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Your Customizations */}
            {modifications && modifications.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Your Customizations
                  </CardTitle>
                  <CardDescription>We remember how you like things</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {modifications.map((mod: any) => (
                      <div key={mod.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <span className="text-sm">"{mod.modification_text}"</span>
                        <Badge variant="secondary" className="text-xs">{mod.times_used}x used</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Personal Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Email</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <Badge variant="secondary">Verified</Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Phone Number</p>
                      <p className="text-xs text-muted-foreground">{profile?.phone || 'Not set'}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">Edit</Button>
                </div>
                <Separator />
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Display Name</p>
                      <p className="text-xs text-muted-foreground">{profile?.display_name || 'Not set'}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">Edit</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium">Order Updates</p>
                    <p className="text-xs text-muted-foreground">Get notified when order status changes</p>
                  </div>
                  <Badge variant="default">On</Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="border-destructive/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <Shield className="h-5 w-5" />
                  Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium">Clear Memory</p>
                    <p className="text-xs text-muted-foreground">Erase all personalization data</p>
                  </div>
                  <Button variant="outline" size="sm">Clear</Button>
                </div>
                <Separator />
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium">Delete Account</p>
                    <p className="text-xs text-muted-foreground">Permanently delete your account</p>
                  </div>
                  <Button variant="destructive" size="sm">Delete</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
