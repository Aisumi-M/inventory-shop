import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import OrdersPage from './pages/OrdersPage';
import RegisterPage from './pages/RegisterPage';
import ShopPage from './pages/ShopPage';

const TOKEN_KEY = 'inventory_shop_token';
const USER_KEY = 'inventory_shop_user';
const CART_KEY = 'inventory_shop_cart';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [cart, setCart] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const handleAuthSuccess = (nextToken, nextUser) => {
    setToken(nextToken || '');
    setUser(nextUser || null);
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
  };

  const handleAddToCart = (product, qtyToAdd = 1) => {
    const addQty = Number(qtyToAdd);
    const maxStock = Number(product.stock_quantity || 0);
    if (!Number.isInteger(addQty) || addQty <= 0 || maxStock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + addQty, maxStock);
        return prev.map((item) =>
          item.product_id === product.id
            ? {
              ...item,
              product_name: product.product_name,
              price: Number(product.price),
              stock_quantity: maxStock,
              quantity: nextQty,
            }
            : item
        );
      }

      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.product_name,
          price: Number(product.price),
          stock_quantity: maxStock,
          quantity: Math.min(addQty, maxStock),
        },
      ];
    });
  };

  const handleUpdateCartQty = (productId, nextQty) => {
    const qty = Number(nextQty);
    if (!Number.isInteger(qty) || qty <= 0) {
      setCart((prev) => prev.filter((item) => item.product_id !== productId));
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        const clamped = Math.min(qty, Number(item.stock_quantity || qty));
        return { ...item, quantity: clamped };
      })
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const totalCartItems = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  return (
    <BrowserRouter>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 20px',
          borderBottom: '1px solid #e5e7eb',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <nav style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <Link to="/">สินค้า</Link>
          <Link to="/orders">ประวัติคำสั่งซื้อ</Link>
          <span>ตะกร้า: {totalCartItems} ชิ้น</span>
          {!token && <Link to="/login">เข้าสู่ระบบ</Link>}
          {!token && <Link to="/register">สมัครสมาชิก</Link>}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {user ? (
            <>
              <span>
                {user.username} ({user.role})
              </span>
              <button type="button" onClick={handleLogout}>
                ออกจากระบบ
              </button>
            </>
          ) : (
            <span>ยังไม่ได้เข้าสู่ระบบ</span>
          )}
        </div>
      </header>

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <ShopPage
                token={token}
                user={user}
                cart={cart}
                onAddToCart={handleAddToCart}
                onUpdateCartQty={handleUpdateCartQty}
                onRemoveFromCart={handleRemoveFromCart}
                onClearCart={handleClearCart}
              />
            }
          />
          <Route
            path="/login"
            element={
              <LoginPage
                token={token}
                user={user}
                onLoginSuccess={handleAuthSuccess}
                onAuthSuccess={handleAuthSuccess}
              />
            }
          />
          <Route
            path="/register"
            element={
              <RegisterPage
                onLoginSuccess={handleAuthSuccess}
                onAuthSuccess={handleAuthSuccess}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
          <Route path="/orders" element={<OrdersPage token={token} user={user} />} />
        </Routes>

      </main>
    </BrowserRouter>
  );
}