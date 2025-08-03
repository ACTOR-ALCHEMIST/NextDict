/**
 * Google Gemini AI translation provider
 * Supports Gemini Pro and Gemini Pro Vision models
 */

import { BaseProvider } from './BaseProvider'
import { GeminiProviderConfig } from '@/types/providers'
import { SUPPORTED_LANGUAGES, DEFAULT_CUSTOM_PROMPTS } from '../constants'

interface GeminiContent {
  parts: Array<{
    text: string
  }>
}

interface GeminiRequest {
  contents: GeminiContent[]
  generationConfig?: {
    temperature?: number
    topK?: number
    topP?: number
    maxOutputTokens?: number
    stopSequences?: string[]
  }
  safetySettings?: Array<{
    category: string
    threshold: string
  }>
}

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text: string
      }>
      role: string
    }
    finishReason: string
    index: number
    safetyRatings: Array<{
      category: string
      probability: string
    }>
  }>
  promptFeedback: {
    safetyRatings: Array<{
      category: string
      probability: string
    }>
  }
}

export class GeminiProvider extends BaseProvider {
  public config: GeminiProviderConfig

  constructor(config: GeminiProviderConfig) {
    super(config)
    this.config = config
  }

  /**
   * Perform translation using Google Gemini
   */
  protected async performTranslation(
    text: string,
    sourceLang: string,
    targetLang: string,
    customPrompt?: string
  ): Promise<{
    result: string
    confidence?: number
    metadata?: Record<string, any>
  }> {
    if (!this.config.apiKey) {
      throw new Error('Gemini API key is required')
    }

    // Get language names for better prompting
    const sourceLangName = this.getLanguageName(sourceLang)
    const targetLangName = this.getLanguageName(targetLang)

    // Prepare the prompt
    const prompt = this.buildPrompt(text, sourceLangName, targetLangName, customPrompt)

    // Prepare request body
    const requestBody: GeminiRequest = {
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: this.config.generationConfig?.temperature || 0.1,
        topK: this.config.generationConfig?.topK || 40,
        topP: this.config.generationConfig?.topP || 0.95,
        maxOutputTokens: this.config.generationConfig?.maxOutputTokens || 2048,
      },
      safetySettings: this.config.safetySettings || this.getDefaultSafetySettings(),
    }

    // Make API request with retry logic
    const response = await this.withRetry(() => this.makeGeminiRequest(requestBody))

    const result = response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || ''

