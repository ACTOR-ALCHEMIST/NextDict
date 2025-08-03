'use client'

import { useState, useEffect } from 'react'
import { TranslationProvider } from '@/types'
import { Button } from '@/components/ui/Button'
import { StatusIndicator } from '@/components/ui/StatusIndicator'
import { DEFAULT_PROVIDER_CONFIGS, PROVIDER_UI_CONFIG } from '@/lib/constants'

interface ProviderConfig {
  name: TranslationProvider
  displayName: string
  enabled: boolean
  hasApiKey: boolean
  status: 'idle' | 'loading' | 'success' | 'error'
  error?: string
}

interface ProviderSettingsProps {
  onClose?: () => void
  selectedProviders?: TranslationProvider[]
  onProvidersChange?: (providers: TranslationProvider[]) => void
  className?: string
}

export function ProviderSettings({ 
  onClose, 
  selectedProviders = [], 
  onProvidersChange, 
  className = '' 
}: ProviderSettingsProps) {
  const [providers, setProviders] = useState<ProviderConfig[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeProvider, setActiveProvider] = useState<TranslationProvider | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Load provider configurations
  useEffect(() => {
    loadProviders()
  }, [])

  const loadProviders = async () => {
    try {
      const response = await fetch('/api/providers')
      if (response.ok) {
        const data = await response.json()
        setProviders(data.providers || [])
      }
    } catch (error) {
      console.error('Failed to load providers:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const testProvider = async (providerName: TranslationProvider) => {
    setProviders(prev => prev.map(p => 
      p.name === providerName 
        ? { ...p, status: 'loading' as const }
        : p
    ))

    try {
      const response = await fetch('/api/providers/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: providerName })
      })

      const result = await response.json()
      const success = result.results?.[providerName]?.success || false

      setProviders(prev => prev.map(p => 
        p.name === providerName 
          ? { 
              ...p, 
              status: success ? 'success' as const : 'error' as const,
              error: success ? undefined : result.results?.[providerName]?.error
            }
          : p
      ))
    } catch (error) {
      setProviders(prev => prev.map(p => 
        p.name === providerName 
          ? { 
              ...p, 
              status: 'error' as const,
              error: error instanceof Error ? error.message : 'Test failed'
            }
          : p
      ))
    }
  }

  const validateApiKeyFormat = (provider: TranslationProvider, key: string) => {
    const trimmedKey = key.trim()
    
    if (provider === 'openai') {
      // OpenAI API keys start with "sk-" followed by various patterns
      // New format supports project keys (sk-proj-...) and older formats
      return /^sk-[a-zA-Z0-9_-]{20,}$/.test(trimmedKey)
    }
    
    if (provider === 'gemini') {
      // Gemini API keys typically start with "AIza" and are 39 characters long
      return /^AIza[a-zA-Z0-9_-]{35}$/.test(trimmedKey)
    }
    
    // For other providers, basic length check
    return trimmedKey.length >= 8
  }

  const saveApiKey = async () => {
    if (!activeProvider || !apiKey.trim()) return

    if (!validateApiKeyFormat(activeProvider, apiKey)) {
      alert('Invalid API key format for ' + activeProvider)
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: activeProvider,
          config: {
            apiKey: apiKey.trim(),
            enabled: true
          }
        })
      })

      if (response.ok) {
        setProviders(prev => prev.map(p => 
          p.name === activeProvider 
            ? { ...p, hasApiKey: true, enabled: true }
            : p
        ))
        setActiveProvider(null)
        setApiKey('')
      } else {
        const error = await response.json()
        throw new Error(error.message || 'Failed to save API key')
      }
    } catch (error) {
      console.error('Failed to save API key:', error)
      alert(error instanceof Error ? error.message : 'Failed to save API key')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleProvider = async (providerName: TranslationProvider) => {
    const provider = providers.find(p => p.name === providerName)
    if (!provider) return

    try {
      const response = await fetch('/api/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: providerName,
          config: {
            enabled: !provider.enabled
          }
        })
      })

      if (response.ok) {
        setProviders(prev => prev.map(p => 
          p.name === providerName 
            ? { ...p, enabled: !p.enabled }
            : p
        ))
      }
    } catch (error) {
      console.error('Failed to toggle provider:', error)
    }
  }

  if (isLoading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-6 ${className}`}>
        <div className="flex items-center justify-center py-8">
          <StatusIndicator status="loading" size="lg" showText />
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Translation Settings
        </h2>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </Button>
        )}
      </div>

      {/* Provider List */}
      <div className="p-6 space-y-4">
        {providers.map((provider) => {
          const uiConfig = PROVIDER_UI_CONFIG[provider.name] || { icon: '🔧', color: '#666666' }
          const defaultConfig = DEFAULT_PROVIDER_CONFIGS[provider.name]
          
          return (
            <div
              key={provider.name}
              className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-600 rounded-lg"
            >
              <div className="flex items-center gap-3 flex-1">
                {/* Provider Icon */}
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: uiConfig.color }}
                >
                  {uiConfig.icon}
                </div>

                {/* Provider Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-gray-900 dark:text-white">
                      {provider.displayName}
                    </h3>
                    <StatusIndicator status={provider.status} size="sm" />
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {provider.hasApiKey ? '✓ API key configured' : '⚠️ API key required'}
                    {provider.error && (
                      <span className="text-red-500 dark:text-red-400 block">
                        Error: {provider.error}
                      </span>
                    )}
                  </div>
                  {defaultConfig && (
                    <div className="text-xs text-gray-400 dark:text-gray-500">
                      Max: {defaultConfig.capabilities?.maxTextLength} chars
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                {/* Configure API Key */}
                {!provider.hasApiKey && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActiveProvider(provider.name)
                      setApiKey('')
                    }}
                  >
                    Configure
                  </Button>
                )}

                {/* Test Connection */}
                {provider.hasApiKey && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => testProvider(provider.name)}
                    disabled={provider.status === 'loading'}
                  >
                    Test
                  </Button>
                )}

                {/* Enable/Disable Toggle */}
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={provider.enabled}
                    onChange={() => toggleProvider(provider.name)}
                    disabled={!provider.hasApiKey}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Enabled
                  </span>
                </label>
              </div>
            </div>
          )
        })}

        {/* Provider Selection for Translation */}
        {onProvidersChange && (
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
              Active Providers for Translation
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Select which providers to use for translation. Multiple providers will run in parallel for comparison.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {providers
                .filter(provider => provider.enabled && provider.hasApiKey)
                .map((provider) => {
                  const uiConfig = PROVIDER_UI_CONFIG[provider.name] || { icon: '🔧', color: '#666666' }
                  const isSelected = selectedProviders.includes(provider.name)
                  
                  return (
                    <label
                      key={provider.name}
                      className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                        isSelected 
                          ? 'border-blue-300 bg-blue-50 dark:border-blue-600 dark:bg-blue-900/20' 
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            onProvidersChange([...selectedProviders, provider.name])
                          } else {
                            onProvidersChange(selectedProviders.filter(p => p !== provider.name))
                          }
                        }}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm"
                        style={{ backgroundColor: uiConfig.color }}
                      >
                        {uiConfig.icon}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">
                          {provider.displayName}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {provider.status === 'success' ? '✓ Ready' : provider.status === 'error' ? '⚠️ Error' : 'Not tested'}
                        </div>
                      </div>
                    </label>
                  )
                })}
            </div>
            
            {providers.filter(p => p.enabled && p.hasApiKey).length === 0 && (
              <div className="text-center py-8">
                <div className="text-gray-500 dark:text-gray-400 mb-2">
                  No providers configured yet
                </div>
                <div className="text-sm text-gray-400 dark:text-gray-500">
                  Configure at least one provider above to start translating
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* API Key Configuration Modal */}
      {activeProvider && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Configure {providers.find(p => p.name === activeProvider)?.displayName}
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    API Key
                  </label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your API key"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Setup Instructions */}
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {activeProvider === 'openai' && (
                    <p>Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">OpenAI Platform</a></p>
                  )}
                  {activeProvider === 'gemini' && (
                    <p>Get your API key from <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Google AI Studio</a></p>
                  )}
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  onClick={saveApiKey}
                  disabled={!apiKey.trim() || isSaving}
                  className="flex-1"
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setActiveProvider(null)
                    setApiKey('')
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Help Text */}
      <div className="px-6 pb-6">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-4">
          <div className="flex">
            <svg className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="ml-3">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                <strong>Step 1:</strong> Configure API keys for your preferred translation providers.<br/>
                <strong>Step 2:</strong> Select which providers to use for translation below.<br/>
                Your API keys are stored securely and never shared.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProviderSettings