import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

function formatPrice(value) {
  return Number(value || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OrdersPage({ token, user }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function fetchOrders() {
      if (!token) {
        if (isMounted) {
          setOrders([]);
          setError('กรุณาเข้าสู่ระบบเพื่อดูประวัติคำสั่งซื้อ');
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_URL}/orders`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const contentType = res.headers.get('content-type') || '';
        const data = contentType.includes('application/json')
          ? await res.json()
          : { error: await res.text() };

        if (!res.ok) {
          throw new Error(data.error || `Failed to load orders (${res.status})`);
        }

        const list = Array.isArray(data) ? data : data.orders || [];
        if (isMounted) {
          setOrders(list);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'เกิดข้อผิดพลาดในการโหลดคำสั่งซื้อ');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchOrders();
    return () => {
      isMounted = false;
    };
  }, [token]);

  if (loading) {
    return (
      <section style={{ padding: 20 }}>
        <h2>ประวัติคำสั่งซื้อ</h2>
        <p>กำลังโหลดข้อมูลคำสั่งซื้อ...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section style={{ padding: 20 }}>
        <h2>ประวัติคำสั่งซื้อ</h2>
        <p style={{ color: '#c62828' }}>{error}</p>
      </section>
    );
  }

  return (
    <section style={{ padding: 20 }}>
      <h2>
        {user?.role === 'admin' ? 'รายการคำสั่งซื้อทั้งหมด' : 'ประวัติคำสั่งซื้อของฉัน'}
      </h2>

      {orders.length === 0 ? (
        <p>ยังไม่มีคำสั่งซื้อในระบบ</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map((order) => {
            const items = Array.isArray(order.items) ? order.items : [];

            return (
              <article
                key={order.id}
                style={{
                  border: '1px solid #d0d7de',
                  borderRadius: 8,
                  padding: 16,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <div>
                    <strong>คำสั่งซื้อ #{order.id}</strong>
                    {user?.role === 'admin' && (
                      <span style={{ marginLeft: 10, color: '#57606a' }}>
                        ผู้ใช้: {order.username || `User #${order.user_id}`}
                      </span>
                    )}
                  </div>
                  <div>
                    <span style={{ marginRight: 12 }}>สถานะ: {order.status}</span>
                    <strong>รวม: {formatPrice(order.total_price)} บาท</strong>
                  </div>
                </div>

                <div style={{ fontSize: 14, color: '#57606a', marginBottom: 10 }}>
                  วันที่สั่งซื้อ: {formatDate(order.created_at)}
                </div>

                {items.length > 0 && (
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: 14,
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
                        <th style={{ textAlign: 'right', borderBottom: '1px solid #e5e7eb', padding: 6 }}>
                          จำนวน
                        </th>
                        <th style={{ textAlign: 'right', borderBottom: '1px solid #e5e7eb', padding: 6 }}>
                          ยอดรวม
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => {
                        const unitPrice = Number(item.unit_price ?? item.price ?? 0);
                        const qty = Number(item.quantity || 0);
                        return (
                          <tr key={item.id ?? `${order.id}-${item.product_id ?? idx}`}>
                            <td style={{ borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                              {item.product_name || `Product #${item.product_id}`}
                            </td>
                            <td style={{ textAlign: 'right', borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                              {formatPrice(unitPrice)}
                            </td>
                            <td style={{ textAlign: 'right', borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                              {qty}
                            </td>
                            <td style={{ textAlign: 'right', borderBottom: '1px solid #f0f0f0', padding: 6 }}>
                              {formatPrice(unitPrice * qty)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}