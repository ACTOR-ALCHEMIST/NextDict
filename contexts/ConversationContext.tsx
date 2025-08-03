/**
 * Conversation Context - Global state management for chat history
 * Simple React Context API solution that's beginner-friendly
 */

'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { TranslationResult, TranslationProvider } from '@/types'

// Types
export interface ConversationEntry {
  id: string
  sourceText: string
  sourceLang: string
  targetLang: string
  results: TranslationResult[]
  timestamp: Date
  providers: TranslationProvider[]
}

interface ConversationStats {
  total: number
  totalTranslations: number
  successfulTranslations: number
  uniqueLanguagePairs: number
  totalCharacters: number
}

interface ConversationContextType {
  // State
  entries: ConversationEntry[]
  isLoaded: boolean
  stats: ConversationStats
  
  // Actions
  addEntry: (
    sourceText: string,
    sourceLang: string,
    targetLang: string,
    providers: TranslationProvider[],
    results?: TranslationResult[]
  ) => string
  updateEntry: (entryId: string, results: TranslationResult[]) => void
  removeEntry: (entryId: string) => void
  clearHistory: () => void
  exportHistory: () => void
  importHistory: (file: File) => Promise<void>
}

// Context
const ConversationContext = createContext<ConversationContextType | undefined>(undefined)

// Constants
const STORAGE_KEY = 'nextdict-conversation-history'
const STORAGE_VERSION = '1.0'
const MAX_ENTRIES = 100

// Provider Component
interface ConversationProviderProps {
  children: ReactNode
}

export function ConversationProvider({ children }: ConversationProviderProps) {
  const [entries, setEntries] = useState<ConversationEntry[]>([])
  const [isLoaded, setIsLoaded] = useState(false)

  // Load data from localStorage on mount
  useEffect(() => {
    const loadFromStorage = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY)
        if (stored) {
          const data = JSON.parse(stored)
          
          // Validate data structure
          if (validateStorageData(data)) {
            const history = data.entries.map((entry: any) => ({
              ...entry,
              timestamp: new Date(entry.timestamp)
            }))
            setEntries(history)
            console.log(`✅ Loaded ${history.length} conversation entries from storage`)
          } else {
            console.warn('⚠️ Invalid storage data format, starting fresh')
            // Don't clear storage here, just start with empty state
          }
        } else {
          console.log('📝 No conversation history found, starting fresh')
        }
      } catch (error) {
        console.error('❌ Failed to load conversation history:', error)
        // On error, start with empty state but don't clear storage
      } finally {
        setIsLoaded(true) // Always mark as loaded
      }
    }

    loadFromStorage()
  }, [])

  // Save to localStorage whenever entries change (but only after initial load)
  useEffect(() => {
    if (!isLoaded) return // Don't save until we've loaded initial data

    try {
      const dataToSave = {
        version: STORAGE_VERSION,
        timestamp: new Date().toISOString(),
        entries: entries.map(entry => ({
          ...entry,
          timestamp: entry.timestamp.toISOString()
        }))
      }
      
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave))
      console.log(`💾 Saved ${entries.length} conversation entries to storage`)
    } catch (error) {
      console.error('❌ Failed to save conversation history:', error)
      // Could show a toast notification here
    }
  }, [entries, isLoaded])

  // Validate storage data format
  const validateStorageData = (data: any): boolean => {
    if (!data || typeof data !== 'object') return false
    if (!Array.isArray(data.entries)) return false
    
    // Check if entries have required fields
    return data.entries.every((entry: any) => 
      entry.id && 
      entry.sourceText && 
      entry.sourceLang && 
      entry.targetLang && 
      entry.timestamp &&
      Array.isArray(entry.results) &&
      Array.isArray(entry.providers)
    )
  }

  // Add new conversation entry
  const addEntry = useCallback((
    sourceText: string,
    sourceLang: string,
    targetLang: string,
    providers: TranslationProvider[],
    results: TranslationResult[] = []
  ): string => {
    const newEntry: ConversationEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
      sourceText: sourceText.trim(),
      sourceLang,
      targetLang,
      providers,
      results,
      timestamp: new Date()
    }

    setEntries(prev => {
      const updated = [...prev, newEntry]
      // Keep only the most recent entries
      if (updated.length > MAX_ENTRIES) {
        return updated.slice(-MAX_ENTRIES)
      }
      return updated
    })

    console.log(`➕ Added new conversation entry: "${sourceText.slice(0, 30)}..."`)
    return newEntry.id
  }, [])

  // Update existing entry with translation results
  const updateEntry = useCallback((entryId: string, results: TranslationResult[]) => {
    setEntries(prev => prev.map(entry => 
      entry.id === entryId 
        ? { ...entry, results: [...results] }
        : entry
    ))
    console.log(`🔄 Updated conversation entry: ${entryId}`)
  }, [])

  // Remove specific entry
  const removeEntry = useCallback((entryId: string) => {
    setEntries(prev => prev.filter(entry => entry.id !== entryId))
    console.log(`🗑️ Removed conversation entry: ${entryId}`)
  }, [])

  // Clear all history
  const clearHistory = useCallback(() => {
    setEntries([])
    try {
      localStorage.removeItem(STORAGE_KEY)
      console.log('🧹 Cleared all conversation history')
    } catch (error) {
      console.error('Failed to clear storage:', error)
    }
  }, [])

  // Export conversation history as JSON file
  const exportHistory = useCallback(() => {
    const exportData = {
      version: STORAGE_VERSION,
      timestamp: new Date().toISOString(),
      entries: entries.map(entry => ({
        ...entry,
        timestamp: entry.timestamp.toISOString()
      }))
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json'
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `nextdict-conversations-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    console.log('📤 Exported conversation history')
  }, [entries])

  // Import conversation history from JSON file
  const importHistory = useCallback((file: File): Promise<void> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string)
          if (validateStorageData(data)) {
            const importedEntries = data.entries.map((entry: any) => ({
              ...entry,
              timestamp: new Date(entry.timestamp)
            }))
            setEntries(prev => [...prev, ...importedEntries])
            console.log(`📥 Imported ${importedEntries.length} conversation entries`)
            resolve()
          } else {
            reject(new Error('Invalid file format'))
          }
        } catch (error) {
          reject(error)
        }
      }
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  }, [])

  // Calculate statistics
  const stats: ConversationStats = {
    total: entries.length,
    totalTranslations: entries.reduce((sum, entry) => sum + entry.results.length, 0),
    successfulTranslations: entries.reduce((sum, entry) => 
      sum + entry.results.filter(r => r.status === 'success').length, 0
    ),
    uniqueLanguagePairs: new Set(entries.map(entry => `${entry.sourceLang}-${entry.targetLang}`)).size,
    totalCharacters: entries.reduce((sum, entry) => sum + entry.sourceText.length, 0)
  }

  const contextValue: ConversationContextType = {
    // State
    entries,
    isLoaded,
    stats,
    
    // Actions
    addEntry,
    updateEntry,
    removeEntry,
    clearHistory,
    exportHistory,
    importHistory
  }

  return (
    <ConversationContext.Provider value={contextValue}>
      {children}
    </ConversationContext.Provider>
  )
}

// Custom hook to use the conversation context
export function useConversation() {
  const context = useContext(ConversationContext)
  if (context === undefined) {
    throw new Error('useConversation must be used within a ConversationProvider')
  }
  return context
}

// Export types for use in other components
export type { ConversationContextType, ConversationStats }