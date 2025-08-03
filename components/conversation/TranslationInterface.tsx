'use client'

import { useEffect, useCallback, useRef } from 'react'
import { TranslationProvider, TranslationResult } from '@/types'
import { ConversationView } from './ConversationView'
import { FloatingInputPanel } from './FloatingInputPanel'
import { useConversation, ConversationEntry } from '@/contexts/ConversationContext'

interface TranslationInterfaceProps {
  text: string
  onTextChange: (text: string) => void
  sourceLang: string
  onSourceLangChange: (lang: string) => void
  targetLang: string
  onTargetLangChange: (lang: string) => void
  selectedProviders: TranslationProvider[]
  onProvidersChange: (providers: TranslationProvider[]) => void
  onTranslate: () => void
  isLoading: boolean
  results: TranslationResult[]
  onRetry?: (provider: TranslationProvider) => void
  className?: string
}

export function TranslationInterface({
  text,
  onTextChange,
  sourceLang,
  onSourceLangChange,
  targetLang,
  onTargetLangChange,
  selectedProviders,
  onProvidersChange,
  onTranslate,
  isLoading,
  results,
  onRetry,
  className = ''
}: TranslationInterfaceProps) {
  const { 
    entries, 
    addEntry, 
    updateEntry, 
    clearHistory,
    stats,
    isLoaded
  } = useConversation()
  
  const currentEntryIdRef = useRef<string | null>(null)
  const lastTranslationTextRef = useRef<string>('')

  // Create new conversation entry when translation starts
  const handleTranslate = useCallback(() => {
    if (!text.trim() || selectedProviders.length === 0) return

    // Create new entry for this translation
    const entryId = addEntry(
      text.trim(),
      sourceLang,
      targetLang,
      selectedProviders,
      [] // Start with empty results
    )
    
    currentEntryIdRef.current = entryId
    lastTranslationTextRef.current = text.trim()
    
    // Trigger the actual translation
    onTranslate()
  }, [text, sourceLang, targetLang, selectedProviders, onTranslate, addEntry])

  // Update current entry with translation results
  useEffect(() => {
    if (!currentEntryIdRef.current || results.length === 0) return

    // Update the current entry with new results
    updateEntry(currentEntryIdRef.current, results)

    // If translation is complete (no loading results), clear input and reset
    const hasLoadingResults = results.some(r => r.status === 'loading')
    if (!hasLoadingResults && !isLoading) {
      // Only clear if we're still working on the same text
      if (text.trim() === lastTranslationTextRef.current) {
        onTextChange('')
      }
      currentEntryIdRef.current = null
      lastTranslationTextRef.current = ''
    }
  }, [results, isLoading, updateEntry, text, onTextChange])

  // Reset current entry if user changes text while translating
  useEffect(() => {
    if (currentEntryIdRef.current && text !== lastTranslationTextRef.current && text.trim() !== '') {
      currentEntryIdRef.current = null
      lastTranslationTextRef.current = ''
    }
  }, [text])

  // Prepare entries for display - add current loading state if needed
  const displayEntries: ConversationEntry[] = (() => {
    if (currentEntryIdRef.current && isLoading) {
      const currentEntry = entries.find(e => e.id === currentEntryIdRef.current)
      if (currentEntry) {
        // Show current entry with loading states for selected providers
        const loadingResults: TranslationResult[] = selectedProviders.map(provider => ({
          provider,
          result: '',
          status: 'loading' as const,
          processingTime: 0
        }))
        
        return entries.map(entry => 
          entry.id === currentEntryIdRef.current 
            ? { ...entry, results: loadingResults }
            : entry
        )
      }
    }
    return entries
  })()

  const handleCopy = useCallback((copiedText: string) => {
    // Copy to clipboard
    navigator.clipboard.writeText(copiedText).catch(console.error)
  }, [])

  const handleRetryProvider = useCallback((provider: TranslationProvider) => {
    onRetry?.(provider)
  }, [onRetry])

  const handleClearHistory = useCallback(() => {
    if (confirm('Are you sure you want to clear all conversation history? This action cannot be undone.')) {
      clearHistory()
    }
  }, [clearHistory])

  return (
    <div className={`flex flex-col h-full ${className}`} style={{ minHeight: 0 }}>
      {/* Conversation Area */}
      <ConversationView
        entries={displayEntries}
        onRetry={handleRetryProvider}
        onCopy={handleCopy}
        onClearHistory={handleClearHistory}
        isLoading={isLoading && !!currentEntryIdRef.current}
        stats={stats}
        className="flex-1"
      />

      {/* Fixed Input Panel */}
      <FloatingInputPanel
        text={text}
        onTextChange={onTextChange}
        sourceLang={sourceLang}
        onSourceLangChange={onSourceLangChange}
        targetLang={targetLang}
        onTargetLangChange={onTargetLangChange}
        selectedProviders={selectedProviders}
        onProvidersChange={onProvidersChange}
        onTranslate={handleTranslate}
        isLoading={isLoading}
      />
    </div>
  )
}

export default TranslationInterface