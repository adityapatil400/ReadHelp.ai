import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Cpu, Download, Keyboard, Save, Sliders, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge, Input } from '@/components/ui/Input'
import { useApp } from '@/context/AppContext'
import { usePwaInstall } from '@/lib/pwa'
import { ttsProvider, TTSVoiceOption } from '@/lib/tts'
import { cn } from '@/lib/utils'
import { AboutTechStackPage } from '@/pages/AboutTechStackPage'
import { DifficultyThreshold, HighlightMode, NativeLanguage, ReadingTheme } from '@/types'

export function SettingsPage() {
  const {
    settings,
    isOnline,
    updateSettings,
    clearOfflineBookCache,
  } = useApp()

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'about' ? 'about' : 'preferences'

  const { canPromptInstall, showSafariGuide, isStandalone, isMac, promptInstall } =
    usePwaInstall()
  const modKey = isMac ? '⌘' : 'Ctrl+'

  const [nativeLanguage, setNativeLanguage] = useState<NativeLanguage>(settings.nativeLanguage)
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(settings.dailyGoalMinutes)
  const [voices, setVoices] = useState<TTSVoiceOption[]>([])
  const [savedBanner, setSavedBanner] = useState(false)
  const [cacheCleared, setCacheCleared] = useState(false)

  useEffect(() => {
    if (!ttsProvider.isSupported()) return
    const loadVoices = () => setVoices(ttsProvider.getVoices())
    loadVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices)
  }, [])

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault()
    updateSettings({ nativeLanguage, dailyGoalMinutes })
    setSavedBanner(true)
    setTimeout(() => setSavedBanner(false), 2500)
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
          <p className="text-sm text-slate-500">
            Manage reading preferences, highlighting level, offline cache, and ReadHelp.ai architecture.
          </p>
        </div>

        {/* Settings vs About & Tech Stack Tabs */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-soft">
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition',
              activeTab === 'preferences'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Sliders className="h-3.5 w-3.5" />
            Preferences
          </button>
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'about' })}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition',
              activeTab === 'about'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Cpu className="h-3.5 w-3.5" />
            About &amp; Tech Stack
          </button>
        </div>
      </div>

      {activeTab === 'about' ? (
        <AboutTechStackPage />
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">

      {/* Language & Learning Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Language & Learning Preferences</CardTitle>
          <CardDescription>
            Choose your preferred native language for instant word translations and AI Tutor
            explanations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSavePreferences} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Native Language</label>
                <select
                  value={nativeLanguage}
                  onChange={(e) => setNativeLanguage(e.target.value as NativeLanguage)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Marathi">Marathi (मराठी)</option>
                  <option value="Hindi">Hindi (हिन्दी)</option>
                  <option value="English">English</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Daily Reading Goal (minutes)
                </label>
                <Input
                  type="number"
                  min={5}
                  max={240}
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(Number(e.target.value) || 20)}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button type="submit">
                {savedBanner ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                {savedBanner ? 'Saved' : 'Save Preferences'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Default Reader Experience */}
      <Card>
        <CardHeader>
          <CardTitle>Default Reader Experience</CardTitle>
          <CardDescription>Customize typography, theme, and interaction defaults.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Font Size ({settings.fontSize}px)
              </label>
              <input
                type="range"
                min={14}
                max={26}
                value={settings.fontSize}
                onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Reading Theme</label>
              <select
                value={settings.theme}
                onChange={(e) => updateSettings({ theme: e.target.value as ReadingTheme })}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="light">Light (Clean White)</option>
                <option value="sepia">Warm Sepia</option>
                <option value="dark">Night Dark (Inverted Page)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Word Highlighting Style</label>
              <select
                value={settings.highlightMode}
                onChange={(e) => {
                  const mode = e.target.value as HighlightMode
                  updateSettings({
                    highlightMode: mode,
                    highlightDifficultWords: mode === 'difficult',
                  })
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="difficult">Difficult words (CEFR level)</option>
                <option value="hover">Underline on hover only</option>
                <option value="off">Saved &amp; recent only</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Difficulty Threshold (CEFR)
              </label>
              <select
                value={settings.difficultyThreshold}
                onChange={(e) =>
                  updateSettings({ difficultyThreshold: e.target.value as DifficultyThreshold })
                }
                disabled={settings.highlightMode !== 'difficult'}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 disabled:opacity-50"
              >
                <option value="B1">B1+ Intermediate</option>
                <option value="B2">B2+ Upper Intermediate (Recommended)</option>
                <option value="C1">C1+ Advanced Only</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
              <span>Use editorial serif font for AI panel reading summaries</span>
              <input
                type="checkbox"
                checked={settings.serifReadingUi}
                onChange={(e) => updateSettings({ serifReadingUi: e.target.checked })}
                className="h-4 w-4 rounded accent-indigo-600"
              />
            </label>

            <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
              <span>Trigger dictionary lookup on word hover</span>
              <input
                type="checkbox"
                checked={settings.hoverDictionary}
                onChange={(e) => updateSettings({ hoverDictionary: e.target.checked })}
                className="h-4 w-4 rounded accent-indigo-600"
              />
            </label>

            {ttsProvider.isSupported() && voices.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <label className="text-xs font-medium text-slate-700">
                  Dictionary Pronunciation Voice
                </label>
                <select
                  value={settings.ttsVoiceUri || ''}
                  onChange={(e) => updateSettings({ ttsVoiceUri: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                >
                  <option value="">Default English Voice</option>
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Desktop PWA, macOS Shortcuts & Offline Storage */}
      <Card>
        <CardHeader>
          <CardTitle>Desktop App (PWA) & Offline Storage</CardTitle>
          <CardDescription>
            Install ReadHelp.ai as a standalone Mac app and manage local IndexedDB book storage.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900">
                {isStandalone
                  ? 'Running in Standalone Desktop Mode'
                  : 'Install ReadHelp.ai on your Mac'}
              </p>
              <p className="text-xs text-slate-500">
                {isStandalone
                  ? 'Installed as a standalone desktop app window.'
                  : showSafariGuide
                    ? 'In macOS Safari, click File → Add to Dock… to install ReadHelp.ai.'
                    : 'Install via Chrome / Edge to launch ReadHelp.ai from your Dock or Spotlight.'}
              </p>
            </div>
            {isStandalone ? (
              <Badge variant="emerald">Installed</Badge>
            ) : canPromptInstall ? (
              <Button size="sm" onClick={() => void promptInstall()}>
                <Download className="h-4 w-4" />
                Install App
              </Button>
            ) : (
              <Badge variant={isOnline ? 'indigo' : 'amber'}>
                {showSafariGuide ? 'Safari: File → Add to Dock' : isOnline ? 'PWA Ready' : 'Offline'}
              </Badge>
            )}
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
              <span>Store uploaded PDFs & extracted books locally in IndexedDB for offline reading</span>
              <input
                type="checkbox"
                checked={settings.allowOfflineBookCache}
                onChange={(e) =>
                  updateSettings({ allowOfflineBookCache: e.target.checked })
                }
                className="h-4 w-4 rounded accent-indigo-600"
              />
            </label>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-500">
                API credentials are never stored in browser storage or the Service Worker cache.
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await clearOfflineBookCache()
                  setCacheCleared(true)
                  setTimeout(() => setCacheCleared(false), 2500)
                }}
              >
                {cacheCleared ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Trash2 className="h-3.5 w-3.5" />}
                {cacheCleared ? 'Cache Cleared' : 'Clear Offline Cache'}
              </Button>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Keyboard className="h-3.5 w-3.5" />
              Keyboard Shortcuts
            </div>
            <div className="grid gap-2 sm:grid-cols-2 text-xs">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 border border-slate-100">
                <span className="text-slate-600">Search books & vocabulary</span>
                <kbd className="rounded border border-slate-200 bg-white px-2 py-0.5 font-semibold text-slate-700">
                  {modKey}K
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 border border-slate-100">
                <span className="text-slate-600">Upload new PDF book</span>
                <kbd className="rounded border border-slate-200 bg-white px-2 py-0.5 font-semibold text-slate-700">
                  {modKey}O
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 border border-slate-100">
                <span className="text-slate-600">Play / Pause Listening Mode</span>
                <kbd className="rounded border border-slate-200 bg-white px-2 py-0.5 font-semibold text-slate-700">
                  Space
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 border border-slate-100">
                <span className="text-slate-600">Close popup or modal</span>
                <kbd className="rounded border border-slate-200 bg-white px-2 py-0.5 font-semibold text-slate-700">
                  Esc
                </kbd>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
        </div>
      )}
    </div>
  )
}