    return {
      result,
      metadata: {
        model: this.config.model,
        finishReason: response.candidates?.[0]?.finishReason,
        safetyRatings: response.candidates?.[0]?.safetyRatings,
      }
    }
  }

  /**
   * Make request to Gemini API
   */
  private async makeGeminiRequest(requestBody: GeminiRequest): Promise<GeminiResponse> {
    const baseUrl = this.config.endpoint || 'https://generativelanguage.googleapis.com/v1beta'
    const endpoint = `${baseUrl}/models/${this.config.model}:generateContent?key=${this.config.apiKey}`

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`

      // Handle specific Gemini errors
      if (response.status === 400) {
        throw new Error(`Bad request: ${errorMessage}`)
      } else if (response.status === 401) {
        throw new Error('Invalid Gemini API key')
      } else if (response.status === 403) {
        throw new Error('Gemini API access forbidden')
      } else if (response.status === 429) {
        throw new Error('Rate limit exceeded')
      } else if (response.status === 500) {
        throw new Error('Gemini internal server error')
      } else {
        throw new Error(`Gemini API error: ${errorMessage}`)
      }
    }

    const responseData = await response.json()

    // Check for safety blocks
    if (responseData.candidates?.[0]?.finishReason === 'SAFETY') {
      throw new Error('Content was blocked due to safety concerns')
    }

    return responseData
  }

  /**
   * Build translation prompt based on custom template or default
   */
  private buildPrompt(
    text: string,
    sourceLangName: string,
    targetLangName: string,
    customPrompt?: string
  ): string {
    const template = customPrompt || DEFAULT_CUSTOM_PROMPTS.default

    const prompt = this.replacePromptVariables(template, {
      sourceText: text,
      sourceLang: sourceLangName,
      targetLang: targetLangName,
    })

    // Add additional instructions for Gemini
    return `${prompt}

Instructions:
- Provide only the translation, no explanations or additional text
- Maintain the original tone and style
- Preserve any formatting if present
- Ensure accuracy and naturalness in the target language`
  }

  /**
   * Get language name from language code
   */
  private getLanguageName(langCode: string): string {
    if (langCode === 'auto') {
      return 'the source language (detect automatically)'
    }

    const language = SUPPORTED_LANGUAGES.find(lang => lang.code === langCode)
    return language?.name || langCode
  }

  /**
   * Get default safety settings for Gemini
   */
  private getDefaultSafetySettings() {
    return [
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      },
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      }
    ]
  }

  /**
   * Validate Gemini API key format
   */
  validateApiKey(apiKey: string): boolean {
    // Gemini API keys are typically 39 characters long starting with 'AIza'
    const geminiKeyPattern = /^AIza[a-zA-Z0-9_-]{35}$/
    return geminiKeyPattern.test(apiKey)
  }

  /**
   * Test connection by making a simple translation request
   */
  async testConnection(): Promise<boolean> {
    try {
      if (!this.config.apiKey) {
        return false
      }

      // Test with a simple phrase
      const result = await this.performTranslation(
        'Hello',
        'en',
        'es'
      )

      return result.result.length > 0
    } catch (error: any) {
      if (error instanceof Error) {
        console.error('Gemini connection test failed:', error.message, error.stack)
      } else {
        console.error('Gemini connection test failed:', error)
      }
      return false
    }
  }

  /**
   * Check if error is retryable for Gemini
   */
  protected isRetryableError(error: Error): boolean {
    const geminiRetryableMessages = [
      'rate limit',
      'too many requests',
      'internal server error',
      'service unavailable',
      'timeout',
      'network error',
      'connection error',
      'server overloaded',
      'quota exceeded',
    ]

    const errorMessage = error.message.toLowerCase()
    return geminiRetryableMessages.some(msg => errorMessage.includes(msg))
  }

  /**
   * Get model-specific information
   */
  getModelInfo(): {
    name: string
    maxTokens: number
    inputLimit: number
    description: string
  } {
    const modelInfo: Record<string, { name: string; maxTokens: number; inputLimit: number; description: string }> = {
      'gemini-1.5-flash': {
        name: 'Gemini 1.5 Flash',
        maxTokens: 8192,
        inputLimit: 1000000,
        description: 'Fast and cost-effective model for translation tasks'
      },
      'gemini-1.5-pro': {
        name: 'Gemini 1.5 Pro',
        maxTokens: 8192,
        inputLimit: 2000000,
        description: 'Most capable model for complex translation tasks'
      },
      'gemini-1.0-pro': {
        name: 'Gemini 1.0 Pro',
        maxTokens: 2048,
        inputLimit: 30720,
        description: 'Stable model with good performance for general use'
      },
      'gemini-pro': {
        name: 'Gemini Pro',
        maxTokens: 2048,
        inputLimit: 30720,
        description: 'Original Gemini Pro model'
      },
      'gemini-pro-vision': {
        name: 'Gemini Pro Vision',
        maxTokens: 2048,
        inputLimit: 12288,
        description: 'Multimodal model for text and image understanding'
      }
    }
    return modelInfo[this.config.model] || modelInfo['gemini-1.5-flash']
  }

  /**
   * Check if the model supports vision capabilities
   */
  supportsVision(): boolean {
    return this.config.model.includes('vision')
  }

  /**
   * Get current quota usage (if available)
   */
  async getQuotaInfo(): Promise<{
    used: number
    limit: number
    resetTime?: Date
  } | null> {
    // Gemini doesn't provide quota info in the standard API
    // This would need to be implemented using Google Cloud Console APIs
    return null
  }
}