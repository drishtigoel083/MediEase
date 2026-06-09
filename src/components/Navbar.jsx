import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth, logoutUser } from '../firebase/services';
import { onAuthStateChanged } from 'firebase/auth';
import { Stethoscope, User, LogOut, LayoutDashboard, ChevronDown, Menu, X } from 'lucide-react';
import GoogleTranslateWidget from './GoogleTranslateWidget';
import './Navbar.css';

export default function Navbar() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [showDropdown, setShowDropdown] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribe();
    }, []);

    const handleLogout = async () => {
        await logoutUser();
        setShowDropdown(false);
        navigate('/');
    };

    return (
        <nav className="main-navbar">
            <div className="nav-container">
                {/* Left: Logo */}
                <div className="nav-logo" onClick={() => navigate('/')}>
                    <div className="logo-icon">
                        <Stethoscope size={24} />
                    </div>
                    <span>DocEase</span>
                </div>

                {/* Middle: Navigation */}
                <div className={`nav-links ${isMenuOpen ? 'open' : ''}`}>
                    <Link to="/" onClick={() => setIsMenuOpen(false)}>Home</Link>
                    <Link to="/doctors" onClick={() => setIsMenuOpen(false)}>Doctors</Link>
                    <Link to="/ask-ai" onClick={() => setIsMenuOpen(false)}>Ask AI</Link>
                    <Link to="/about" onClick={() => setIsMenuOpen(false)}>About</Link>
                </div>

                {/* Right: Actions */}
                <div className="nav-actions">
                    <GoogleTranslateWidget />

                    {user ? (
                        <div className="profile-section">
                            <div className="profile-trigger" onClick={() => setShowDropdown(!showDropdown)}>
                                <div className="user-avatar">
                                    {user.photoURL ? (
                                        <img src={user.photoURL} alt="Profile" />
                                    ) : (
                                        <User size={20} />
                                    )}
                                </div>
                                <span className="user-name">{user.displayName || 'User'}</span>
                                <ChevronDown size={14} className={showDropdown ? 'rotate' : ''} />
                            </div>

                            {showDropdown && (
                                <div className="profile-dropdown">
                                    <div className="dropdown-header">
                                        <p className="dropdown-email">{user.email}</p>
                                    </div>
                                    <button className="dropdown-item" onClick={() => { navigate('/dashboard'); setShowDropdown(false); }}>
                                        <LayoutDashboard size={18} /> Patient Dashboard
                                    </button>
                                    <div className="divider"></div>
                                    <button className="dropdown-item logout" onClick={handleLogout}>
                                        <LogOut size={18} /> Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="auth-btns">
                            <button className="btn-link" onClick={() => navigate('/login')}>Login</button>
                            <button className="button accent" onClick={() => navigate('/signup')}>Sign up</button>
                        </div>
                    )}

                    {/* Mobile Menu Toggle */}
                    <button className="mobile-menu-btn" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                        {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>
        </nav>
    );
}
