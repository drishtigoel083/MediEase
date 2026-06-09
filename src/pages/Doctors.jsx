import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/services';
import { collection, onSnapshot } from 'firebase/firestore';
import { useLanguage } from '../context/LanguageContext';
import {
    Search, HeartPulse, Stethoscope, Baby, Eye, Star, MapPin,
    ChevronDown, LayoutDashboard, Clock, ChevronLeft, ChevronRight,
    User, CalendarCheck, MoreHorizontal, Activity
} from 'lucide-react';
import './Doctors.css';

import Navbar from '../components/Navbar';
import GoogleTranslateWidget from '../components/GoogleTranslateWidget';

const DEFAULT_CATEGORIES = [
    { id: 'All', label: 'All', icon: <User size={20} /> },
    { id: 'General Physicians', label: 'General Physicians', icon: <Activity size={20} /> },
    { id: 'Dentist', label: 'Dentists', icon: <Stethoscope size={20} /> },
    { id: 'Pediatrician', label: 'Pediatricians', icon: <Baby size={20} /> },
];

export default function Doctors() {
    const { t, language, toggleLanguage } = useLanguage();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState('All');
    const [doctors, setDoctors] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [dynamicCategories, setDynamicCategories] = useState(DEFAULT_CATEGORIES);

    useEffect(() => {
        const unsubscribe = onSnapshot(collection(db, 'doctors'), (snapshot) => {
            const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setDoctors(fetched);

            // Sync dynamic categories from actual specialties in DB
            const uniqueSpecs = [...new Set(fetched.map(d => d.specialization))];
            let newCats = [...DEFAULT_CATEGORIES];

            uniqueSpecs.forEach(spec => {
                const standardizedSpec = spec === 'General Physician' ? 'General Physicians' : spec;
                if (!newCats.find(c => c.id === standardizedSpec) && standardizedSpec) {
                    newCats.push({
                        id: standardizedSpec,
                        label: standardizedSpec,
                        icon: <Stethoscope size={20} />
                    });
                }
            });
            setDynamicCategories(newCats);
        });

        return () => unsubscribe();
    }, []);

    // Filter logic
    const filteredDoctors = doctors.filter(doc => {
        const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            doc.specialization.toLowerCase().includes(searchQuery.toLowerCase());

        if (activeTab === 'All') return matchesSearch;

        const standardizedSpec = doc.specialization === 'General Physician' ? 'General Physicians' : doc.specialization;
        return matchesSearch && standardizedSpec === activeTab;
    });

    // Grouping logic for rendering sections
    const groupedDoctors = filteredDoctors.reduce((acc, doc) => {
        const spec = doc.specialization === 'General Physician' ? 'General Physicians' : doc.specialization;
        if (!acc[spec]) acc[spec] = [];
        acc[spec].push(doc);
        return acc;
    }, {});

    const renderDoctorCard = (doc) => {
        const rating = (4.5 + (Math.random() * 0.5)).toFixed(1);
        const reviews = Math.floor(Math.random() * 200 + 50);
        const experience = doc.exp || Math.floor(Math.random() * 10 + 5);

        return (
            <div key={doc.id} className="doc-card-v2">
                <div className="doc-avatar-container">
                    <div className="doc-avatar-circle">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${doc.id}&clothes=blazerAndShirt&backgroundColor=e8f2ef`} alt={doc.name} />
                    </div>
                </div>

                <div className="doc-card-main-info">
                    <div className="doc-name-row">
                        <h3>{doc.name}</h3>
                        <div className="doc-rating-mini">
                            <Star size={16} fill="#F6AD55" color="#F6AD55" />
                            <Star size={16} fill="#F6AD55" color="#F6AD55" />
                            <Star size={16} fill="#F6AD55" color="#F6AD55" />
                            <Star size={16} fill="#F6AD55" color="#F6AD55" />
                            <Star size={16} fill="#E2E8F0" color="#E2E8F0" />
                            <span>{rating}</span>
                            <span className="review-count">({reviews} Reviews)</span>
                        </div>
                    </div>
                    <div className="doc-specialty-text">{doc.specialization}</div>
                    <div className="doc-clinic-row">
                        <MapPin size={14} /> {doc.location || "Central Hospital"}
                    </div>
                </div>

                <div className="doc-card-right-col">
                    <div className="doc-exp-info">
                        <Clock size={16} /> {experience} Y Experience
                    </div>
                    <button className="book-btn-v2" onClick={() => navigate(`/booking/${doc.id}`)}>
                        <LayoutDashboard size={18} /> Book Appointment
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="doc-app-container">
            <Navbar />
            <div className="doc-content-wrapper">
                {/* 1. Header is now Navbar */}

                {/* 1. Page Title & Subtitle */}
                <div style={{ textAlign: 'center', marginBottom: '40px', marginTop: '30px' }}>
                    <h1 className="doc-page-title" style={{ marginBottom: '12px' }}>Find The Right Doctor For You</h1>
                    <p style={{ color: '#4A5568', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
                        Search our directory of trusted professionals by name or specialization to book your next appointment seamlessly.
                    </p>
                </div>

                {/* 2. Focused Search Bar */}
                <div style={{ display: 'flex', justifyContent: 'center', padding: '0 20px', marginBottom: '40px' }}>
                    <div className="doc-main-search" style={{ width: '100%', maxWidth: '800px', margin: '0' }}>
                        <Search size={22} color="#A0AEC0" />
                        <input
                            type="text"
                            placeholder="Try searching for 'Dentist' or 'Dr. Smith'..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ background: 'transparent', width: '100%' }}
                        />
                        <div className="search-divider"></div>
                        <div className="specialty-select">
                            <span style={{ color: '#A0AEC0', fontWeight: '500' }}>Location:</span> 
                            <span style={{ color: 'var(--primary)' }}>Anywhere</span> 
                            <ChevronDown size={18} color="var(--primary)" />
                        </div>
                    </div>
                </div>

                {/* 4. Category Chips */}
                <div className="doc-chips-row">
                    {dynamicCategories.map(cat => (
                        <div
                            key={cat.id}
                            className={`doc-chip ${activeTab === cat.id ? 'active' : ''}`}
                            onClick={() => setActiveTab(cat.id)}
                        >
                            {cat.icon} {cat.label}
                        </div>
                    ))}
                </div>

                {/* 5. Doctor List Sections */}
                <div className="doc-sections-container">
                    {Object.keys(groupedDoctors).map(sectionTitle => (
                        <div key={sectionTitle} className="cat-group-section">
                            <div className="cat-section-header">
                                <div className="cat-info-left">
                                    <div className="cat-icon-square">
                                        <HeartPulse size={20} />
                                    </div>
                                    <h2>{sectionTitle}</h2>
                                </div>
                                <div className="cat-sort-right">
                                    All sorting | <span className="best-dropdown">Best <ChevronDown size={14} /></span>
                                </div>
                            </div>
                            <div className="doc-card-list">
                                {groupedDoctors[sectionTitle].map(doc => renderDoctorCard(doc))}
                            </div>
                        </div>
                    ))}

                    {filteredDoctors.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '60px', color: '#718096' }}>
                            <h2>No doctors found Matching your criteria.</h2>
                            <p>Try clearing your filters or search query.</p>
                        </div>
                    )}
                </div>

                {/* 6. Pagination Footer */}
                <div className="doc-pagination">
                    <div className="pag-btn"><ChevronLeft size={18} /></div>
                    <div className="pag-btn active">1</div>
                    <div className="pag-btn">2</div>
                    <div className="pag-btn">3</div>
                    <div className="pag-btn"><MoreHorizontal size={18} /></div>
                    <div className="pag-btn"><ChevronRight size={18} /></div>
                </div>
            </div>
        </div>
    );
}
