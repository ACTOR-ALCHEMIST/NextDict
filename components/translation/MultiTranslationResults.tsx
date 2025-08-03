'use client'

import { useState } from 'react'
import { TranslationResult, TranslationProvider } from '@/types'
import ProviderCard from './ProviderCard'
import { Button } from '@/components/ui/Button'
import { StatusIndicator } from '@/components/ui/StatusIndicator'

interface MultiTranslationResultsProps {
  results: TranslationResult[]
  isLoading?: boolean
  onRetry?: (provider: TranslationProvider) => void
  onRetryAll?: () => void
  showProcessingTimes?: boolean
  showMetadata?: boolean
  className?: string
}

type ViewMode = 'grid' | 'list' | 'comparison'
type SortBy = 'provider' | 'status' | 'time' | 'quality'

export function MultiTranslationResults({
  results,
  isLoading = false,
  onRetry,
  onRetryAll,
  showProcessingTimes = true,
  showMetadata = false,
  className = ''
}: MultiTranslationResultsProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [sortBy, setSortBy] = useState<SortBy>('status')
  const [showOnlySuccess, setShowOnlySuccess] = useState(false)
  const [copiedText, setCopiedText] = useState<string>('')

  // Filter and sort results
  const filteredResults = results.filter(result => 
    !showOnlySuccess || result.status === 'success'
  )

  const sortedResults = [...filteredResults].sort((a, b) => {
    switch (sortBy) {
      case 'provider':
        return a.provider.localeCompare(b.provider)
      case 'status':
        const statusOrder = { success: 0, loading: 1, error: 2, timeout: 3, idle: 4 }
        return statusOrder[a.status] - statusOrder[b.status]
      case 'time':
        return (a.processingTime || 0) - (b.processingTime || 0)
      case 'quality':
        // Sort by confidence if available, then by result length
        const aQuality = a.confidence || (a.result?.length || 0) / 1000
        const bQuality = b.confidence || (b.result?.length || 0) / 1000
        return bQuality - aQuality
      default:
        return 0
    }
  })

  // Statistics
  const stats = {
    total: results.length,
    success: results.filter(r => r.status === 'success').length,
    loading: results.filter(r => r.status === 'loading').length,
    error: results.filter(r => r.status === 'error').length,
    timeout: results.filter(r => r.status === 'timeout').length,
    avgTime: results.length > 0 
      ? results.reduce((sum, r) => sum + (r.processingTime || 0), 0) / results.length 
      : 0
  }

  const handleCopyAll = async () => {
    const successResults = results.filter(r => r.status === 'success' && r.result)
    
    if (successResults.length === 0) return

    const combinedText = successResults
      .map(r => `${r.provider.toUpperCase()}:\n${r.result}`)
      .join('\n\n---\n\n')

    try {
      await navigator.clipboard.writeText(combinedText)
      setCopiedText('all')
      setTimeout(() => setCopiedText(''), 2000)
    } catch (error) {
      console.error('Failed to copy text:', error)
    }
  }

  const handleCopyBest = async () => {
    const bestResult = sortedResults.find(r => r.status === 'success' && r.result)
    
    if (!bestResult?.result) return

    try {
      await navigator.clipboard.writeText(bestResult.result)
      setCopiedText('best')
      setTimeout(() => setCopiedText(''), 2000)
    } catch (error) {
      console.error('Failed to copy text:', error)
    }
  }

  if (results.length === 0 && !isLoading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-8 text-center ${className}`}>
        <div className="text-gray-500 dark:text-gray-400">
          <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <p className="text-lg font-medium">No translations yet</p>
          <p className="text-sm">Enter text and select providers to see translations here</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header with Stats and Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4">
        {/* Statistics */}
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Results:</span>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {stats.success}/{stats.total} successful
            </span>
          </div>
          
          {stats.loading > 0 && (
            <div className="flex items-center gap-2">
              <StatusIndicator status="loading" size="sm" />
              <span className="text-sm text-blue-600 dark:text-blue-400">
                {stats.loading} translating
              </span>
            </div>
          )}

          {stats.error > 0 && (
            <div className="flex items-center gap-2">
              <StatusIndicator status="error" size="sm" />
              <span className="text-sm text-red-600 dark:text-red-400">
                {stats.error} failed
              </span>
            </div>
          )}

          {showProcessingTimes && stats.avgTime > 0 && (
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Avg: {stats.avgTime < 1000 ? `${Math.round(stats.avgTime)}ms` : `${(stats.avgTime / 1000).toFixed(1)}s`}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-md p-1">
              {(['grid', 'list'] as ViewMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    viewMode === mode
                      ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {mode === 'grid' ? '⊞' : '☰'} {mode}
                </button>
              ))}
            </div>

            {/* Sort Options */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="text-xs border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="status">Sort by Status</option>
              <option value="provider">Sort by Provider</option>
              <option value="time">Sort by Speed</option>
              <option value="quality">Sort by Quality</option>
            </select>

            {/* Filter Toggle */}
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={showOnlySuccess}
                onChange={(e) => setShowOnlySuccess(e.target.checked)}
                className="w-3 h-3 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 dark:bg-gray-700 dark:border-gray-600"
              />
              <span className="text-gray-700 dark:text-gray-300">Success only</span>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {stats.success > 1 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyAll}
                className="text-xs"
              >
                {copiedText === 'all' ? '✓ Copied All' : 'Copy All'}
              </Button>
            )}

            {stats.success > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyBest}
                className="text-xs"
              >
                {copiedText === 'best' ? '✓ Copied Best' : 'Copy Best'}
              </Button>
            )}

            {(stats.error > 0 || stats.timeout > 0) && onRetryAll && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRetryAll}
                className="text-xs"
              >
                Retry Failed
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid/List */}
      <div className={
        viewMode === 'grid' 
          ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4'
          : 'space-y-4'
      }>
        {sortedResults.map((result) => (
          <ProviderCard
            key={result.provider}
            result={result}
            onRetry={() => onRetry?.(result.provider)}
            onCopy={(text) => setCopiedText(result.provider)}
            showProcessingTime={showProcessingTimes}
            showMetadata={showMetadata}
          />
        ))}
      </div>

      {/* Loading Placeholder for Pending Requests */}
      {isLoading && stats.loading === 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-8 text-center">
          <div className="flex items-center justify-center gap-3">
            <StatusIndicator status="loading" size="lg" showText />
            <span className="text-gray-600 dark:text-gray-400">
              Starting translation...
            </span>
          </div>
        </div>
      )}

      {/* Empty State for Filtered Results */}
      {sortedResults.length === 0 && results.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-8 text-center">
          <div className="text-gray-500 dark:text-gray-400">
            <p className="text-lg font-medium">No results match your filters</p>
            <p className="text-sm">Try adjusting your filter settings</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default MultiTranslationResults