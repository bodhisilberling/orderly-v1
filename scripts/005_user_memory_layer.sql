-- User Memory Layer - Deep Personalization
-- This creates a rich memory system to track user preferences, patterns, and history

-- User item interactions (likes, dislikes, frequency)
CREATE TABLE IF NOT EXISTS user_item_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  menu_item_name TEXT NOT NULL,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE SET NULL,
  times_ordered INT DEFAULT 1,
  last_ordered_at TIMESTAMPTZ DEFAULT now(),
  is_favorite BOOLEAN DEFAULT false,
  is_disliked BOOLEAN DEFAULT false,
  avg_rating DECIMAL(2,1),
  notes TEXT, -- "extra hot", "no ice", etc.
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, menu_item_name, restaurant_id)
);

-- User visit history with context
CREATE TABLE IF NOT EXISTS user_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  table_code TEXT,
  visit_date DATE DEFAULT CURRENT_DATE,
  time_of_day TEXT, -- 'morning', 'lunch', 'afternoon', 'evening', 'night'
  day_of_week TEXT, -- 'monday', 'tuesday', etc.
  party_size INT DEFAULT 1,
  total_spent_cents INT DEFAULT 0,
  items_ordered JSONB DEFAULT '[]',
  special_requests TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User taste profile (computed preferences)
CREATE TABLE IF NOT EXISTS user_taste_profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  -- Flavor preferences (0-100 scale)
  sweet_preference INT DEFAULT 50,
  savory_preference INT DEFAULT 50,
  spicy_preference INT DEFAULT 50,
  bitter_preference INT DEFAULT 50,
  sour_preference INT DEFAULT 50,
  -- Category preferences
  favorite_categories JSONB DEFAULT '[]', -- ['Coffee', 'Pasta', 'Steak']
  cuisine_preferences JSONB DEFAULT '[]', -- ['Italian', 'Japanese', 'Filipino']
  -- Behavioral patterns
  avg_order_value_cents INT DEFAULT 0,
  typical_order_size INT DEFAULT 2, -- items per order
  prefers_recommendations BOOLEAN DEFAULT true,
  adventurous_eater BOOLEAN DEFAULT false, -- tries new things vs sticks to favorites
  -- Time patterns
  preferred_visit_times JSONB DEFAULT '[]', -- ['morning', 'evening']
  preferred_days JSONB DEFAULT '[]', -- ['saturday', 'sunday']
  -- Computed insights
  top_items JSONB DEFAULT '[]', -- top 5 most ordered items
  recent_items JSONB DEFAULT '[]', -- last 5 items ordered
  avoided_ingredients JSONB DEFAULT '[]', -- ingredients they always skip
  preferred_modifications JSONB DEFAULT '[]', -- common special requests
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Special requests/modifications tracking
CREATE TABLE IF NOT EXISTS user_modifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  modification_text TEXT NOT NULL,
  times_used INT DEFAULT 1,
  last_used_at TIMESTAMPTZ DEFAULT now(),
  applies_to_category TEXT, -- 'Coffee', 'All', etc.
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, modification_text)
);

-- User conversation context (for continuity across sessions)
CREATE TABLE IF NOT EXISTS user_conversation_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id UUID REFERENCES restaurants(id) ON DELETE SET NULL,
  context_type TEXT NOT NULL, -- 'preference_stated', 'item_mentioned', 'feedback_given'
  context_key TEXT NOT NULL, -- e.g., 'likes_extra_hot_coffee'
  context_value TEXT,
  confidence DECIMAL(3,2) DEFAULT 1.0, -- how sure we are about this
  source TEXT, -- 'voice_order', 'chat', 'explicit_setting'
  expires_at TIMESTAMPTZ, -- some context is temporary
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, context_key)
);

-- Enable RLS
ALTER TABLE user_item_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_taste_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_modifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_conversation_memory ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "user_item_memory_own" ON user_item_memory FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_visits_own" ON user_visits FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_taste_profile_own" ON user_taste_profile FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_modifications_own" ON user_modifications FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_conversation_memory_own" ON user_conversation_memory FOR ALL USING (auth.uid() = user_id);

-- Auto-create taste profile on user signup
CREATE OR REPLACE FUNCTION create_user_taste_profile()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_taste_profile (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_user_created_taste_profile ON auth.users;
CREATE TRIGGER on_user_created_taste_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_user_taste_profile();

-- Also create for existing users
INSERT INTO user_taste_profile (user_id)
SELECT id FROM auth.users
WHERE id NOT IN (SELECT user_id FROM user_taste_profile)
ON CONFLICT DO NOTHING;

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_user_item_memory_user ON user_item_memory(user_id);
CREATE INDEX IF NOT EXISTS idx_user_visits_user ON user_visits(user_id);
CREATE INDEX IF NOT EXISTS idx_user_visits_restaurant ON user_visits(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_user_conversation_memory_user ON user_conversation_memory(user_id);
