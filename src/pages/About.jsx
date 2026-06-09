import React, { useEffect } from 'react';
import Navbar from '../components/Navbar';
import './About.css';
import heroIllustration from '../assets/hero_illustration.png';

export default function About() {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <div className="about-page">
            <Navbar />
            
            <div className="about-hero">
                <div className="about-content">
                    <h1 className="typewriter">About DocEase</h1>
                    <p>
                        DocEase is built to simplify healthcare access for everyone. By combining an intuitive interface, modern AI assistance, and seamless multilingual support, we ensure that booking doctor appointments is completely stress-free. Whether you're tech-savvy or looking for a straightforward way to reach a professional, DocEase works for you.
                    </p>
                    <div className="stats-row">
                        <div className="stat-box"><h2>500+</h2><p>Doctors</p></div>
                        <div className="stat-box"><h2>10k+</h2><p>Happy Patients</p></div>
                        <div className="stat-box"><h2>24/7</h2><p>AI Support</p></div>
                    </div>
                </div>
                <div className="about-illustration">
                    <img src={heroIllustration} alt="About DocEase" />
                </div>
            </div>
            
            <div className="about-mission">
                <h2>Our Mission</h2>
                <p>We believe healthcare booking should be as simple as sending a text. No more long phone queues or complicated forms. With voice-guided AI, you just say what you need and consider it booked. We're bridging the gap between cutting-edge technology and human well-being.</p>
            </div>
        </div>
    );
}
