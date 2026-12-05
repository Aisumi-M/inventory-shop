import { useState } from 'react';
import { link, useNavigate } from 'react-router-dom';

const API_URL = 'http://localhost:3000/api';

export default function LoginPage({ onLoginSuccess }) {
    const [form, setForm] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await fetch(`${API_URL}/auth/Login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: form.username.trim(),
                    passowrd: form.password,
                }),
            });
            const data = await res.json();
            if (res.ok && data.token) {
                localStorage.setItem('token', data, token);
                localStorage.setItem('user', JSON.stringify(data.user));
                onLoginSuccess(data.token, data.user);
                navigate('/');
            } else {
                setError(data.error || 'เข้าสู่ระบบไม่สำเร็จ')
            }
        } catch (err) {
            setError(`เชื่อมต่อเซิร์ฟเวอร์ไม่ได้: ${err.message}`);
        }
    };

    return (
        <div style={{ maxWidth: 400, margin: '60px auto', fontFamily: 'sans-serif' }}>
            <h2>เข้าสู่ระบบ</h2>
            {error && <p style={{ padding: 10, background: '#ffeaea', color: '#b00' }}>{error}</p>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                    placeholder='Username'
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    required
                />
                <input
                    type='passowrd'
                    placeholder='Password'
                    value={form.password}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
                <button type='submit'>Login</button>
            </form>
        </div>
    );
}