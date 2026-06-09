import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import heroIllustration from '../assets/hero_illustration.png';
import stepCalendar from '../assets/step_calendar.png';

const cleanDocMale = "https://api.dicebear.com/7.x/avataaars/svg?seed=DocM&top=shortHairShortFlat&clothes=blazerAndShirt&backgroundColor=e8f2ef&accessories=prescription02";
const cleanDocFemale = "https://api.dicebear.com/7.x/avataaars/svg?seed=DocF&top=longHairStraight&clothes=blazerAndShirt&backgroundColor=e8f2ef";
import {
    Zap, Globe2, Mic, Clock,
    ChevronRight, CheckCircle, Calendar as CalendarIcon, User,
    MessageSquare, CheckSquare
} from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './Landing.css';

gsap.registerPlugin(ScrollTrigger);

const TypewriterHeading = ({ text }) => {
    const [displayedText, setDisplayedText] = useState("");

    useEffect(() => {
        let i = 0;
        setDisplayedText("");
        const interval = setInterval(() => {
            setDisplayedText((prev) => prev + text.charAt(i));
            i++;
            if (i >= text.length) clearInterval(interval);
        }, 50);
        return () => clearInterval(interval);
    }, [text]);

    return (
        <h1>
            {displayedText}
            <span style={{ color: 'var(--accent)', animation: 'blink-caret 0.75s step-end infinite' }}>|</span>
        </h1>
    );
};

