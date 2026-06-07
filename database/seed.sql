USE ecommerce_db;

INSERT IGNORE INTO categories (id, name) VALUES
  (1, 'Mobiles'),
  (2, 'Laptops'),
  (3, 'Accessories'),
  (4, 'Fashion'),
  (5, 'Home');

INSERT IGNORE INTO products (id, category_id, name, description, price, image_url) VALUES
  (1, 1, 'DevOps Phone X', 'Fast 5G smartphone for cloud engineers.', 49999.00, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400'),
  (2, 1, 'CloudCam Pro', '48MP camera phone with night mode.', 34999.00, 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400'),
  (3, 2, 'Pipeline Laptop 14', 'Lightweight laptop for CI/CD workflows.', 69999.00, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400'),
  (4, 2, 'Kubernetes Book Pro', 'High performance laptop for developers.', 89999.00, 'https://images.unsplash.com/photo-1525547719570-a1d4ac4b327e?w=400'),
  (5, 3, 'Wireless Mouse', 'Ergonomic mouse for long coding sessions.', 1299.00, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400'),
  (6, 3, 'Mechanical Keyboard', 'RGB keyboard with blue switches.', 4599.00, 'https://images.unsplash.com/photo-1587829741301-dc798b03add3?w=400'),
  (7, 4, 'DevOps Hoodie', 'Comfort hoodie for late-night deployments.', 1999.00, 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400'),
  (8, 4, 'Cloud Sneakers', 'Lightweight sneakers for daily commute.', 2999.00, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400'),
  (9, 5, 'Smart Lamp', 'Wi-Fi enabled smart lamp.', 2499.00, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400'),
  (10, 5, 'Coffee Maker', 'Automatic coffee maker for morning standups.', 5999.00, 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400');

INSERT IGNORE INTO inventory (product_id, stock) VALUES
  (1, 25), (2, 40), (3, 15), (4, 10), (5, 100),
  (6, 60), (7, 80), (8, 55), (9, 35), (10, 20);

INSERT IGNORE INTO users (id, name, email, password_hash, phone, address) VALUES
  (1, 'Demo User', 'demo@devopsmate.com', '$2a$10$s1niF7AaXP8aRhFIrMXnGeiXhjPuUqC2hlxWJRsUuVw1cwI2wXmvO', '9999999999', 'Hyderabad, India');
