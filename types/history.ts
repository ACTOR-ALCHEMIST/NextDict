/**
 * Translation history types and interfaces
 */

import { TranslationProvider, TranslationResult } from './index'

export interface HistoryEntry {
  id: string
  timestamp: Date
  sourceText: string
  sourceLang: string
  targetLang: string
  providers: TranslationProvider[]
  results: TranslationResult[]
  favorite?: boolean
  tags?: string[]
}

export interface HistoryFilter {
  search?: string
  sourceLang?: string
  targetLang?: string
  provider?: TranslationProvider
  favorites?: boolean
  dateRange?: {
    start: Date
    end: Date
  }
}

export interface HistoryStats {
  totalTranslations: number
  languagePairs: Record<string, number>
  providerUsage: Record<TranslationProvider, number>
  averageProcessingTime: number
  mostUsedLanguages: Array<{
    language: string
    count: number
  }>
}