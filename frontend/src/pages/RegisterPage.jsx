import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export default function RegisterPage({ onLoginSuccess, onAuthSuccess }) {
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
      return;
    }

    if (password.length < 6) {
      setError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    if (password !== confirmPassword) {
      setError('รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: trimmedUser,
          password,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json()
        : { error: await res.text() };

      if (!res.ok) {
        throw new Error(data.error || `สมัครสมาชิกไม่สำเร็จ (${res.status})`);
      }

      if (data.token && data.user) {
        const callback = onLoginSuccess || onAuthSuccess;
        if (typeof callback === 'function') {
          callback(data.token, data.user);
        }
        navigate('/');
      } else {
        navigate('/login');
      }
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาดระหว่างสมัครสมาชิก');
    } finally {
      setSubmitting(false);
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
        <h2 style={{ marginTop: 0, textAlign: 'center' }}>สมัครสมาชิก</h2>

        {error && <p style={{ color: '#c62828' }}>{error}</p>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label htmlFor="reg-username">ชื่อผู้ใช้</label>
            <input
              placeholder="Username"
              id="reg-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{ width: '100%', padding: 8, marginTop: 4, boxSizing: 'border-box' }}
              required
            />
          </div>

          <div>
            <label htmlFor="reg-password">รหัสผ่าน</label>
            <input
              placeholder="Password"
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ width: '100%', padding: 8, marginTop: 4, boxSizing: 'border-box' }}
              required
            />
          </div>

          <div>
            <label htmlFor="reg-confirm">ยืนยันรหัสผ่าน</label>
            <input
              placeholder="Confirm password"
              id="reg-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={{ width: '100%', padding: 8, marginTop: 4, boxSizing: 'border-box' }}
              required
            />
          </div>

          <button type="submit" disabled={submitting} style={{ padding: 10 }}>
            {submitting ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก'}
          </button>
        </form>

        <p style={{ marginTop: 14, marginBottom: 0, textAlign: 'center' }}>
          มีบัญชีอยู่แล้ว? <Link to="/login">เข้าสู่ระบบ</Link>
        </p>
      </div>
    </section>
  );
}