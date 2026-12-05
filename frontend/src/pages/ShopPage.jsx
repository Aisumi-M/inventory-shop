import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

function formatPrice(value) {
  return Number(value || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ShopPage({
  token,
  user,
  cart = [],
  onAddToCart,
  onUpdateCartQty,
  onRemoveFromCart,
  onClearCart,
}) {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [buyQtyMap, setBuyQtyMap] = useState({});
  const [removeQtyMap, setRemoveQtyMap] = useState({});

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/products`);
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json()
        : { error: await res.text() };

      if (!res.ok) {
        throw new Error(data.error || `Failed to fetch products (${res.status})`);
      }

      const list = Array.isArray(data) ? data : data.products || [];
      setProducts(list);
    } catch (err) {
      setError(err.message || 'โหลดรายการสินค้าไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleAddItem = (product) => {
    setMessage('');
    setError('');

    const stock = Number(product.stock_quantity || 0);
    if (stock <= 0) {
      setError(`สินค้า "${product.product_name}" หมดสต็อก`);
      return;
    }

    const rawQty = buyQtyMap[product.id];
    const qty = rawQty === '' || rawQty === undefined ? 1 : Number(rawQty);

    if (!Number.isInteger(qty) || qty <= 0) {
      setError('กรุณาระบุจำนวนสินค้าเป็นจำนวนเต็มมากกว่า 0');
      return;
    }

    if (qty > stock) {
      setError(`จำนวนที่เลือก (${qty}) เกินสต็อกคงเหลือ (${stock})`);
      return;
    }

    onAddToCart?.(product, qty);
    setBuyQtyMap((prev) => ({ ...prev, [product.id]: '' }));
    setMessage(`เพิ่ม "${product.product_name}" จำนวน ${qty} ชิ้นลงตะกร้าแล้ว`);
  };

  const handleCheckout = async () => {
    setMessage('');
    setError('');

    if (!token) {
      setError('กรุณาเข้าสู่ระบบก่อนทำการสั่งซื้อ');
      return;
    }

    if (!Array.isArray(cart) || cart.length === 0) {
      setError('ยังไม่มีสินค้าในตะกร้า');
      return;
    }

    setSubmittingOrder(true);
    try {
      const payload = {
        items: cart.map((item) => ({
          product_id: item.product_id,
          quantity: Number(item.quantity),
        })),
      };

      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json()
        : { error: await res.text() };

      if (!res.ok) {
        throw new Error(data.error || `สั่งซื้อไม่สำเร็จ (${res.status})`);
      }

      onClearCart?.();
      await fetchProducts();
      setMessage(
        `สั่งซื้อสำเร็จ! คำสั่งซื้อ #${data.id} ยอดรวม ${formatPrice(data.total_price)} บาท`
      );
      navigate('/orders');
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาดระหว่างสั่งซื้อ');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleRemoveStock = async (productId, currentStock) => {
    setMessage('');
    setError('');

    const qtyToRemove = Number(removeQtyMap[productId] ?? 1);
    if (!Number.isInteger(qtyToRemove) || qtyToRemove <= 0) {
      setError('กรุณาระบุจำนวนที่ต้องการลดสต็อกเป็นจำนวนเต็มมากกว่า 0');
      return;
    }

    if (qtyToRemove > currentStock) {
      setError(`จำนวนที่ระบุ (${qtyToRemove}) เกินสต็อกคงเหลือ (${currentStock})`);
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

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json()
        : { error: await res.text() };

      if (!res.ok) {
        throw new Error(data.error || `ลดสต็อกไม่สำเร็จ (${res.status})`);
      }

      setRemoveQtyMap((prev) => ({ ...prev, [productId]: '' }));
      await fetchProducts();
      setMessage(
        `ลดสต็อก "${data.product_name}" ลง ${data.removed_quantity} ชิ้น (คงเหลือ ${data.stock_quantity})`
      );
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาดในการลดสต็อก');
    }
  };

  const cartTotalPrice = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );

  return (
    <section style={{ padding: 20 }}>
      <h2>รายการสินค้า</h2>

      {message && <p style={{ color: '#1b5e20' }}>{message}</p>}
      {error && <p style={{ color: '#c62828' }}>{error}</p>}

      {loading ? (
        <p>กำลังโหลดรายการสินค้า...</p>
      ) : (
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: 24,
          }}
        >
          <thead>
            <tr>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #d0d7de', padding: 8 }}>
                สินค้า
              </th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #d0d7de', padding: 8 }}>
                หมวดหมู่
              </th>
              <th style={{ textAlign: 'right', borderBottom: '1px solid #d0d7de', padding: 8 }}>
                ราคา
              </th>
              <th style={{ textAlign: 'right', borderBottom: '1px solid #d0d7de', padding: 8 }}>
                คงเหลือ
              </th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #d0d7de', padding: 8 }}>
                ซื้อ / จัดการ
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const stock = Number(p.stock_quantity || 0);
              return (
                <tr key={p.id}>
                  <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>{p.product_name}</td>
                  <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>{p.category}</td>
                  <td style={{ textAlign: 'right', borderBottom: '1px solid #eee', padding: 8 }}>
                    {formatPrice(p.price)}
                  </td>
                  <td style={{ textAlign: 'right', borderBottom: '1px solid #eee', padding: 8 }}>
                    {stock}
                  </td>
                  <td style={{ borderBottom: '1px solid #eee', padding: 8 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="number"
                        min="1"
                        max={stock || 1}
                        placeholder="1"
                        style={{ width: 60 }}
                        disabled={stock <= 0}
                        value={buyQtyMap[p.id] ?? ''}
                        onChange={(e) =>
                          setBuyQtyMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        disabled={stock <= 0}
                        onClick={() => handleAddItem(p)}
                      >
                        ใส่ตะกร้า
                      </button>
                    </span>

                    {user?.role === 'admin' && (
                      <span style={{ display: 'inline-flex', gap: 4, marginLeft: 12 }}>
                        <input
                          type="number"
                          min="1"
                          max={stock || 1}
                          placeholder="ลด"
                          style={{ width: 60 }}
                          disabled={stock <= 0}
                          value={removeQtyMap[p.id] ?? ''}
                          onChange={(e) =>
                            setRemoveQtyMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          disabled={stock <= 0}
                          onClick={() => handleRemoveStock(p.id, stock)}
                        >
                          ลดสต็อก
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <div
        style={{
          border: '1px solid #d0d7de',
          borderRadius: 8,
          padding: 16,
        }}
      >
        <h3>ตะกร้าสินค้า ({cart.length} รายการ)</h3>

        {cart.length === 0 ? (
          <p>ยังไม่มีสินค้าในตะกร้า</p>
        ) : (
          <>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                marginBottom: 12,
              }}
            >
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', borderBottom: '1px solid #e5e7eb', padding: 6 }}>
                    สินค้า
                  </th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #e5e7eb', padding: 6 }}>
                    ราคาต่อหน่วย
                  </th>
                  <th style={{ textAlign: 'center', borderBottom: '1px solid #e5e7eb', padding: 6 }}>
                    จำนวน
                  </th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #e5e7eb', padding: 6 }}>
                    รวมย่อย
                  </th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #e5e7eb', padding: 6 }}>
                    ลบ
                  </th>
                </tr>
              </thead>
              <tbody>
                {cart.map((item) => {
                  const unitPrice = Number(item.price || 0);
                  const qty = Number(item.quantity || 0);
                  return (
                    <tr key={item.product_id}>
                      <td style={{ borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                        {item.product_name}
                      </td>
                      <td style={{ textAlign: 'right', borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                        {formatPrice(unitPrice)}
                      </td>
                      <td style={{ textAlign: 'center', borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                        <input
                          type="number"
                          min="1"
                          max={item.stock_quantity || 999}
                          style={{ width: 64 }}
                          value={qty}
                          onChange={(e) => handleUpdateCartQty(item.product_id, e.target.value)}
                        />
                      </td>
                      <td style={{ textAlign: 'right', borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                        {formatPrice(unitPrice * qty)}
                      </td>
                      <td style={{ textAlign: 'right', borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(item.product_id)}
                        >
                          นำออก
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <strong>ยอดรวมทั้งหมด: {formatPrice(cartTotalPrice)} บาท</strong>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={onClearCart} disabled={submittingOrder}>
                  ล้างตะกร้า
                </button>
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={submittingOrder}
                >
                  {submittingOrder ? 'กำลังสั่งซื้อ...' : 'ยืนยันสั่งซื้อทั้งหมด'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}