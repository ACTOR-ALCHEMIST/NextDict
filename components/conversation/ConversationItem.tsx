'use client'

import { useState } from 'react'
import { TranslationResult, TranslationProvider } from '@/types'
import { LANGUAGE_MAP, PROVIDER_UI_CONFIG } from '@/lib/constants'
import { Button } from '@/components/ui/Button'
import { StatusIndicator } from '@/components/ui/StatusIndicator'

interface ConversationItemProps {
  sourceText: string
  sourceLang: string
  targetLang: string
  results: TranslationResult[]
  timestamp: Date
  onRetry?: (provider: TranslationProvider) => void
  onCopy?: (text: string) => void
  className?: string
}

export function ConversationItem({
  sourceText,
  sourceLang,
  targetLang,
  results,
  timestamp,
  onRetry,
  onCopy,
  className = ''
}: ConversationItemProps) {
  const [copiedText, setCopiedText] = useState<string>('')

  const handleCopy = async (text: string, provider?: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedText(provider || 'source')
      onCopy?.(text)
      setTimeout(() => setCopiedText(''), 2000)
    } catch (error) {
      console.error('Failed to copy text:', error)
    }
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const getLanguageName = (code: string) => {
    return LANGUAGE_MAP[code] || code
  }

  const successResults = results.filter(r => r.status === 'success' && r.result)
  const loadingResults = results.filter(r => r.status === 'loading')
  const errorResults = results.filter(r => r.status === 'error')

  return (
    <div className={`mb-8 chat-bubble ${className}`}>
      {/* User Input Bubble */}
      <div className="flex justify-end mb-4">
        <div className="chat-bubble-user">
          <div className="flex items-center gap-2 mb-2 text-xs opacity-90">
            <span>{getLanguageName(sourceLang)} → {getLanguageName(targetLang)}</span>
            <span>•</span>
            <span>{formatTime(timestamp)}</span>
          </div>
          <p className="text-bubble">{sourceText}</p>
          <button
            onClick={() => handleCopy(sourceText)}
            className="mt-2 text-xs text-blue-100 hover:text-white opacity-75 hover:opacity-100 transition-opacity"
          >
            {copiedText === 'source' ? '✓ Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* AI Responses */}
      <div className="space-y-3">
        {/* Successful Results */}
        {successResults.map((result) => {
          const config = PROVIDER_UI_CONFIG[result.provider]
          return (
            <div key={result.provider} className="flex justify-start">
              <div className="chat-bubble-ai">
                {/* Provider Header */}
                <div className="flex items-center gap-2 mb-2">
                  <div 
                    className="w-5 h-5 rounded-full flex items-center justify-center text-xs text-white"
                    style={{ backgroundColor: config?.color || '#666666' }}
                  >
                    {config?.icon || '🔧'}
                  </div>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                    {result.provider}
                  </span>
                  {result.processingTime && (
                    <>
                      <span className="text-gray-400">•</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {result.processingTime < 1000 
                          ? `${Math.round(result.processingTime)}ms` 
                          : `${(result.processingTime / 1000).toFixed(1)}s`
                        }
                      </span>
                    </>
                  )}
                  {result.confidence && (
                    <>
                      <span className="text-gray-400">•</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {Math.round(result.confidence * 100)}% confidence
                      </span>
                    </>
                  )}
                </div>

                {/* Translation Result */}
                <p className="text-bubble text-gray-900 dark:text-white mb-2">
                  {result.result}
                </p>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(result.result!, result.provider)}
                    className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
                  >
                    {copiedText === result.provider ? '✓ Copied' : 'Copy'}
                  </button>
                  {onRetry && (
                    <button
                      onClick={() => onRetry(result.provider)}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {/* Loading Results */}
        {loadingResults.map((result) => {
          const config = PROVIDER_UI_CONFIG[result.provider]
          return (
            <div key={result.provider} className="flex justify-start">
              <div className="max-w-[80%] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div 
                    className="w-5 h-5 rounded-full flex items-center justify-center text-xs text-white"
                    style={{ backgroundColor: config?.color || '#666666' }}
                  >
                    {config?.icon || '🔧'}
                  </div>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                    {result.provider}
                  </span>
                  <StatusIndicator status="loading" size="sm" />
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Translating...</span>
                </div>
              </div>
            </div>
          )
        })}

        {/* Error Results */}
        {errorResults.map((result) => {
          const config = PROVIDER_UI_CONFIG[result.provider]
          return (
            <div key={result.provider} className="flex justify-start">
              <div className="chat-bubble-error">
                <div className="flex items-center gap-2 mb-2">
                  <div 
                    className="w-5 h-5 rounded-full flex items-center justify-center text-xs text-white"
                    style={{ backgroundColor: config?.color || '#666666' }}
                  >
                    {config?.icon || '🔧'}
                  </div>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                    {result.provider}
                  </span>
                  <StatusIndicator status="error" size="sm" />
                </div>
                <p className="text-sm text-red-700 dark:text-red-300 mb-2">
                  {result.error || 'Translation failed'}
                </p>
                {onRetry && (
                  <button
                    onClick={() => onRetry(result.provider)}
                    className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default ConversationItem