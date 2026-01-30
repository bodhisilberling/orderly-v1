-- R'Brewery Seed Data - Complete menu from actual R'Brewery menu images
-- All prices in PHP centavos

-- Clear existing data to start fresh
DELETE FROM order_items;
DELETE FROM orders;
DELETE FROM cart_items;
DELETE FROM carts;
DELETE FROM sessions;
DELETE FROM menu_item_modifier_groups;
DELETE FROM modifier_options;
DELETE FROM modifier_groups;
DELETE FROM menu_items;
DELETE FROM menu_categories;
DELETE FROM tables;
DELETE FROM restaurants;

-- Insert Restaurant
INSERT INTO restaurants (id, slug, name, timezone, currency)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'rbrewery',
  'R''Brewery Cafe',
  'Asia/Manila',
  'PHP'
);

-- Insert Tables (T01-T10)
INSERT INTO tables (id, restaurant_id, code, display_name, active) VALUES
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111111', 'T01', 'Table 1', true),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111111', 'T02', 'Table 2', true),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111111', 'T03', 'Table 3', true),
  ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111111', 'T04', 'Table 4', true),
  ('22222222-2222-2222-2222-222222222205', '11111111-1111-1111-1111-111111111111', 'T05', 'Table 5', true),
  ('22222222-2222-2222-2222-222222222206', '11111111-1111-1111-1111-111111111111', 'T06', 'Table 6', true),
  ('22222222-2222-2222-2222-222222222207', '11111111-1111-1111-1111-111111111111', 'T07', 'Table 7', true),
  ('22222222-2222-2222-2222-222222222208', '11111111-1111-1111-1111-111111111111', 'T08', 'Table 8', true),
  ('22222222-2222-2222-2222-222222222209', '11111111-1111-1111-1111-111111111111', 'T09', 'Table 9', true),
  ('22222222-2222-2222-2222-222222222210', '11111111-1111-1111-1111-111111111111', 'T10', 'Table 10', true);

-- Menu Categories
INSERT INTO menu_categories (id, restaurant_id, name, sort_order) VALUES
  ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111111', 'Classic Coffee', 1),
  ('33333333-3333-3333-3333-333333333302', '11111111-1111-1111-1111-111111111111', 'Flavored Coffee', 2),
  ('33333333-3333-3333-3333-333333333303', '11111111-1111-1111-1111-111111111111', 'Signature Drinks', 3),
  ('33333333-3333-3333-3333-333333333304', '11111111-1111-1111-1111-111111111111', 'Frappe Coffee', 4),
  ('33333333-3333-3333-3333-333333333305', '11111111-1111-1111-1111-111111111111', 'Frappe Non-Coffee', 5),
  ('33333333-3333-3333-3333-333333333306', '11111111-1111-1111-1111-111111111111', 'Flavored Soda', 6),
  ('33333333-3333-3333-3333-333333333307', '11111111-1111-1111-1111-111111111111', 'Tea & Others', 7),
  ('33333333-3333-3333-3333-333333333308', '11111111-1111-1111-1111-111111111111', 'Steak', 8),
  ('33333333-3333-3333-3333-333333333309', '11111111-1111-1111-1111-111111111111', 'Appetizers', 9),
  ('33333333-3333-3333-3333-333333333310', '11111111-1111-1111-1111-111111111111', 'Rice Meals', 10),
  ('33333333-3333-3333-3333-333333333311', '11111111-1111-1111-1111-111111111111', 'All Day Breakfast', 11),
  ('33333333-3333-3333-3333-333333333312', '11111111-1111-1111-1111-111111111111', 'Pasta', 12),
  ('33333333-3333-3333-3333-333333333313', '11111111-1111-1111-1111-111111111111', 'Pizza', 13);

