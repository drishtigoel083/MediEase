import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerUser, loginWithGoogle } from '../firebase/services';

export default function Signup() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSignup = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const res = await registerUser(email, password, name);
        setLoading(false);

        if (res.success) {
            navigate('/');
        } else {
            setError(res.error);
        }
    };

    const handleGoogleSignup = async () => {
        setLoading(true);
        setError(null);
        const res = await loginWithGoogle();
        setLoading(false);
        if (res.success) {
            navigate('/');
        } else {
            setError(res.error);
        }
    };

    return (
        <div className="app-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
            <div className="hero" style={{ maxWidth: '400px', width: '100%', padding: '40px' }}>
                <h2 style={{ marginBottom: '24px' }}>Create Account</h2>
                {error && <p style={{ color: '#ef4444', marginBottom: '16px' }}>{error}</p>}

                <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <input
                        type="text"
                        placeholder="Full Name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        style={{ padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#fff', color: 'var(--text-main)', fontSize: '1rem' }}
                    />
                    <input
                        type="email"
                        placeholder="Email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={{ padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#fff', color: 'var(--text-main)', fontSize: '1rem' }}
                    />
                    <input
                        type="password"
                        placeholder="Password (Min 6 chars)"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength="6"
                        style={{ padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#fff', color: 'var(--text-main)', fontSize: '1rem' }}
                    />
                    <button type="submit" className="button accent" disabled={loading} style={{ marginTop: '10px' }}>
                        {loading ? 'Creating Account...' : 'Sign up'}
                    </button>

                    <div style={{ textAlign: 'center', margin: '4px 0', color: 'var(--text-muted)' }}>OR</div>

                    <button type="button" className="button secondary" onClick={handleGoogleSignup} disabled={loading} style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                        <svg width="24" height="24" viewBox="0 0 24 24">
                            <path fill="var(--accent)" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="var(--accent)" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="var(--accent)" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81 1.38z" />
                            <path fill="var(--accent)" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Sign up with Google
                    </button>
                </form>

                <p style={{ marginTop: '20px', color: 'var(--text-muted)' }}>
                    Already have an account? <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Login</Link>
                </p>
            </div>
        </div>
    );
}
