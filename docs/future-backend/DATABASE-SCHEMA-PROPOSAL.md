# Proposed Database Schema (PostgreSQL) — Macra Food

```sql
-- 1. Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100),
    email VARCHAR(255),
    dietary_preference VARCHAR(20) DEFAULT 'ALL',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Cloud Kitchens Table (with PostGIS location)
CREATE TABLE kitchens (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    location GEOMETRY(Point, 4326) NOT NULL,
    delivery_radius_km NUMERIC(4,2) DEFAULT 6.0,
    is_open BOOLEAN DEFAULT TRUE,
    prep_time_minutes INT DEFAULT 20,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Products Table
CREATE TABLE products (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price NUMERIC(10,2) NOT NULL,
    image_url TEXT,
    category VARCHAR(50) NOT NULL,
    dietary VARCHAR(20) NOT NULL,
    calories INT,
    protein INT,
    carbs INT,
    fats INT,
    is_active BOOLEAN DEFAULT TRUE
);

-- 4. Orders Table
CREATE TABLE orders (
    id VARCHAR(50) PRIMARY KEY,
    customer_id UUID REFERENCES users(id),
    kitchen_id VARCHAR(50) REFERENCES kitchens(id),
    status VARCHAR(30) NOT NULL,
    subtotal NUMERIC(10,2) NOT NULL,
    discount NUMERIC(10,2) DEFAULT 0,
    packaging_fee NUMERIC(10,2) DEFAULT 0,
    delivery_fee NUMERIC(10,2) DEFAULT 0,
    gst NUMERIC(10,2) NOT NULL,
    total NUMERIC(10,2) NOT NULL,
    delivery_address JSONB NOT NULL,
    payment_method VARCHAR(20) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```
