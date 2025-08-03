/**
 * Provider Manager for handling multiple translation providers
 * Manages registration, parallel execution, and provider lifecycle
 */

import { TranslationProvider, TranslationResult } from '@/types'
import { 
  BaseProvider as IBaseProvider, 
  ProviderManager as IProviderManager, 
  ProviderUsageStats,
  ProviderConfig 
} from '@/types/providers'
import { BaseProvider } from './BaseProvider'
import { OpenAIProvider } from './OpenAIProvider'
import { GeminiProvider } from './GeminiProvider'
import { DEFAULT_PROVIDER_CONFIGS } from '../constants'
import { ConfigStorage } from '../storage/ConfigStorage'

export class ProviderManager implements IProviderManager {
  public providers: Map<TranslationProvider, BaseProvider> = new Map()
  private translationCache: Map<string, TranslationResult[]> = new Map()
  private cacheExpiration: Map<string, number> = new Map()
  private configStorage: ConfigStorage
  private initialized: boolean = false

  constructor() {
    this.configStorage = new ConfigStorage()
    // Initialize with stored configurations
    this.initializeProviders()
  }

  /**
   * Initialize providers with stored configurations
   */
  private async initializeProviders(): Promise<void> {
    if (this.initialized) return

    try {
      const storedConfigs = await this.configStorage.getAllProviderConfigs()
      
      Object.entries(DEFAULT_PROVIDER_CONFIGS).forEach(([name, defaultConfig]) => {
        const providerName = name as TranslationProvider
        const storedConfig = storedConfigs[providerName]
        
        try {
          const fullConfig = {
            ...defaultConfig,
            name: providerName,
            enabled: storedConfig?.enabled || false,
            apiKey: storedConfig?.apiKey,
            // Merge custom settings for specific providers
            ...(providerName === 'openai' && storedConfig?.model && { 
              model: storedConfig.model 
            }),
            ...(providerName === 'gemini' && storedConfig?.model && { 
              model: storedConfig.model 
            }),
            ...storedConfig?.customSettings
          } as ProviderConfig
          
          const provider = this.createProvider(fullConfig)
          if (provider) {
            this.providers.set(providerName, provider)
          }
        } catch (error) {
          console.warn(`Failed to initialize provider ${name}:`, error)
        }
      })

      this.initialized = true
    } catch (error) {
      console.error('Failed to load stored configurations, using defaults:', error)
      // Fall back to default initialization
      this.initializeDefaultProviders()
    }
  }

  /**
   * Initialize providers with default configurations (fallback)
   */
  private initializeDefaultProviders(): void {
    Object.entries(DEFAULT_PROVIDER_CONFIGS).forEach(([name, config]) => {
      try {
        const fullConfig = {
          ...config,
          name: name as TranslationProvider,
        } as ProviderConfig
        
        const provider = this.createProvider(fullConfig)
        if (provider) {
          this.providers.set(name as TranslationProvider, provider)
        }
      } catch (error) {
        console.warn(`Failed to initialize provider ${name}:`, error)
      }
    })
    this.initialized = true
  }

  /**
   * Ensure providers are initialized
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      await this.initializeProviders()
    }
  }

  /**
   * Create a provider instance based on configuration
   */
  private createProvider(config: ProviderConfig): BaseProvider | null {
    switch (config.name) {
      case 'openai':
        const openaiConfig = {
          ...config,
          model: (config as any).model || 'gpt-4o-mini',
          temperature: (config as any).temperature ?? 0.1,
        }
        return new OpenAIProvider(openaiConfig as any)
      
      case 'gemini':
        const geminiConfig = {
          ...config,
          model: (config as any).model || 'gemini-1.5-flash',
          generationConfig: {
            temperature: 0.1,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
            ...(config as any).generationConfig
          }
        }
        return new GeminiProvider(geminiConfig as any)
      
      // Add other providers as they are implemented
      case 'deepl':
      case 'google':
      case 'bing':
      case 'youdao':
      case 'baidu':
        console.warn(`Provider ${config.name} not implemented yet`)
        return null
      default:
        console.warn(`Unknown provider: ${(config as any).name}`)
        return null
    }
  }

  /**
   * Register a new provider or update existing one
   */
  registerProvider(provider: BaseProvider): void {
    this.providers.set(provider.config.name, provider)
  }

  /**
   * Get a specific provider
   */
  getProvider(name: TranslationProvider): BaseProvider | undefined {
    return this.providers.get(name)
  }

  /**
   * Get all enabled providers
   */
  async getEnabledProviders(): Promise<BaseProvider[]> {
    await this.ensureInitialized()
    return Array.from(this.providers.values()).filter(provider => 
      provider.config.enabled && provider.config.apiKey
    )
  }

