/**
 * Translation Providers API Route
 * GET /api/providers - Get available translation providers
 * POST /api/providers - Update provider configurations
 * POST /api/providers/test - Test provider connections
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { TranslationProvider, ApiError } from '@/types'
import { ProviderConfig } from '@/types/providers'
import { TranslationEngine } from '@/lib/translation-engine'
import { DEFAULT_PROVIDER_CONFIGS, PROVIDER_UI_CONFIG } from '@/lib/constants'

// Global translation engine instance
let translationEngine: TranslationEngine | null = null

function getTranslationEngine(): TranslationEngine {
  if (!translationEngine) {
    translationEngine = new TranslationEngine()
  }
  return translationEngine
}

/**
 * GET /api/providers
 * Get all available translation providers with their configurations
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json(
        { code: 'UNAUTHORIZED', message: 'Authentication required' } as ApiError,
        { status: 401 }
      )
    }

    const engine = getTranslationEngine()
    const providerManager = engine.getProviderManager()

    // Get all providers with their status
    const providers = Array.from(providerManager.providers.entries()).map(([name, provider]) => {
      const uiConfig = PROVIDER_UI_CONFIG[name] || {
        icon: '🔧',
        color: '#666666',
        bgColor: '#f5f5f5',
      }

      return {
        name,
        displayName: provider.config.displayName,
        enabled: provider.config.enabled,
        status: provider.status,
        capabilities: provider.config.capabilities,
        hasApiKey: !!provider.config.apiKey,
        ui: uiConfig,
        // Don't expose actual API keys
        config: {
          ...provider.config,
          apiKey: provider.config.apiKey ? '***' : undefined,
        }
      }
    })

    return NextResponse.json({
      providers,
      defaults: Object.fromEntries(
        Object.entries(DEFAULT_PROVIDER_CONFIGS).map(([key, config]) => [
          key,
          {
            ...config,
            ui: PROVIDER_UI_CONFIG[key as TranslationProvider],
          }
        ])
      ),
    }, { status: 200 })

  } catch (error) {
    console.error('Providers API error:', error)

    return NextResponse.json(
      {
        code: 'INTERNAL_ERROR',
        message: 'Failed to get provider information',
        details: process.env.NODE_ENV === 'development' ? {
          error: error instanceof Error ? error.message : 'Unknown error'
        } : undefined
      } as ApiError,
      { status: 500 }
    )
  }
}

/**
 * POST /api/providers
 * Update provider configurations
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json(
        { code: 'UNAUTHORIZED', message: 'Authentication required' } as ApiError,
        { status: 401 }
      )
    }

    // Parse request body
    let body: {
      provider: TranslationProvider
      config: Partial<ProviderConfig>
    }
    
    try {
      body = await request.json()
    } catch (error) {
      return NextResponse.json(
        { 
          code: 'INVALID_JSON', 
          message: 'Invalid JSON in request body' 
        } as ApiError,
        { status: 400 }
      )
    }

    if (!body.provider || !body.config) {
      return NextResponse.json(
        { 
          code: 'MISSING_FIELDS', 
          message: 'Provider name and config are required' 
        } as ApiError,
        { status: 400 }
      )
    }

    const engine = getTranslationEngine()
    const providerManager = engine.getProviderManager()

    // Validate provider exists
    const existingProvider = providerManager.getProvider(body.provider)
    if (!existingProvider) {
      return NextResponse.json(
        { 
          code: 'PROVIDER_NOT_FOUND', 
          message: `Provider ${body.provider} not found` 
        } as ApiError,
        { status: 404 }
      )
    }

    // Validate API key if provided
    if (body.config.apiKey && existingProvider.validateApiKey) {
      const isValidKey = existingProvider.validateApiKey(body.config.apiKey)
      if (!isValidKey) {
        return NextResponse.json(
          { 
            code: 'INVALID_API_KEY', 
            message: `Invalid API key format for ${body.provider}` 
          } as ApiError,
          { status: 400 }
        )
      }
    }

    // Update provider configuration
    const updated = providerManager.updateProviderConfig(body.provider, body.config)
    
    if (!updated) {
      return NextResponse.json(
        { 
          code: 'UPDATE_FAILED', 
          message: 'Failed to update provider configuration' 
        } as ApiError,
        { status: 500 }
      )
    }

    // Get updated provider info
    const updatedProvider = providerManager.getProvider(body.provider)!
    
    return NextResponse.json({
      success: true,
      provider: {
        name: body.provider,
        displayName: updatedProvider.config.displayName,
        enabled: updatedProvider.config.enabled,
        status: updatedProvider.status,
        hasApiKey: !!updatedProvider.config.apiKey,
      }
    }, { status: 200 })

  } catch (error) {
    console.error('Provider update API error:', error)

    return NextResponse.json(
      {
        code: 'INTERNAL_ERROR',
        message: 'Failed to update provider configuration',
        details: process.env.NODE_ENV === 'development' ? {
          error: error instanceof Error ? error.message : 'Unknown error'
        } : undefined
      } as ApiError,
      { status: 500 }
    )
  }
}