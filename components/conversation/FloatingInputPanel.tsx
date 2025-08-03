'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { TranslationProvider } from '@/types'
import { Button } from '@/components/ui/Button'
import { SUPPORTED_LANGUAGES, DEFAULT_PROVIDER_CONFIGS, PROVIDER_UI_CONFIG } from '@/lib/constants'

interface FloatingInputPanelProps {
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

export function FloatingInputPanel({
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
}: FloatingInputPanelProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [charCount, setCharCount] = useState(text.length)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  
  const maxLength = 5000

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`
    }
  }, [text])

  // 简单的固定高度管理 - 移除复杂的动态计算

  // Update char count
  useEffect(() => {
    setCharCount(text.length)
  }, [text])

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value
    if (newText.length <= maxLength) {
      onTextChange(newText)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      if (text.trim() && selectedProviders.length > 0 && !isLoading) {
        onTranslate()
      }
    }
  }

  const handleSwapLanguages = () => {
    if (sourceLang === 'auto') return
    onSourceLangChange(targetLang)
    onTargetLangChange(sourceLang)
  }

  const toggleProvider = (provider: TranslationProvider) => {
    if (selectedProviders.includes(provider)) {
      onProvidersChange(selectedProviders.filter(p => p !== provider))
    } else {
      onProvidersChange([...selectedProviders, provider])
    }
  }

  const canTranslate = text.trim() && selectedProviders.length > 0 && !isLoading
  const isCharLimitExceeded = charCount > maxLength
  const isNearLimit = charCount > maxLength * 0.8

  const getLanguageName = (code: string) => {
    const lang = SUPPORTED_LANGUAGES.find(l => l.code === code)
    return lang?.name || code
  }

  return (
    <div className={`input-panel safe-area-bottom border-t border-gray-200 dark:border-gray-700 ${className}`}>
      
      {/* Content */}
      <div className="relative max-w-4xl mx-auto p-4">
        {/* Advanced Controls */}
        {showAdvanced && (
          <div className="mb-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            {/* Language Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  From
                </label>
                <select
                  value={sourceLang}
                  onChange={(e) => onSourceLangChange(e.target.value)}
                  disabled={disabled}
                  className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-center items-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSwapLanguages}
                  disabled={disabled || sourceLang === 'auto'}
                  className="p-1"
                  title="Swap languages"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </Button>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  To
                </label>
                <select
                  value={targetLang}
                  onChange={(e) => onTargetLangChange(e.target.value)}
                  disabled={disabled}
                  className="w-full text-sm border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {SUPPORTED_LANGUAGES.filter(lang => lang.code !== 'auto' && lang.code !== sourceLang).map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Provider Selection */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                Translation Providers
              </label>
              <div className="flex flex-wrap gap-2">
                {Object.keys(DEFAULT_PROVIDER_CONFIGS).map(provider => {
                  const config = DEFAULT_PROVIDER_CONFIGS[provider as TranslationProvider]
                  const uiConfig = PROVIDER_UI_CONFIG[provider as TranslationProvider]
                  const isSelected = selectedProviders.includes(provider as TranslationProvider)
                  
                  return (
                    <button
                      key={provider}
                      onClick={() => toggleProvider(provider as TranslationProvider)}
                      disabled={disabled}
                      className={`provider-chip ${
                        isSelected ? 'provider-chip-selected' : 'provider-chip-unselected'
                      }`}
                    >
                      <span 
                        className="w-3 h-3 rounded-full flex items-center justify-center text-white text-xs"
                        style={{ backgroundColor: uiConfig?.color || '#666666' }}
                      >
                        {uiConfig?.icon || '🔧'}
                      </span>
                      {config.displayName || provider}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Main Input Area */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-lg">
          {/* Compact Language Display */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span>{getLanguageName(sourceLang)}</span>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              <span>{getLanguageName(targetLang)}</span>
              {selectedProviders.length > 0 && (
                <>
                  <span className="text-gray-400">•</span>
                  <span>{selectedProviders.length} provider{selectedProviders.length !== 1 ? 's' : ''}</span>
                </>
              )}
            </div>
            
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              title="Toggle advanced settings"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>

          {/* Text Input */}
          <div className="p-3">
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={handleTextChange}
                onKeyDown={handleKeyDown}
                placeholder="Enter text to translate..."
                disabled={disabled}
                className={`
                  input-field ios-input-fix
                  ${isCharLimitExceeded ? 'text-red-600 dark:text-red-400' : ''}
                `}
                rows={1}
                style={{ 
                  minHeight: '24px', 
                  maxHeight: '120px',
                  fontSize: '16px' // Prevent zoom on iOS
                }}
              />
              
              {/* Clear Button */}
              {text && (
                <button
                  type="button"
                  onClick={() => onTextChange('')}
                  disabled={disabled}
                  className="absolute top-1 right-1 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50"
                  title="Clear text"
                >
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              )}
            </div>

            {/* Bottom Bar */}
            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-3">
                {/* Character Counter */}
                <div className={`text-xs ${
                  isCharLimitExceeded 
                    ? 'text-red-600 dark:text-red-400' 
                    : isNearLimit 
                      ? 'text-orange-600 dark:text-orange-400' 
                      : 'text-gray-500 dark:text-gray-400'
                }`}>
                  {charCount}/{maxLength}
                </div>

                {/* Keyboard Shortcut Hint */}
                <div className="hidden sm:block text-xs text-gray-400 dark:text-gray-500">
                  Ctrl+Enter to send
                </div>
              </div>

              {/* Send Button */}
              <Button
                onClick={onTranslate}
                disabled={!canTranslate || isCharLimitExceeded}
                size="sm"
                className="min-w-[80px]"
              >
                {isLoading ? (
                  <>
                    <svg className="w-3 h-3 mr-1 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Sending...
                  </>
                ) : (
                  <>
                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    Send
                  </>
                )}
              </Button>
            </div>

            {/* Provider Warning */}
            {selectedProviders.length === 0 && (
              <div className="mt-2 p-2 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded text-xs text-orange-700 dark:text-orange-300">
                Please select at least one translation provider in the settings above.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default FloatingInputPanel