  /**
   * Update provider configuration
   */
  async updateProviderConfig(name: TranslationProvider, updates: Partial<ProviderConfig>): Promise<boolean> {
    await this.ensureInitialized()
    
    const provider = this.providers.get(name)
    if (!provider) {
      return false
    }

    try {
      // Update configuration in memory
      provider.config = { ...provider.config, ...updates } as ProviderConfig
      
      // Save to persistent storage
      await this.configStorage.updateProviderConfig(name, {
        name,
        enabled: provider.config.enabled,
        apiKey: provider.config.apiKey,
        model: (provider.config as any).model,
        customSettings: {
          ...(provider.config as any).generationConfig && { 
            generationConfig: (provider.config as any).generationConfig 
          },
          ...(provider.config as any).temperature !== undefined && { 
            temperature: (provider.config as any).temperature 
          }
        }
      })
      
      // If this is a complete config update with new provider type, recreate provider
      if (updates.name && updates.name !== name) {
        const newProvider = this.createProvider(provider.config)
        if (newProvider) {
          this.providers.delete(name)
          this.providers.set(updates.name, newProvider)
        }
      }

      return true
    } catch (error) {
      console.error('Failed to update provider configuration:', error)
      return false
    }
  }

  /**
   * Enable or disable a provider
   */
  async setProviderEnabled(name: TranslationProvider, enabled: boolean): Promise<boolean> {
    return this.updateProviderConfig(name, { enabled })
  }

