/**
 * Constants and configurations for the multi-provider translation system
 * Based on EasyDict's language support and provider configurations
 */

import { Language, TranslationProvider } from '@/types'
import { BaseProviderConfig } from '@/types/providers'

/** Supported languages - Most commonly used 10 languages for translation */
export const SUPPORTED_LANGUAGES: Language[] = [
  // Auto-detect
  { code: 'auto', name: 'Auto Detect', nativeName: 'Auto', autoDetect: true, flag: '🌐' },
  
  // Most used global languages (按使用频率和翻译需求排序)
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
]

/** Language lookup map for easy access */
export const LANGUAGE_MAP = SUPPORTED_LANGUAGES.reduce((map, lang) => {
  map[lang.code] = lang.name
  return map
}, {} as Record<string, string>)

/** Default configuration for translation providers */
export const DEFAULT_PROVIDER_CONFIGS: Record<TranslationProvider, Partial<BaseProviderConfig>> = {
  openai: {
    name: 'openai',
    displayName: 'OpenAI GPT',
    enabled: false,
    timeout: 30000,
    maxRetries: 2,
    capabilities: {
      maxTextLength: 100000,
      supportedSourceLanguages: SUPPORTED_LANGUAGES.map(l => l.code),
      supportedTargetLanguages: SUPPORTED_LANGUAGES.map(l => l.code),
      rateLimit: 60,
      supportsCustomPrompts: true,
      supportsConfidence: false,
      supportsBatch: false,
    },
  },
  gemini: {
    name: 'gemini',
    displayName: 'Google Gemini',
    enabled: false,
    timeout: 30000,
    maxRetries: 2,
    capabilities: {
      maxTextLength: 1000000,
      supportedSourceLanguages: SUPPORTED_LANGUAGES.map(l => l.code),
      supportedTargetLanguages: SUPPORTED_LANGUAGES.map(l => l.code),
      rateLimit: 15,
      supportsCustomPrompts: true,
      supportsConfidence: false,
      supportsBatch: false,
    },
  },
  deepl: {
    name: 'deepl',
    displayName: 'DeepL',
    enabled: false,
    timeout: 15000,
    maxRetries: 3,
    capabilities: {
      maxTextLength: 5000,
      supportedSourceLanguages: ['en', 'de', 'fr', 'it', 'ja', 'es', 'nl', 'pl', 'pt', 'ru', 'zh'],
      supportedTargetLanguages: ['en', 'de', 'fr', 'it', 'ja', 'es', 'nl', 'pl', 'pt', 'ru', 'zh'],
      rateLimit: 100,
      supportsCustomPrompts: false,
      supportsConfidence: true,
      supportsBatch: true,
    },
  },
  google: {
    name: 'google',
    displayName: 'Google Translate',
    enabled: false,
    timeout: 10000,
    maxRetries: 3,
    capabilities: {
      maxTextLength: 5000,
      supportedSourceLanguages: SUPPORTED_LANGUAGES.map(l => l.code),
      supportedTargetLanguages: SUPPORTED_LANGUAGES.map(l => l.code),
      rateLimit: 300,
      supportsCustomPrompts: false,
      supportsConfidence: true,
      supportsBatch: true,
    },
  },
  bing: {
    name: 'bing',
    displayName: 'Microsoft Translator',
    enabled: false,
    timeout: 10000,
    maxRetries: 3,
    capabilities: {
      maxTextLength: 5000,
      supportedSourceLanguages: SUPPORTED_LANGUAGES.map(l => l.code),
      supportedTargetLanguages: SUPPORTED_LANGUAGES.map(l => l.code),
      rateLimit: 200,
      supportsCustomPrompts: false,
      supportsConfidence: false,
      supportsBatch: true,
    },
  },
  youdao: {
    name: 'youdao',
    displayName: 'Youdao',
    enabled: false,
    timeout: 10000,
    maxRetries: 3,
    capabilities: {
      maxTextLength: 5000,
      supportedSourceLanguages: ['zh', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'it', 'ru', 'vi', 'id', 'th', 'ar'],
      supportedTargetLanguages: ['zh', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'it', 'ru', 'vi', 'id', 'th', 'ar'],
      rateLimit: 100,
      supportsCustomPrompts: false,
      supportsConfidence: false,
      supportsBatch: false,
    },
  },
  baidu: {
    name: 'baidu',
    displayName: 'Baidu Translate',
    enabled: false,
    timeout: 10000,
    maxRetries: 3,
    capabilities: {
      maxTextLength: 6000,
      supportedSourceLanguages: ['zh', 'en', 'ja', 'ko', 'th', 'fr', 'de', 'es', 'it', 'pt', 'ru', 'ar'],
      supportedTargetLanguages: ['zh', 'en', 'ja', 'ko', 'th', 'fr', 'de', 'es', 'it', 'pt', 'ru', 'ar'],
      rateLimit: 100,
      supportsCustomPrompts: false,
      supportsConfidence: false,
      supportsBatch: false,
    },
  },
}

