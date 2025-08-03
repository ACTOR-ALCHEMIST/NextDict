/**
 * OpenAI GPT-based translation provider
 * Supports GPT-4, GPT-4-turbo, and GPT-3.5-turbo models
 */

import { BaseProvider } from './BaseProvider'
import { OpenAIProviderConfig } from '@/types/providers'
import { SUPPORTED_LANGUAGES, DEFAULT_CUSTOM_PROMPTS } from '../constants'

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string
    }
    finish_reason: string
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export class OpenAIProvider extends BaseProvider {
  public config: OpenAIProviderConfig

  constructor(config: OpenAIProviderConfig) {
    super(config)
    this.config = config
  }

  /**
   * Perform translation using OpenAI GPT models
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
      throw new Error('OpenAI API key is required')
    }

    // Get language names for better prompting
    const sourceLangName = this.getLanguageName(sourceLang)
    const targetLangName = this.getLanguageName(targetLang)

    // Prepare the prompt
    const prompt = this.buildPrompt(text, sourceLangName, targetLangName, customPrompt)
    
    // Prepare messages
    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content: this.config.systemPrompt || 'You are a professional translator. Provide accurate, natural translations while preserving the original meaning and tone.'
      },
      {
        role: 'user',
        content: prompt
      }
    ]

    // Make API request with retry logic
    const response = await this.withRetry(() => this.makeOpenAIRequest(messages))
    
    return {
      result: response.choices[0]?.message?.content?.trim() || '',
      metadata: {
        model: this.config.model,
        tokens: response.usage,
        finishReason: response.choices[0]?.finish_reason,
      }
    }
  }

  /**
   * Make request to OpenAI API
   */
  private async makeOpenAIRequest(messages: OpenAIMessage[]): Promise<OpenAIResponse> {
    const endpoint = this.config.endpoint || 'https://api.openai.com/v1/chat/completions'
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`,
    }

    // Add organization header if provided
    if (this.config.organizationId) {
      headers['OpenAI-Organization'] = this.config.organizationId
    }

    const body = {
      model: this.config.model,
      messages,
      temperature: this.config.temperature,
      max_tokens: 2000,
      top_p: 1,
      frequency_penalty: 0,
      presence_penalty: 0,
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`
      
      // Handle specific OpenAI errors
      if (response.status === 401) {
        throw new Error('Invalid OpenAI API key')
      } else if (response.status === 429) {
        throw new Error('Rate limit exceeded')
      } else if (response.status === 400) {
        throw new Error(`Bad request: ${errorMessage}`)
      } else {
        throw new Error(`OpenAI API error: ${errorMessage}`)
      }
    }

    return response.json()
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
    
    return this.replacePromptVariables(template, {
      sourceText: text,
      sourceLang: sourceLangName,
      targetLang: targetLangName,
    })
  }

  /**
   * Get language name from language code
   */
  private getLanguageName(langCode: string): string {
    if (langCode === 'auto') {
      return 'the source language'
    }
    
    const language = SUPPORTED_LANGUAGES.find(lang => lang.code === langCode)
    return language?.name || langCode
  }

  /**
   * Validate OpenAI API key format
   */
  validateApiKey(apiKey: string): boolean {
    // OpenAI API keys start with 'sk-' followed by various patterns
    // New format: sk-proj-... (project keys) or sk-... (older format)
    // Length varies but should be at least 20 characters after 'sk-'
    const openaiKeyPattern = /^sk-[a-zA-Z0-9_-]{20,}$/
    return openaiKeyPattern.test(apiKey)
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
    } catch (error) {
      console.error('OpenAI connection test failed:', error)
      return false
    }
  }

  /**
   * Check if error is retryable for OpenAI
   */
  protected isRetryableError(error: Error): boolean {
    const openaiRetryableMessages = [
      'rate limit',
      'too many requests',
      'service unavailable',
      'internal server error',
      'timeout',
      'network error',
      'connection error',
      'server overloaded',
    ]
    
    const errorMessage = error.message.toLowerCase()
    return openaiRetryableMessages.some(msg => errorMessage.includes(msg))
  }

  /**
   * Get model-specific configuration
   */
  getModelInfo(): {
    name: string
    maxTokens: number
    costPer1kTokens: number
    description: string
  } {
    const modelInfo = {
      'gpt-4o': {
        name: 'GPT-4o',
        maxTokens: 128000,
        costPer1kTokens: 0.005,
        description: 'Latest multimodal model with improved reasoning and speed'
      },
      'gpt-4o-mini': {
        name: 'GPT-4o Mini',
        maxTokens: 128000,
        costPer1kTokens: 0.00015,
        description: 'Fast and affordable model for simple translation tasks'
      },
      'gpt-4-turbo': {
        name: 'GPT-4 Turbo',
        maxTokens: 128000,
        costPer1kTokens: 0.01,
        description: 'Previous generation high-performance model'
      },
      'gpt-4': {
        name: 'GPT-4',
        maxTokens: 8192,
        costPer1kTokens: 0.03,
        description: 'Original GPT-4 model with strong reasoning'
      },
      'gpt-3.5-turbo': {
        name: 'GPT-3.5 Turbo',
        maxTokens: 16385,
        costPer1kTokens: 0.0015,
        description: 'Fast and economical for most translations'
      }
    }

    return modelInfo[this.config.model] || modelInfo['gpt-4o-mini']
  }

  /**
   * Estimate cost for translation
   */
  estimateCost(textLength: number): number {
    const modelInfo = this.getModelInfo()
    const estimatedTokens = Math.ceil(textLength * 1.3) // Rough estimate
    return (estimatedTokens / 1000) * modelInfo.costPer1kTokens
  }
}