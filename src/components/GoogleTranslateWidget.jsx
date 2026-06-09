import React, { useEffect } from 'react';

/**
 * GoogleTranslateWidget - Injects the official Google Translate snippet
 * allows users to translate the entire page dynamically.
 */
const GoogleTranslateWidget = () => {
    useEffect(() => {
        // Prevent multiple injections
        if (document.getElementById('google-translate-script')) return;

        // Initialize the callback
        window.googleTranslateElementInit = () => {
            new window.google.translate.TranslateElement(
                {
                    pageLanguage: 'en',
                    includedLanguages: 'en,hi',
                    layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
                    autoDisplay: false,
                },
                'google_translate_element'
            );
        };

        // Add the script
        const addScript = () => {
            const s = document.createElement('script');
            s.id = 'google-translate-script';
            s.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
            s.async = true;
            document.body.appendChild(s);
        };

        addScript();
    }, []);

    return (
        <div id="google_translate_element" className="google-translate-container"></div>
    );
};

export default GoogleTranslateWidget;
