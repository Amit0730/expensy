'use client';

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Preferences } from '@capacitor/preferences';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Languages } from 'lucide-react';
import { safeBack } from '../../utils/navigation';
import { StorageService } from '../../utils/storage';
import { hapticLight, hapticSuccess } from '../../utils/haptics';
import AppHeader from '../../components/AppHeader';

const languages = [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
    { code: 'te', name: 'Telugu', native: 'తెలుగు' },
    { code: 'ml', name: 'Malayalam', native: 'മലയാളം' }
];

export default function LanguageSettings() {
    const { i18n, t } = useTranslation();
    const router = useRouter();
    const [hasMounted, setHasMounted] = useState(false);
    const [selectedLang, setSelectedLang] = useState('en');

    useEffect(() => {
        setHasMounted(true);
        if (typeof window !== "undefined") {
            const saved = localStorage.getItem("expensy_language");
            const activeLng = saved || i18n.language || "en";
            setSelectedLang(activeLng);
            if (saved && saved !== i18n.language) {
                i18n.changeLanguage(saved);
            }
        }
    }, [i18n]);

    const changeLanguage = async (lng) => {
        hapticSuccess();
        setSelectedLang(lng);
        await i18n.changeLanguage(lng);

        if (typeof window !== "undefined") {
            localStorage.setItem("expensy_language", lng);
            localStorage.setItem("i18nextLng", lng);
        }

        try {
            await Preferences.set({ key: 'language', value: lng });
        } catch (err) {
            console.warn("Preferences.set language failed:", err);
        }

        try {
            await StorageService.updateUser({ language: lng });
        } catch (err) {
            console.warn("StorageService.updateUser language failed:", err);
        }
    };

    if (!hasMounted) return null;

    return (
        <div style={{
            padding: '24px',
            paddingTop: 'calc(env(safe-area-inset-top) + 24px)',
            minHeight: '100vh',
            background: 'var(--bg-main)',
            color: 'var(--text-main)'
        }}>
            {/* Global Rounded Top Header */}
            <AppHeader
                title={`${t('language')} / भाषा`}
                subtitle="Select your preferred display language"
                backHref="/profile"
                maxWidth="600px"
            />

            <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
            }}>
                {languages.map((lang) => {
                    const isSelected = selectedLang === lang.code || i18n.language?.startsWith(lang.code);
                    return (
                        <button
                            key={lang.code}
                            onClick={() => changeLanguage(lang.code)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '20px',
                                borderRadius: '20px',
                                background: isSelected ? 'rgba(37, 99, 235, 0.08)' : 'var(--card-bg)',
                                border: isSelected ? '2px solid var(--primary-blue)' : '1px solid var(--border-color)',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                boxShadow: isSelected ? '0 4px 12px rgba(37, 99, 235, 0.15)' : 'var(--shadow-sm)',
                                textAlign: 'left',
                                position: 'relative',
                                overflow: 'hidden'
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{
                                        fontSize: '17px',
                                        fontWeight: '700',
                                        color: isSelected ? 'var(--primary-blue)' : 'var(--text-main)'
                                    }}>
                                        {lang.native}
                                    </span>
                                    <span style={{
                                        fontSize: '13px',
                                        color: 'var(--text-muted)',
                                        fontWeight: '500'
                                    }}>
                                        {lang.name}
                                    </span>
                                </div>
                            </div>

                            {isSelected && (
                                <div style={{
                                    background: 'var(--primary-blue)',
                                    borderRadius: '50%',
                                    width: '24px',
                                    height: '24px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white'
                                }}>
                                    <Check size={16} strokeWidth={3} />
                                </div>
                            )}

                            {isSelected && (
                                <div style={{
                                    position: 'absolute',
                                    right: '-10px',
                                    top: '-10px',
                                    opacity: 0.05
                                }}>
                                    <Languages size={80} />
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>

            <p style={{
                marginTop: '32px',
                textAlign: 'center',
                fontSize: '13px',
                color: 'var(--text-muted)',
                lineHeight: '1.6',
                padding: '0 20px'
            }}>
                Select your preferred language. The app will update instantly to reflect your choice.
            </p>
        </div>
    );
}
