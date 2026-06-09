import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, registerUser, loginUser } from '../firebase/services';
import './AdminDashboard.css';

export default function AdminLogin() {
    const navigate = useNavigate();
    const [authMode, setAuthMode] = useState('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [error, setError] = useState(null);

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(user => {
            if (user) {
                navigate('/admin');
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    const handleAuthSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        const res = authMode === 'login' 
            ? await loginUser(email, password)
            : await registerUser(email, password, name);
        
        if (!res.success) {
            setError(res.error);
        } else {
            navigate('/admin');
        }
    };

    return (
        <div className="admin-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', flexDirection: 'column' }}>
            <div className="admin-card" style={{ maxWidth: '400px', width: '100%', padding: '40px', background: 'white', borderRadius: '16px', boxSizing: 'border-box', boxShadow: '0 10px 40px rgba(0,0,0,0.08)' }}>
                <h2 style={{ textAlign: 'center', marginBottom: '20px', color: 'var(--primary)' }}>
                    Admin {authMode === 'login' ? 'Login' : 'Signup'}
                </h2>
                {error && <p style={{ color: '#ef4444', marginBottom: '15px', textAlign: 'center' }}>{error}</p>}
                
                <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {authMode === 'signup' && (
                        <input 
                            type="text" placeholder="Admin Name" value={name} onChange={e => setName(e.target.value)} required 
                            style={{ padding: '12px', borderRadius: '8px', boxSizing: 'border-box', border: '1px solid #e2e8f0' }} 
                        />
                    )}
                    <input 
                        type="email" placeholder="Admin Email" value={email} onChange={e => setEmail(e.target.value)} required 
                        style={{ padding: '12px', borderRadius: '8px', boxSizing: 'border-box', border: '1px solid #e2e8f0' }} 
                    />
                    <input 
                        type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required 
                        style={{ padding: '12px', borderRadius: '8px', boxSizing: 'border-box', border: '1px solid #e2e8f0' }} 
                    />
                    <button type="submit" className="button accent" style={{ width: '100%', padding: '14px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>
                        {authMode === 'login' ? 'Login to Dashboard' : 'Create Admin Account'}
                    </button>
                </form>
                
                <p style={{ marginTop: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    {authMode === 'login' ? "Don't have an admin account? " : "Already have an account? "}
                    <span style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: '600' }} onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>
                        {authMode === 'login' ? 'Sign up' : 'Login'}
                    </span>
                </p>
            </div>
        </div>
    );
}