-- =====================
-- CLASSIC COFFEE
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Espresso Shot', 'Pure espresso shot', 8000, true, ARRAY['espresso', 'shot']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Americano (8oz)', 'Espresso with hot water', 10000, true, ARRAY['americano 8oz', 'americano small']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Americano (12oz)', 'Espresso with hot water', 11000, true, ARRAY['americano 12oz', 'americano medium']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Americano (16oz)', 'Espresso with hot water', 12000, true, ARRAY['americano 16oz', 'americano large', 'americano']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Americano (22oz)', 'Espresso with hot water', 13000, true, ARRAY['americano 22oz', 'americano xl']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Latte (8oz)', 'Espresso with steamed milk', 12000, true, ARRAY['latte 8oz', 'latte small']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Latte (12oz)', 'Espresso with steamed milk', 14000, true, ARRAY['latte 12oz', 'latte medium']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Latte (16oz)', 'Espresso with steamed milk', 14500, true, ARRAY['latte 16oz', 'latte large', 'latte', 'cafe latte']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Latte (22oz)', 'Espresso with steamed milk', 15500, true, ARRAY['latte 22oz', 'latte xl']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cappuccino (8oz)', 'Espresso with foamed milk', 12000, true, ARRAY['cappuccino 8oz', 'cappuccino small', 'cappuccino']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cappuccino (12oz)', 'Espresso with foamed milk', 14000, true, ARRAY['cappuccino 12oz', 'cappuccino medium']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Mocha (8oz)', 'Espresso with chocolate and milk', 14000, true, ARRAY['mocha 8oz', 'mocha small']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Mocha (12oz)', 'Espresso with chocolate and milk', 15000, true, ARRAY['mocha 12oz', 'mocha medium']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Mocha (16oz)', 'Espresso with chocolate and milk', 16000, true, ARRAY['mocha 16oz', 'mocha large', 'mocha', 'cafe mocha']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'Cafe Mocha (22oz)', 'Espresso with chocolate and milk', 17000, true, ARRAY['mocha 22oz', 'mocha xl']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'White Chocolate (8oz)', 'Espresso with white chocolate', 14000, true, ARRAY['white chocolate 8oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'White Chocolate (12oz)', 'Espresso with white chocolate', 15000, true, ARRAY['white chocolate 12oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'White Chocolate (16oz)', 'Espresso with white chocolate', 16000, true, ARRAY['white chocolate 16oz', 'white chocolate']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333301', 'White Chocolate (22oz)', 'Espresso with white chocolate', 17000, true, ARRAY['white chocolate 22oz']);

-- =====================
-- FLAVORED COFFEE (8oz: 130, 12oz: 150, 16oz: 165, 22oz: 185)
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Spanish Latte (8oz)', 'Sweet and creamy espresso', 13000, true, ARRAY['spanish latte 8oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Spanish Latte (12oz)', 'Sweet and creamy espresso', 15000, true, ARRAY['spanish latte 12oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Spanish Latte (16oz)', 'Sweet and creamy espresso', 16500, true, ARRAY['spanish latte 16oz', 'spanish latte']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Spanish Latte (22oz)', 'Sweet and creamy espresso', 18500, true, ARRAY['spanish latte 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Caramel Macchiato (8oz)', 'Vanilla latte with caramel', 13000, true, ARRAY['macchiato 8oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Caramel Macchiato (12oz)', 'Vanilla latte with caramel', 15000, true, ARRAY['macchiato 12oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Caramel Macchiato (16oz)', 'Vanilla latte with caramel', 16500, true, ARRAY['macchiato 16oz', 'caramel macchiato']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Caramel Macchiato (22oz)', 'Vanilla latte with caramel', 18500, true, ARRAY['macchiato 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Toffee Hazelnut (8oz)', 'Toffee and hazelnut latte', 13000, true, ARRAY['toffee hazelnut 8oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Toffee Hazelnut (12oz)', 'Toffee and hazelnut latte', 15000, true, ARRAY['toffee hazelnut 12oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Toffee Hazelnut (16oz)', 'Toffee and hazelnut latte', 16500, true, ARRAY['toffee hazelnut 16oz', 'toffee hazelnut']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Toffee Hazelnut (22oz)', 'Toffee and hazelnut latte', 18500, true, ARRAY['toffee hazelnut 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Macadamia Nut (8oz)', 'Macadamia flavored latte', 13000, true, ARRAY['macadamia 8oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Macadamia Nut (12oz)', 'Macadamia flavored latte', 15000, true, ARRAY['macadamia 12oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Macadamia Nut (16oz)', 'Macadamia flavored latte', 16500, true, ARRAY['macadamia 16oz', 'macadamia nut']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Macadamia Nut (22oz)', 'Macadamia flavored latte', 18500, true, ARRAY['macadamia 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Salted Caramel (8oz)', 'Sweet and salty caramel', 13000, true, ARRAY['salted caramel 8oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Salted Caramel (12oz)', 'Sweet and salty caramel', 15000, true, ARRAY['salted caramel 12oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Salted Caramel (16oz)', 'Sweet and salty caramel', 16500, true, ARRAY['salted caramel 16oz', 'salted caramel']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333302', 'Salted Caramel (22oz)', 'Sweet and salty caramel', 18500, true, ARRAY['salted caramel 22oz']);

-- =====================
-- SIGNATURE DRINKS
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Ube Latte (8oz)', 'Purple yam flavored latte', 13000, true, ARRAY['ube 8oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Ube Latte (12oz)', 'Purple yam flavored latte', 15000, true, ARRAY['ube 12oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Ube Latte (16oz)', 'Purple yam flavored latte', 15000, true, ARRAY['ube 16oz', 'ube latte']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Ube Latte (22oz)', 'Purple yam flavored latte', 17000, true, ARRAY['ube 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Matcha Latte (8oz)', 'Japanese green tea latte', 13000, true, ARRAY['matcha 8oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Matcha Latte (12oz)', 'Japanese green tea latte', 15000, true, ARRAY['matcha 12oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Matcha Latte (16oz)', 'Japanese green tea latte', 16500, true, ARRAY['matcha 16oz', 'matcha latte']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Matcha Latte (22oz)', 'Japanese green tea latte', 18500, true, ARRAY['matcha 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Honey Oat Latte (16oz)', 'Honey and oat milk latte', 17000, true, ARRAY['honey oat 16oz', 'honey oat latte']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Honey Oat Latte (22oz)', 'Honey and oat milk latte', 19000, true, ARRAY['honey oat 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Strawberry Matcha (16oz)', 'Strawberry and matcha blend', 19000, true, ARRAY['strawberry matcha 16oz', 'strawberry matcha']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Strawberry Matcha (22oz)', 'Strawberry and matcha blend', 21000, true, ARRAY['strawberry matcha 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Matcha Biscoff', 'Matcha with Biscoff cookie butter', 27000, true, ARRAY['matcha biscoff']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333303', 'Biscoff Latte', 'Latte with Biscoff cookie butter', 27000, true, ARRAY['biscoff latte', 'biscoff']);

-- =====================
-- FRAPPE COFFEE (16oz: varies, 22oz: varies)
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Mocha Frappe (16oz)', 'Blended mocha with ice', 17000, true, ARRAY['mocha frappe 16oz', 'mocha frappe']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Mocha Frappe (22oz)', 'Blended mocha with ice', 18500, true, ARRAY['mocha frappe 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Salted Caramel Frappe (16oz)', 'Blended salted caramel', 17000, true, ARRAY['salted caramel frappe 16oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Salted Caramel Frappe (22oz)', 'Blended salted caramel', 18500, true, ARRAY['salted caramel frappe 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Mint Chocolate Frappe (16oz)', 'Blended mint chocolate', 17000, true, ARRAY['mint chocolate frappe', 'mint frappe']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Mint Chocolate Frappe (22oz)', 'Blended mint chocolate', 18500, true, ARRAY['mint chocolate frappe 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'White Chocolate Frappe (16oz)', 'Blended white chocolate', 17000, true, ARRAY['white chocolate frappe']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'White Chocolate Frappe (22oz)', 'Blended white chocolate', 18500, true, ARRAY['white chocolate frappe 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Macadamia Hazelnut Frappe (16oz)', 'Blended macadamia hazelnut', 17000, true, ARRAY['macadamia frappe']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Macadamia Hazelnut Frappe (22oz)', 'Blended macadamia hazelnut', 18500, true, ARRAY['macadamia frappe 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Choco Chip Mingle Frappe (16oz)', 'Blended with chocolate chips', 19500, true, ARRAY['choco chip mingle']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333304', 'Choco Chip Mingle Frappe (22oz)', 'Blended with chocolate chips', 21000, true, ARRAY['choco chip mingle 22oz']);

-- =====================
-- FRAPPE NON-COFFEE
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'White Chocolate Oreo (16oz)', 'Blended with Oreo cookies', 16000, true, ARRAY['oreo frappe', 'white chocolate oreo']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'White Chocolate Oreo (22oz)', 'Blended with Oreo cookies', 18500, true, ARRAY['oreo frappe 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Choco Chip (16oz)', 'Blended chocolate with chips', 16000, true, ARRAY['choco chip frappe']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Choco Chip (22oz)', 'Blended chocolate with chips', 18500, true, ARRAY['choco chip frappe 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Strawberry Yogurt (16oz)', 'Blended strawberry yogurt', 16000, true, ARRAY['strawberry yogurt']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Strawberry Yogurt (22oz)', 'Blended strawberry yogurt', 18500, true, ARRAY['strawberry yogurt 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Blueberry Yogurt (16oz)', 'Blended blueberry yogurt', 16000, true, ARRAY['blueberry yogurt']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Blueberry Yogurt (22oz)', 'Blended blueberry yogurt', 18500, true, ARRAY['blueberry yogurt 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Mixed Berries (16oz)', 'Blended mixed berries', 16000, true, ARRAY['mixed berries']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Mixed Berries (22oz)', 'Blended mixed berries', 18500, true, ARRAY['mixed berries 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Plain Yogurt (16oz)', 'Blended plain yogurt', 16000, true, ARRAY['plain yogurt']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Plain Yogurt (22oz)', 'Blended plain yogurt', 18500, true, ARRAY['plain yogurt 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Matcha Frappe (16oz)', 'Blended matcha green tea', 18000, true, ARRAY['matcha frappe']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333305', 'Matcha Frappe (22oz)', 'Blended matcha green tea', 19500, true, ARRAY['matcha frappe 22oz']);

-- =====================
-- FLAVORED SODA (16oz: 120, 22oz: 140)
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Green Apple Soda (16oz)', 'Refreshing green apple', 12000, true, ARRAY['green apple 16oz', 'green apple soda']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Green Apple Soda (22oz)', 'Refreshing green apple', 14000, true, ARRAY['green apple 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Watermelon Soda (16oz)', 'Refreshing watermelon', 12000, true, ARRAY['watermelon 16oz', 'watermelon soda']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Watermelon Soda (22oz)', 'Refreshing watermelon', 14000, true, ARRAY['watermelon 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Peach Soda (16oz)', 'Refreshing peach', 12000, true, ARRAY['peach 16oz', 'peach soda']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Peach Soda (22oz)', 'Refreshing peach', 14000, true, ARRAY['peach 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Lychee Soda (16oz)', 'Refreshing lychee', 12000, true, ARRAY['lychee 16oz', 'lychee soda']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Lychee Soda (22oz)', 'Refreshing lychee', 14000, true, ARRAY['lychee 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Kiwi Soda (16oz)', 'Refreshing kiwi', 12000, true, ARRAY['kiwi 16oz', 'kiwi soda']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Kiwi Soda (22oz)', 'Refreshing kiwi', 14000, true, ARRAY['kiwi 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Strawberry Soda (16oz)', 'Refreshing strawberry', 12000, true, ARRAY['strawberry soda 16oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Strawberry Soda (22oz)', 'Refreshing strawberry', 14000, true, ARRAY['strawberry soda 22oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Blueberry Soda (16oz)', 'Refreshing blueberry', 12000, true, ARRAY['blueberry soda 16oz']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333306', 'Blueberry Soda (22oz)', 'Refreshing blueberry', 14000, true, ARRAY['blueberry soda 22oz']);

-- =====================
-- TEA & OTHERS
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333307', 'Tea Collection', 'Premium tea selection', 14000, true, ARRAY['tea', 'hot tea']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333307', 'Affogato (Matcha)', 'Matcha over ice cream', 18000, true, ARRAY['matcha affogato']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333307', 'Affogato (Espresso)', 'Espresso over ice cream', 18000, true, ARRAY['espresso affogato', 'affogato']);

-- =====================
-- STEAK MENU
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333308', 'T-Bone Steak', 'Premium T-bone steak', 38000, true, ARRAY['t-bone', 't bone steak']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333308', 'Wagyu Cubes', 'Tender wagyu beef cubes', 25000, true, ARRAY['wagyu', 'wagyu cubes']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333308', 'Ribeye 580g', 'Ribeye steak 580g', 58000, true, ARRAY['ribeye small', 'ribeye 580']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333308', 'Ribeye 980g', 'Ribeye steak 980g', 98000, true, ARRAY['ribeye large', 'ribeye 980']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333308', 'Australian Striploin', 'Australian striploin steak', 120000, true, ARRAY['striploin', 'aus striploin']);

-- =====================
-- APPETIZERS
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333309', 'R''Sandwich', 'Signature breakfast sandwich', 15000, true, ARRAY['sandwich', 'r sandwich']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333309', 'Beef Quesadillas', 'Crispy beef quesadillas', 18000, true, ARRAY['quesadillas', 'beef quesadillas']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333309', 'Beef Nachos', 'Loaded beef nachos', 22000, true, ARRAY['nachos', 'beef nachos']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333309', 'Bacon Fries', 'Fries with bacon and cheese', 18000, true, ARRAY['bacon fries', 'loaded fries']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333309', 'Fish and Fries', 'Crispy fish with fries', 20000, true, ARRAY['fish and chips', 'fish and fries']);

-- =====================
-- RICE MEALS
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333310', 'Chicken Shanghai', 'Fried lumpia with rice', 11000, true, ARRAY['chicken shanghai', 'shanghai']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333310', 'Chicken Pastil', 'Shredded chicken on rice', 15000, true, ARRAY['pastil', 'chicken pastil']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333310', 'Pollo alla Crema', 'Creamy chicken with rice', 18000, true, ARRAY['pollo alla crema', 'creamy chicken']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333310', 'Beef in Mushroom', 'Beef in mushroom sauce', 25000, true, ARRAY['beef mushroom', 'beef in mushroom']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333310', 'Hainan Chicken', 'Hainanese chicken with rice', 23000, true, ARRAY['hainan', 'hainanese chicken']);

-- =====================
-- ALL DAY BREAKFAST
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333311', 'Bohuan Boneless Bangus', 'Boneless milkfish breakfast', 22000, true, ARRAY['bangus', 'boneless bangus']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333311', 'Hungarian Sausage', 'Hungarian sausage with rice', 22000, true, ARRAY['hungarian', 'hungarian sausage']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333311', 'Korean Spam', 'Korean-style spam with rice', 22000, true, ARRAY['spam', 'korean spam']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333311', 'Bihalonan Longganisa', 'Local longganisa with rice', 19000, true, ARRAY['longganisa', 'longanisa']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333311', 'Special Tapa', 'Cured beef tapa with rice', 19000, true, ARRAY['tapa', 'beef tapa']);

-- =====================
-- PASTA
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333312', 'Chicken Pesto Pasta', 'Pasta with chicken pesto', 22000, true, ARRAY['chicken pesto', 'pesto pasta']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333312', 'Shrimp Pasta', 'Pasta with shrimp', 28000, true, ARRAY['shrimp pasta']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333312', 'Al Pomodoro', 'Classic tomato pasta', 18000, true, ARRAY['pomodoro', 'al pomodoro']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333312', 'Spanish Sardines Pasta', 'Pasta with Spanish sardines', 18000, true, ARRAY['spanish sardines', 'sardines pasta']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333312', 'Italian Bacon Pasta', 'Pasta with Italian bacon', 28000, true, ARRAY['italian bacon', 'bacon pasta']);

-- =====================
-- PIZZA
-- =====================
INSERT INTO menu_items (restaurant_id, category_id, name, description, base_price_cents, available, aliases) VALUES
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333313', 'Pepperoni Pizza', 'Classic pepperoni pizza', 38000, true, ARRAY['pepperoni']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333313', 'Spinach Pizza', 'Pizza with fresh spinach', 49500, true, ARRAY['spinach pizza']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333313', 'Meaty Overload', 'Loaded meat lovers pizza', 48000, true, ARRAY['meaty overload', 'meat lovers']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333313', 'Shiitake Mushroom', 'Pizza with shiitake mushrooms', 38500, true, ARRAY['shiitake', 'mushroom pizza']),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333313', 'Truffle Prosciutto', 'Truffle and prosciutto pizza', 49500, true, ARRAY['truffle prosciutto', 'truffle pizza']);