export default function Landing() {
    const navigate = useNavigate();
    const pageRef = useRef(null);

    useEffect(() => {
        // Handle hash scrolling
        if (window.location.hash) {
            const id = window.location.hash.substring(1);
            const el = document.getElementById(id);
            if (el) {
                setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 100);
            }
        }

        let ctx = gsap.context(() => {
            gsap.fromTo(".hero-illustration img",
                { opacity: 0, scale: 0.95, y: 20 },
                { opacity: 1, scale: 1, y: 0, duration: 1, delay: 0.2, ease: "power3.out" }
            );

            const popUpElements = gsap.utils.toArray(".pop-card");
            popUpElements.forEach((el) => {
                gsap.fromTo(el,
                    { opacity: 0, y: 60, scale: 0.85 },
                    {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        duration: 0.8,
                        ease: "back.out(1.7)",
                        scrollTrigger: {
                            trigger: el,
                            start: "top 85%",
                        }
                    }
                );
            });
        }, pageRef);

        return () => ctx.revert();
    }, [window.location.hash]);



    return (
        <div className="landing-page" ref={pageRef}>
            <Navbar />

            {/* 1. HERO SECTION */}
            <header className="hero-section">
                <div className="header-gradient-blob"></div>
                <div className="header-gradient-blob-two"></div>

                <div className="hero-wrapper">
                    <div className="hero-content">
                        <TypewriterHeading text="Skip the waiting room, not the doctor" />
                        <p className="hero-subtitle">Now available in English & हिन्दी</p>
                        <p className="hero-desc">Experience seamless and guided healthcare access.</p>

                        <div className="hero-taglines">
                            <ul>
                                <li><CheckCircle size={20} color="var(--accent)" /> AI-Powered Voice Booking</li>
                                <li><CheckCircle size={20} color="var(--accent)" /> Real-Time Availability</li>
                                <li><CheckCircle size={20} color="var(--accent)" /> No Referrals Needed</li>
                            </ul>
                        </div>

                        <div className="hero-actions">
                            <button className="button accent" onClick={() => navigate('/doctors')}>
                                Book Appointment
                            </button>
                            <button className="button primary-dark" onClick={() => navigate('/ask-ai')}>
                                Ask AI for Help
                            </button>
                        </div>
                    </div>

                    <div className="hero-illustration">
                        <img src={heroIllustration} alt="Booking Mockup" />
                    </div>
                </div>
            </header>

            {/* NEW ABOUT SECTION */}
            <section id="about" className="about-section">
                <div className="bg-shape shape-1"></div>
                <div className="bg-shape shape-2"></div>
                <div className="about-container pop-card">
                    <h2 className="section-title">About DocEase</h2>
                    <p className="about-desc">
                        DocEase is built to simplify healthcare access for everyone. By combining an intuitive interface, modern AI assistance, and seamless multilingual support, we ensure that booking doctor appointments is completely stress-free. Whether you're tech-savvy or looking for a straightforward way to reach a professional, DocEase works for you.
                    </p>
                </div>
            </section>

            {/* 2. WHY CHOOSE DOCEASE? */}
            <section className="why-section">
                <h2 className="section-title">Why Choose DocEase?</h2>
                <div className="feature-cards">
                    <div className="f-card pop-card">
                        <div className="f-card-header"><Zap /> Instant Booking</div>
                        <hr />
                        <p>No approval needed.</p>
                    </div>
                    <div className="f-card pop-card">
                        <div className="f-card-header"><Globe2 /> Multilingual Support</div>
                        <hr />
                        <p>English & Hindi.</p>
                    </div>
                    <div className="f-card pop-card">
                        <div className="f-card-header"><Mic /> AI Assistant</div>
                        <hr />
                        <p>Voice-guided Help.</p>
                    </div>
                    <div className="f-card pop-card">
                        <div className="f-card-header"><Clock /> Real-Time Slots</div>
                        <hr />
                        <p>Up-to-date Availability.</p>
                    </div>
                </div>
            </section>

            {/* 3. HOW IT WORKS */}
            <section className="how-section">
                <h2 className="section-title">How It Works</h2>
                <div className="steps-row">
                    <div className="h-step pop-card">
                        <div className="h-img-bg"><img src={cleanDocMale} alt="Choose Doctor" className="step-img" /></div>
                        <div className="h-label"><div className="h-num">1</div> Choose Your Doctor</div>
                    </div>
                    <ChevronRight size={40} className="h-arrow" />
                    <div className="h-step pop-card">
                        <div className="h-img-bg"><img src={stepCalendar} alt="Select Date" className="step-img" /></div>
                        <div className="h-label"><div className="h-num">2</div> Select Date & Time</div>
                    </div>
                    <ChevronRight size={40} className="h-arrow" />
                    <div className="h-step pop-card">
                        <div className="h-img-bg"><img src={cleanDocFemale} alt="Confirm Appointment" className="step-img" /></div>
                        <div className="h-label"><div className="h-num">3</div> Confirm Appointment</div>
                    </div>
                </div>
            </section>

            {/* 4. LET AI ASSIST YOU */}
            <section id="ai-help" className="ai-preview-section">
                <div className="ai-chat-box">
                    <div className="ai-cb-header">
                        <Mic size={20} /> Let AI Assist You <span style={{ marginLeft: 'auto' }}>...</span>
                    </div>
                    <div className="ai-cb-body">
                        <div className="chat-bubble">Hello! Which doctor would you like to book?</div>
                        <div className="chat-options">
                            <span className="c-opt"><CheckCircle size={16} color="#48BB78" /> General Physician</span>
                            <span className="c-opt"><CheckCircle size={16} color="#48BB78" /> Dentist</span>
                        </div>
                        <div style={{ fontWeight: 600, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Zap size={16} /> Let AI Guide Your Booking
                        </div>
                    </div>
                    <div className="mic-float"><Mic size={36} /></div>
                </div>

                <div className="cal-box">
                    <div className="cal-days">
                        <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span>
                    </div>
                    <div className="cal-dots">
                        <div className="cal-dot-col">
                            <div className="c-dot g"></div>
                            <div className="c-dot o"></div>
                        </div>
                        <div className="cal-dot-col">
                            <div className="c-dot o"></div>
                            <div className="c-dot g"></div>
                        </div>
                        <div className="cal-dot-col">
                            <div className="c-dot g"></div>
                            <div className="c-dot o"></div>
                        </div>
                        <div className="cal-dot-col">
                            <div className="c-dot g"></div>
                            <div className="c-dot g"></div>
                        </div>
                        <div className="cal-dot-col">
                            <div className="c-dot g"></div>
                            <div className="c-dot o"></div>
                        </div>
                        <div className="cal-dot-col">
                            <div className="c-dot o"></div>
                            <div className="c-dot gr"></div>
                        </div>
                    </div>
                    <div className="cal-times">
                        <div className="c-time">10:00 AM</div>
                        <div className="c-time">10:15 AM</div>
                        <div className="c-time">10:30 AM</div>
                    </div>
                </div>
            </section>

            {/* 5. WHAT OUR USERS SAY (MOVING CARDS) */}
            <section className="reviews-section">
                <div className="bg-shape shape-3"></div>
                <h2 className="section-title" style={{ marginBottom: '60px' }}>What Our Users Say</h2>
                <div className="r-marquee-wrapper">
                    <div className="r-marquee">
                        <div className="r-card">
                            <img src="https://i.pravatar.cc/150?u=anita" alt="Anita" className="r-img" />
                            <div className="r-content">
                                <p>"Booking an appointment was so easy!"</p>
                                <div className="r-name">Anita S.</div>
                            </div>
                            <span className="r-quote-icon">"</span>
                        </div>
                        <div className="r-card">
                            <img src="https://i.pravatar.cc/150?u=rajesh" alt="Rajesh" className="r-img" />
                            <div className="r-content">
                                <p>"The AI assistant is very helpful for my parents."</p>
                                <div className="r-name">Rajesh K.</div>
                            </div>
                            <span className="r-quote-icon">"</span>
                        </div>
                        <div className="r-card">
                            <img src="https://i.pravatar.cc/150?u=meera" alt="Meera" className="r-img" />
                            <div className="r-content">
                                <p>"Love the Hindi language option!"</p>
                                <div className="r-name">Meera P.</div>
                            </div>
                            <span className="r-quote-icon">"</span>
                        </div>
                        {/* DUPLICATE FOR SEAMLESS MARQUEE */}
                        <div className="r-card">
                            <img src="https://i.pravatar.cc/150?u=anita" alt="Anita" className="r-img" />
                            <div className="r-content">
                                <p>"Booking an appointment was so easy!"</p>
                                <div className="r-name">Anita S.</div>
                            </div>
                            <span className="r-quote-icon">"</span>
                        </div>
                        <div className="r-card">
                            <img src="https://i.pravatar.cc/150?u=rajesh" alt="Rajesh" className="r-img" />
                            <div className="r-content">
                                <p>"The AI assistant is very helpful for my parents."</p>
                                <div className="r-name">Rajesh K.</div>
                            </div>
                            <span className="r-quote-icon">"</span>
                        </div>
                        <div className="r-card">
                            <img src="https://i.pravatar.cc/150?u=meera" alt="Meera" className="r-img" />
                            <div className="r-content">
                                <p>"Love the Hindi language option!"</p>
                                <div className="r-name">Meera P.</div>
                            </div>
                            <span className="r-quote-icon">"</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6+7. CTA & FOOTER MEGA WRAPPER */}
            <div className="mega-footer-wrapper">


                <section className="cta-content">
                    <h2>Ready to Get Started?</h2>
                    <p>Start Booking Your Appointments Today!</p>
                    <button className="button accent" onClick={() => navigate('/signup')}>
                        Get Started
                    </button>
                </section>

                <footer className="footer-row">
                    <div className="f-links">
                        <a href="#about">About</a>
                        <a href="#">Contact</a>
                        <a href="#">Privacy Policy</a>
                    </div>
                    <div className="f-lang">
                        <strong>English</strong> <span style={{ opacity: 0.5 }}>|</span> <span style={{ opacity: 0.7 }}>हिंदी</span>
                    </div>
                    <div className="f-copy">&copy; 2024 DocEase. All rights reserved.</div>
                </footer>
            </div>

        </div>
    );
}
