'use client'

import { useState, useRef, useEffect } from 'react'
import { TranslationProvider } from '@/types'
import LanguageSelector from './LanguageSelector'
import MultiSelect from '@/components/ui/MultiSelect'
import { Button } from '@/components/ui/Button'
import { SUPPORTED_LANGUAGES, DEFAULT_PROVIDER_CONFIGS, PROVIDER_UI_CONFIG } from '@/lib/constants'

interface MultiTranslationInputProps {
  text: string
  onTextChange: (text: string) => void
  sourceLang: string
  onSourceLangChange: (lang: string) => void
  targetLang: string
  onTargetLangChange: (lang: string) => void
  selectedProviders: TranslationProvider[]
  onProvidersChange: (providers: TranslationProvider[]) => void
  onTranslate: () => void
  isLoading?: boolean
  disabled?: boolean
  className?: string
}

export function MultiTranslationInput({
  text,
  onTextChange,
  sourceLang,
  onSourceLangChange,
  targetLang,
  onTargetLangChange,
  selectedProviders,
  onProvidersChange,
  onTranslate,
  isLoading = false,
  disabled = false,
  className = ''
}: MultiTranslationInputProps) {
  const [charCount, setCharCount] = useState(text.length)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  
  const maxLength = 5000

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`
    }
  }, [text])

  // Update char count when text changes
  useEffect(() => {
    setCharCount(text.length)
  }, [text])

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value
    if (newText.length <= maxLength) {
      onTextChange(newText)
    }
  }

  const handleClear = () => {
    onTextChange('')
    textareaRef.current?.focus()
  }

  const handleSwapLanguages = () => {
    if (sourceLang === 'auto') return // Can't swap with auto-detect
    
    onSourceLangChange(targetLang)
    onTargetLangChange(sourceLang)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl/Cmd + Enter to translate
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      if (text.trim() && selectedProviders.length > 0 && !isLoading) {
        onTranslate()
      }
    }
  }

  // Prepare provider options for MultiSelect
  const providerOptions = Object.keys(DEFAULT_PROVIDER_CONFIGS).map(provider => {
    const config = DEFAULT_PROVIDER_CONFIGS[provider as TranslationProvider]
    const uiConfig = PROVIDER_UI_CONFIG[provider as TranslationProvider]
    
    return {
      value: provider,
      label: config.displayName || provider,
      description: `${config.capabilities?.maxTextLength} chars max`,
      icon: uiConfig?.icon || '🔧',
      disabled: false, // TODO: Check if provider is properly configured
    }
  })

  const canTranslate = text.trim() && selectedProviders.length > 0 && !isLoading
  const isCharLimitExceeded = charCount > maxLength
  const isNearLimit = charCount > maxLength * 0.8

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-100 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Multi-Provider Translation
        </h2>
        
        {/* Language Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          {/* Source Language */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              From
            </label>
            <LanguageSelector
              value={sourceLang}
              onChange={onSourceLangChange}
              disabled={disabled}
              excludeLanguages={sourceLang === 'auto' ? [] : [targetLang]}
            />
          </div>

          {/* Swap Button */}
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSwapLanguages}
              disabled={disabled || sourceLang === 'auto'}
              className="mt-6 p-2"
              title="Swap languages"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </Button>
          </div>

          {/* Target Language */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              To
            </label>
            <LanguageSelector
              value={targetLang}
              onChange={onTargetLangChange}
              disabled={disabled}
              excludeLanguages={['auto', sourceLang === 'auto' ? '' : sourceLang].filter(Boolean)}
            />
          </div>
        </div>

        {/* Provider Selection */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Translation Providers
          </label>
          <MultiSelect
            options={providerOptions}
            value={selectedProviders}
            onChange={(selected) => onProvidersChange(selected as TranslationProvider[])}
            placeholder="Select translation providers"
            disabled={disabled}
            maxSelections={5}
            searchable={false}
          />
        </div>
      </div>

      {/* Text Input */}
      <div className="p-4">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder="Enter text to translate..."
            disabled={disabled}
            className={`
              w-full p-3 border border-gray-300 dark:border-gray-600 
              rounded-md resize-none bg-white dark:bg-gray-700 
              text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400
              focus:ring-2 focus:ring-blue-500 focus:border-transparent
              disabled:opacity-50 disabled:cursor-not-allowed
              ${isCharLimitExceeded ? 'border-red-300 dark:border-red-600' : ''}
            `}
            rows={3}
            style={{ minHeight: '80px', maxHeight: '200px' }}
          />
          
          {/* Clear Button */}
          {text && (
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50"
              title="Clear text"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          )}
        </div>

        {/* Character Counter and Actions */}
        <div className="flex items-center justify-between mt-3">
          <div className={`text-sm ${
            isCharLimitExceeded 
              ? 'text-red-600 dark:text-red-400' 
              : isNearLimit 
                ? 'text-orange-600 dark:text-orange-400' 
                : 'text-gray-500 dark:text-gray-400'
          }`}>
            {charCount} / {maxLength}
            {isCharLimitExceeded && (
              <span className="ml-2 font-medium">Character limit exceeded</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Keyboard Shortcut Hint */}
            <span className="text-xs text-gray-400 dark:text-gray-500 hidden sm:inline">
              Ctrl+Enter to translate
            </span>

            {/* Translate Button */}
            <Button
              onClick={onTranslate}
              disabled={!canTranslate || isCharLimitExceeded}
              className="min-w-[100px]"
            >
              {isLoading ? (
                <>
                  <svg className="w-4 h-4 mr-2 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Translating...
                </>
              ) : (
                'Translate'
              )}
            </Button>
          </div>
        </div>

        {/* Provider Status Info */}
        {selectedProviders.length === 0 && (
          <div className="mt-3 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-md">
            <p className="text-sm text-orange-700 dark:text-orange-300">
              Please select at least one translation provider to continue.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default MultiTranslationInput