/**
 * Configuration Storage Manager
 * Handles persistent storage of provider configurations and API keys
 * Uses filesystem for server-side and localStorage for client-side
 */

import { TranslationProvider } from '@/types'
import { ProviderConfig } from '@/types/providers'
import fs from 'fs'
import path from 'path'

export interface StoredProviderConfig {
  name: TranslationProvider
  enabled: boolean
  apiKey?: string
  model?: string
  customSettings?: Record<string, any>
  lastUpdated: string
}

export interface ConfigData {
  providers: Record<TranslationProvider, StoredProviderConfig>
  version: string
  lastModified: string
}

export class ConfigStorage {
  private configPath: string
  private isServer: boolean

  constructor() {
    this.isServer = typeof window === 'undefined'
    this.configPath = path.join(process.cwd(), 'data', 'provider-configs.json')
  }

  /**
   * Initialize storage directory if it doesn't exist
   */
  private ensureDataDirectory(): void {
    if (!this.isServer) return

    const dataDir = path.dirname(this.configPath)
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true })
    }
  }

  /**
   * Load configuration from storage
   */
  async loadConfig(): Promise<ConfigData> {
    if (this.isServer) {
      return this.loadServerConfig()
    } else {
      return this.loadClientConfig()
    }
  }

  /**
   * Save configuration to storage
   */
  async saveConfig(config: ConfigData): Promise<void> {
    if (this.isServer) {
      await this.saveServerConfig(config)
    } else {
      this.saveClientConfig(config)
    }
  }

  /**
   * Load configuration from file system (server-side)
   */
  private loadServerConfig(): ConfigData {
    try {
      this.ensureDataDirectory()
      
      if (fs.existsSync(this.configPath)) {
        const data = fs.readFileSync(this.configPath, 'utf-8')
        return JSON.parse(data)
      }
    } catch (error) {
      console.warn('Failed to load server config:', error)
    }

    return this.getDefaultConfig()
  }

  /**
   * Save configuration to file system (server-side)
   */
  private async saveServerConfig(config: ConfigData): Promise<void> {
    try {
      this.ensureDataDirectory()
      const data = JSON.stringify(config, null, 2)
      fs.writeFileSync(this.configPath, data, 'utf-8')
    } catch (error) {
      console.error('Failed to save server config:', error)
      throw new Error('Failed to save configuration')
    }
  }

  /**
   * Load configuration from localStorage (client-side)
   */
  private loadClientConfig(): ConfigData {
    try {
      const stored = localStorage.getItem('nextdict-provider-configs')
      if (stored) {
        return JSON.parse(stored)
      }
    } catch (error) {
      console.warn('Failed to load client config:', error)
    }

    return this.getDefaultConfig()
  }

  /**
   * Save configuration to localStorage (client-side)
   */
  private saveClientConfig(config: ConfigData): void {
    try {
      localStorage.setItem('nextdict-provider-configs', JSON.stringify(config))
    } catch (error) {
      console.error('Failed to save client config:', error)
      throw new Error('Failed to save configuration')
    }
  }

  /**
   * Get default configuration
   */
  private getDefaultConfig(): ConfigData {
    const providers: Record<string, StoredProviderConfig> = {}
    
    // Initialize with default disabled providers
    const providerNames: TranslationProvider[] = [
      'openai', 'gemini', 'deepl', 'google', 'bing', 'youdao', 'baidu'
    ]

    providerNames.forEach(name => {
      providers[name] = {
        name,
        enabled: false,
        lastUpdated: new Date().toISOString()
      }
    })

    return {
      providers: providers as Record<TranslationProvider, StoredProviderConfig>,
      version: '1.0.0',
      lastModified: new Date().toISOString()
    }
  }

  /**
   * Update a specific provider configuration
   */
  async updateProviderConfig(
    provider: TranslationProvider, 
    updates: Partial<StoredProviderConfig>
  ): Promise<void> {
    const config = await this.loadConfig()
    
    config.providers[provider] = {
      ...config.providers[provider],
      ...updates,
      name: provider,
      lastUpdated: new Date().toISOString()
    }
    
    config.lastModified = new Date().toISOString()
    
    await this.saveConfig(config)
  }

  /**
   * Get configuration for a specific provider
   */
  async getProviderConfig(provider: TranslationProvider): Promise<StoredProviderConfig | null> {
    const config = await this.loadConfig()
    return config.providers[provider] || null
  }

  /**
   * Get all provider configurations
   */
  async getAllProviderConfigs(): Promise<Record<TranslationProvider, StoredProviderConfig>> {
    const config = await this.loadConfig()
    return config.providers
  }

  /**
   * Clear all stored configurations
   */
  async clearConfig(): Promise<void> {
    const defaultConfig = this.getDefaultConfig()
    await this.saveConfig(defaultConfig)
  }

  /**
   * Check if storage is available
   */
  isStorageAvailable(): boolean {
    if (this.isServer) {
      try {
        this.ensureDataDirectory()
        // Test write access
        const testFile = path.join(path.dirname(this.configPath), '.test')
        fs.writeFileSync(testFile, 'test')
        fs.unlinkSync(testFile)
        return true
      } catch {
        return false
      }
    } else {
      try {
        const testKey = 'nextdict-storage-test'
        localStorage.setItem(testKey, 'test')
        localStorage.removeItem(testKey)
        return true
      } catch {
        return false
      }
    }
  }
}