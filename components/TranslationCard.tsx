'use client'

import { useState } from 'react'
import { Button } from './ui/Button'

interface TranslationCardProps {
  onTranslate?: (text: string) => void
}

export function TranslationCard({ onTranslate }: TranslationCardProps) {
  const [inputText, setInputText] = useState('')
  const [translatedText, setTranslatedText] = useState('')

  const handleTranslate = () => {
    if (onTranslate) {
      onTranslate(inputText)
    } else {
      setTranslatedText(`Translated: ${inputText}`)
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-full max-w-2xl">
      <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
        Translation
      </h2>
      <div className="space-y-4">
        <div>
          <label
            htmlFor="input-text"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
          >
            Enter text to translate
          </label>
          <textarea
            id="input-text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
            rows={3}
            placeholder="Enter your text here..."
          />
        </div>
        <Button onClick={handleTranslate} className="w-full">
          Translate
        </Button>
        {translatedText && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Translation
            </label>
            <div className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 dark:text-white">
              {translatedText}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}