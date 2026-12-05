CREATE DATABASE IF NOT EXISTS inventory_shop;

USE inventory_shop;

-- USER TABLE
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'customer') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- PRODUCT TABLE 
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_name VARCHAR(120) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INT NOT NULL DEFAULT 0,
    category VARCHAR(60) DEFAULT 'General',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ORDER TABLE
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'completed', 'cancelled') DEFAULT 'completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- LIST ORDER TABLE
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- DEFULT DATA
INSERT INTO
    users (username, password_hash, role)
VALUES
    ('admin', 'demo_hashed_password', 'admin'),
    ('customer1', 'demo_hashed_password', 'customer');

INSERT INTO
    products (product_name, price, stock_quantity, category)
VALUES
    (
        'Mechanical Keyboard',
        1890.00,
        15,
        'Peripherals'
    ),
    ('Wireless Mouse', 790.00, 30, 'Peripherals'),
    ('USB-C Hub 7-in-1', 1250.00, 10, 'Accessories');

ALTER TABLE
    products
ADD
    COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;

ALTER TABLE
    order_items DROP FOREIGN KEY order_items_ibfk_2;

ALTER TABLE
    order_items
ADD
    CONSTRAINT order_items_ibfk_2 FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;