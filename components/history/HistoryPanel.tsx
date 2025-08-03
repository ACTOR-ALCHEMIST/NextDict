'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { HistoryEntry, HistoryFilter } from '@/types/history'
import { TranslationProvider } from '@/types'
import { SUPPORTED_LANGUAGES } from '@/lib/constants'
import { HistoryItem } from './HistoryItem'
import { HistoryStats } from './HistoryStats'

interface HistoryPanelProps {
  history: HistoryEntry[]
  filter: HistoryFilter
  onFilterChange: (filter: HistoryFilter) => void
  onToggleFavorite: (id: string) => void
  onRemoveEntry: (id: string) => void
  onAddTag: (id: string, tag: string) => void
  onRemoveTag: (id: string, tag: string) => void
  onClearHistory: () => void
  onExportHistory: () => void
  onRepeatTranslation: (entry: HistoryEntry) => void
  stats: any
  className?: string
}

export function HistoryPanel({
  history,
  filter,
  onFilterChange,
  onToggleFavorite,
  onRemoveEntry,
  onAddTag,
  onRemoveTag,
  onClearHistory,
  onExportHistory,
  onRepeatTranslation,
  stats,
  className = ''
}: HistoryPanelProps) {
  const [activeTab, setActiveTab] = useState<'history' | 'stats'>('history')
  const [searchTerm, setSearchTerm] = useState(filter.search || '')

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    onFilterChange({ ...filter, search: value || undefined })
  }

  const clearFilters = () => {
    setSearchTerm('')
    onFilterChange({})
  }

  const hasActiveFilters = Object.keys(filter).some(key => 
    filter[key as keyof HistoryFilter] !== undefined
  )

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header */}
      <div className="border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center justify-between p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Translation History
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onExportHistory}
              className="text-gray-600 dark:text-gray-400"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export
            </Button>
            {history.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearHistory}
                className="text-red-600 dark:text-red-400"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 dark:border-gray-700">
          <button
            onClick={() => setActiveTab('history')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'history'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            History ({history.length})
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'stats'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            Statistics
          </button>
        </div>
      </div>

      {activeTab === 'history' && (
        <>
          {/* Filters */}
          <div className="p-6 border-b border-gray-100 dark:border-gray-700 space-y-4">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search translations..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-4">
              {/* Language Filters */}
              <select
                value={filter.sourceLang || ''}
                onChange={(e) => onFilterChange({
                  ...filter,
                  sourceLang: e.target.value || undefined
                })}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              >
                <option value="">All source languages</option>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>{lang.name}</option>
                ))}
              </select>

              <select
                value={filter.targetLang || ''}
                onChange={(e) => onFilterChange({
                  ...filter,
                  targetLang: e.target.value || undefined
                })}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
              >
                <option value="">All target languages</option>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>{lang.name}</option>
                ))}
              </select>

              {/* Favorites Filter */}
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={filter.favorites || false}
                  onChange={(e) => onFilterChange({
                    ...filter,
                    favorites: e.target.checked || undefined
                  })}
                  className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Favorites only
                </span>
              </label>

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          </div>

          {/* History List */}
          <div className="max-h-96 overflow-y-auto">
            {history.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No translations found
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {hasActiveFilters 
                    ? 'Try adjusting your filters or search terms'
                    : 'Start translating to build your history'
                  }
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-700">
                {history.map((entry) => (
                  <HistoryItem
                    key={entry.id}
                    entry={entry}
                    onToggleFavorite={onToggleFavorite}
                    onRemove={onRemoveEntry}
                    onAddTag={onAddTag}
                    onRemoveTag={onRemoveTag}
                    onRepeat={onRepeatTranslation}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'stats' && (
        <HistoryStats stats={stats} />
      )}
    </div>
  )
}

export default HistoryPanel