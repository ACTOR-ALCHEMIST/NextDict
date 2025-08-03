'use client'

import { useState } from 'react'
import { TranslationResult } from '@/types'
import { StatusIndicator, StatusIcon } from '@/components/ui/StatusIndicator'
import { Button } from '@/components/ui/Button'
import { PROVIDER_UI_CONFIG } from '@/lib/constants'

interface ProviderCardProps {
  result: TranslationResult
  onRetry?: () => void
  onCopy?: (text: string) => void
  showProcessingTime?: boolean
  showMetadata?: boolean
  className?: string
}

export function ProviderCard({
  result,
  onRetry,
  onCopy,
  showProcessingTime = true,
  showMetadata = false,
  className = ''
}: ProviderCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isCopied, setIsCopied] = useState(false)
  
  const uiConfig = PROVIDER_UI_CONFIG[result.provider] || {
    icon: '🔧',
    color: '#666666',
    bgColor: '#f5f5f5',
  }

  const handleCopy = async () => {
    if (!result.result) return
    
    try {
      await navigator.clipboard.writeText(result.result)
      setIsCopied(true)
      onCopy?.(result.result)
      
      // Reset copied state after 2 seconds
      setTimeout(() => setIsCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy text:', error)
    }
  }

  const formatProcessingTime = (time?: number) => {
    if (!time) return 'N/A'
    if (time < 1000) return `${time}ms`
    return `${(time / 1000).toFixed(1)}s`
  }

  const getStatusColor = () => {
    switch (result.status) {
      case 'success': return 'border-green-200 dark:border-green-800'
      case 'error': return 'border-red-200 dark:border-red-800'
      case 'loading': return 'border-blue-200 dark:border-blue-800'
      case 'timeout': return 'border-orange-200 dark:border-orange-800'
      default: return 'border-gray-200 dark:border-gray-700'
    }
  }

  return (
    <div className={`
      bg-white dark:bg-gray-800 rounded-lg border-2 ${getStatusColor()}
      shadow-sm hover:shadow-md transition-shadow duration-200
      ${className}
    `}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-3">
          {/* Provider Icon */}
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
            style={{ backgroundColor: uiConfig.color }}
          >
            {uiConfig.icon}
          </div>
          
          {/* Provider Name & Status */}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-gray-900 dark:text-white">
                {result.provider.charAt(0).toUpperCase() + result.provider.slice(1)}
              </h3>
              <StatusIndicator status={result.status} size="sm" />
            </div>
            
            {/* Processing Time */}
            {showProcessingTime && result.processingTime && (
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {formatProcessingTime(result.processingTime)}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Copy Button */}
          {result.status === 'success' && result.result && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              {isCopied ? (
                <>
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Copied
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy
                </>
              )}
            </Button>
          )}

          {/* Retry Button */}
          {(result.status === 'error' || result.status === 'timeout') && onRetry && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onRetry}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Retry
            </Button>
          )}

          {/* Expand Button for Metadata */}
          {showMetadata && result.metadata && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <svg 
                className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {result.status === 'loading' && (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-3">
              <StatusIcon status="loading" size="lg" />
              <span className="text-gray-600 dark:text-gray-400">
                Translating...
              </span>
            </div>
          </div>
        )}

        {result.status === 'success' && result.result && (
          <div className="space-y-3">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="text-gray-900 dark:text-white leading-relaxed">
                {result.result}
              </p>
            </div>
            
            {/* Confidence Score */}
            {result.confidence && (
              <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <span>Confidence:</span>
                <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${result.confidence * 100}%` }}
                  />
                </div>
                <span>{Math.round(result.confidence * 100)}%</span>
              </div>
            )}
          </div>
        )}

        {result.status === 'error' && (
          <div className="flex items-center gap-3 py-4">
            <StatusIcon status="error" size="md" />
            <div>
              <p className="text-red-600 dark:text-red-400 font-medium">
                Translation failed
              </p>
              {result.error && (
                <p className="text-sm text-red-500 dark:text-red-300">
                  {result.error}
                </p>
              )}
            </div>
          </div>
        )}

        {result.status === 'timeout' && (
          <div className="flex items-center gap-3 py-4">
            <StatusIcon status="timeout" size="md" />
            <div>
              <p className="text-orange-600 dark:text-orange-400 font-medium">
                Translation timed out
              </p>
              <p className="text-sm text-orange-500 dark:text-orange-300">
                The request took too long to complete
              </p>
            </div>
          </div>
        )}

        {/* Expanded Metadata */}
        {isExpanded && result.metadata && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Metadata
            </h4>
            <div className="bg-gray-50 dark:bg-gray-900 rounded-md p-3">
              <pre className="text-xs text-gray-600 dark:text-gray-400 overflow-x-auto">
                {JSON.stringify(result.metadata, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ProviderCard