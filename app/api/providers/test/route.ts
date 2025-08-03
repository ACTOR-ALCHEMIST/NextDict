/**
 * Provider Connection Testing API
 * POST /api/providers/test - Test individual or all provider connections
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { TranslationProvider, ApiError } from '@/types'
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
 * POST /api/providers/test
 * Test provider connections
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
      provider?: TranslationProvider
      providers?: TranslationProvider[]
      testAll?: boolean
    }
    
    try {
      body = await request.json()
    } catch (error) {
      // If no body provided, test all providers
      body = { testAll: true }
    }

    const engine = getTranslationEngine()
    const providerManager = engine.getProviderManager()

    let testResults: Record<TranslationProvider, {
      success: boolean
      error?: string
      responseTime?: number
    }> = {} as any

    // Determine which providers to test
    let providersToTest: TranslationProvider[] = []

    if (body.testAll) {
      // Test all enabled providers
      const enabledProviders = await providerManager.getEnabledProviders()
      providersToTest = enabledProviders.map(p => p.config.name)
    } else if (body.provider) {
      // Test single provider
      providersToTest = [body.provider]
    } else if (body.providers && Array.isArray(body.providers)) {
      // Test specified providers
      providersToTest = body.providers
    } else {
      return NextResponse.json(
        { 
          code: 'INVALID_REQUEST', 
          message: 'Must specify provider, providers array, or testAll=true' 
        } as ApiError,
        { status: 400 }
      )
    }

    // Validate all requested providers exist
    for (const providerName of providersToTest) {
      const provider = providerManager.getProvider(providerName)
      if (!provider) {
        return NextResponse.json(
          { 
            code: 'PROVIDER_NOT_FOUND', 
            message: `Provider ${providerName} not found` 
          } as ApiError,
          { status: 404 }
        )
      }
    }

    // Test each provider
    const testPromises = providersToTest.map(async (providerName) => {
      const provider = providerManager.getProvider(providerName)!
      const startTime = Date.now()
      
      try {
        const success = await provider.testConnection()
        const responseTime = Date.now() - startTime
        
        testResults[providerName] = {
          success,
          responseTime,
          error: success ? undefined : 'Connection test failed'
        }
      } catch (error) {
        const responseTime = Date.now() - startTime
        testResults[providerName] = {
          success: false,
          responseTime,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    })

    // Wait for all tests to complete
    await Promise.all(testPromises)

    // Calculate summary statistics
    const totalTests = Object.keys(testResults).length
    const successfulTests = Object.values(testResults).filter(r => r.success).length
    const failedTests = totalTests - successfulTests
    const averageResponseTime = totalTests > 0 
      ? Object.values(testResults).reduce((sum, r) => sum + (r.responseTime || 0), 0) / totalTests
      : 0

    const response = {
      summary: {
        total: totalTests,
        successful: successfulTests,
        failed: failedTests,
        successRate: totalTests > 0 ? (successfulTests / totalTests) * 100 : 0,
        averageResponseTime,
      },
      results: testResults,
      timestamp: new Date().toISOString(),
    }

    return NextResponse.json(response, { status: 200 })

  } catch (error) {
    console.error('Provider test API error:', error)

    return NextResponse.json(
      {
        code: 'INTERNAL_ERROR',
        message: 'Failed to test provider connections',
        details: process.env.NODE_ENV === 'development' ? {
          error: error instanceof Error ? error.message : 'Unknown error'
        } : undefined
      } as ApiError,
      { status: 500 }
    )
  }
}

/**
 * GET /api/providers/test
 * Get the last test results or current provider health status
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
    const healthStatus = await engine.getProviderHealthStatus()
    
    // Convert health status to test result format
    const testResults = Object.fromEntries(
      Object.entries(healthStatus).map(([provider, status]) => [
        provider,
        {
          success: status === 'healthy',
          error: status === 'disabled' ? 'Provider disabled' : 
                 status === 'unhealthy' ? 'Provider unhealthy' : undefined,
        }
      ])
    )

    const totalTests = Object.keys(testResults).length
    const successfulTests = Object.values(testResults).filter(r => r.success).length

    const response = {
      summary: {
        total: totalTests,
        successful: successfulTests,
        failed: totalTests - successfulTests,
        successRate: totalTests > 0 ? (successfulTests / totalTests) * 100 : 0,
      },
      results: testResults,
      timestamp: new Date().toISOString(),
      note: 'This is cached health status. Use POST to run fresh tests.'
    }

    return NextResponse.json(response, { status: 200 })

  } catch (error) {
    console.error('Provider health status API error:', error)

    return NextResponse.json(
      {
        code: 'INTERNAL_ERROR',
        message: 'Failed to get provider health status',
        details: process.env.NODE_ENV === 'development' ? {
          error: error instanceof Error ? error.message : 'Unknown error'
        } : undefined
      } as ApiError,
      { status: 500 }
    )
  }
}