  /**
   * Translate text using multiple providers in parallel
   */
  async translateParallel(
    text: string,
    sourceLang: string,
    targetLang: string,
    providers?: TranslationProvider[],
    customPrompt?: string
  ): Promise<TranslationResult[]> {
    await this.ensureInitialized()
    
    // Check cache first
    const cacheKey = this.getCacheKey(text, sourceLang, targetLang, providers, customPrompt)
    const cachedResult = this.getCachedResult(cacheKey)
    if (cachedResult) {
      return cachedResult
    }

    // Get providers to use
    const targetProviders = providers 
      ? providers.map(name => this.providers.get(name)).filter(Boolean) as BaseProvider[]
      : await this.getEnabledProviders()

    if (targetProviders.length === 0) {
      // Return error results for requested providers if they exist but are disabled
      if (providers && providers.length > 0) {
        return providers.map(provider => ({
          provider,
          result: '',
          status: 'error' as const,
          error: `Provider ${provider} is disabled`,
          processingTime: 0,
        }))
      }
      throw new Error('No enabled providers available for translation')
    }

    // Filter providers that support the language pair
    const supportedProviders = targetProviders.filter(provider =>
      provider.supportsLanguagePair(sourceLang, targetLang)
    )

    if (supportedProviders.length === 0) {
      throw new Error(`No providers support the language pair ${sourceLang} -> ${targetLang}`)
    }

    // Execute translations in parallel
    const translationPromises = supportedProviders.map(async provider => {
      try {
        return await provider.translate(text, sourceLang, targetLang, customPrompt)
      } catch (error) {
        // Return error result instead of throwing
        return {
          provider: provider.config.name,
          result: '',
          status: 'error' as const,
          error: error instanceof Error ? error.message : 'Unknown error',
          processingTime: 0,
        }
      }
    })

    // Wait for all translations to complete
    const results = await Promise.allSettled(translationPromises)
    
    // Extract successful and failed results
    const translationResults: TranslationResult[] = results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value
      } else {
        // Handle promise rejection
        return {
          provider: supportedProviders[index].config.name,
          result: '',
          status: 'error' as const,
          error: result.reason?.message || 'Promise rejected',
          processingTime: 0,
        }
      }
    })

    // Cache successful results
    if (translationResults.some(result => result.status === 'success')) {
      this.setCachedResult(cacheKey, translationResults)
    }

    return translationResults
  }

  /**
   * Test connections for all enabled providers
   */
  async testAllConnections(): Promise<Record<TranslationProvider, boolean>> {
    const enabledProviders = await this.getEnabledProviders()
    const results: Record<TranslationProvider, boolean> = {} as any

    await Promise.all(
      enabledProviders.map(async provider => {
        try {
          results[provider.config.name] = await provider.testConnection()
        } catch (error) {
          console.error(`Connection test failed for ${provider.config.name}:`, error)
          results[provider.config.name] = false
        }
      })
    )

    return results
  }

  /**
   * Get usage statistics for all providers
   */
  async getAllUsageStats(): Promise<ProviderUsageStats[]> {
    const allProviders = Array.from(this.providers.values())
    
    const statsPromises = allProviders.map(async provider => {
      try {
        return await provider.getUsageStats()
      } catch (error) {
        console.error(`Failed to get stats for ${provider.config.name}:`, error)
        return {
          provider: provider.config.name,
          totalTranslations: 0,
          successfulTranslations: 0,
          failedTranslations: 0,
          averageProcessingTime: 0,
          totalCharacters: 0,
        }
      }
    })

    return Promise.all(statsPromises)
  }

  /**
   * Reset statistics for all providers
   */
  resetAllStats(): void {
    Array.from(this.providers.values()).forEach(provider => {
      if (provider.resetUsageStats) {
        provider.resetUsageStats()
      }
    })
  }

  /**
   * Clear translation cache
   */
  clearCache(): void {
    this.translationCache.clear()
    this.cacheExpiration.clear()
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    size: number
    hitRate: number
    expiredEntries: number
  } {
    const now = Date.now()
    let expiredEntries = 0
    
    this.cacheExpiration.forEach((expiry) => {
      if (expiry < now) {
        expiredEntries++
      }
    })

    return {
      size: this.translationCache.size,
      hitRate: 0, // Would need to track hits/misses for accurate calculation
      expiredEntries,
    }
  }

  /**
   * Generate cache key for translation
   */
  private getCacheKey(
    text: string,
    sourceLang: string,
    targetLang: string,
    providers?: TranslationProvider[],
    customPrompt?: string
  ): string {
    const providerKey = providers?.sort().join(',') || 'all'
    const promptKey = customPrompt ? btoa(customPrompt).slice(0, 10) : 'default'
    return `${text}|${sourceLang}|${targetLang}|${providerKey}|${promptKey}`
  }

  /**
   * Get cached translation result
   */
  private getCachedResult(cacheKey: string): TranslationResult[] | null {
    const now = Date.now()
    const expiry = this.cacheExpiration.get(cacheKey)
    
    if (expiry && expiry > now) {
      return this.translationCache.get(cacheKey) || null
    }
    
    // Clean up expired entry
    if (expiry) {
      this.translationCache.delete(cacheKey)
      this.cacheExpiration.delete(cacheKey)
    }
    
    return null
  }

  /**
   * Set cached translation result
   */
  private setCachedResult(cacheKey: string, results: TranslationResult[]): void {
    const expiry = Date.now() + (60 * 60 * 1000) // 1 hour
    this.translationCache.set(cacheKey, results)
    this.cacheExpiration.set(cacheKey, expiry)
    
    // Clean up old entries to prevent memory leaks
    this.cleanupCache()
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupCache(): void {
    const now = Date.now()
    const maxSize = 1000 // Maximum cache entries
    
    // Remove expired entries
    this.cacheExpiration.forEach((expiry, key) => {
      if (expiry < now) {
        this.translationCache.delete(key)
        this.cacheExpiration.delete(key)
      }
    })
    
    // If still too large, remove oldest entries
    if (this.translationCache.size > maxSize) {
      const entries = Array.from(this.cacheExpiration.entries())
        .sort(([,a], [,b]) => a - b) // Sort by expiry time
      
      const toRemove = entries.slice(0, entries.length - maxSize)
      toRemove.forEach(([key]) => {
        this.translationCache.delete(key)
        this.cacheExpiration.delete(key)
      })
    }
  }

  /**
   * Get provider health status
   */
  async getProviderHealthStatus(): Promise<Record<TranslationProvider, 'healthy' | 'unhealthy' | 'disabled'>> {
    const results: Record<TranslationProvider, 'healthy' | 'unhealthy' | 'disabled'> = {} as any
    
    const entries = Array.from(this.providers.entries())
    for (const [name, provider] of entries) {
      if (!provider.config.enabled) {
        (results as any)[name] = 'disabled'
      } else {
        try {
          const isHealthy = await provider.testConnection()
          ;(results as any)[name] = isHealthy ? 'healthy' : 'unhealthy'
        } catch (error) {
          ;(results as any)[name] = 'unhealthy'
        }
      }
    }
    
    return results
  }

  /**
   * Estimate translation quality score based on provider consistency
   */
  calculateQualityScore(results: TranslationResult[]): number {
    const successfulResults = results.filter(r => r.status === 'success' && r.result.trim())
    
    if (successfulResults.length < 2) {
      return successfulResults.length > 0 ? 50 : 0
    }

    // Simple similarity check (in production, use more sophisticated metrics)
    let totalSimilarity = 0
    let comparisons = 0
    
    for (let i = 0; i < successfulResults.length; i++) {
      for (let j = i + 1; j < successfulResults.length; j++) {
        const similarity = this.calculateSimilarity(
          successfulResults[i].result,
          successfulResults[j].result
        )
        totalSimilarity += similarity
        comparisons++
      }
    }
    
    const averageSimilarity = comparisons > 0 ? totalSimilarity / comparisons : 0
    return Math.round(averageSimilarity * 100)
  }

  /**
   * Simple text similarity calculation (Jaccard similarity)
   */
  private calculateSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.toLowerCase().split(/\s+/))
    const words2 = new Set(text2.toLowerCase().split(/\s+/))
    
    const words1Array = Array.from(words1)
    const words2Array = Array.from(words2)
    
    const intersection = new Set(words1Array.filter(word => words2.has(word)))
    const union = new Set([...words1Array, ...words2Array])
    
    return union.size > 0 ? intersection.size / union.size : 0
  }
}