'use client'

import { useState, useRef, useEffect } from 'react'
import { Language } from '@/types'
import { SUPPORTED_LANGUAGES } from '@/lib/constants'

interface LanguageSelectorProps {
  value: string
  onChange: (language: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  showFlags?: boolean
  excludeLanguages?: string[]
}

export function LanguageSelector({
  value,
  onChange,
  placeholder = 'Select language',
  disabled = false,
  className = '',
  showFlags = true,
  excludeLanguages = []
}: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Filter languages based on search query and exclusions
  const filteredLanguages = SUPPORTED_LANGUAGES.filter(lang => {
    if (excludeLanguages.includes(lang.code)) return false
    
    const query = searchQuery.toLowerCase()
    return (
      lang.name.toLowerCase().includes(query) ||
      lang.nativeName.toLowerCase().includes(query) ||
      lang.code.toLowerCase().includes(query)
    )
  })

  // Get selected language
  const selectedLanguage = SUPPORTED_LANGUAGES.find(lang => lang.code === value)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  const handleSelect = (language: Language) => {
    onChange(language.code)
    setIsOpen(false)
    setSearchQuery('')
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      setSearchQuery('')
    } else if (event.key === 'Enter' && filteredLanguages.length > 0) {
      handleSelect(filteredLanguages[0])
    }
  }

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Selected Language Display */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          w-full flex items-center justify-between px-3 py-2 
          border border-gray-300 dark:border-gray-600 
          rounded-md bg-white dark:bg-gray-700 
          text-left text-sm
          hover:border-gray-400 dark:hover:border-gray-500
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
          disabled:opacity-50 disabled:cursor-not-allowed
          ${isOpen ? 'ring-2 ring-blue-500 border-transparent' : ''}
        `}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {selectedLanguage ? (
            <>
              {showFlags && selectedLanguage.flag && (
                <span className="text-lg flex-shrink-0" aria-hidden="true">
                  {selectedLanguage.flag}
                </span>
              )}
              <span className="text-gray-900 dark:text-white truncate">
                {selectedLanguage.name}
              </span>
              {selectedLanguage.code !== 'auto' && (
                <span className="text-gray-500 dark:text-gray-400 text-xs truncate">
                  {selectedLanguage.nativeName}
                </span>
              )}
            </>
          ) : (
            <span className="text-gray-500 dark:text-gray-400 truncate">
              {placeholder}
            </span>
          )}
        </div>
        
        {/* Dropdown Arrow */}
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg">
          {/* Search Input */}
          <div className="p-2 border-b border-gray-200 dark:border-gray-600">
            <input
              ref={inputRef}
              type="text"
              placeholder="Search languages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Language Options */}
          <div className="max-h-60 overflow-y-auto">
            {filteredLanguages.length > 0 ? (
              filteredLanguages.map((language) => (
                <button
                  key={language.code}
                  type="button"
                  onClick={() => handleSelect(language)}
                  className={`
                    w-full flex items-center gap-2 px-3 py-2 text-left text-sm
                    hover:bg-gray-100 dark:hover:bg-gray-600
                    focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-600
                    ${language.code === value ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' : 'text-gray-900 dark:text-white'}
                  `}
                >
                  {showFlags && language.flag && (
                    <span className="text-lg flex-shrink-0" aria-hidden="true">
                      {language.flag}
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{language.name}</span>
                      {language.code !== 'auto' && (
                        <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          ({language.code})
                        </span>
                      )}
                    </div>
                    {language.code !== 'auto' && language.nativeName !== language.name && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {language.nativeName}
                      </div>
                    )}
                  </div>
                  
                  {/* Selected Indicator */}
                  {language.code === value && (
                    <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </button>
              ))
            ) : (
              <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400 text-center">
                No languages found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default LanguageSelector