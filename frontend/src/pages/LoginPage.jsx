import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = 'http://localhost:3000/api';

export default function LoginPage({ onLoginSuccess }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username.trim(),
          password: form.password,
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        onLoginSuccess(data.token, data.user);
        navigate('/');
      } else {
        setError(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
      }
    } catch (err) {
      setError(`เชื่อมต่อเซิร์ฟเวอร์ไม่ได้: ${err.message}`);
    }
  };
  const handleSuccess = (nextToken, nextUser) => {
    const callback = onLoginSuccess || onAuthSuccess;
    if (typeof callback === 'function') {
      callback(nextToken, nextUser);
    }
  };

  return (
    <section
      style={{
        minHeight: 'calc(100vh - 364px)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          border: '1px solid #d0d7de',
          borderRadius: 8,
          padding: 24,
          boxSizing: 'border-box',
        }}
      >
        <h2>เข้าสู่ระบบ </h2>
        {error && <p style={{ padding: 10, background: '#ffeaea', color: '#b00' }}>{error}</p>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label htmlFor="reg-username">ชื่อผู้ใช้</label>
          <input
            placeholder="Username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            style={{ width: '100%', padding: 8, marginTop: 4, boxSizing: 'border-box' }}
            required
          />
          <label htmlFor="reg-username">รหัสผ่าน</label>
          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            style={{ width: '100%', padding: 8, marginTop: 4, boxSizing: 'border-box' }}
            required
          />
          <button type="submit"
            style={{ width: '100%', padding: 8, marginTop: 4, boxSizing: 'border-box' }}
          >เข้าสู่ระบบ</button>

        </form>

        <p style={{ marginTop: 16 }}>
          ยังไม่มีบัญชี? <Link to="/register">สมัครสมาชิก</Link> | <Link to="/">กลับหน้าร้านค้า</Link>
        </p>
      </div>
    </section>

  );
}