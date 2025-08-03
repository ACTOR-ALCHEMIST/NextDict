/**
 * Translation API Route - Handles multi-provider translation requests
 * POST /api/translate - Translate text using multiple providers
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { TranslationRequest, TranslationResponse, ApiError } from '@/types'
import { TranslationEngine } from '@/lib/translation-engine'

// Global translation engine instance
let translationEngine: TranslationEngine | null = null

function getTranslationEngine(): TranslationEngine {
  if (!translationEngine) {
    translationEngine = new TranslationEngine()
  }
  return translationEngine
}

/**
 * POST /api/translate
 * Translate text using multiple translation providers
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
    let body: TranslationRequest
    try {
      body = await request.json()
    } catch (error) {
      return NextResponse.json(
        { 
          code: 'INVALID_JSON', 
          message: 'Invalid JSON in request body',
          details: { error: error instanceof Error ? error.message : 'Unknown error' }
        } as ApiError,
        { status: 400 }
      )
    }

    // Validate required fields
    if (!body.text || typeof body.text !== 'string') {
      return NextResponse.json(
        { 
          code: 'MISSING_TEXT', 
          message: 'Text field is required and must be a string' 
        } as ApiError,
        { status: 400 }
      )
    }

    if (!body.sourceLang || typeof body.sourceLang !== 'string') {
      return NextResponse.json(
        { 
          code: 'MISSING_SOURCE_LANG', 
          message: 'sourceLang field is required and must be a string' 
        } as ApiError,
        { status: 400 }
      )
    }

    if (!body.targetLang || typeof body.targetLang !== 'string') {
      return NextResponse.json(
        { 
          code: 'MISSING_TARGET_LANG', 
          message: 'targetLang field is required and must be a string' 
        } as ApiError,
        { status: 400 }
      )
    }

    // Get translation engine
    const engine = getTranslationEngine()

    // Perform translation
    const translationResponse: TranslationResponse = await engine.translate(body)

    // Return successful response
    return NextResponse.json(translationResponse, { status: 200 })

  } catch (error) {
    console.error('Translation API error:', error)

    // Handle known validation errors
    if (error instanceof Error && error.message.includes('Unsupported')) {
      return NextResponse.json(
        {
          code: 'UNSUPPORTED_LANGUAGE',
          message: error.message,
        } as ApiError,
        { status: 400 }
      )
    }

    if (error instanceof Error && error.message.includes('exceeds maximum')) {
      return NextResponse.json(
        {
          code: 'TEXT_TOO_LONG',
          message: error.message,
        } as ApiError,
        { status: 400 }
      )
    }

    if (error instanceof Error && error.message.includes('cannot be empty')) {
      return NextResponse.json(
        {
          code: 'EMPTY_TEXT',
          message: error.message,
        } as ApiError,
        { status: 400 }
      )
    }

    // Generic server error
    return NextResponse.json(
      {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error occurred during translation',
        details: process.env.NODE_ENV === 'development' ? {
          error: error instanceof Error ? error.message : 'Unknown error'
        } : undefined
      } as ApiError,
      { status: 500 }
    )
  }
}

/**
 * GET /api/translate
 * Get translation system status and capabilities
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

    // Get system status
    const [providerHealth, usageStats, cacheStats] = await Promise.all([
      engine.getProviderHealthStatus(),
      engine.getUsageStats(),
      Promise.resolve(engine.getCacheStats())
    ])

    const supportedLanguages = engine.getSupportedLanguages()

    const response = {
      status: 'healthy',
      supportedLanguages: supportedLanguages.map(lang => ({
        code: lang.code,
        name: lang.name,
        nativeName: lang.nativeName,
        flag: lang.flag,
      })),
      providers: providerHealth,
      usage: usageStats,
      cache: cacheStats,
      timestamp: new Date().toISOString(),
    }

    return NextResponse.json(response, { status: 200 })

  } catch (error) {
    console.error('Translation status API error:', error)

    return NextResponse.json(
      {
        code: 'INTERNAL_ERROR',
        message: 'Failed to get translation system status',
        details: process.env.NODE_ENV === 'development' ? {
          error: error instanceof Error ? error.message : 'Unknown error'
        } : undefined
      } as ApiError,
      { status: 500 }
    )
  }
}

/**
 * OPTIONS /api/translate
 * Handle CORS preflight requests
 */
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}