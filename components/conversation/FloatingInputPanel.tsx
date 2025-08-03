'use client'

import { useState, useRef, useEffect } from 'react'
import { TranslationProvider } from '@/types'
import { Button } from '@/components/ui/Button'
import { SUPPORTED_LANGUAGES } from '@/lib/constants'

interface FloatingInputPanelProps {
  text: string
  onTextChange: (text: string) => void
  sourceLang: string
  onSourceLangChange: (lang: string) => void
  targetLang: string
  onTargetLangChange: (lang: string) => void
  selectedProviders: TranslationProvider[]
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
  onTranslate,
  isLoading = false,
  disabled = false,
  className = ''
}: FloatingInputPanelProps) {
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

  const canTranslate = text.trim() && selectedProviders.length > 0 && !isLoading
  const isCharLimitExceeded = charCount > maxLength
  const isNearLimit = charCount > maxLength * 0.8

  return (
    <div className={`input-panel safe-area-bottom ${className}`}>
      <div className="relative max-w-4xl mx-auto">
        {/* Language Selection Bar - Mobile First */}
        <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          {/* Source Language */}
          <div className="flex-1">
            <select
              value={sourceLang}
              onChange={(e) => onSourceLangChange(e.target.value)}
              disabled={disabled}
              className="w-full text-sm font-medium bg-transparent border-none focus:outline-none text-gray-900 dark:text-white"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName || lang.name}
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <button
            onClick={handleSwapLanguages}
            disabled={disabled || sourceLang === 'auto'}
            className="mx-3 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50 transition-colors"
            title="Swap languages"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </button>

          {/* Target Language */}
          <div className="flex-1">
            <select
              value={targetLang}
              onChange={(e) => onTargetLangChange(e.target.value)}
              disabled={disabled}
              className="w-full text-sm font-medium bg-transparent border-none focus:outline-none text-gray-900 dark:text-white text-right"
            >
              {SUPPORTED_LANGUAGES.filter(lang => lang.code !== 'auto' && lang.code !== sourceLang).map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName || lang.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Input Area */}
        <div className="bg-white dark:bg-gray-800">
          {/* Text Input */}
          <div className="p-4">
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={handleTextChange}
                onKeyDown={handleKeyDown}
                placeholder="Type or paste here to translate"
                disabled={disabled}
                className={`
                  w-full resize-none bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none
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
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              )}
            </div>

            {/* Bottom Bar */}
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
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

                {/* Provider Count */}
                {selectedProviders.length > 0 && (
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {selectedProviders.length} provider{selectedProviders.length !== 1 ? 's' : ''}
                  </div>
                )}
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
                    <svg className="w-4 h-4 mr-2 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Translating...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    Translate
                  </>
                )}
              </Button>
            </div>

            {/* Provider Warning */}
            {selectedProviders.length === 0 && (
              <div className="mt-3 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg text-sm text-orange-700 dark:text-orange-300">
                Configure translation providers in Settings to get started.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default FloatingInputPanel