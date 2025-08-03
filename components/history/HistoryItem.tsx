'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { HistoryEntry } from '@/types/history'
import { LANGUAGE_MAP, PROVIDER_UI_CONFIG } from '@/lib/constants'

interface HistoryItemProps {
  entry: HistoryEntry
  onToggleFavorite: (id: string) => void
  onRemove: (id: string) => void
  onAddTag: (id: string, tag: string) => void
  onRemoveTag: (id: string, tag: string) => void
  onRepeat: (entry: HistoryEntry) => void
}

export function HistoryItem({
  entry,
  onToggleFavorite,
  onRemove,
  onAddTag,
  onRemoveTag,
  onRepeat
}: HistoryItemProps) {
  const [showDetails, setShowDetails] = useState(false)
  const [newTag, setNewTag] = useState('')
  const [isAddingTag, setIsAddingTag] = useState(false)

  const formatTimestamp = (timestamp: Date) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } else if (diffDays === 1) {
      return 'Yesterday'
    } else if (diffDays < 7) {
      return `${diffDays} days ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  const handleAddTag = () => {
    if (newTag.trim()) {
      onAddTag(entry.id, newTag.trim())
      setNewTag('')
      setIsAddingTag(false)
    }
  }

  const getSuccessfulResults = () => {
    return entry.results.filter(result => result.status === 'success')
  }

  const successfulResults = getSuccessfulResults()

  return (
    <div className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
      <div className="flex items-start justify-between">
        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {/* Source Text */}
          <div className="mb-2">
            <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2">
              {entry.sourceText}
            </p>
          </div>

          {/* Language Info */}
          <div className="flex items-center gap-4 mb-2 text-sm text-gray-600 dark:text-gray-400">
            <span>
              {LANGUAGE_MAP[entry.sourceLang] || entry.sourceLang} → {LANGUAGE_MAP[entry.targetLang] || entry.targetLang}
            </span>
            <span>{formatTimestamp(entry.timestamp)}</span>
            <span>{successfulResults.length}/{entry.results.length} successful</span>
          </div>

          {/* Tags */}
          {entry.tags && entry.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {entry.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-full text-xs"
                >
                  {tag}
                  <button
                    onClick={() => onRemoveTag(entry.id, tag)}
                    className="hover:text-blue-900 dark:hover:text-blue-200"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Providers */}
          <div className="flex items-center gap-2 mb-2">
            {entry.providers.map((provider) => {
              const uiConfig = PROVIDER_UI_CONFIG[provider]
              const result = entry.results.find(r => r.provider === provider)
              
              return (
                <div
                  key={provider}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs ${
                    result?.status === 'success'
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                      : result?.status === 'error'
                      ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <span>{uiConfig?.icon || '🔧'}</span>
                  <span>{provider}</span>
                </div>
              )
            })}
          </div>

          {/* Best Translation Preview */}
          {successfulResults.length > 0 && (
            <div className="mt-2">
              <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
                {successfulResults[0].result}
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 ml-4">
          {/* Favorite Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onToggleFavorite(entry.id)}
            className={entry.favorite ? 'text-yellow-500' : 'text-gray-400'}
          >
            <svg className="w-4 h-4" fill={entry.favorite ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </Button>

          {/* Details Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDetails(!showDetails)}
            className="text-gray-400"
          >
            <svg 
              className={`w-4 h-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </Button>

          {/* Repeat Translation */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRepeat(entry)}
            className="text-gray-400"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </Button>

          {/* Delete */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemove(entry.id)}
            className="text-red-400 hover:text-red-600"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </Button>
        </div>
      </div>

      {/* Expanded Details */}
      {showDetails && (
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-600">
          {/* All Translation Results */}
          <div className="space-y-3">
            {entry.results.map((result, index) => {
              const uiConfig = PROVIDER_UI_CONFIG[result.provider]
              
              return (
                <div
                  key={`${result.provider}-${index}`}
                  className="p-3 border border-gray-200 dark:border-gray-600 rounded-lg"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span>{uiConfig?.icon || '🔧'}</span>
                      <span className="font-medium text-sm text-gray-900 dark:text-white">
                        {result.provider}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        result.status === 'success'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                          : result.status === 'error'
                          ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                      }`}>
                        {result.status}
                      </span>
                    </div>
                    {result.processingTime && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {result.processingTime}ms
                      </span>
                    )}
                  </div>
                  
                  {result.status === 'success' && result.result ? (
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {result.result}
                    </p>
                  ) : result.status === 'error' && result.error ? (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      Error: {result.error}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No result available
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {/* Add Tag */}
          <div className="mt-4 flex items-center gap-2">
            {!isAddingTag ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsAddingTag(true)}
                className="text-blue-600 dark:text-blue-400"
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add tag
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                  placeholder="Enter tag name"
                  className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  autoFocus
                />
                <Button variant="ghost" size="sm" onClick={handleAddTag}>
                  Add
                </Button>
                <Button variant="ghost" size="sm" onClick={() => {
                  setIsAddingTag(false)
                  setNewTag('')
                }}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default HistoryItem