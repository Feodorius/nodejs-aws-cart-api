-- Test user
INSERT INTO users (id, name, password) VALUES
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'feodorius', 'TEST_PASSWORD')
ON CONFLICT (name) DO NOTHING;

-- Test cart for the user
INSERT INTO carts (id, user_id, created_at, updated_at, status) VALUES
  ('b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
   'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   NOW(), NOW(), 'OPEN')
ON CONFLICT DO NOTHING;

-- Test items in the cart
INSERT INTO cart_items (cart_id, product_id, count) VALUES
  ('b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
   'c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 2),
  ('b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
   'd3eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 1)
ON CONFLICT DO NOTHING;

-- Test order
INSERT INTO orders (id, user_id, cart_id, payment, delivery, comments, status, total) VALUES
  ('e4eebc99-9c0b-4ef8-bb6d-6bb9bd380a55',
   'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
   '{"type": "credit_card"}',
   '{"address": "123 Main St", "firstName": "John", "lastName": "Doe", "comment": ""}',
   'Test order',
   'OPEN',
   99.99)
ON CONFLICT DO NOTHING;
