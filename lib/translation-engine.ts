/**
 * Translation Engine - Core logic for multi-provider translation system
 * Handles parallel requests, caching, and result aggregation
 */

import { TranslationRequest, TranslationResponse, TranslationResult, TranslationProvider } from '@/types'
import { ProviderManager } from './providers/ProviderManager'
import { SUPPORTED_LANGUAGES, LANGUAGE_PATTERNS, API_CONFIG } from './constants'

export class TranslationEngine {
  private providerManager: ProviderManager
  private requestQueue: Map<string, Promise<TranslationResponse>> = new Map()

  constructor() {
    this.providerManager = new ProviderManager()
  }

  /**
   * Main translation method with deduplication and caching
   */
  async translate(request: TranslationRequest): Promise<TranslationResponse> {
    // Validate request
    this.validateRequest(request)
    
    // Auto-detect source language if needed
    const sourceLang = request.sourceLang === 'auto' 
      ? this.detectLanguage(request.text) 
      : request.sourceLang

    // Create deduplication key
    const dedupeKey = this.createDedupeKey(request)
    
    // Check if same request is already in progress
    const existingRequest = this.requestQueue.get(dedupeKey)
    if (existingRequest) {
      return existingRequest
    }

    // Create and queue new translation request
    const translationPromise = this.performTranslation({
      ...request,
      sourceLang,
    })
    
    this.requestQueue.set(dedupeKey, translationPromise)
    
    try {
      const result = await translationPromise
      return result
    } finally {
      // Clean up request queue
      this.requestQueue.delete(dedupeKey)
    }
  }

  /**
   * Perform the actual translation with all providers
   */
  private async performTranslation(request: TranslationRequest): Promise<TranslationResponse> {
    const startTime = Date.now()
    
    try {
      // Get translation results from providers
      const results = await this.providerManager.translateParallel(
        request.text,
        request.sourceLang,
        request.targetLang,
        request.providers,
        request.customPrompt
      )

      // Calculate quality score
      const qualityScore = this.providerManager.calculateQualityScore(results)
      
      // Sort results by priority and status
      const sortedResults = this.sortResultsByPriority(results)
      
      const totalTime = Date.now() - startTime
      const hasResults = results.some(r => r.status === 'success')
      
      const response: TranslationResponse = {
        translationId: this.generateTranslationId(),
        request,
        results: sortedResults,
        totalTime,
        hasResults,
      }

      // Add error if all providers failed
      if (!hasResults) {
        response.error = 'All translation providers failed'
      }

      return response
    } catch (error) {
      const totalTime = Date.now() - startTime
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      return {
        translationId: this.generateTranslationId(),
        request,
        results: [],
        totalTime,
        hasResults: false,
        error: errorMessage,
      }
    }
  }

  /**
   * Detect source language using patterns and heuristics
   */
  private detectLanguage(text: string): string {
    const cleanText = text.trim()
    
    if (!cleanText) {
      return 'en' // Default to English
    }

    // Check for specific language patterns
    if (LANGUAGE_PATTERNS.CHINESE.test(cleanText)) {
      return 'zh'
    }
    if (LANGUAGE_PATTERNS.JAPANESE.test(cleanText)) {
      return 'ja'
    }
    if (LANGUAGE_PATTERNS.KOREAN.test(cleanText)) {
      return 'ko'
    }
    if (LANGUAGE_PATTERNS.ARABIC.test(cleanText)) {
      return 'ar'
    }
    if (LANGUAGE_PATTERNS.CYRILLIC.test(cleanText)) {
      return 'ru'
    }
    if (LANGUAGE_PATTERNS.THAI.test(cleanText)) {
      return 'th'
    }

    // Simple heuristics for European languages
    const words = cleanText.toLowerCase().split(/\s+/)
    
    // Common English words
    const englishWords = ['the', 'and', 'is', 'in', 'to', 'of', 'a', 'that', 'it', 'with']
    const englishCount = words.filter(word => englishWords.includes(word)).length
    
    // Common Spanish words
    const spanishWords = ['el', 'la', 'de', 'que', 'y', 'en', 'un', 'es', 'se', 'no']
    const spanishCount = words.filter(word => spanishWords.includes(word)).length
    
    // Common French words
    const frenchWords = ['le', 'de', 'et', 'à', 'un', 'il', 'être', 'et', 'en', 'avoir']
    const frenchCount = words.filter(word => frenchWords.includes(word)).length
    
    // Common German words
    const germanWords = ['der', 'die', 'und', 'in', 'den', 'von', 'zu', 'das', 'mit', 'sich']
    const germanCount = words.filter(word => germanWords.includes(word)).length

    // Return language with highest match count
    const scores = [
      { lang: 'en', count: englishCount },
      { lang: 'es', count: spanishCount },
      { lang: 'fr', count: frenchCount },
      { lang: 'de', count: germanCount },
    ]
    
    scores.sort((a, b) => b.count - a.count)
    
    // If we have a clear winner with at least 2 matches, use it
    if (scores[0].count >= 2 && scores[0].count > scores[1].count) {
      return scores[0].lang
    }
    
    // Default to auto-detect (let providers handle it)
    return 'auto'
  }

