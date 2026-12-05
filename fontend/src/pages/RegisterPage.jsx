import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = 'http://localhost:3000/api';

export default function RegisterPage() {
  const [form, setForm] = useState({
    username: '',
    password: '',
    role: 'customer',
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username.trim(),
          password: form.password,
          role: form.role,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`สมัครสมาชิกสำเร็จ (${data.username}) กรุณาเข้าสู่ระบบ`);
        navigate('/login');
      } else {
        setError(data.error || 'สมัครสมาชิกไม่สำเร็จ');
      }
    } catch (err) {
      setError(`เชื่อมต่อเซิร์ฟเวอร์ไม่ได้: ${err.message}`);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '60px auto', fontFamily: 'sans-serif' }}>
      <h2>สมัครสมาชิก (Register)</h2>
      {error && <p style={{ padding: 10, background: '#ffeaea', color: '#b00' }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input
          placeholder="Username"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="customer">customer</option>
          <option value="admin">admin</option>
        </select>
        <button type="submit">สมัครสมาชิก</button>
      </form>

      <p style={{ marginTop: 16 }}>
        มีบัญชีอยู่แล้ว? <Link to="/login">เข้าสู่ระบบ</Link> | <Link to="/">กลับหน้าร้านค้า</Link>
      </p>
    </div>
  );
}