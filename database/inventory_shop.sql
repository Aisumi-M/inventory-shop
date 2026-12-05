CREATE DATABASE IF NOT EXISTS inventory_shop;

USE inventory_shop;

-- USER TABLE
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'customer') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- PRODUCT TABLE 
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_name VARCHAR(120) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INT NOT NULL DEFAULT 0,
    category VARCHAR(60) DEFAULT 'General',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ORDER TABLE
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'completed', 'cancelled') DEFAULT 'completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- LIST ORDER TABLE
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

-- DEFULT DATA
INSERT
    IGNORE INTO users (username, password_hash, role)
VALUES
    (
        'admin',
        '$2a$10$examplehashfordemoonly123456789012345678901234567890',
        'admin'
    ),
    (
        'customer1',
        '$2a$10$examplehashfordemoonly123456789012345678901234567890',
        'customer'
    );

INSERT
    IGNORE INTO products (
        id,
        product_name,
        price,
        stock_quantity,
        category,
        is_active
    )
VALUES
    (
        1,
        'Mechanical Keyboard',
        1890.00,
        15,
        'Peripherals',
        1
    ),
    (
        2,
        'Wireless Mouse',
        790.00,
        30,
        'Peripherals',
        1
    ),
    (
        3,
        'USB-C Hub 7-in-1',
        1250.00,
        10,
        'Accessories',
        1
    );

ALTER TABLE
    order_items DROP FOREIGN KEY order_items_ibfk_2;

ALTER TABLE
    order_items
ADD
    CONSTRAINT order_items_ibfk_2 FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;