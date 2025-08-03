'use client'

import { useState, useRef, useEffect } from 'react'

interface MultiSelectOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
  icon?: string
}

interface MultiSelectProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (selected: string[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  maxSelections?: number
  showSelectAll?: boolean
  searchable?: boolean
}

export function MultiSelect({
  options,
  value,
  onChange,
  placeholder = 'Select options',
  disabled = false,
  className = '',
  maxSelections,
  showSelectAll = true,
  searchable = true
}: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Filter options based on search query
  const filteredOptions = options.filter(option => {
    if (!searchable || !searchQuery) return true
    
    const query = searchQuery.toLowerCase()
    return (
      option.label.toLowerCase().includes(query) ||
      option.description?.toLowerCase().includes(query) ||
      option.value.toLowerCase().includes(query)
    )
  })

  // Get selected options
  const selectedOptions = options.filter(option => value.includes(option.value))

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
    if (isOpen && searchable && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen, searchable])

  const handleToggleOption = (optionValue: string) => {
    const isSelected = value.includes(optionValue)
    
    if (isSelected) {
      // Remove from selection
      onChange(value.filter(v => v !== optionValue))
    } else {
      // Add to selection (check max limit)
      if (!maxSelections || value.length < maxSelections) {
        onChange([...value, optionValue])
      }
    }
  }

  const handleSelectAll = () => {
    const availableOptions = filteredOptions.filter(opt => !opt.disabled)
    const allValues = availableOptions.map(opt => opt.value)
    
    if (value.length === allValues.length) {
      // Deselect all
      onChange([])
    } else {
      // Select all (respecting max limit)
      const newSelection = maxSelections 
        ? allValues.slice(0, maxSelections)
        : allValues
      onChange(newSelection)
    }
  }

  const handleRemoveOption = (optionValue: string) => {
    onChange(value.filter(v => v !== optionValue))
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      setSearchQuery('')
    }
  }

  const isMaxReached = Boolean(maxSelections && value.length >= maxSelections)

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Selected Options Display */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`
          min-h-[2.5rem] w-full px-3 py-2 
          border border-gray-300 dark:border-gray-600 
          rounded-md bg-white dark:bg-gray-700 
          cursor-pointer
          hover:border-gray-400 dark:hover:border-gray-500
          focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          ${isOpen ? 'ring-2 ring-blue-500 border-transparent' : ''}
        `}
      >
        <div className="flex items-center justify-between min-h-[1.5rem]">
          <div className="flex flex-wrap gap-1 flex-1 min-w-0">
            {selectedOptions.length > 0 ? (
              selectedOptions.map((option) => (
                <span
                  key={option.value}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 text-xs rounded-md"
                >
                  {option.icon && <span>{option.icon}</span>}
                  <span className="truncate max-w-[8rem]">{option.label}</span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemoveOption(option.value)
                      }}
                      className="ml-1 hover:text-blue-600 dark:hover:text-blue-300"
                    >
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  )}
                </span>
              ))
            ) : (
              <span className="text-gray-500 dark:text-gray-400 text-sm">
                {placeholder}
              </span>
            )}
          </div>
          
          {/* Dropdown Arrow */}
          <svg
            className={`w-4 h-4 text-gray-400 transition-transform flex-shrink-0 ml-2 ${
              isOpen ? 'rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg">
          {/* Search Input */}
          {searchable && (
            <div className="p-2 border-b border-gray-200 dark:border-gray-600">
              <input
                ref={inputRef}
                type="text"
                placeholder="Search options..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}

          {/* Select All Option */}
          {showSelectAll && filteredOptions.length > 1 && (
            <div className="border-b border-gray-200 dark:border-gray-600">
              <button
                type="button"
                onClick={handleSelectAll}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-600 focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-600"
              >
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={value.length > 0 && value.length === filteredOptions.filter(opt => !opt.disabled).length}
                    readOnly
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-700 dark:bg-gray-600 dark:border-gray-500"
                  />
                </div>
                <span className="font-medium text-gray-900 dark:text-white">
                  Select All ({filteredOptions.filter(opt => !opt.disabled).length})
                </span>
              </button>
            </div>
          )}

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected = value.includes(option.value)
                const isDisabled = option.disabled || (isMaxReached && !isSelected)
                
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => !isDisabled && handleToggleOption(option.value)}
                    disabled={isDisabled}
                    className={`
                      w-full flex items-center gap-2 px-3 py-2 text-left text-sm
                      ${isDisabled 
                        ? 'opacity-50 cursor-not-allowed' 
                        : 'hover:bg-gray-100 dark:hover:bg-gray-600 focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-600'
                      }
                      ${isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''}
                    `}
                  >
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={!!isSelected}
                        readOnly
                        disabled={isDisabled}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-700 dark:bg-gray-600 dark:border-gray-500"
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {option.icon && (
                          <span className="flex-shrink-0">{option.icon}</span>
                        )}
                        <span className={`font-medium truncate ${isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-gray-900 dark:text-white'}`}>
                          {option.label}
                        </span>
                      </div>
                      {option.description && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {option.description}
                        </div>
                      )}
                    </div>
                  </button>
                )
              })
            ) : (
              <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400 text-center">
                No options found
              </div>
            )}
          </div>

          {/* Max Selection Warning */}
          {isMaxReached && (
            <div className="p-2 border-t border-gray-200 dark:border-gray-600 bg-orange-50 dark:bg-orange-900/20">
              <div className="text-xs text-orange-600 dark:text-orange-400 text-center">
                Maximum {maxSelections} selections reached
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default MultiSelect