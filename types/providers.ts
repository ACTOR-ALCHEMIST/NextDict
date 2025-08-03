/**
 * Translation Provider interfaces and types
 * Defines the contract for all translation service providers
 */

import { TranslationProvider, TranslationResult, Language } from './index'

/** Provider status information */
export type ProviderStatus = 'idle' | 'loading' | 'success' | 'error' | 'disabled'

/** Provider capabilities and limitations */
export interface ProviderCapabilities {
  /** Maximum text length this provider can handle */
  maxTextLength: number
  /** Supported source languages */
  supportedSourceLanguages: string[]
  /** Supported target languages */
  supportedTargetLanguages: string[]
  /** Rate limit per minute */
  rateLimit: number
  /** Whether provider supports custom prompts */
  supportsCustomPrompts: boolean
  /** Whether provider supports confidence scores */
  supportsConfidence: boolean
  /** Whether provider supports batch translation */
  supportsBatch: boolean
}

/** Base configuration for all providers */
export interface BaseProviderConfig {
  /** Provider identifier */
  name: TranslationProvider
  /** Display name for UI */
  displayName: string
  /** Whether this provider is enabled */
  enabled: boolean
  /** API key or authentication token */
  apiKey?: string
  /** Custom endpoint URL (for self-hosted services) */
  endpoint?: string
  /** Request timeout in milliseconds */
  timeout: number
  /** Maximum retry attempts */
  maxRetries: number
  /** Provider capabilities */
  capabilities: ProviderCapabilities
}

/** OpenAI GPT provider configuration */
export interface OpenAIProviderConfig extends BaseProviderConfig {
  name: 'openai'
  /** OpenAI model to use */
  model: 'gpt-4o' | 'gpt-4o-mini' | 'gpt-4-turbo' | 'gpt-4' | 'gpt-3.5-turbo'
  /** Temperature for response generation */
  temperature: number
  /** Custom system prompt template */
  systemPrompt?: string
  /** Organization ID for OpenAI API */
  organizationId?: string
}

/** Google Gemini provider configuration */
export interface GeminiProviderConfig extends BaseProviderConfig {
  name: 'gemini'
  /** Gemini model to use */
  model: 'gemini-1.5-flash' | 'gemini-1.5-pro' | 'gemini-1.0-pro' | 'gemini-pro' | 'gemini-pro-vision'
  /** Generation config */
  generationConfig?: {
    temperature: number
    topK: number
    topP: number
    maxOutputTokens: number
  }
  /** Safety settings */
  safetySettings?: any[]
}

/** DeepL provider configuration */
export interface DeepLProviderConfig extends BaseProviderConfig {
  name: 'deepl'
  /** DeepL API type */
  apiType: 'free' | 'pro'
  /** Formality preference */
  formality?: 'default' | 'more' | 'less' | 'prefer_more' | 'prefer_less'
  /** Whether to preserve formatting */
  preserveFormatting?: boolean
}

/** Google Translate provider configuration */
export interface GoogleProviderConfig extends BaseProviderConfig {
  name: 'google'
  /** Google Cloud project ID */
  projectId?: string
  /** Location for API calls */
  location?: string
}

/** Microsoft Bing Translator configuration */
export interface BingProviderConfig extends BaseProviderConfig {
  name: 'bing'
  /** Bing subscription region */
  region?: string
  /** Translation category */
  category?: string
}

/** Youdao provider configuration */
export interface YoudaoProviderConfig extends BaseProviderConfig {
  name: 'youdao'
  /** Application ID */
  appId: string
  /** Application secret */
  appSecret: string
}

/** Baidu provider configuration */
export interface BaiduProviderConfig extends BaseProviderConfig {
  name: 'baidu'
  /** Baidu app ID */
  appId: string
  /** Baidu app secret */
  appSecret: string
}

/** Union type for all provider configurations */
export type ProviderConfig = 
  | OpenAIProviderConfig 
  | GeminiProviderConfig 
  | DeepLProviderConfig 
  | GoogleProviderConfig 
  | BingProviderConfig 
  | YoudaoProviderConfig 
  | BaiduProviderConfig

/** Abstract base interface that all providers must implement */
export interface BaseProvider {
  /** Provider configuration */
  config: ProviderConfig
  
  /** Provider status */
  status: ProviderStatus

  /**
   * Translate text from source to target language
   * @param text Text to translate
   * @param sourceLang Source language code
   * @param targetLang Target language code
   * @param customPrompt Optional custom prompt for AI providers
   * @returns Promise resolving to translation result
   */
  translate(
    text: string, 
    sourceLang: string, 
    targetLang: string, 
    customPrompt?: string
  ): Promise<TranslationResult>

  /**
   * Test API connection and authentication
   * @returns Promise resolving to true if connection successful
   */
  testConnection(): Promise<boolean>

  /**
   * Get supported languages for this provider
   * @returns Array of supported language objects
   */
  getSupportedLanguages(): Language[]

  /**
   * Check if a language pair is supported
   * @param sourceLang Source language code
   * @param targetLang Target language code
   * @returns True if language pair is supported
   */
  supportsLanguagePair(sourceLang: string, targetLang: string): boolean

  /**
   * Validate API key format
   * @param apiKey API key to validate
   * @returns True if API key format is valid
   */
  validateApiKey(apiKey: string): boolean

  /**
   * Get current usage statistics
   * @returns Usage information object
   */
  getUsageStats(): Promise<ProviderUsageStats>
}

/** Provider usage statistics */
export interface ProviderUsageStats {
  /** Provider name */
  provider: TranslationProvider
  /** Total translations performed */
  totalTranslations: number
  /** Successful translations */
  successfulTranslations: number
  /** Failed translations */
  failedTranslations: number
  /** Average processing time (ms) */
  averageProcessingTime: number
  /** Total characters translated */
  totalCharacters: number
  /** Last used timestamp */
  lastUsed?: Date
  /** Current rate limit status */
  rateLimitStatus?: {
    remaining: number
    resetTime: Date
  }
}

/** Provider manager for handling multiple translation sources */
export interface ProviderManager {
  /** All registered providers */
  providers: Map<TranslationProvider, BaseProvider>

  /**
   * Register a new provider
   * @param provider Provider instance to register
   */
  registerProvider(provider: BaseProvider): void

  /**
   * Get a specific provider
   * @param name Provider name
   * @returns Provider instance or undefined
   */
  getProvider(name: TranslationProvider): BaseProvider | undefined

  /**
   * Get all enabled providers
   * @returns Array of enabled provider instances
   */
  getEnabledProviders(): Promise<BaseProvider[]>

  /**
   * Translate text using multiple providers in parallel
   * @param text Text to translate
   * @param sourceLang Source language code
   * @param targetLang Target language code
   * @param providers Optional array of specific providers to use
   * @param customPrompt Optional custom prompt for AI providers
   * @returns Promise resolving to array of translation results
   */
  translateParallel(
    text: string,
    sourceLang: string,
    targetLang: string,
    providers?: TranslationProvider[],
    customPrompt?: string
  ): Promise<TranslationResult[]>

  /**
   * Test connections for all enabled providers
   * @returns Promise resolving to test results
   */
  testAllConnections(): Promise<Record<TranslationProvider, boolean>>

  /**
   * Get usage statistics for all providers
   * @returns Promise resolving to usage stats
   */
  getAllUsageStats(): Promise<ProviderUsageStats[]>
}