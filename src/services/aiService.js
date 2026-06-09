// A service handling the logic for our AI booking assistant

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

/**
 * Sends a message to the Gemini API with context about the booking system.
 * Keeps responses short and structured for the voice assistant.
 */
export const askGemini = async (message, conversationHistory = []) => {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_GEMINI_API_KEY") {
        // Basic Mock Flow for prototype use when no API key is present
        return mockAIFlow(message);
    }

    const systemPrompt = `You are an AI assistant for a hospital booking system. 
Your goal is to guide the user to make a booking.
Follow this strict structure:
1. Detect if they want to book.
2. Ask for the specialization they need (e.g., Cardiologist, General Physician).
3. Ask for preferred date.
4. Ask for preferred time.
Keep your responses very short, clear, and easy to understand (max 1-2 sentences).
Do not offer medical advice. Respond appropriately if they want to cancel or reschedule.`;

    const requestBody = {
        contents: [
            {
                role: "user",
                parts: [{ text: systemPrompt + "\n\nUser Message: " + message }]
            }
        ]
    };

    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        const data = await res.json();
        return { response: data.candidates[0].content.parts[0].text };
    } catch (error) {
        console.error("Gemini API Error:", error);
        return { response: "I'm having trouble connecting right now. Please try using the manual booking option." };
    }
};

// Simulated flow for smooth experience before API setup
let mockState = "init";
const mockAIFlow = (msg) => {
    const m = msg.toLowerCase();

    if (mockState === "init") {
        mockState = "specialization";
        return { response: "Hello! I can help you book an appointment. What kind of specialist are you looking for?" };
    }
    if (mockState === "specialization") {
        mockState = "date";
        return { response: "Got it. And what date would you like to visit?" };
    }
    if (mockState === "date") {
        mockState = "time";
        return { response: "Perfect. Do you prefer morning, afternoon, or evening?" };
    }
    if (mockState === "time") {
        mockState = "done";
        return {
            response: "Great, I've found some available slots. Please click one below to confirm.",
            action: "show_slots"
        };
    }

    // reset on done
    mockState = "init";
    return { response: "Your booking is confirmed! Can I help you with anything else?" };
};

/**
 * Uses Gemini to map a messy voice transcript to one of the strict step options.
 */
export const matchIntentWithGemini = async (transcript, options) => {
    // 1. Fallback / Simple NLP if API Key is missing or server wasn't restarted
    const fallbackMatch = () => {
        const tLower = transcript.toLowerCase();
        return options.find(o => tLower.includes(o.toLowerCase())) || null;
    };

    if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_GEMINI_API_KEY") {
        return fallbackMatch();
    }

    const systemPrompt = `You are a strict data router.
    Map the User Transcript to exactly ONE of the Valid Options.
    Reply with ONLY the exact text of the matched option. No quotes, no markdown, no punctuation.
    If it does not match anything close, reply UNMATCHED.
    
    Valid Options: [${options.join(", ")}]
    User Transcript: "${transcript}"`;

    const requestBody = {
        contents: [{ role: "user", parts: [{ text: systemPrompt }] }]
    };

    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!res.ok) return fallbackMatch();

        const data = await res.json();
        let reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

        // Strip markdown backticks, quotes, and newlines
        reply = reply.replace(/`/g, '').replace(/"/g, '').replace(/'/g, '').trim();

        if (options.includes(reply)) return reply;

        // Case-insensitive check
        const match = options.find(o => o.toLowerCase() === reply.toLowerCase());
        return match || fallbackMatch();

    } catch (error) {
        console.error("Gemini Intent Error:", error);
        return fallbackMatch();
    }
};
