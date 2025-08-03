'use client'

import { HistoryStats as StatsType } from '@/types/history'
import { LANGUAGE_MAP, PROVIDER_UI_CONFIG } from '@/lib/constants'

interface HistoryStatsProps {
  stats: StatsType
}

export function HistoryStats({ stats }: HistoryStatsProps) {
  const formatProcessingTime = (ms: number) => {
    return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`
  }

  const getTopLanguagePairs = () => {
    return Object.entries(stats.languagePairs)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([pair, count]) => {
        const [source, target] = pair.split('-')
        return {
          pair,
          source: LANGUAGE_MAP[source] || source,
          target: LANGUAGE_MAP[target] || target,
          count
        }
      })
  }

  const getProviderStats = () => {
    return Object.entries(stats.providerUsage)
      .sort(([, a], [, b]) => b - a)
      .map(([provider, count]) => ({
        provider,
        count,
        percentage: stats.totalTranslations > 0 ? (count / stats.totalTranslations) * 100 : 0,
        config: PROVIDER_UI_CONFIG[provider as keyof typeof PROVIDER_UI_CONFIG]
      }))
  }

  const topLanguagePairs = getTopLanguagePairs()
  const providerStats = getProviderStats()

  return (
    <div className="p-6 space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {stats.totalTranslations}
          </div>
          <div className="text-sm text-blue-700 dark:text-blue-300">
            Total Translations
          </div>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
            {Object.keys(stats.languagePairs).length}
          </div>
          <div className="text-sm text-green-700 dark:text-green-300">
            Language Pairs
          </div>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            {formatProcessingTime(stats.averageProcessingTime)}
          </div>
          <div className="text-sm text-purple-700 dark:text-purple-300">
            Avg. Processing Time
          </div>
        </div>
      </div>

      {/* Top Language Pairs */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Most Used Language Pairs
        </h3>
        <div className="space-y-3">
          {topLanguagePairs.length > 0 ? (
            topLanguagePairs.map(({ pair, source, target, count }) => (
              <div key={pair} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    {source} → {target}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {count} translations
                  </div>
                  <div className="w-20 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{
                        width: `${Math.max((count / topLanguagePairs[0].count) * 100, 10)}%`
                      }}
                    />
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              No translation data available
            </p>
          )}
        </div>
      </div>

      {/* Provider Usage */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Provider Usage
        </h3>
        <div className="space-y-3">
          {providerStats.length > 0 ? (
            providerStats.map(({ provider, count, percentage, config }) => (
              <div key={provider} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm"
                       style={{ backgroundColor: config?.color || '#666666' }}>
                    {config?.icon || '🔧'}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                      {provider}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {percentage.toFixed(1)}% of translations
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {count} uses
                  </div>
                  <div className="w-20 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className="h-2 rounded-full"
                      style={{
                        backgroundColor: config?.color || '#666666',
                        width: `${Math.max(percentage, 5)}%`
                      }}
                    />
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              No provider usage data available
            </p>
          )}
        </div>
      </div>

      {/* Most Used Languages */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Most Used Languages
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {stats.mostUsedLanguages.length > 0 ? (
            stats.mostUsedLanguages.slice(0, 10).map(({ language, count }) => (
              <div key={language} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                <span className="text-sm text-gray-900 dark:text-white">
                  {LANGUAGE_MAP[language] || language}
                </span>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {count}
                </span>
              </div>
            ))
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm col-span-2">
              No language usage data available
            </p>
          )}
        </div>
      </div>

      {/* Data Summary */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex">
          <svg className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <div className="ml-3">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              Statistics are calculated from your translation history. 
              {stats.totalTranslations > 0 && (
                <span> Data includes {stats.totalTranslations} translation{stats.totalTranslations !== 1 ? 's' : ''} across {Object.keys(stats.providerUsage).length} provider{Object.keys(stats.providerUsage).length !== 1 ? 's' : ''}.</span>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HistoryStats