  /**
   * Validate translation request
   */
  private validateRequest(request: TranslationRequest): void {
    if (!request.text || request.text.trim().length === 0) {
      throw new Error('Text to translate cannot be empty')
    }

    if (request.text.length > API_CONFIG.MAX_TEXT_LENGTH) {
      throw new Error(`Text length exceeds maximum of ${API_CONFIG.MAX_TEXT_LENGTH} characters`)
    }

    if (!request.sourceLang || !request.targetLang) {
      throw new Error('Source and target languages must be specified')
    }

    if (request.sourceLang === request.targetLang && request.sourceLang !== 'auto') {
      throw new Error('Source and target languages cannot be the same')
    }

    // Validate language codes
    const validLangCodes = new Set(SUPPORTED_LANGUAGES.map(lang => lang.code))
    
    if (!validLangCodes.has(request.sourceLang)) {
      throw new Error(`Unsupported source language: ${request.sourceLang}`)
    }
    
    if (!validLangCodes.has(request.targetLang)) {
      throw new Error(`Unsupported target language: ${request.targetLang}`)
    }

    // Validate providers if specified
    if (request.providers) {
      const availableProviders = Array.from(this.providerManager.providers.keys())
      const invalidProviders = request.providers.filter(p => !availableProviders.includes(p))
      
      if (invalidProviders.length > 0) {
        throw new Error(`Invalid providers: ${invalidProviders.join(', ')}`)
      }
    }
  }

  /**
   * Sort translation results by priority and status
   */
  private sortResultsByPriority(results: TranslationResult[]): TranslationResult[] {
    // Define provider priority order
    const priorityOrder: TranslationProvider[] = [
      'openai',
      'gemini', 
      'deepl',
      'google',
      'bing',
      'youdao',
      'baidu'
    ]

    return results.sort((a, b) => {
      // First, sort by status (success first)
      if (a.status === 'success' && b.status !== 'success') return -1
      if (b.status === 'success' && a.status !== 'success') return 1
      
      // Then by provider priority
      const aPriority = priorityOrder.indexOf(a.provider)
      const bPriority = priorityOrder.indexOf(b.provider)
      
      // If provider not in priority list, put it at the end
      const aIndex = aPriority === -1 ? priorityOrder.length : aPriority
      const bIndex = bPriority === -1 ? priorityOrder.length : bPriority
      
      return aIndex - bIndex
    })
  }

  /**
   * Create deduplication key for request
   */
  private createDedupeKey(request: TranslationRequest): string {
    const providers = request.providers?.sort().join(',') || 'default'
    const prompt = request.customPrompt ? btoa(request.customPrompt).slice(0, 10) : 'none'
    
    return `${request.text}|${request.sourceLang}|${request.targetLang}|${providers}|${prompt}`
  }

  /**
   * Generate unique translation ID
   */
  private generateTranslationId(): string {
    return `trans_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
  }

  /**
   * Get provider manager instance
   */
  getProviderManager(): ProviderManager {
    return this.providerManager
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages(): typeof SUPPORTED_LANGUAGES {
    return SUPPORTED_LANGUAGES
  }

  /**
   * Get provider health status
   */
  async getProviderHealthStatus() {
    return this.providerManager.getProviderHealthStatus()
  }

  /**
   * Test all provider connections
   */
  async testAllConnections() {
    return this.providerManager.testAllConnections()
  }

  /**
   * Get usage statistics
   */
  async getUsageStats() {
    return this.providerManager.getAllUsageStats()
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.providerManager.clearCache()
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return this.providerManager.getCacheStats()
  }

  /**
   * Update provider configuration
   */
  async updateProviderConfig(name: TranslationProvider, config: any): Promise<boolean> {
    return this.providerManager.updateProviderConfig(name, config)
  }

  /**
   * Enable or disable a provider
   */
  async setProviderEnabled(name: TranslationProvider, enabled: boolean): Promise<boolean> {
    return this.providerManager.setProviderEnabled(name, enabled)
  }
}