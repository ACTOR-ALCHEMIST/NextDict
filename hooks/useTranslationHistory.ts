/**
 * Custom hook for managing translation history
 * Provides persistent storage and history management features
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { HistoryEntry, HistoryFilter, HistoryStats } from '@/types/history'
import { TranslationProvider, TranslationResult } from '@/types'
import { useLocalStorage } from './useLocalStorage'
import { SUPPORTED_LANGUAGES } from '@/lib/constants'

const MAX_HISTORY_ENTRIES = 1000

export function useTranslationHistory() {
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>('nextdict-history', [])
  const [filter, setFilter] = useState<HistoryFilter>({})

  // Add new translation to history
  const addToHistory = useCallback((
    sourceText: string,
    sourceLang: string,
    targetLang: string,
    providers: TranslationProvider[],
    results: TranslationResult[]
  ) => {
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      sourceText: sourceText.trim(),
      sourceLang,
      targetLang,
      providers,
      results,
      favorite: false,
      tags: []
    }

    setHistory(prev => {
      const newHistory = [entry, ...prev]
      // Keep only the most recent entries
      return newHistory.slice(0, MAX_HISTORY_ENTRIES)
    })

    return entry.id
  }, [setHistory])

  // Remove entry from history
  const removeFromHistory = useCallback((id: string) => {
    setHistory(prev => prev.filter(entry => entry.id !== id))
  }, [setHistory])

  // Toggle favorite status
  const toggleFavorite = useCallback((id: string) => {
    setHistory(prev => prev.map(entry =>
      entry.id === id ? { ...entry, favorite: !entry.favorite } : entry
    ))
  }, [setHistory])

  // Add tag to entry
  const addTag = useCallback((id: string, tag: string) => {
    setHistory(prev => prev.map(entry =>
      entry.id === id 
        ? { ...entry, tags: [...(entry.tags || []), tag].filter((t, i, arr) => arr.indexOf(t) === i) }
        : entry
    ))
  }, [setHistory])

  // Remove tag from entry
  const removeTag = useCallback((id: string, tag: string) => {
    setHistory(prev => prev.map(entry =>
      entry.id === id
        ? { ...entry, tags: (entry.tags || []).filter(t => t !== tag) }
        : entry
    ))
  }, [setHistory])

  // Clear all history
  const clearHistory = useCallback(() => {
    setHistory([])
  }, [setHistory])

  // Get filtered history
  const filteredHistory = useCallback(() => {
    return history.filter(entry => {
      // Search filter
      if (filter.search) {
        const searchTerm = filter.search.toLowerCase()
        const matchesText = entry.sourceText.toLowerCase().includes(searchTerm) ||
          entry.results.some(result => 
            result.result?.toLowerCase().includes(searchTerm)
          )
        const matchesTags = entry.tags?.some(tag => 
          tag.toLowerCase().includes(searchTerm)
        )
        if (!matchesText && !matchesTags) return false
      }

      // Language filters
      if (filter.sourceLang && entry.sourceLang !== filter.sourceLang) return false
      if (filter.targetLang && entry.targetLang !== filter.targetLang) return false

      // Provider filter
      if (filter.provider && !entry.providers.includes(filter.provider)) return false

      // Favorites filter
      if (filter.favorites && !entry.favorite) return false

      // Date range filter
      if (filter.dateRange) {
        const entryDate = new Date(entry.timestamp)
        if (entryDate < filter.dateRange.start || entryDate > filter.dateRange.end) {
          return false
        }
      }

      return true
    })
  }, [history, filter])

  // Get history statistics
  const getStats = useCallback((): HistoryStats => {
    const filteredEntries = filteredHistory()
    
    const languagePairs: Record<string, number> = {}
    const providerUsage: Record<TranslationProvider, number> = {} as Record<TranslationProvider, number>
    const processingTimes: number[] = []
    const languageCount: Record<string, number> = {}

    filteredEntries.forEach(entry => {
      // Language pairs
      const pair = `${entry.sourceLang}-${entry.targetLang}`
      languagePairs[pair] = (languagePairs[pair] || 0) + 1

      // Provider usage
      entry.providers.forEach(provider => {
        providerUsage[provider] = (providerUsage[provider] || 0) + 1
      })

      // Processing times
      entry.results.forEach(result => {
        if (result.processingTime) {
          processingTimes.push(result.processingTime)
        }
      })

      // Language usage
      languageCount[entry.sourceLang] = (languageCount[entry.sourceLang] || 0) + 1
      languageCount[entry.targetLang] = (languageCount[entry.targetLang] || 0) + 1
    })

    const averageProcessingTime = processingTimes.length > 0
      ? processingTimes.reduce((sum, time) => sum + time, 0) / processingTimes.length
      : 0

    const mostUsedLanguages = Object.entries(languageCount)
      .map(([language, count]) => ({ language, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    return {
      totalTranslations: filteredEntries.length,
      languagePairs,
      providerUsage,
      averageProcessingTime,
      mostUsedLanguages
    }
  }, [filteredHistory])

  // Export history as JSON
  const exportHistory = useCallback(() => {
    const dataStr = JSON.stringify(history, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    
    const link = document.createElement('a')
    link.href = url
    link.download = `nextdict-history-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [history])

  // Import history from JSON
  const importHistory = useCallback((file: File) => {
    return new Promise<void>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const importedHistory = JSON.parse(e.target?.result as string) as HistoryEntry[]
          
          // Validate imported data
          if (!Array.isArray(importedHistory)) {
            throw new Error('Invalid history format')
          }

          // Merge with existing history, avoiding duplicates
          setHistory(prev => {
            const existingIds = new Set(prev.map(entry => entry.id))
            const newEntries = importedHistory.filter(entry => !existingIds.has(entry.id))
            const merged = [...prev, ...newEntries]
            return merged.slice(0, MAX_HISTORY_ENTRIES)
          })

          resolve()
        } catch (error) {
          reject(new Error('Failed to parse history file'))
        }
      }
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  }, [setHistory])

  return {
    // Data
    history: filteredHistory(),
    allHistory: history,
    filter,
    stats: getStats(),

    // Actions
    addToHistory,
    removeFromHistory,
    toggleFavorite,
    addTag,
    removeTag,
    clearHistory,
    setFilter,
    exportHistory,
    importHistory,

    // Utils
    hasHistory: history.length > 0,
    totalEntries: history.length
  }
}

export default useTranslationHistory