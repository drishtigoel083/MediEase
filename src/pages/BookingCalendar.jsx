import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronDown, Printer } from 'lucide-react';
import { getAvailableSlots, bookAppointment, db } from '../firebase/services';
import { doc, getDoc } from 'firebase/firestore';
import './BookingCalendar.css';

export default function BookingCalendar() {
    const { doctorId } = useParams();
    const navigate = useNavigate();

    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [availableSlots, setAvailableSlots] = useState([]);

    const [doctorName, setDoctorName] = useState("Specialist");
    const [slip, setSlip] = useState(null);
    const [loading, setLoading] = useState(false);

    const getDaysArray = (year, month) => {
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        let days = [];
        // Pad start
        for (let i = 0; i < firstDay; i++) {
            days.push(null);
        }
        // Add real days
        for (let i = 1; i <= daysInMonth; i++) {
            days.push(new Date(year, month, i));
        }
        // Pad end to make full rows
        while (days.length % 7 !== 0) {
            days.push(null);
        }
        return days;
    };

    const calendarDays = getDaysArray(currentDate.getFullYear(), currentDate.getMonth());
    const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    useEffect(() => {
        const fetchDocData = async () => {
            const docRef = await getDoc(doc(db, 'doctors', doctorId));
            if (docRef.exists()) {
                setDoctorName(docRef.data().name);
            }
        };
        fetchDocData();
    }, [doctorId]);

    useEffect(() => {
        // Fetch slots dynamically when selectedDate changes for this doctor
        const fetchSlots = async () => {
            const formattedDate = selectedDate.toISOString().split('T')[0];
            // Different doctors could have different schedules in a real app, 
            // but here we just pass the doctorId into our firebase wrapper.
            const slots = await getAvailableSlots(doctorId, formattedDate, 10, 15); // 10 AM to 3PM
            setAvailableSlots(slots);
            setSelectedSlot(null);
        };
        fetchSlots();
    }, [selectedDate, doctorId]);

    const handlePrevMonth = () => {
        const minMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        if (newDate >= minMonth) {
            setCurrentDate(newDate);
        }
    };
    const handleNextMonth = () => {
        const maxMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 2, 1);
        const newDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
        if (newDate <= maxMonth) {
            setCurrentDate(newDate);
        }
    };

    const handleBookContinue = async () => {
        if (!selectedSlot) return alert("Please select a time slot!");
        setLoading(true);

        const formattedDate = selectedDate.toISOString().split('T')[0];
        const trackingId = "MED-" + Math.floor(Math.random() * 1000000);

        const res = await bookAppointment({
            doctorId: doctorId,
            doctorName: doctorName,
            date: formattedDate,
            time: selectedSlot,
            trackingId: trackingId,
            patientName: "Guest User"
        });

        setLoading(false);

        if (res.success) {
            setSlip({
                id: trackingId,
                docName: doctorName,
                date: formattedDate,
                time: selectedSlot
            });
        }
    };

    if (slip) {
        return (
            <div className="book-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ background: '#fff', color: '#000', padding: '40px', borderRadius: '16px', maxWidth: '400px', width: '100%', textAlign: 'center' }}>
                    <h2 style={{ color: '#0B3D2E', marginBottom: '8px' }}>Appointment Confirmed</h2>
                    <p style={{ color: '#6B7280', marginBottom: '24px' }}>Show this slip at the hospital reception.</p>

                    <div style={{ padding: '24px', border: '2px dashed #D1D5DB', borderRadius: '8px', marginBottom: '24px' }}>
                        <div style={{ fontSize: '0.9rem', color: '#6B7280', marginBottom: '4px' }}>Tracking ID</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1F2937', marginBottom: '16px', letterSpacing: '2px' }}>{slip.id}</div>

                        <div style={{ fontSize: '0.9rem', color: '#6B7280', marginBottom: '4px' }}>Doctor</div>
                        <div style={{ fontSize: '1.1rem', fontWeight: '600', color: '#1F2937', marginBottom: '16px' }}>{slip.docName}</div>

                        <div style={{ display: 'flex', justifyContent: 'center', gap: '24px' }}>
                            <div>
                                <div style={{ fontSize: '0.9rem', color: '#6B7280' }}>Date</div>
                                <div style={{ fontWeight: '600', color: '#1F2937' }}>{slip.date}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '0.9rem', color: '#6B7280' }}>Time</div>
                                <div style={{ fontWeight: '600', color: '#1F2937' }}>{slip.time}</div>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }} className="no-print">
                        <button
                            className="book-continue-btn"
                            onClick={() => window.print()}
                            style={{ width: '100%', backgroundColor: '#1F2937', color: 'white' }}
                        >
                            <Printer size={18} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }} />
                            Download Slip (PDF)
                        </button>

                        <button className="book-continue-btn secondary" onClick={() => navigate('/doctors')} style={{ width: '100%', backgroundColor: 'transparent', color: '#1F2937', border: '1px solid #D1D5DB' }}>
                            Back to Home
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="book-container">

            <h1 className="book-title">Select Date & Time</h1>

            {/* Legend */}
            <div className="book-legend">
                <span className="book-legend-item bg-available">Available</span>
                <span className="book-legend-item bg-full">All slots are full</span>
                <span className="book-legend-item bg-holiday">Holiday</span>
            </div>

            {/* Calendar Header */}
            <div className="book-month-header">
                <h2 className="book-month-title">{MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}</h2>
                <div className="book-controls">
                    <button className="book-ctrl-btn" onClick={() => setCurrentDate(new Date())}>Today</button>
                    <button className="book-ctrl-icon" onClick={handlePrevMonth}><ChevronLeft size={18} /></button>
                    <button className="book-ctrl-icon" onClick={handleNextMonth}><ChevronRight size={18} /></button>
                </div>
            </div>

            {/* Calendar Grid */}
            <div className="book-calendar">
                <div className="book-cal-grid">
                    {DAYS.map(day => (
                        <div key={day} className="book-cal-header-day">{day}</div>
                    ))}

                    {calendarDays.map((dateObj, idx) => {
                        if (!dateObj) return <div key={idx} className="book-cal-cell empty-cell"></div>;

                        const isPast = dateObj < new Date(new Date().setHours(0, 0, 0, 0));
                        const isSelected = selectedDate.toDateString() === dateObj.toDateString();

                        const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
                        const isFull = dateObj.getDay() === 2; // Mocking all Tuesdays as "Full" right now for demonstration

                        let statusClass = "available";
                        if (isPast) statusClass = "empty-cell";
                        else if (isWeekend) statusClass = "bg-holiday";
                        else if (isFull) statusClass = "bg-full";
                        else if (isSelected) statusClass = "available";

                        return (
                            <div
                                key={idx}
                                className={`book-cal-cell ${statusClass}`}
                                onClick={() => { if (!isPast && !isWeekend && !isFull) setSelectedDate(dateObj); }}
                                style={isSelected ? { outline: '3px solid #fff', zIndex: 1 } : {}}
                            >
                                <div className="book-date-status">
                                    {statusClass === 'available' ? 'A' : ''}
                                </div>
                                <div className="book-date-num">{dateObj.getDate()}</div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <h1 className="book-title">Select Time Slot</h1>

            <div className="book-slots-wrapper">
                <div className="book-time-header">
                    {DAYS[selectedDate.getDay()]}, {MONTHS[selectedDate.getMonth()]} {selectedDate.getDate()} <ChevronDown size={18} />
                </div>

                <div className="book-slots-grid">
                    {availableSlots.length > 0 ? (
                        availableSlots.map(t => (
                            <button
                                key={t}
                                className={`book-slot-btn ${selectedSlot === t ? 'active' : ''}`}
                                onClick={() => setSelectedSlot(t)}
                            >
                                {t}
                            </button>
                        ))
                    ) : (
                        <p style={{ color: '#bac3c0' }}>No slots available for this day.</p>
                    )}
                </div>

                <div className="book-continue-wrapper">
                    <button
                        className="book-continue-btn"
                        onClick={handleBookContinue}
                        disabled={loading}
                    >
                        {loading ? 'Booking...' : 'Continue'}
                    </button>
                </div>
            </div>

        </div>
    );
}
