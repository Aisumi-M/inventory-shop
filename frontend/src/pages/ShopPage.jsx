import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const API_URL = 'http://localhost:3000/api';

function extractArray(payload) {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.products)) return payload.products;
    if (Array.isArray(payload?.orders)) return payload.orders;
    if (Array.isArray(payload?.data)) return payload.data;
    return [];
}

export default function ShopPage({ token, user, onLogout }) {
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

    const fetchOrders = async () => {
        if (!token) {
            setOrders([]);
            return;
        }
        try {
            const res = await fetch(`${API_URL}/orders`, {
                headers: { Authorization: `Bearer ${token}` },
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
        fetchOrders();
    }, [token]);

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
            const data = await res.json();
            if (res.ok) {
                setForm({ product_name: '', price: '', stock_quantity: '', category: 'General' });
                setMessage('เพิ่มสินค้าเรียบร้อย');
                fetchProducts();
            } else {
                setMessage(`ผิดพลาด: ${data.error || 'เพิ่มสินค้าไม่ได้'}`);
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
                fetchOrders();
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
    const [removeQtyMap, setRemoveQtyMap] = useState({});

    const handleRemoveStock = async (productId, currentStock) => {
        setMessage('');
        const qtyToRemove = Number(removeQtyMap[productId] ?? 1);

        if (!Number.isInteger(qtyToRemove) || qtyToRemove <= 0) {
            setMessage('กรุณาระบุจำนวนที่ต้องการลบเป็นจำนวนเต็มมากกว่า 0');
            return;
        }

        if (qtyToRemove > currentStock) {
            setMessage(`จำนวนที่ระบุ (${qtyToRemove}) เกินสต็อกคงเหลือ (${currentStock})`);
            return;
        }

        try {
            const res = await fetch(`${API_URL}/products/${productId}/stock`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ quantity: qtyToRemove }),
            });
            const data = await res.json();

            if (res.ok) {
                setMessage(`ลดสต็อก "${data.product_name}" ลง ${data.removed_quantity} ชิ้น (คงเหลือ ${data.stock_quantity})`);
                setRemoveQtyMap((prev) => ({ ...prev, [productId]: '' }));
                fetchProducts();
            } else {
                setMessage(`ลดสต็อกไม่ได้: ${data.error || 'เกิดข้อผิดพลาด'}`);
            }
        } catch (err) {
            setMessage(`ผิดพลาด: ${err.message}`);
        }
    };


    return (
        <div style={{ maxWidth: 850, margin: '36px auto', fontFamily: 'sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0 }}>Inventory & Mini Shop</h2>
                {!user ? (
                    <div style={{ display: 'flex', gap: 12 }}>
                        <Link to="/login">เข้าสู่ระบบ</Link>
                        <Link to="/register">สมัครสมาชิก</Link>
                    </div>
                ) : (
                    <div>
                        <span>
                            ผู้ใช้: <b>{user.username}</b> ({user.role}){' '}
                        </span>
                        <button onClick={onLogout}>Logout</button>
                    </div>
                )}
            </div>

            {message && <p style={{ padding: 10, background: '#eef6ff' }}>{message}</p>}

            {user?.role === 'admin' && (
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
            )}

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
                            <td colSpan="5" align="center">ไม่มีข้อมูลสินค้า</td>
                        </tr>
                    ) : (
                        products.map((p) => (
                            <tr key={p.id}>
                                <td>{p.product_name}</td>
                                <td>{p.category}</td>
                                <td>{Number(p.price).toLocaleString()}</td>
                                <td>{p.stock_quantity}</td>
                                <td>
                                    <button onClick={() => handleBuyOne(p.id)} disabled={p.stock_quantity <= 0}>
                                        ซื้อ 1 ชิ้น
                                    </button>

                                    {user?.role === 'admin' && (
                                        <span style={{ display: 'inline-flex', gap: 4, marginLeft: 8 }}>
                                            <input
                                                type="number"
                                                min="0"
                                                max={p.stock_quantity}
                                                placeholder="จำนวน"
                                                style={{ width: 68 }}
                                                value={removeQtyMap[p.id] ?? ''}
                                                onChange={(e) =>
                                                    setRemoveQtyMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                                                }
                                            />
                                            <button
                                                onClick={() => handleRemoveStock(p.id, p.stock_quantity)}
                                                disabled={p.stock_quantity <= 0}
                                            >
                                                ลดสต็อก
                                            </button>
                                        </span>
                                    )}
                                    {user?.role === 'admin' && (
                                        <>
                                            {' '}
                                            <button onClick={() => handleDelete(p.id)}>ลบ</button>
                                        </>

                                    )}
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
                                    <td colSpan="5" align="center">ยังไม่มีประวัติคำสั่งซื้อ</td>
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