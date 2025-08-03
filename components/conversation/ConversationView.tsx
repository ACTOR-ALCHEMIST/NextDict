'use client'

import { useRef, useEffect } from 'react'
import { TranslationResult, TranslationProvider } from '@/types'
import { ConversationItem } from './ConversationItem'
import { ConversationEntry } from '@/contexts/ConversationContext'
import { Button } from '@/components/ui/Button'

interface ConversationViewProps {
  entries: ConversationEntry[]
  onRetry?: (provider: TranslationProvider) => void
  onCopy?: (text: string) => void
  onClearHistory?: () => void
  isLoading?: boolean
  stats?: {
    total: number
    totalTranslations: number
    successfulTranslations: number
    uniqueLanguagePairs: number
    totalCharacters: number
  }
  className?: string
}

export function ConversationView({
  entries,
  onRetry,
  onCopy,
  onClearHistory,
  isLoading = false,
  stats,
  className = ''
}: ConversationViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const isUserScrollingRef = useRef(false)

  // Auto-scroll to bottom on new entries, but only if user isn't manually scrolling
  useEffect(() => {
    const container = containerRef.current
    if (!container || isUserScrollingRef.current) return

    const scrollToBottom = () => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth'
      })
    }

    // Small delay to ensure DOM is updated
    const timer = setTimeout(scrollToBottom, 100)
    return () => clearTimeout(timer)
  }, [entries.length])

  // Track user scrolling behavior
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let scrollTimer: NodeJS.Timeout

    const handleScroll = () => {
      isUserScrollingRef.current = true
      
      // Reset the flag after user stops scrolling for 1 second
      clearTimeout(scrollTimer)
      scrollTimer = setTimeout(() => {
        isUserScrollingRef.current = false
      }, 1000)

      // If user scrolled to bottom, reset the flag immediately
      const { scrollTop, scrollHeight, clientHeight } = container
      const isAtBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 10
      if (isAtBottom) {
        isUserScrollingRef.current = false
      }
    }

    container.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      container.removeEventListener('scroll', handleScroll)
      clearTimeout(scrollTimer)
    }
  }, [])

  const handleScrollToBottom = () => {
    const container = containerRef.current
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth'
      })
      isUserScrollingRef.current = false
    }
  }

  if (entries.length === 0 && !isLoading) {
    return (
      <div className={`flex-1 flex items-center justify-center ${className}`}>
        <div className="text-center text-gray-500 dark:text-gray-400 max-w-md mx-auto px-4">
          <div className="w-16 h-16 mx-auto mb-4 opacity-50">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-full h-full">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium mb-2">Ready to translate</h3>
          <p className="text-sm">
            Enter text in the input area below and select your preferred translation providers to get started.
          </p>
          <div className="mt-4 text-xs text-gray-400 dark:text-gray-500">
            <p>Tips:</p>
            <p>• Use Ctrl+Enter to translate quickly</p>
            <p>• Select multiple providers to compare results</p>
            <p>• Your conversation history will appear here</p>
            <p>• Click the clear button to delete all history</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`chat-container ${className}`}>
      {/* Header with Stats and Clear Button */}
      {entries.length > 0 && (
        <div className="flex-shrink-0 px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
              {stats && (
                <>
                  <span>{stats.total} conversations</span>
                  <span>•</span>
                  <span>{stats.totalTranslations} translations</span>
                  <span>•</span>
                  <span>{stats.uniqueLanguagePairs} language pairs</span>
                </>
              )}
            </div>
            {onClearHistory && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearHistory}
                className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20"
                title="Clear all conversation history"
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Clear All
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Conversation Container */}
      <div
        ref={containerRef}
        className="scrollable-flex conversation-scroll custom-scrollbar no-bounce px-4 py-6 conversation-bottom-padding"
      >
        <div className="max-w-4xl mx-auto space-y-1">
          {entries.map((entry) => (
            <ConversationItem
              key={entry.id}
              sourceText={entry.sourceText}
              sourceLang={entry.sourceLang}
              targetLang={entry.targetLang}
              results={entry.results}
              timestamp={entry.timestamp}
              onRetry={onRetry}
              onCopy={onCopy}
            />
          ))}

          {/* Loading indicator for new translation */}
          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-[80%] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Starting translation...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Scroll to Bottom Button */}
      {entries.length > 3 && (
        <div className="absolute bottom-44 right-4 z-10">
          <button
            onClick={handleScrollToBottom}
            className="w-12 h-12 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 hover:scale-105"
            title="Scroll to bottom"
          >
            <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}

export default ConversationView