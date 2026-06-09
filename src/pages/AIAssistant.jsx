import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, X, Volume2, VolumeX, CheckCircle, Clock, Calendar, User, Bot } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { db, getAvailableSlots, bookAppointment, auth } from '../firebase/services';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { matchIntentWithGemini } from '../services/aiService';
import './AIAssistant.css';

const TypewriterText = ({ text }) => {
    const [displayedText, setDisplayedText] = useState("");

    useEffect(() => {
        let i = 0;
        setDisplayedText("");
        const interval = setInterval(() => {
            setDisplayedText((prev) => prev + text.charAt(i));
            i++;
            if (i >= text.length) clearInterval(interval);
        }, 30);
        return () => clearInterval(interval);
    }, [text]);

    return <span>{displayedText}</span>;
};

export default function AIAssistant() {
    const { t, language, toggleLanguage } = useLanguage();
    const navigate = useNavigate();

    // Conversation State
    const [step, setStep] = useState(0);
    const [chat, setChat] = useState([]);
    const [bookingData, setBookingData] = useState({
        specialization: '',
        date: '',
        timeOfDay: '',
        slot: '',
        doctorId: '',
        doctorName: ''
    });

    // Voice State
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voiceEnabled, setVoiceEnabled] = useState(true);

    const chatEndRef = useRef(null);
    let recognition = null;

    // Detect Speech Recognition Support
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = language === 'hi' ? 'hi-IN' : 'en-US';
    }

    // Auto-scroll chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chat]);

    useEffect(() => {
        // Pre-warm the speech engine and force voice load
        if ('speechSynthesis' in window) {
            window.speechSynthesis.getVoices();
            window.speechSynthesis.onvoiceschanged = () => {
                window.speechSynthesis.getVoices();
            };
        }
    }, []);

    // Text to Speech Helper
    const speak = useCallback((text) => {
        if (!voiceEnabled || !('speechSynthesis' in window)) return;

        // Clear queue if speaking - THIS creates a race condition in Chrome Windows COM TTS engine causing synthesis-failed
        let needsDelay = false;
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
            window.speechSynthesis.cancel();
            needsDelay = true;
        }

        let utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        
        window._currentUtterance = utterance; // Prevent Chrome GC bug

        // Assign exact voice mapping natively
        let assignedVoice = null;
        const voices = window.speechSynthesis.getVoices();
        
        if (voices.length > 0) {
            if (language === 'hi') {
                const hindiVoices = voices.filter(v => v.lang.includes('hi') || v.lang.includes('hi-IN') || v.name.includes('Google हिन्दी') || v.name.toLowerCase().includes('hindi'));
                if (hindiVoices.length > 0) {
                    const googleV = hindiVoices.find(v => v.name.includes('Google'));
                    assignedVoice = googleV || hindiVoices[0];
                }
            } else {
                const enVoices = voices.filter(v => v.lang.includes('en'));
                if (enVoices.length > 0) {
                    assignedVoice = enVoices.find(v => v.name.includes('Google') || v.name.includes('Natural')) || enVoices[0];
                }
            }
        }

        // Extremely strictly map voice & language to prevent internal mismatch synthesis failures
        if (assignedVoice) {
            utterance.voice = assignedVoice;
            utterance.lang = assignedVoice.lang;
        } else {
            utterance.lang = language === 'hi' ? 'hi-IN' : 'en-US';
        }

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = (e) => {
            console.warn('Speech TTS Error:', e.error || e);
            setIsSpeaking(false);
        };

        // If we cancelled a previous track, Chrome strictly physically requires 100ms+ for its C++ backend 
        // to gracefully dump the old utterance context from memory, otherwise it immediately blows up with 'synthesis-failed' on the new utterance.
        if (needsDelay) {
            setTimeout(() => {
                window.speechSynthesis.speak(utterance);
            }, 100);
        } else {
            window.speechSynthesis.speak(utterance);
        }

    }, [voiceEnabled, language]);

    // Add message and optionally speak it
    const addBotMessage = useCallback((text, options = []) => {
        setChat(prev => [...prev, { sender: 'ai', text, options }]);
        speak(text);
    }, [speak]);

    const addUserMessage = (text) => {
        setChat(prev => [...prev, { sender: 'user', text }]);
    };

    // Wait for User Gesture to start TTS (Browser Policy)
    const startConversation = () => {
        const greeting = language === 'hi'
            ? "नमस्ते! मैं आपका डिजिटल सहायक हूँ। आप किस विशेषज्ञ से मिलना चाहते हैं?"
            : "Hello! I am your digital assistant. Which specialist are you looking for?";

        const options = language === 'hi'
            ? ["जनरल फिजिशियन", "डेंटिस्ट", "बाल रोग विशेषज्ञ"]
            : ["General Physicians", "Dentist", "Pediatrician"];

        addBotMessage(greeting, options);
    };

    const handleOptionSelect = async (option, skipUserMessage = false) => {
        // Stop any active speech
        window.speechSynthesis.cancel();
        if (!skipUserMessage) addUserMessage(option);

        // Normalize selections (rough translations for logic mapping)
        const normalize = (val) => val.toLowerCase().replace(/जनरल फिजिशियन|general physician.*/g, 'General Physicians');
        const normalizedInput = normalize(option);

        if (step === 0) {
            // Pick Specialization -> Ask Date
            setBookingData(prev => ({ ...prev, specialization: option }));
            setStep(1);

            const msg = language === 'hi' ? "बहुत बढ़िया। आप किस दिन अपॉइंटमेंट चाहते हैं?" : "Great! When would you like the appointment?";
            const opts = language === 'hi' ? ["आज", "कल"] : ["Today", "Tomorrow"];

            setTimeout(() => addBotMessage(msg, opts), 500);
        }
        else if (step === 1) {
            // Pick Date -> Ask Time
            let targetDate = new Date();
            if (option.toLowerCase() === 'tomorrow' || option === 'कल') {
                targetDate.setDate(targetDate.getDate() + 1);
            }
            const dateStr = targetDate.toISOString().split('T')[0];

            setBookingData(prev => ({ ...prev, date: dateStr }));
            setStep(2);

            const msg = language === 'hi' ? "आप सुबह का समय चाहते हैं या शाम का?" : "Would you prefer morning or evening?";
            const opts = language === 'hi' ? ["सुबह", "शाम"] : ["Morning", "Evening"];

            setTimeout(() => addBotMessage(msg, opts), 500);
        }
        else if (step === 2) {
            // Pick Time -> Fetch Slots
            setBookingData(prev => ({ ...prev, timeOfDay: option }));
            setStep(3);

            const msg = language === 'hi' ? "कृपया प्रतीक्षा करें, मैं उपलब्ध डॉक्टर और समय ढूंढ रहा हूँ..." : "Please wait while I fetch available doctors and slots...";
            setTimeout(() => addBotMessage(msg), 500);

            // Mock fetch logic (Finding doctor and slots)
            try {
                const spec = bookingData.specialization === 'जनरल फिजिशियन' ? 'General Physicians' : bookingData.specialization;
                const dQuery = query(collection(db, 'doctors'), where('specialization', '==', spec), limit(1));
                const dSnapshot = await getDocs(dQuery);

                if (dSnapshot.empty) {
                    const noDoc = language === 'hi' ? "क्षमा करें, इस विशेषज्ञ के लिए अभी कोई डॉक्टर उपलब्ध नहीं है।" : "Sorry, no doctors match that specialty right now.";
                    addBotMessage(noDoc, ["Start Over"]);
                    setStep(-1);
                    return;
                }

                const docData = dSnapshot.docs[0].data();
                const docId = dSnapshot.docs[0].id;

                setBookingData(prev => ({ ...prev, doctorId: docId, doctorName: docData.name }));

                let start = (option === "Morning" || option === "सुबह") ? 9 : 16;
                let end = start + 3;
                const slots = await getAvailableSlots(docId, bookingData.date, start, end);

                if (slots.length > 0) {
                    const slotMsg = language === 'hi' ? `डॉ ${docData.name} उपलब्ध हैं। कृपया समय चुनें:` : `Dr. ${docData.name} is available. Please select a time:`;
                    addBotMessage(slotMsg, slots.slice(0, 4)); // Show mostly 4 slots
                } else {
                    const noSlotMsg = language === 'hi' ? "इस समय कोई स्लॉट उपलब्ध नहीं है।" : "No slots available at this time.";
                    addBotMessage(noSlotMsg, ["Start Over"]);
                }
            } catch (err) {
                addBotMessage("Error fetching slots.", ["Start Over"]);
            }
        }
        else if (step === 3) {
            // Picked Slot -> Confirm
            setBookingData(prev => ({ ...prev, slot: option }));
            setStep(4);

            const msg = language === 'hi'
                ? `क्या मैं ${bookingData.date} को ${option} बजे डॉ ${bookingData.doctorName} के साथ बुकिंग कन्फर्म करूँ?`
                : `Shall I confirm your booking with Dr. ${bookingData.doctorName} on ${bookingData.date} at ${option}?`;
            const opts = language === 'hi' ? ["कन्फर्म", "रद्द करें"] : ["Confirm", "Cancel"];

            setTimeout(() => addBotMessage(msg, opts), 500);
        }
        else if (step === 4) {
            if (option === "Confirm" || option === "कन्फर्म") {
                addBotMessage(language === 'hi' ? "बुकिंग हो रही है..." : "Booking...");
                const res = await bookAppointment({
                    patientId: auth.currentUser?.uid || "guest",
                    patientName: auth.currentUser?.displayName || "Guest Patient",
                    doctorId: bookingData.doctorId,
                    doctorName: bookingData.doctorName,
                    date: bookingData.date,
                    time: bookingData.slot
                });

                if (res.success) {
                    setStep(5);
                    const msg = language === 'hi' ? "आपकी अपॉइंटमेंट सफलतापूर्वक बुक हो गई है!" : "Your appointment is successfully booked!";
                    addBotMessage(msg, ["Home", "View Dashboard"]);
                } else {
                    addBotMessage("Failed to book.", ["Start Over"]);
                }
            } else {
                addBotMessage("Booking cancelled.", ["Start Over"]);
            }
        }
        else if (option === "Start Over") {
            setStep(0);
            setChat([]);
        }
        else if (option === "Home" || option === "View Dashboard") {
            navigate(option === "Home" ? '/' : '/dashboard');
        }
    };

    // Voice Input Handler
    const handleVoiceClick = () => {
        if (!recognition) {
            alert("Your browser doesn't support speech recognition.");
            return;
        }

        if (isListening) {
            recognition.stop();
            setIsListening(false);
        } else {
            // Stop TTS if speaking
            window.speechSynthesis.cancel();

            try {
                recognition.start();
                setIsListening(true);
            } catch (e) {
                console.error(e);
            }

            recognition.onresult = async (event) => {
                const transcript = event.results[0][0].transcript;
                setIsListening(false);

                // Show what the user actually said directly in the UI
                addUserMessage(transcript);

                const lastIdxStr = chat.length - 1;

                // If the AI previously provided options, use Gemini to pick the best one based on the voice transcript
                if (lastIdxStr >= 0 && chat[lastIdxStr].options) {
                    const opts = chat[lastIdxStr].options;

                    // Show a tiny 'thinking' wait message natively? We can skip for speed or just await
                    const geminiMatch = await matchIntentWithGemini(transcript, opts);

                    if (geminiMatch && geminiMatch !== "UNMATCHED") {
                        handleOptionSelect(geminiMatch, true); // true = skip duplicate user message
                    } else {
                        // Gemini couldn't confidently map the messy voice transcript to an option
                        const errorMsg = language === 'hi'
                            ? "माफ़ करें, मैं ठीक से समझ नहीं पाया। कृपया नीचे दिए गए विकल्पों में से किसी एक को चुनें या दोबारा बोलें।"
                            : "Sorry, I couldn't quite map that. Please choose one of the options below or try speaking again.";
                        addBotMessage(errorMsg, opts);
                    }
                } else {
                    // Not currently expecting options, but push string forward
                    handleOptionSelect(transcript, true);
                }
            };

            recognition.onerror = () => {
                setIsListening(false);
            };

            recognition.onend = () => {
                setIsListening(false);
            };
        }
    };

    return (
        <div className="ai-page-container">
            <div className="ai-header">
                <div className="ai-header-left">
                    <button className="ai-header-btn" onClick={() => navigate(-1)}>
                        <X size={24} />
                    </button>
                    <span className="ai-title">{t('ai_section_title') || "AI Booking Assistant"}</span>
                </div>
                <div className="ai-controls">
                    <button className="ai-header-btn" onClick={toggleLanguage} style={{ fontSize: '1rem', fontWeight: 'bold', width: 'auto', padding: '0 12px', borderRadius: '20px' }}>
                        {language === 'en' ? 'हिंदी' : 'EN'}
                    </button>
                    <button className="ai-header-btn" onClick={() => setVoiceEnabled(!voiceEnabled)}>
                        {voiceEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
                    </button>
                </div>
            </div>

            <div className="ai-content">
                <div className="ai-chat-area">
                    {chat.length === 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '25px' }}>
                            <div className="bot-avatar-large">
                                <Bot size={64} color="var(--primary)" />
                            </div>
                            <h2 style={{ color: 'var(--text-main)', fontWeight: 800, textAlign: 'center' }}>
                                {language === 'hi' ? "शुरू करने के लिए टैप करें" : "Welcome to DocEase AI"}
                            </h2>
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center', maxWidth: '400px', fontSize: '1.1rem', lineHeight: '1.6' }}>
                                {language === 'hi' 
                                  ? "वॉयस-गाइडेड अपॉइंटमेंट शुरू करने के लिए नीचे दिए गए बटन पर टैप करें।"
                                  : "Tap the button below to start a voice-guided appointment booking. I can help you find specialists, dates, and slots hands-free."}
                            </p>
                            <button className="button accent" style={{ padding: '16px 40px', fontSize: '1.2rem', borderRadius: '50px', display: 'flex', alignItems: 'center', gap: '12px', marginTop: '20px' }} onClick={startConversation}>
                                <Mic size={24} />
                                {language === 'hi' ? "शुरू करें" : "Start Booking"}
                            </button>
                        </div>
                    ) : (
                        chat.map((msg, i) => (
                            <div key={i} className={`chat-message-row ${msg.sender}`}>
                                {msg.sender === 'ai' && (
                                    <div className="chat-avatar bot"><Bot size={22} color="white" /></div>
                                )}
                                
                                <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '85%' }}>
                                    <div className={`ai-bubble ${msg.sender}`}>
                                        {msg.sender === 'ai' && i === chat.length - 1 ? (
                                            <TypewriterText text={msg.text} />
                                        ) : (
                                            msg.text
                                        )}
                                    </div>

                                    {/* Render Options if it's the latest AI message */}
                                    {msg.sender === 'ai' && msg.options && i === chat.length - 1 && (
                                        <div className="ai-options-grid">
                                            {msg.options.map((opt, oIdx) => (
                                                <button
                                                    key={oIdx}
                                                    className="ai-choice-btn"
                                                    onClick={() => handleOptionSelect(opt)}
                                                >
                                                    <CheckCircle size={18} color="var(--accent)" /> {opt}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {msg.sender === 'user' && (
                                    <div className="chat-avatar user"><User size={22} color="white" /></div>
                                )}
                            </div>
                        ))
                    )}
                    <div ref={chatEndRef} />
                </div>
            </div>

            <div className="ai-footer">
                <div className={`mic-wrapper ${isListening ? 'listening' : ''}`}>
                    {isListening && (
                        <>
                            <div className="mic-ring"></div>
                            <div className="mic-ring"></div>
                            <div className="mic-ring"></div>
                        </>
                    )}
                    {isListening && <div className="mic-status">{language === 'hi' ? "सुन रहा हूँ..." : "Listening..."}</div>}
                    <button
                        className={`mic-btn ${isListening ? 'listening' : ''}`}
                        onClick={handleVoiceClick}
                    >
                        {isListening ? <Mic size={32} /> : <MicOff size={32} />}
                    </button>
                </div>
            </div>
        </div>
    );
}
