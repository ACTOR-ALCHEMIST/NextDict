/**
 * Abstract base provider class that all translation providers must extend
 * Provides common functionality and enforces the provider contract
 */

import { TranslationResult, TranslationStatus, Language } from '@/types'
import { 
  BaseProvider as IBaseProvider, 
  ProviderStatus, 
  ProviderConfig, 
  ProviderUsageStats 
} from '@/types/providers'
import { SUPPORTED_LANGUAGES } from '../constants'

export abstract class BaseProvider implements IBaseProvider {
  public config: ProviderConfig
  public status: ProviderStatus = 'idle'
  protected usageStats: ProviderUsageStats

  constructor(config: ProviderConfig) {
    this.config = config
    this.usageStats = {
      provider: config.name,
      totalTranslations: 0,
      successfulTranslations: 0,
      failedTranslations: 0,
      averageProcessingTime: 0,
      totalCharacters: 0,
    }
  }

  /**
   * Abstract method that concrete providers must implement
   * Performs the actual translation logic
   */
  protected abstract performTranslation(
    text: string,
    sourceLang: string,
    targetLang: string,
    customPrompt?: string
  ): Promise<{
    result: string
    confidence?: number
    metadata?: Record<string, any>
  }>

  /**
   * Main translation method with error handling and timing
   * This method wraps the abstract performTranslation method
   */
  async translate(
    text: string,
    sourceLang: string,
    targetLang: string,
    customPrompt?: string
  ): Promise<TranslationResult> {
    const startTime = Date.now()
    
    try {
      // Validate inputs
      this.validateTranslationInput(text, sourceLang, targetLang)
      
      // Check if provider is enabled
      if (!this.config.enabled) {
        throw new Error(`Provider ${this.config.name} is disabled`)
      }

      // Check language support
      if (!this.supportsLanguagePair(sourceLang, targetLang)) {
        throw new Error(`Language pair ${sourceLang} -> ${targetLang} not supported by ${this.config.name}`)
      }

      // Set status to loading
      this.status = 'loading'
      
      // Perform translation with timeout
      const translationPromise = this.performTranslation(text, sourceLang, targetLang, customPrompt)
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Translation timeout')), this.config.timeout)
      })

      const { result, confidence, metadata } = await Promise.race([
        translationPromise,
        timeoutPromise,
      ])

      const processingTime = Date.now() - startTime

      // Update usage statistics
      this.updateUsageStats(true, processingTime, text.length)
      
      // Set status to success
      this.status = 'success'

      return {
        provider: this.config.name,
        result,
        status: 'success',
        processingTime,
        confidence,
        metadata,
      }

    } catch (error) {
      const processingTime = Date.now() - startTime
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      // Update usage statistics
      this.updateUsageStats(false, processingTime, text.length)
      
      // Set status to error
      this.status = 'error'

      return {
        provider: this.config.name,
        result: '',
        status: 'error',
        error: errorMessage,
        processingTime,
      }
    }
  }

  /**
   * Test the provider's connection and authentication
   */
  async testConnection(): Promise<boolean> {
    try {
      // Simple test translation
      await this.translate('Hello', 'en', 'es')
      return true
    } catch (error) {
      console.error(`Connection test failed for ${this.config.name}:`, error)
      return false
    }
  }

  /**
   * Get supported languages for this provider
   */
  getSupportedLanguages(): Language[] {
    const supportedCodes = new Set([
      ...this.config.capabilities.supportedSourceLanguages,
      ...this.config.capabilities.supportedTargetLanguages,
    ])
    
    return SUPPORTED_LANGUAGES.filter(lang => supportedCodes.has(lang.code))
  }

  /**
   * Check if a language pair is supported by this provider
   */
  supportsLanguagePair(sourceLang: string, targetLang: string): boolean {
    const { supportedSourceLanguages, supportedTargetLanguages } = this.config.capabilities
    
    // Handle auto-detect source language
    const sourceSupported = sourceLang === 'auto' || supportedSourceLanguages.includes(sourceLang)
    const targetSupported = supportedTargetLanguages.includes(targetLang)
    
    return sourceSupported && targetSupported
  }

  /**
   * Validate API key format (to be overridden by concrete providers)
   */
  validateApiKey(apiKey: string): boolean {
    return apiKey.length > 0
  }

  /**
   * Get current usage statistics
   */
  async getUsageStats(): Promise<ProviderUsageStats> {
    return { ...this.usageStats }
  }

  /**
   * Reset usage statistics
   */
  resetUsageStats(): void {
    this.usageStats = {
      provider: this.config.name,
      totalTranslations: 0,
      successfulTranslations: 0,
      failedTranslations: 0,
      averageProcessingTime: 0,
      totalCharacters: 0,
    }
  }

  /**
   * Validate translation input parameters
   */
  protected validateTranslationInput(text: string, sourceLang: string, targetLang: string): void {
    if (!text || text.trim().length === 0) {
      throw new Error('Text to translate cannot be empty')
    }

    if (text.length > this.config.capabilities.maxTextLength) {
      throw new Error(`Text length exceeds maximum of ${this.config.capabilities.maxTextLength} characters`)
    }

    if (!sourceLang || !targetLang) {
      throw new Error('Source and target languages must be specified')
    }

    if (sourceLang === targetLang && sourceLang !== 'auto') {
      throw new Error('Source and target languages cannot be the same')
    }
  }

  /**
   * Update usage statistics
   */
  protected updateUsageStats(success: boolean, processingTime: number, characterCount: number): void {
    this.usageStats.totalTranslations++
    this.usageStats.totalCharacters += characterCount
    this.usageStats.lastUsed = new Date()

    if (success) {
      this.usageStats.successfulTranslations++
    } else {
      this.usageStats.failedTranslations++
    }

    // Update average processing time
    const totalTime = this.usageStats.averageProcessingTime * (this.usageStats.totalTranslations - 1) + processingTime
    this.usageStats.averageProcessingTime = totalTime / this.usageStats.totalTranslations
  }

  /**
   * Replace variables in custom prompt template
   */
  protected replacePromptVariables(
    prompt: string,
    variables: Record<string, string>
  ): string {
    let result = prompt
    
    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{${key}}`
      result = result.replace(new RegExp(placeholder, 'g'), value)
    })
    
    return result
  }

  /**
   * Handle rate limiting with exponential backoff
   */
  protected async handleRateLimit(attempt: number): Promise<void> {
    const delay = Math.min(1000 * Math.pow(2, attempt), 10000) // Max 10 seconds
    await new Promise(resolve => setTimeout(resolve, delay))
  }

  /**
   * Retry logic for failed requests
   */
  protected async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = this.config.maxRetries
  ): Promise<T> {
    let lastError: Error | null = null
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation()
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error')
        
        if (attempt < maxRetries) {
          // Check if error is retryable
          if (this.isRetryableError(lastError)) {
            await this.handleRateLimit(attempt)
            continue
          } else {
            // Non-retryable error, fail immediately
            break
          }
        }
      }
    }
    
    throw lastError || new Error('Max retries exceeded')
  }

  /**
   * Determine if an error is retryable
   */
  protected isRetryableError(error: Error): boolean {
    const retryableMessages = [
      'timeout',
      'rate limit',
      'too many requests',
      'service unavailable',
      'internal server error',
      'network error',
      'connection error',
    ]
    
    const errorMessage = error.message.toLowerCase()
    return retryableMessages.some(msg => errorMessage.includes(msg))
  }
}