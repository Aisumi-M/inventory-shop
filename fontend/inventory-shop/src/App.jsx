import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:3000/api';

function extractArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.products)) return payload.products;
  if (Array.isArray(payload?.orders)) return payload.orders;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  // 'login' หรือ 'register'
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    username: '',
    password: '',
    role: 'customer',
  });

  const [form, setForm] = useState({
    product_name: '',
    price: '',
    stock_quantity: '',
    category: 'General',
  });
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [message, setMessage] = useState('');

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/products`);
      if (!res.ok) {
        setProducts([]);
        return;
      }
      const data = await res.json();
      setProducts(extractArray(data));
    } catch (err) {
      console.error('Failed to fetch products:', err);
      setProducts([]);
    }
  };

  const fetchOrders = async (currentToken = token) => {
    if (!currentToken) {
      setOrders([]);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/orders`, {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (!res.ok) {
        setOrders([]);
        return;
      }
      const data = await res.json();
      setOrders(extractArray(data));
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      setOrders([]);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchOrders(token);
  }, [token]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: authForm.username.trim(),
          password: authForm.password,
          role: authForm.role,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`สมัครสมาชิกสำเร็จ (${data.username} - ${data.role}) สามารถ Login ได้เลย`);
        setAuthForm({ username: authForm.username.trim(), password: '', role: 'customer' });
        setAuthMode('login');
      } else {
        setMessage(data.error || 'สมัครสมาชิกไม่สำเร็จ');
      }
    } catch (err) {
      setMessage(`เชื่อมต่อเซิร์ฟเวอร์ไม่ได้: ${err.message}`);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: authForm.username.trim(),
          password: authForm.password,
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
        setAuthForm({ username: '', password: '', role: 'customer' });
        setMessage(`เข้าสู่ระบบสำเร็จ (${data.user.username} - ${data.user.role})`);
      } else {
        setMessage(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
      }
    } catch (err) {
      setMessage(`เชื่อมต่อเซิร์ฟเวอร์ไม่ได้: ${err.message}`);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setOrders([]);
    setMessage('ออกจากระบบแล้ว');
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          stock_quantity: Number(form.stock_quantity),
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json()
        : { error: await res.text() };

      if (res.ok) {
        setForm({ product_name: '', price: '', stock_quantity: '', category: 'General' });
        setMessage('เพิ่มสินค้าเรียบร้อย');
        fetchProducts();
      } else {
        setMessage(`ผิดพลาด (${res.status}): ${data.error || 'เพิ่มสินค้าไม่ได้'}`);
      }
    } catch (err) {
      setMessage(`ผิดพลาด: ${err.message}`);
    }
  };

  const handleBuyOne = async (productId) => {
    setMessage('');
    if (!token) {
      setMessage('กรุณา Login ก่อนสั่งซื้อสินค้า');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: [{ product_id: productId, quantity: 1 }],
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`สั่งซื้อสำเร็จ (Order #${data.order_id}) ระบบตัดสต็อกแล้ว`);
        fetchProducts();
        fetchOrders(token);
      } else {
        setMessage(`สั่งซื้อไม่ได้: ${data.error || 'เกิดข้อผิดพลาด'}`);
      }
    } catch (err) {
      setMessage(`ผิดพลาด: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/products/${id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        setMessage('ลบสินค้าเรียบร้อย');
        fetchProducts();
      } else {
        const data = await res.json();
        setMessage(`ลบไม่ได้: ${data.error || 'เกิดข้อผิดพลาด'}`);
      }
    } catch (err) {
      setMessage(`ผิดพลาด: ${err.message}`);
    }
  };

  return (
    <div style={{ maxWidth: 850, margin: '36px auto', fontFamily: 'sans-serif' }}>
      <h2>Inventory & Mini Shop (v2)</h2>
      {message && <p style={{ padding: 10, background: '#eef6ff' }}>{message}</p>}

      {!user ? (
        <div style={{ marginBottom: 24, padding: 12, border: '1px solid #ddd' }}>
          <div style={{ marginBottom: 10 }}>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setMessage('');
              }}
              style={{ fontWeight: authMode === 'login' ? 'bold' : 'normal', marginRight: 8 }}
            >
              เข้าสู่ระบบ (Login)
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setMessage('');
              }}
              style={{ fontWeight: authMode === 'register' ? 'bold' : 'normal' }}
            >
              สมัครสมาชิก (Register)
            </button>
          </div>

          <form
            onSubmit={authMode === 'login' ? handleLogin : handleRegister}
            style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
          >
            <input
              placeholder="Username"
              value={authForm.username}
              onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              required
            />
            {authMode === 'register' && (
              <select
                value={authForm.role}
                onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
              >
                <option value="customer">customer</option>
                <option value="admin">admin</option>
              </select>
            )}
            <button type="submit">
              {authMode === 'login' ? 'Login' : 'สมัครสมาชิก'}
            </button>
          </form>
        </div>
      ) : (
        <div style={{ marginBottom: 20 }}>
          <span>
            ผู้ใช้: <b>{user.username}</b> ({user.role}){' '}
          </span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      )}

      <form onSubmit={handleAddProduct} style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <input
          placeholder="ชื่อสินค้า"
          value={form.product_name}
          onChange={(e) => setForm({ ...form, product_name: e.target.value })}
          required
        />
        <input
          type="number"
          placeholder="ราคา"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          required
        />
        <input
          type="number"
          placeholder="จำนวนสต็อก"
          value={form.stock_quantity}
          onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
          required
        />
        <button type="submit">เพิ่มสินค้า</button>
      </form>

      <h3>รายการสินค้า</h3>
      <table border="1" cellPadding="8" cellSpacing="0" width="100%">
        <thead>
          <tr>
            <th>สินค้า</th>
            <th>หมวดหมู่</th>
            <th>ราคา</th>
            <th>คงเหลือ</th>
            <th>การทำงาน</th>
          </tr>
        </thead>
        <tbody>
          {products.length === 0 ? (
            <tr>
              <td colSpan="5" align="center">
                ไม่มีข้อมูลสินค้า
              </td>
            </tr>
          ) : (
            products.map((p) => (
              <tr key={p.id}>
                <td>{p.product_name}</td>
                <td>{p.category}</td>
                <td>{Number(p.price).toLocaleString()}</td>
                <td>{p.stock_quantity}</td>
                <td>
                  <button
                    onClick={() => handleBuyOne(p.id)}
                    disabled={p.stock_quantity <= 0}
                  >
                    ซื้อ 1 ชิ้น
                  </button>{' '}
                  <button onClick={() => handleDelete(p.id)}>ลบ</button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {user && (
        <>
          <h3 style={{ marginTop: 28 }}>ประวัติคำสั่งซื้อ</h3>
          <table border="1" cellPadding="8" cellSpacing="0" width="100%">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>ผู้สั่ง</th>
                <th>สินค้า</th>
                <th>จำนวน</th>
                <th>ราคาต่อหน่วย</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="5" align="center">
                    ยังไม่มีประวัติคำสั่งซื้อ
                  </td>
                </tr>
              ) : (
                orders.map((o, idx) => (
                  <tr key={`${o.order_id}-${idx}`}>
                    <td>#{o.order_id}</td>
                    <td>{o.username}</td>
                    <td>{o.product_name}</td>
                    <td>{o.quantity}</td>
                    <td>{Number(o.unit_price).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}