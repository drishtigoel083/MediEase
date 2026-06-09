import React, { useState, useRef, useEffect } from 'react';
import { askGemini } from '../services/aiService';
import { useLanguage } from '../context/LanguageContext';
import { Mic, Send, Volume2, VolumeX } from 'lucide-react';

export default function AIChatAssistant({ onSlotsRequested }) {
    const { t, language } = useLanguage();
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [isSpeakingEnabled, setIsSpeakingEnabled] = useState(true);
    const chatEndRef = useRef(null);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const sysSynth = window.speechSynthesis;

    const chatContainerRef = useRef(null);

    useEffect(() => {
        // Initial greeting prompt
        setMessages([{ role: 'ai', text: t('ai_welcome') }]);
        if (isSpeakingEnabled) speak(t('ai_welcome'));
    }, [language]);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    const speak = (text) => {
        if (!sysSynth || !isSpeakingEnabled) return;
        sysSynth.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        window._chatUtterance = utterance; // Prevent GC
        utterance.lang = language === 'hi' ? 'hi-IN' : 'en-US';

        setTimeout(() => sysSynth.speak(utterance), 50);
    };

    const handleSend = async (textOverride) => {
        const text = textOverride || inputText;
        if (!text.trim()) return;

        setInputText("");
        const newMessages = [...messages, { role: 'user', text }];
        setMessages(newMessages);

        const { response, action } = await askGemini(text, newMessages);

        setMessages((prev) => [...prev, { role: 'ai', text: response }]);
        if (isSpeakingEnabled) speak(response);

        if (action === "show_slots" && onSlotsRequested) {
            onSlotsRequested();
        }
    };

    const toggleListen = () => {
        if (!SpeechRecognition) {
            alert("Voice input not supported in this browser.");
            return;
        }

        if (isListening) {
            setIsListening(false);
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = language === 'hi' ? 'hi-IN' : 'en-US';
        recognition.start();
        setIsListening(true);

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setInputText(transcript);
            handleSend(transcript);
            setIsListening(false);
        };

        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
    };

    return (
        <div className="chat-container">
            <div className="chat-header">
                <h3>{t('ask_ai')}</h3>
                <button onClick={() => setIsSpeakingEnabled(!isSpeakingEnabled)} className="icon-btn">
                    {isSpeakingEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
                </button>
            </div>

            <div className="chat-messages" ref={chatContainerRef}>
                {messages.map((msg, idx) => (
                    <div key={idx} className={`message ${msg.role === 'ai' ? 'ai-bubble' : 'user-bubble'}`}>
                        {msg.text}
                    </div>
                ))}
            </div>

            <div className="chat-input-area">
                <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type or use mic..."
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                />
                <button className={`icon-btn ${isListening ? 'recording' : ''}`} onClick={toggleListen} aria-label="Microphone">
                    <Mic size={28} />
                </button>
                <button className="icon-btn send-btn" onClick={() => handleSend()} aria-label="Send">
                    <Send size={28} />
                </button>
            </div>
        </div>
    );
}