/** Default custom prompts for AI-based translation providers */
export const DEFAULT_CUSTOM_PROMPTS: Record<string, string> = {
  formal: 'Translate the following text from {sourceLang} to {targetLang} using formal language and professional tone:\n\n{sourceText}',
  informal: 'Translate the following text from {sourceLang} to {targetLang} using casual, conversational language:\n\n{sourceText}',
  business: 'Translate the following text from {sourceLang} to {targetLang} for business communication, maintaining professional terminology:\n\n{sourceText}',
  literary: 'Translate the following text from {sourceLang} to {targetLang} preserving literary style and artistic expression:\n\n{sourceText}',
  technical: 'Translate the following technical text from {sourceLang} to {targetLang}, preserving technical terminology and precision:\n\n{sourceText}',
  default: 'Translate the following text from {sourceLang} to {targetLang}. Provide a natural, accurate translation:\n\n{sourceText}',
}

/** API endpoints and configurations */
export const API_CONFIG = {
  /** Base API path for translation endpoints */
  BASE_PATH: '/api',
  
  /** Translation endpoint */
  TRANSLATE_ENDPOINT: '/api/translate',
  
  /** Provider configuration endpoint */
  PROVIDERS_ENDPOINT: '/api/providers',
  
  /** History endpoint */
  HISTORY_ENDPOINT: '/api/history',
  
  /** Default request timeout (ms) */
  DEFAULT_TIMEOUT: 30000,
  
  /** Maximum concurrent requests */
  MAX_CONCURRENT_REQUESTS: 5,
  
  /** Cache expiration time (ms) */
  CACHE_EXPIRATION: 60 * 60 * 1000, // 1 hour
  
  /** Maximum text length for translation */
  MAX_TEXT_LENGTH: 5000,
  
  /** Debounce delay for auto-translation (ms) */
  DEBOUNCE_DELAY: 500,
} as const

/** Default user settings */
export const DEFAULT_USER_SETTINGS = {
  defaultSourceLang: 'auto',
  defaultTargetLang: 'en',
  theme: 'system' as const,
  enabledProviders: ['openai', 'google'] as TranslationProvider[],
  customPrompts: DEFAULT_CUSTOM_PROMPTS,
  providerPriority: ['openai', 'gemini', 'deepl', 'google', 'bing'] as TranslationProvider[],
  showProcessingTimes: true,
  autoSaveHistory: true,
  maxHistoryItems: 1000,
}

/** Translation quality thresholds */
export const QUALITY_THRESHOLDS = {
  /** Minimum confidence score for high quality */
  HIGH_QUALITY: 0.9,
  
  /** Minimum confidence score for medium quality */
  MEDIUM_QUALITY: 0.7,
  
  /** Minimum confidence score for acceptable quality */
  LOW_QUALITY: 0.5,
} as const

/** Language detection patterns */
export const LANGUAGE_PATTERNS = {
  /** Common Chinese characters */
  CHINESE: /[\u4e00-\u9fff]/,
  
  /** Japanese hiragana and katakana */
  JAPANESE: /[\u3040-\u309f\u30a0-\u30ff]/,
  
  /** Korean hangul */
  KOREAN: /[\uac00-\ud7af]/,
  
  /** Arabic script */
  ARABIC: /[\u0600-\u06ff]/,
  
  /** Cyrillic script (Russian, etc.) */
  CYRILLIC: /[\u0400-\u04ff]/,
  
  /** Thai script */
  THAI: /[\u0e00-\u0e7f]/,
} as const

/** Provider icons and colors for UI */
export const PROVIDER_UI_CONFIG = {
  openai: {
    icon: '🤖',
    color: '#10a37f',
    bgColor: '#f0f9f4',
  },
  gemini: {
    icon: '✨',
    color: '#4285f4',
    bgColor: '#f0f4ff',
  },
  deepl: {
    icon: '🔷',
    color: '#0f2a44',
    bgColor: '#f0f2f5',
  },
  google: {
    icon: '🌐',
    color: '#4285f4',
    bgColor: '#f0f4ff',
  },
  bing: {
    icon: '🔵',
    color: '#0078d4',
    bgColor: '#f0f6ff',
  },
  youdao: {
    icon: '📚',
    color: '#00a1d6',
    bgColor: '#f0f9ff',
  },
  baidu: {
    icon: '🐾',
    color: '#2932e1',
    bgColor: '#f0f1ff',
  },
} as const