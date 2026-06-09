import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Calendar, Clock, Download, Edit3, Loader } from 'lucide-react';
import Navbar from '../components/Navbar';
import { auth, getUserProfile, updateUserProfile, getPatientBookings } from '../firebase/services';
import './PatientDashboard.css';

const docMaleImg = "https://api.dicebear.com/7.x/avataaars/svg?seed=Doc&top=shortHairShortFlat&clothes=blazerAndShirt";

export default function PatientDashboard() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [userAuth, setUserAuth] = useState(null);
    const [bookings, setBookings] = useState([]);

    // Profile Form State
    const [profile, setProfile] = useState({
        age: '',
        sex: '',
        phone: '',
        bloodGroup: ''
    });

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(async (user) => {
            if (user) {
                setUserAuth(user);

                // Fetch Profile & Bookings in parallel
                const [profData, bookData] = await Promise.all([
                    getUserProfile(user.uid),
                    getPatientBookings(user.uid)
                ]);

                if (profData) {
                    setProfile({
                        age: profData.age || '',
                        sex: profData.sex || '',
                        phone: profData.phone || '',
                        bloodGroup: profData.bloodGroup || ''
                    });
                }
                setBookings(bookData);
                setLoading(false);
            } else {
                navigate('/login');
            }
        });

        return () => unsubscribe();
    }, [navigate]);

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setSaving(true);
        await updateUserProfile(userAuth.uid, profile);
        setSaving(false);
        alert("Medical Profile Updated Successfully!");
    };

    const handleDownloadReceipt = (booking) => {
        const receiptWindow = window.open('', '_blank');
        receiptWindow.document.write(`
            <html>
            <head>
                <title>Appointment Receipt</title>
                <style>
                    body { font-family: 'Inter', sans-serif; padding: 40px; color: #1A202C; }
                    .header { text-align: center; border-bottom: 2px solid #E2E8F0; padding-bottom: 20px; margin-bottom: 30px; }
                    .logo { font-size: 24px; font-weight: 800; color: #0D4D3A; margin-bottom: 10px; }
                    .content { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
                    .box { border: 1px solid #E2E8F0; padding: 20px; border-radius: 8px; }
                    h4 { margin-top: 0; color: #4A5568; font-size: 14px; text-transform: uppercase; }
                    .val { font-size: 18px; font-weight: 600; margin-bottom: 15px; }
                    .footer { margin-top: 50px; text-align: center; color: #718096; font-size: 14px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="logo">DocEase Hospital</div>
                    <h2>Official Appointment Receipt</h2>
                    <p>Booking ID: ${booking.id}</p>
                </div>
                
                <div class="content">
                    <div class="box">
                        <h4>Patient Details</h4>
                        <div class="val">${userAuth.displayName || 'Patient'}</div>
                        <h4>Contact</h4>
                        <div class="val">${userAuth.email}</div>
                    </div>
                    <div class="box">
                        <h4>Appointment Details</h4>
                        <h4>Doctor</h4>
                        <div class="val">Dr. ${booking.doctorName}</div>
                        <h4>Date & Time</h4>
                        <div class="val">${booking.date} at ${booking.time}</div>
                        <h4>Status</h4>
                        <div class="val">${booking.status.toUpperCase()}</div>
                    </div>
                </div>

                <div class="footer">
                    <p>Please arrive 15 minutes before your scheduled appointment time.</p>
                    <p>This is an electronically generated receipt.</p>
                </div>
                <script>window.print();</script>
            </body>
            </html>
        `);
        receiptWindow.document.close();
    };

    if (loading) {
        return (
            <div className="dashboard-container">
                <Navbar />
                <div className="loading-wrapper">
                    <Loader size={48} className="spin" color="var(--accent)" />
                    <h2 style={{ marginTop: '20px' }}>Loading Medical Profile...</h2>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-container">
            <Navbar />

            <div className="dashboard-content">

                {/* 1. Intake Form Section */}
                <div className="medical-form-card">
                    <div className="form-header">
                        <div className="profile-avatar-large">
                            {userAuth?.photoURL ? (
                                <img src={userAuth.photoURL} alt="Profile" />
                            ) : (
                                <User size={48} />
                            )}
                        </div>
                        <div className="form-title">
                            <h2>Patient Intake Form</h2>
                            <p>Update your medical profile details below.</p>
                        </div>
                    </div>

                    <form onSubmit={handleProfileUpdate}>
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Full Name</label>
                                <input type="text" className="form-input" value={userAuth?.displayName || ''} readOnly />
                            </div>

                            <div className="form-group">
                                <label>Email Address</label>
                                <input type="email" className="form-input" value={userAuth?.email || ''} readOnly />
                            </div>

                            <div className="form-group">
                                <label>Age</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    placeholder="e.g. 34"
                                    value={profile.age}
                                    onChange={e => setProfile({ ...profile, age: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label>Sex</label>
                                <select
                                    className="form-input"
                                    value={profile.sex}
                                    onChange={e => setProfile({ ...profile, sex: e.target.value })}
                                >
                                    <option value="">Select</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Phone Number</label>
                                <input
                                    type="tel"
                                    className="form-input"
                                    placeholder="+1 234 567 890"
                                    value={profile.phone}
                                    onChange={e => setProfile({ ...profile, phone: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label>Blood Group</label>
                                <select
                                    className="form-input"
                                    value={profile.bloodGroup}
                                    onChange={e => setProfile({ ...profile, bloodGroup: e.target.value })}
                                >
                                    <option value="">Select</option>
                                    <option value="A+">A+</option>
                                    <option value="A-">A-</option>
                                    <option value="B+">B+</option>
                                    <option value="B-">B-</option>
                                    <option value="O+">O+</option>
                                    <option value="O-">O-</option>
                                    <option value="AB+">AB+</option>
                                    <option value="AB-">AB-</option>
                                </select>
                            </div>
                        </div>

                        <div className="form-actions">
                            <button type="submit" className="button accent" disabled={saving}>
                                {saving ? 'Saving...' : 'Save Profile'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* 2. Appointments Section */}
                <div className="appointments-card" style={{ position: 'relative', overflow: 'hidden' }}>
                    <img src={docMaleImg} alt="Decoration" style={{ position: 'absolute', right: '-20px', bottom: '-20px', height: '200px', opacity: 0.05, pointerEvents: 'none', mixBlendMode: 'multiply' }} />
                    <h3><Calendar size={28} color="var(--primary)" /> Your Appointments</h3>

                    {bookings.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>You have no appointments scheduled.</p>
                    ) : (
                        <div className="booking-list">
                            {bookings.map(booking => (
                                <div key={booking.id} className="booking-item">
                                    <div className="booking-info">
                                        <h4>Dr. {booking.doctorName}</h4>
                                        <div className="booking-meta">
                                            <span><Calendar size={16} /> {booking.date}</span>
                                            <span><Clock size={16} /> {booking.time}</span>
                                        </div>
                                    </div>

                                    <div className="booking-actions">
                                        <span className={`booking-status ${booking.status}`}>{booking.status}</span>
                                        <button
                                            className="receipt-btn"
                                            onClick={() => handleDownloadReceipt(booking)}
                                        >
                                            <Download size={18} /> Receipt
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
