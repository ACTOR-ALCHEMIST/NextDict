/**
 * Core Translation interfaces for multi-provider translation system
 * Based on EasyDict architecture with support for parallel translation queries
 */

/** Supported translation providers */
export type TranslationProvider = 
  | 'openai' 
  | 'gemini' 
  | 'deepl' 
  | 'google' 
  | 'bing' 
  | 'youdao' 
  | 'baidu'

/** Translation result status */
export type TranslationStatus = 'idle' | 'loading' | 'success' | 'error' | 'timeout'

/** Main translation record with multiple provider results */
export interface Translation {
  /** Unique identifier for the translation */
  id: string
  /** Original text to translate */
  sourceText: string
  /** Source language code (ISO 639-1) */
  sourceLang: string
  /** Target language code (ISO 639-1) */
  targetLang: string
  /** Array of translation results from different providers */
  translations: TranslationResult[]
  /** Timestamp when translation was created */
  timestamp: Date
  /** User ID who created this translation */
  userId?: string
  /** Overall quality score (0-100) based on provider consistency */
  qualityScore?: number
}

/** Individual translation result from a specific provider */
export interface TranslationResult {
  /** Translation provider name */
  provider: TranslationProvider
  /** Translated text result */
  result: string
  /** Current status of this translation */
  status: TranslationStatus
  /** Error message if translation failed */
  error?: string
  /** Time taken to complete translation (ms) */
  processingTime?: number
  /** Confidence score from provider (0-1) */
  confidence?: number
  /** Additional metadata from provider */
  metadata?: Record<string, any>
}

/** Language definition with ISO codes and native names */
export interface Language {
  /** ISO 639-1 language code */
  code: string
  /** English name of the language */
  name: string
  /** Native name of the language */
  nativeName: string
  /** Whether this language supports auto-detection */
  autoDetect?: boolean
  /** Flag emoji or icon for the language */
  flag?: string
}

/** Request payload for translation API */
export interface TranslationRequest {
  /** Text to translate */
  text: string
  /** Source language code */
  sourceLang: string
  /** Target language code */
  targetLang: string
  /** Array of providers to use for translation */
  providers?: TranslationProvider[]
  /** Custom prompt template for AI providers */
  customPrompt?: string
  /** Additional options for translation */
  options?: TranslationOptions
}

/** Translation options and preferences */
export interface TranslationOptions {
  /** Maximum time to wait for each provider (ms) */
  timeout?: number
  /** Whether to use cached results */
  useCache?: boolean
  /** Translation style/tone */
  style?: 'formal' | 'informal' | 'business' | 'literary' | 'technical'
  /** Whether to include confidence scores */
  includeConfidence?: boolean
}

/** API response containing all translation results */
export interface TranslationResponse {
  /** Unique translation ID */
  translationId: string
  /** Original request */
  request: TranslationRequest
  /** Array of translation results */
  results: TranslationResult[]
  /** Overall processing time (ms) */
  totalTime: number
  /** Whether any providers succeeded */
  hasResults: boolean
  /** Aggregated error if all providers failed */
  error?: string
}

/** API Error with detailed information */
export interface ApiError {
  /** Error code */
  code: string
  /** Human-readable error message */
  message: string
  /** Detailed error information */
  details?: Record<string, any>
  /** HTTP status code */
  status?: number
}

/** User settings and preferences */
export interface UserSettings {
  /** Default source language */
  defaultSourceLang: string
  /** Default target language */
  defaultTargetLang: string
  /** UI theme preference */
  theme: 'light' | 'dark' | 'system'
  /** Enabled translation providers */
  enabledProviders: TranslationProvider[]
  /** Custom prompts for AI providers */
  customPrompts: Record<TranslationProvider, string>
  /** Provider priority order */
  providerPriority: TranslationProvider[]
  /** Whether to show processing times */
  showProcessingTimes: boolean
  /** Auto-save translations to history */
  autoSaveHistory: boolean
  /** Maximum history items to keep */
  maxHistoryItems: number
}

/** User profile with authentication info */
export interface User {
  /** Unique user identifier */
  id: string
  /** User email address */
  email: string
  /** User display name */
  name: string
  /** User avatar URL */
  imageUrl?: string
  /** User preferences and settings */
  preferences: UserSettings
}