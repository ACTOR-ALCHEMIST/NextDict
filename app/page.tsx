'use client'

import { useState, useEffect } from 'react'
import { useUser, SignedIn, SignedOut } from '@clerk/nextjs'
import { SignInButton, GoogleSignInButton } from '@/components/auth/SignInButton'
import { UserButton } from '@/components/auth/UserButton'
import { TranslationInterface } from '@/components/conversation/TranslationInterface'
import { ProviderSettings } from '@/components/settings/ProviderSettings'
import { HistoryPanel } from '@/components/history/HistoryPanel'
import { Button } from '@/components/ui/Button'
import { useTranslation } from '@/hooks/useTranslation'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { useTranslationHistory } from '@/hooks/useTranslationHistory'
import { ConversationProvider } from '@/contexts/ConversationContext'
import { TranslationProvider } from '@/types'

interface UserPreferences {
  sourceLang: string
  targetLang: string
  selectedProviders: TranslationProvider[]
  showProcessingTimes: boolean
  showMetadata: boolean
}

const defaultPreferences: UserPreferences = {
  sourceLang: 'auto',
  targetLang: 'en',
  selectedProviders: ['openai'],
  showProcessingTimes: true,
  showMetadata: false
}

export default function Home() {
  const { user, isLoaded } = useUser()
  const [showSettings, setShowSettings] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [text, setText] = useState('')
  
  // User preferences stored in localStorage
  const [preferences, setPreferences] = useLocalStorage<UserPreferences>(
    'nextdict-preferences',
    defaultPreferences
  )

  // Translation hook
  const {
    isLoading,
    results,
    error,
    translate,
    retryProvider,
    retryAll,
    clear,
    stats
  } = useTranslation()

  // History hook
  const {
    history,
    filter,
    stats: historyStats,
    addToHistory,
    removeFromHistory,
    toggleFavorite,
    addTag,
    removeTag,
    clearHistory,
    setFilter,
    exportHistory,
    importHistory
  } = useTranslationHistory()

  // Auto-open settings if no providers are configured
  useEffect(() => {
    if (isLoaded && user && preferences.selectedProviders.length === 0) {
      setShowSettings(true)
    }
  }, [isLoaded, user, preferences.selectedProviders.length])

  const handleTranslate = async () => {
    if (!text.trim() || preferences.selectedProviders.length === 0) return

    try {
      const result = await translate({
        text: text.trim(),
        sourceLang: preferences.sourceLang,
        targetLang: preferences.targetLang,
        providers: preferences.selectedProviders,
      })

      // Add to history after successful translation
      if (result?.results && result.results.length > 0) {
        addToHistory(
          text.trim(),
          preferences.sourceLang,
          preferences.targetLang,
          preferences.selectedProviders,
          result.results
        )
      }
    } catch (error) {
      console.error('Translation failed:', error)
    }
  }

  const updatePreference = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    setPreferences(prev => ({ ...prev, [key]: value }))
  }

  const handleRepeatTranslation = (entry: any) => {
    setText(entry.sourceText)
    updatePreference('sourceLang', entry.sourceLang)
    updatePreference('targetLang', entry.targetLang)
    updatePreference('selectedProviders', entry.providers)
    setShowHistory(false)
  }

  return (
    <ConversationProvider>
      <div className="full-height flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 z-40 flex-shrink-0">
        <div className="container mx-auto px-4 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">N</span>
                </div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  NextDict
                </h1>
              </div>
              
              {/* Stats */}
              <SignedIn>
                {stats.total > 0 && (
                  <div className="hidden sm:flex items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
                    <span>{stats.success}/{stats.total} successful</span>
                    {stats.loading > 0 && (
                      <span className="text-blue-600 dark:text-blue-400">
                        {stats.loading} translating...
                      </span>
                    )}
                  </div>
                )}
              </SignedIn>
            </div>

            <div className="flex items-center gap-2">
              <SignedIn>
                {/* History Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHistory(!showHistory)}
                  className="text-gray-600 dark:text-gray-400"
                  title="View history"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </Button>

                {/* Settings Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSettings(!showSettings)}
                  className="text-gray-600 dark:text-gray-400"
                  title="Settings"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </Button>

                {/* Clear Button */}
                {(text || results.length > 0) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setText('')
                      clear()
                    }}
                    className="text-gray-600 dark:text-gray-400"
                    title="Clear"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </Button>
                )}

                <UserButton afterSignOutUrl="/" />
              </SignedIn>
              <SignedOut>
                <SignInButton />
              </SignedOut>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 relative" style={{ minHeight: 0 }}>
        <SignedOut>
          <div className="h-full flex items-center justify-center p-4">
            <div className="max-w-lg mx-auto text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <span className="text-white font-bold text-2xl">N</span>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                NextDict
              </h1>
              <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
                Multi-provider translation platform powered by AI
              </p>
              
              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                  <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Lightning fast parallel translations</span>
                </div>
                <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                  <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Multiple AI providers (OpenAI, Gemini, DeepL)</span>
                </div>
                <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                  <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>48 languages with auto-detection</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Sign In to Get Started
                </h2>
                <div className="space-y-3">
                  <GoogleSignInButton className="w-full" />
                  <div className="text-center text-sm text-gray-500 dark:text-gray-400">
                    or
                  </div>
                  <SignInButton className="w-full">
                    Sign In with Email
                  </SignInButton>
                </div>
              </div>
            </div>
          </div>
        </SignedOut>

        <SignedIn>
          {/* Settings Panel Overlay */}
          {showSettings && (
            <div className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <ProviderSettings 
                  onClose={() => setShowSettings(false)}
                  selectedProviders={preferences.selectedProviders}
                  onProvidersChange={(providers) => updatePreference('selectedProviders', providers)}
                />
              </div>
            </div>
          )}

          {/* History Panel Overlay */}
          {showHistory && (
            <div className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto">
                <HistoryPanel
                  history={history}
                  filter={filter}
                  onFilterChange={setFilter}
                  onToggleFavorite={toggleFavorite}
                  onRemoveEntry={removeFromHistory}
                  onAddTag={addTag}
                  onRemoveTag={removeTag}
                  onClearHistory={clearHistory}
                  onExportHistory={exportHistory}
                  onRepeatTranslation={handleRepeatTranslation}
                  stats={historyStats}
                />
              </div>
            </div>
          )}

          {/* Translation Interface */}
          {!showSettings && !showHistory && (
            <TranslationInterface
              text={text}
              onTextChange={setText}
              sourceLang={preferences.sourceLang}
              onSourceLangChange={(lang) => updatePreference('sourceLang', lang)}
              targetLang={preferences.targetLang}
              onTargetLangChange={(lang) => updatePreference('targetLang', lang)}
              selectedProviders={preferences.selectedProviders}
              onTranslate={handleTranslate}
              isLoading={isLoading}
              results={results}
              onRetry={retryProvider}
              className="absolute inset-0"
            />
          )}
        </SignedIn>
      </div>
      </div>
    </ConversationProvider>
  )
}