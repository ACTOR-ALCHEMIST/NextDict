/**
 * Custom hook for managing multi-provider translation state
 * Handles parallel translation requests and state management
 */

'use client'

import { useState, useCallback, useRef } from 'react'
import { TranslationProvider, TranslationRequest, TranslationResponse, TranslationResult } from '@/types'

interface UseTranslationState {
  isLoading: boolean
  results: TranslationResult[]
  error: string | null
  lastRequest: TranslationRequest | null
}

interface UseTranslationOptions {
  debounceMs?: number
  autoTranslate?: boolean
  defaultProviders?: TranslationProvider[]
}

export function useTranslation(options: UseTranslationOptions = {}) {
  const {
    debounceMs = 500,
    autoTranslate = false,
    defaultProviders = ['openai', 'gemini']
  } = options

  const [state, setState] = useState<UseTranslationState>({
    isLoading: false,
    results: [],
    error: null,
    lastRequest: null
  })

  const debounceRef = useRef<NodeJS.Timeout>()
  const abortControllerRef = useRef<AbortController>()

  const translate = useCallback(async (request: TranslationRequest) => {
    // Cancel any existing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Create new abort controller
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    setState(prev => ({
      ...prev,
      isLoading: true,
      error: null,
      lastRequest: request
    }))

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal: abortController.signal
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `HTTP ${response.status}`)
      }

      const result: TranslationResponse = await response.json()

      // Check if request was aborted
      if (abortController.signal.aborted) {
        return
      }

      setState(prev => ({
        ...prev,
        isLoading: false,
        results: result.results,
        error: result.error || null
      }))

      return result

    } catch (error) {
      // Ignore abort errors
      if (error instanceof Error && error.name === 'AbortError') {
        return
      }

      const errorMessage = error instanceof Error ? error.message : 'Translation failed'
      
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage
      }))

      throw error
    }
  }, [])

  const translateDebounced = useCallback((request: TranslationRequest) => {
    // Clear existing debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    // Set new debounce
    debounceRef.current = setTimeout(() => {
      translate(request)
    }, debounceMs)
  }, [translate, debounceMs])

  const retryProvider = useCallback(async (provider: TranslationProvider) => {
    if (!state.lastRequest) return

    const request: TranslationRequest = {
      ...state.lastRequest,
      providers: [provider]
    }

    setState(prev => ({
      ...prev,
      results: prev.results.map(result => 
        result.provider === provider 
          ? { ...result, status: 'loading' as const }
          : result
      )
    }))

    try {
      const response = await translate(request)
      if (response && response.results.length > 0) {
        const newResult = response.results[0]
        setState(prev => ({
          ...prev,
          results: prev.results.map(result =>
            result.provider === provider ? newResult : result
          )
        }))
      }
    } catch (error) {
      // Error already handled in translate function
    }
  }, [state.lastRequest, translate])

  const retryAll = useCallback(() => {
    if (!state.lastRequest) return
    translate(state.lastRequest)
  }, [state.lastRequest, translate])

  const clear = useCallback(() => {
    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Clear debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    setState({
      isLoading: false,
      results: [],
      error: null,
      lastRequest: null
    })
  }, [])

  const updateResults = useCallback((updater: (results: TranslationResult[]) => TranslationResult[]) => {
    setState(prev => ({
      ...prev,
      results: updater(prev.results)
    }))
  }, [])

  // Cleanup on unmount
  const cleanup = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
  }, [])

  return {
    // State
    isLoading: state.isLoading,
    results: state.results,
    error: state.error,
    lastRequest: state.lastRequest,
    
    // Actions
    translate,
    translateDebounced,
    retryProvider,
    retryAll,
    clear,
    updateResults,
    cleanup,
    
    // Stats
    stats: {
      total: state.results.length,
      success: state.results.filter(r => r.status === 'success').length,
      loading: state.results.filter(r => r.status === 'loading').length,
      error: state.results.filter(r => r.status === 'error').length,
      timeout: state.results.filter(r => r.status === 'timeout').length,
    }
  }
}