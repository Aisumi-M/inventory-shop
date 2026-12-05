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
    }
}