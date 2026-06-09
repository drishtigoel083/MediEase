/**
 * Translation Service using Google Translate API (Public Endpoint)
 * Note: For production, use the official Google Cloud Translation API with a key.
 */
export const translateText = async (text, targetLanguage = 'hi') => {
    if (!text) return '';
    if (targetLanguage === 'en') return text; // Assuming source is English

    try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(text)}`;
        const response = await fetch(url);
        const data = await response.json();

        // Google returns an array of arrays. The first element contains translated chunks.
        return data[0].map(item => item[0]).join('');
    } catch (error) {
        console.error("Translation Error:", error);
        return text; // Fallback to original text
    }
};
