import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase/services';
import { registerUser, loginUser } from '../firebase/services';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Users, CalendarDays, CalendarCheck, LayoutDashboard, Plus, Trash2, X, Check } from 'lucide-react';
import './AdminDashboard.css';
import calImg from '../assets/step_calendar.png';

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('dashboard');

    const [doctors, setDoctors] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [schedules, setSchedules] = useState([]);

    // Admin Auth State
    const [adminAuthUser, setAdminAuthUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    // States for forms
    const [docName, setDocName] = useState('');
    const [docSpec, setDocSpec] = useState('');

    const [schedDoctorId, setSchedDoctorId] = useState('');
    const [schedDays, setSchedDays] = useState([]);
    const [schedStart, setSchedStart] = useState('09:00');
    const [schedEnd, setSchedEnd] = useState('17:00');
    const [schedDuration, setSchedDuration] = useState('15');

    useEffect(() => {
        // Basic auth check
        const unsubscribeAuth = auth.onAuthStateChanged(user => {
            if (user) {
                setAdminAuthUser(user);
                setAuthLoading(false);
            } else {
                setAdminAuthUser(null);
                setAuthLoading(false);
                navigate('/admin-login');
            }
        });

        // Listeners
        const unsubDocs = onSnapshot(collection(db, 'doctors'), (snapshot) => {
            setDoctors(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        const unsubBookings = onSnapshot(collection(db, 'bookings'), (snapshot) => {
            setBookings(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        const unsubScheds = onSnapshot(collection(db, 'schedules'), (snapshot) => {
            setSchedules(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        return () => {
            unsubscribeAuth();
            unsubDocs();
            unsubBookings();
            unsubScheds();
        };
    }, [navigate]);

    const handleAddDoctor = async (e) => {
        e.preventDefault();
        if (!docName || !docSpec) return;
        await addDoc(collection(db, 'doctors'), { name: docName, specialization: docSpec });
        setDocName('');
        setDocSpec('');
    };

    const handleDeleteDoctor = async (id) => {
        if (window.confirm("Delete this doctor?")) {
            await deleteDoc(doc(db, 'doctors', id));
        }
    };

    const toggleDay = (day) => {
        if (schedDays.includes(day)) setSchedDays(schedDays.filter(d => d !== day));
        else setSchedDays([...schedDays, day]);
    };

    const handleSaveSchedule = async (e) => {
        e.preventDefault();
        if (!schedDoctorId || schedDays.length === 0) return alert("Select doctor and working days");
        await addDoc(collection(db, 'schedules'), {
            doctorId: schedDoctorId,
            days: schedDays,
            startTime: schedStart,
            endTime: schedEnd,
            duration: schedDuration
        });
        setSchedDoctorId('');
        setSchedDays([]);
    };

    const handleDeleteSchedule = async (id) => {
        if (window.confirm("Delete this schedule?")) {
            await deleteDoc(doc(db, 'schedules', id));
        }
    };

    const handleCancelBooking = async (id) => {
        if (window.confirm("Cancel this booking?")) {
            await updateDoc(doc(db, 'bookings', id), { status: 'cancelled' });
        }
    };

    const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    if (authLoading) {
        return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontSize: '1.2rem', color: 'var(--primary)' }}>Loading Dashboard...</div>;
    }

    if (!adminAuthUser) {
        return null; // Will redirect automatically by the effect
    }

    return (
        <div className="admin-container">
            {/* Sidebar */}
            <aside className="admin-sidebar">
                <div className="admin-logo">
                    <h2>DocEase Admin</h2>
                </div>
                <nav className="admin-nav">
                    <button className={`admin-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
                        <LayoutDashboard size={20} /> Overview
                    </button>
                    <button className={`admin-nav-item ${activeTab === 'doctors' ? 'active' : ''}`} onClick={() => setActiveTab('doctors')}>
                        <Users size={20} /> Doctors
                    </button>
                    <button className={`admin-nav-item ${activeTab === 'schedules' ? 'active' : ''}`} onClick={() => setActiveTab('schedules')}>
                        <CalendarDays size={20} /> Schedules
                    </button>
                    <button className={`admin-nav-item ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>
                        <CalendarCheck size={20} /> Bookings
                    </button>
                </nav>
                <button className="admin-logout" onClick={() => auth.signOut()}>Logout</button>
            </aside>

            {/* Main Content */}
            <main className="admin-main">
                {/* DASHBOARD TAB */}
                {activeTab === 'dashboard' && (
                    <div className="admin-fade" style={{ position: 'relative' }}>
                        <img src={calImg} alt="Bg" style={{ position: 'absolute', right: '5%', top: '0', height: '250px', opacity: 0.05, pointerEvents: 'none', mixBlendMode: 'multiply' }} />
                        <h1 className="admin-page-title">System Overview</h1>
                        <div className="admin-grid-stats">
                            <div className="admin-stat-card">
                                <h3>Total Doctors</h3>
                                <p className="admin-stat-num">{doctors.length}</p>
                            </div>
                            <div className="admin-stat-card">
                                <h3>Total Appointments</h3>
                                <p className="admin-stat-num">{bookings.length}</p>
                            </div>
                            <div className="admin-stat-card">
                                <h3>Active Schedules</h3>
                                <p className="admin-stat-num">{schedules.length}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* DOCTORS TAB */}
                {activeTab === 'doctors' && (
                    <div className="admin-fade">
                        <h1 className="admin-page-title">Manage Doctors</h1>

                        <div className="admin-card">
                            <h2 className="admin-card-title">Add New Doctor</h2>
                            <form onSubmit={handleAddDoctor} className="admin-form-row">
                                <input type="text" placeholder="Doctor Name" value={docName} onChange={e => setDocName(e.target.value)} required />
                                <select value={docSpec} onChange={e => setDocSpec(e.target.value)} required style={{ padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', flex: '1', fontFamily: 'inherit', fontSize: '0.95rem' }}>
                                    <option value="">-- Select Specialization --</option>
                                    <option value="General Physicians">General Physicians</option>
                                    <option value="Dentist">Dentist</option>
                                    <option value="Pediatrician">Pediatrician</option>
                                    <option value="Cardiologist">Cardiologist</option>
                                    <option value="Dermatologist">Dermatologist</option>
                                    <option value="Orthopedic">Orthopedic</option>
                                    <option value="Neurologist">Neurologist</option>
                                    <option value="Psychiatrist">Psychiatrist</option>
                                </select>
                                <button type="submit" className="admin-btn active"><Plus size={18} /> Add Doctor</button>
                            </form>
                        </div>

                        <div className="admin-card mt-24">
                            <h2 className="admin-card-title">Doctor List</h2>
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Specialization</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {doctors.map(doc => (
                                        <tr key={doc.id}>
                                            <td>{doc.name}</td>
                                            <td>{doc.specialization}</td>
                                            <td>
                                                <button className="admin-btn-icon danger" onClick={() => handleDeleteDoctor(doc.id)}><Trash2 size={16} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                    {doctors.length === 0 && <tr><td colSpan="3" style={{ textAlign: 'center', color: '#6B7280' }}>No doctors found.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* SCHEDULES TAB */}
                {activeTab === 'schedules' && (
                    <div className="admin-fade">
                        <h1 className="admin-page-title">Manage Schedules</h1>

                        <div className="admin-card">
                            <h2 className="admin-card-title">Create Schedule Template</h2>
                            <form onSubmit={handleSaveSchedule} className="admin-form-col">
                                <div className="admin-form-group">
                                    <label>Select Doctor</label>
                                    <select value={schedDoctorId} onChange={e => setSchedDoctorId(e.target.value)} required>
                                        <option value="">-- Choose Doctor --</option>
                                        {doctors.map(d => <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>)}
                                    </select>
                                </div>

                                <div className="admin-form-group">
                                    <label>Working Days</label>
                                    <div className="admin-day-selector">
                                        {WEEKDAYS.map(day => (
                                            <div
                                                key={day}
                                                className={`admin-day-pill ${schedDays.includes(day) ? 'selected' : ''}`}
                                                onClick={() => toggleDay(day)}
                                            >
                                                {day}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="admin-form-row">
                                    <div className="admin-form-group">
                                        <label>Start Time</label>
                                        <input type="time" value={schedStart} onChange={e => setSchedStart(e.target.value)} required />
                                    </div>
                                    <div className="admin-form-group">
                                        <label>End Time</label>
                                        <input type="time" value={schedEnd} onChange={e => setSchedEnd(e.target.value)} required />
                                    </div>
                                    <div className="admin-form-group">
                                        <label>Slot Duration (mins)</label>
                                        <select value={schedDuration} onChange={e => setSchedDuration(e.target.value)}>
                                            <option value="15">15 mins</option>
                                            <option value="30">30 mins</option>
                                            <option value="45">45 mins</option>
                                            <option value="60">60 mins</option>
                                        </select>
                                    </div>
                                </div>
                                <button type="submit" className="admin-btn active" style={{ maxWidth: '200px' }}>Save Schedule</button>
                            </form>
                        </div>

                        <div className="admin-card mt-24">
                            <h2 className="admin-card-title">Active Schedules</h2>
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Doctor ID</th>
                                        <th>Days</th>
                                        <th>Time Range</th>
                                        <th>Duration</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {schedules.map(sch => (
                                        <tr key={sch.id}>
                                            <td>{sch.doctorId}</td>
                                            <td>{sch.days.join(', ')}</td>
                                            <td>{sch.startTime} - {sch.endTime}</td>
                                            <td>{sch.duration}m</td>
                                            <td>
                                                <button className="admin-btn-icon danger" onClick={() => handleDeleteSchedule(sch.id)}><Trash2 size={16} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                    {schedules.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', color: '#6B7280' }}>No schedules set.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* BOOKINGS TAB */}
                {activeTab === 'bookings' && (
                    <div className="admin-fade">
                        <h1 className="admin-page-title">Booking Overview</h1>
                        <div className="admin-card">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>Tracking ID</th>
                                        <th>Patient Name</th>
                                        <th>Doctor Name</th>
                                        <th>Date & Time</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bookings.map(b => (
                                        <tr key={b.id}>
                                            <td style={{ fontWeight: '600' }}>{b.trackingId || 'N/A'}</td>
                                            <td>{b.patientName || 'Guest'}</td>
                                            <td>{b.doctorName || b.doctorId}</td>
                                            <td>{b.date} at {b.time}</td>
                                            <td>
                                                <span className={`admin-status-badge ${b.status === 'cancelled' ? 'cancelled' : 'confirmed'}`}>
                                                    {b.status}
                                                </span>
                                            </td>
                                            <td>
                                                {b.status !== 'cancelled' && (
                                                    <button className="admin-btn-icon danger" onClick={() => handleCancelBooking(b.id)} title="Cancel Booking">
                                                        <X size={18} />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {bookings.length === 0 && <tr><td colSpan="6" style={{ textAlign: 'center', color: '#6B7280' }}>No bookings found.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}
