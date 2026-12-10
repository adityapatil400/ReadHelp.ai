import React, { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  LayoutDashboard,
  Library,
  Menu,
  Search,
  Settings,
  Target,
  Upload,
  WifiOff,
  X,
} from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { PdfUploadModal } from '@/components/PdfUploadModal'
import { Badge } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useApp } from '@/context/AppContext'
import { usePwaInstall } from '@/lib/pwa'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/library', label: 'My Library', icon: Library },
  { to: '/read', label: 'Read', icon: BookOpen },
  { to: '/vocabulary', label: 'My Vocabulary', icon: BookMarked },
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function AppShell() {
  const {
    books,
    vocabulary,
    analytics,
    settings,
    isOnline,
    globalSearch,
    setGlobalSearch,
    focusMode,
    setActiveBookId,
  } = useApp()

  const {
    canPromptInstall,
    showSafariGuide,
    isMac,
    dismissed,
    promptInstall,
    dismissPrompt,
  } = usePwaInstall()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)

  const [quickSearchOpen, setQuickSearchOpen] = useState(false)
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [offlineReadyToast, setOfflineReadyToast] = useState(false)

  const quickSearchInputRef = useRef<HTMLInputElement | null>(null)
  const topSearchInputRef = useRef<HTMLInputElement | null>(null)

  const navigate = useNavigate()
  const location = useLocation()

  const modKeyLabel = isMac ? '⌘' : 'Ctrl+'
  const isFocusActive = focusMode && location.pathname === '/read'
  const isDarkUi = settings.theme === 'dark' || settings.theme === 'slate'

  const todayMinutes = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const todayLabel = days[new Date().getDay()]
    const point = analytics.weeklyActivity.find((d) => d.day === todayLabel)
    return Math.round((point?.readingMinutes || 0) + (point?.listeningMinutes || 0))
  }, [analytics.weeklyActivity])

  useEffect(() => {
    const onReady = () => {
      setOfflineReadyToast(true)
      setTimeout(() => setOfflineReadyToast(false), 4500)
    }
    window.addEventListener('readhelp:offline-ready', onReady)
    return () => window.removeEventListener('readhelp:offline-ready', onReady)
  }, [])

  // macOS keyboard shortcuts: Cmd+K (search), Cmd+O (upload PDF), Escape (close overlays)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()

      if (mod && key === 'k') {
        e.preventDefault()
        setNotifOpen(false)
        setQuickSearchOpen(true)
        setTimeout(() => quickSearchInputRef.current?.focus(), 20)
        return
      }

      if (mod && key === 'o') {
        e.preventDefault()
        setQuickSearchOpen(false)
        setNotifOpen(false)
        setUploadModalOpen(true)
        return
      }

      if (e.key === 'Escape') {
        setQuickSearchOpen(false)
        setUploadModalOpen(false)
        setNotifOpen(false)
        setSearchFocused(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    if (!q) return { books: books.slice(0, 5), words: [] }
    return {
      books: books
        .filter(
          (b) =>
            b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
        )
        .slice(0, 6),
      words: vocabulary
        .filter(
          (w) =>
            w.word.toLowerCase().includes(q) ||
            w.nativeTranslation.toLowerCase().includes(q) ||
            w.englishMeaning.toLowerCase().includes(q)
        )
        .slice(0, 5),
    }
  }, [globalSearch, books, vocabulary])

  const notifications = useMemo(() => {
    const items = [
      {
        id: 'shortcuts',
        title: 'macOS Keyboard Shortcuts',
        description: `${modKeyLabel}K Search books • ${modKeyLabel}O Upload PDF • Space Play/Pause audio • Esc Close popups`,
      },
    ]
    if (!isOnline) {
      items.unshift({
        id: 'offline',
        title: 'Offline Mode Active',
        description:
          'Cached books, reading progress, saved words, and speech playback remain available offline.',
      })
    }
    if (books.length === 0) {
      items.unshift({
        id: 'empty',
        title: 'Upload your first English PDF',
        description: `Press ${modKeyLabel}O or visit My Library to upload a PDF or try the sample book.`,
      })
    }
    return items
  }, [books.length, isOnline, modKeyLabel])

  return (
    <div
      className={cn(
        'min-h-screen flex transition-colors',
        isDarkUi ? 'bg-[#0F1117] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      )}
    >
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && !isFocusActive && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar (Hidden in Focus Mode) */}
      {!isFocusActive && (
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-50 flex flex-col border-r transition-all duration-200 lg:static',
            isDarkUi
              ? 'border-slate-800 bg-[#161922] text-slate-200'
              : 'border-slate-200/80 bg-white text-slate-900',
            collapsed ? 'lg:w-[76px]' : 'lg:w-60',
            mobileOpen ? 'w-60 translate-x-0' : '-translate-x-full lg:translate-x-0'
          )}
        >
          <div
            className={cn(
              'pwa-titlebar-drag flex h-16 items-center justify-between border-b px-4',
              isDarkUi ? 'border-slate-800' : 'border-slate-100'
            )}
          >
            <button
              onClick={() => navigate('/')}
              className="pwa-titlebar-no-drag rounded-lg focus:outline-none"
              title="ReadHelp.ai Dashboard"
            >
              <BrandLogo collapsed={collapsed} dark={isDarkUi} />
            </button>
            <button
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={cn(
                'pwa-titlebar-no-drag hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md',
                isDarkUi
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
              )}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="pwa-titlebar-no-drag lg:hidden rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Prominent Primary Upload PDF CTA at Top of Sidebar */}
          <div className="px-3 pt-4 pb-2">
            {!collapsed ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  setUploadModalOpen(true)
                }}
                className="flex w-full items-center justify-between rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99]"
              >
                <span className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Upload PDF
                </span>
                <kbd className="rounded bg-indigo-500/80 px-1.5 py-0.5 text-[10px] font-medium text-indigo-50">
                  {modKeyLabel}O
                </kbd>
              </button>
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(true)}
                  title={`Upload PDF (${modKeyLabel}O)`}
                  aria-label="Upload PDF"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Upload className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const isActive =
                item.to === '/'
                  ? location.pathname === '/' || location.pathname === '/dashboard'
                  : location.pathname === item.to
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? isDarkUi
                        ? 'bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30'
                        : 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-200/60'
                      : isDarkUi
                        ? 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900',
                    collapsed && 'lg:justify-center lg:px-2'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-[18px] w-[18px] shrink-0 transition-colors',
                      isActive
                        ? isDarkUi
                          ? 'text-indigo-400'
                          : 'text-indigo-600'
                        : isDarkUi
                          ? 'text-slate-500 group-hover:text-slate-300'
                          : 'text-slate-400 group-hover:text-slate-700'
                    )}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              )
            })}
          </nav>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Hidden in Focus Mode) */}
        {!isFocusActive && (
          <header
            className={cn(
              'pwa-titlebar-drag sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-4 backdrop-blur-md lg:px-6',
              isDarkUi
                ? 'border-slate-800 bg-[#161922]/90 text-slate-100'
                : 'border-slate-200/80 bg-white/90 text-slate-900'
            )}
          >
          <div className="pwa-titlebar-no-drag flex items-center gap-3 flex-1 max-w-xl">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="lg:hidden">
              <BrandLogo size="sm" dark={isDarkUi} />
            </div>

            {/* Global Search */}
            <div className="relative flex-1 hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={topSearchInputRef}
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search books, authors, or saved vocabulary..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {globalSearch ? (
                <button
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setQuickSearchOpen(true)
                    setTimeout(() => quickSearchInputRef.current?.focus(), 20)
                  }}
                  title={`Quick search (${modKeyLabel}K)`}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 hover:text-slate-700"
                >
                  {modKeyLabel}K
                </button>
              )}

              {searchFocused && globalSearch.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-50 rounded-xl border border-slate-200 bg-white p-2 shadow-popover">
                  {searchResults.books.length === 0 && searchResults.words.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-slate-500">
                      No matching books or saved words found.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {searchResults.books.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Books
                          </p>
                          {searchResults.books.map((book) => (
                            <button
                              key={book.id}
                              onMouseDown={() => {
                                setActiveBookId(book.id)
                                setGlobalSearch('')
                                navigate('/read')
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-indigo-50"
                            >
                              <span className="font-medium text-slate-800 truncate">
                                {book.title}
                              </span>
                              <span className="text-xs text-slate-400 ml-2 shrink-0">
                                {book.progressPercent}%
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.words.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Saved Vocabulary
                          </p>
                          {searchResults.words.map((word) => (
                            <button
                              key={word.id}
                              onMouseDown={() => {
                                setGlobalSearch('')
                                navigate('/vocabulary')
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-indigo-50"
                            >
                              <span className="font-medium text-indigo-700">{word.word}</span>
                              <span className="text-xs text-slate-500 truncate ml-2">
                                {word.nativeTranslation}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pwa-titlebar-no-drag flex items-center gap-2">
            {/* Streak & Daily Goal Chip */}
            <button
              type="button"
              onClick={() => navigate('/progress')}
              title="View reading streak and daily goal"
              className={cn(
                'hidden sm:inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition',
                isDarkUi
                  ? 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-indigo-500/50'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50'
              )}
            >
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                {analytics.dailyStreak}d streak
              </span>
              <span className="text-slate-300" aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1">
                <Target className="h-3.5 w-3.5 text-indigo-600" />
                {todayMinutes}/{settings.dailyGoalMinutes}m goal
              </span>
            </button>

            <button
              onClick={() => {
                setQuickSearchOpen(true)
                setTimeout(() => quickSearchInputRef.current?.focus(), 20)
              }}
              aria-label="Search books"
              className="inline-flex sm:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <Search className="h-4 w-4" />
            </button>

            {canPromptInstall && (
              <button
                onClick={() => void promptInstall()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-600" />
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 z-50 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-popover">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Notifications
                    </span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-indigo-600 hover:underline"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-lg bg-slate-50 p-2.5 text-xs border border-slate-100"
                      >
                        <p className="font-semibold text-slate-800">{n.title}</p>
                        <p className="mt-0.5 text-slate-500 leading-relaxed">{n.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Settings Button */}
            <button
              onClick={() => navigate('/settings')}
              aria-label="Settings"
              title="Settings"
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-lg border transition',
                isDarkUi
                  ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>
        )}

        {/* Honest Offline Banner */}
        {!isOnline && (
          <div className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 lg:px-6">
            <div className="flex items-center gap-2">
              <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <strong>You are offline.</strong> Previously cached books, reading progress,
                saved vocabulary, and Web Speech playback stay available. Live Groq AI Tutor
                requires an internet connection.
              </span>
            </div>
          </div>
        )}

        {/* macOS Safari Install Tip Banner */}
        {showSafariGuide && !dismissed && isOnline && (
          <div className="flex items-center justify-between gap-3 border-b border-indigo-100 bg-indigo-50/60 px-4 py-2 text-xs text-indigo-900 lg:px-6">
            <div className="flex items-center gap-2">
              <Download className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <span>
                <strong>Use ReadHelp as a Mac app:</strong> in Safari, open{' '}
                <span className="font-semibold">File → Add to Dock…</span> for standalone
                reading.
              </span>
            </div>
            <button
              onClick={dismissPrompt}
              aria-label="Dismiss install tip"
              className="rounded p-1 text-indigo-600 hover:bg-indigo-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Offline Ready Toast */}
        {offlineReadyToast && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800 lg:px-6">
            ReadHelp.ai app shell is cached for offline reading on this device.
          </div>
        )}

        {/* Page Outlet */}
        <main className={cn('flex-1', isFocusActive ? 'p-2 sm:p-3' : 'p-4 sm:p-6 lg:p-8')}>
          <Outlet />
        </main>
      </div>

      {/* Cmd+K Quick Search Modal */}
      <Modal
        open={quickSearchOpen}
        onClose={() => setQuickSearchOpen(false)}
        title="Quick Search"
        description={`Jump to any book, saved word, or action (${modKeyLabel}K).`}
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={quickSearchInputRef}
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Type book title, author, or vocabulary word..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="max-h-72 overflow-y-auto space-y-3">
            {searchResults.books.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Books in Library
                </p>
                {searchResults.books.map((book) => (
                  <button
                    key={book.id}
                    onClick={() => {
                      setActiveBookId(book.id)
                      setQuickSearchOpen(false)
                      setGlobalSearch('')
                      navigate('/read')
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-indigo-50"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{book.title}</p>
                      <p className="text-xs text-slate-500 truncate">{book.author}</p>
                    </div>
                    <Badge variant="secondary">{book.progressPercent}%</Badge>
                  </button>
                ))}
              </div>
            )}

            {searchResults.words.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Saved Vocabulary
                </p>
                {searchResults.words.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => {
                      setQuickSearchOpen(false)
                      setGlobalSearch('')
                      navigate('/vocabulary')
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-purple-50"
                  >
                    <span className="font-semibold text-indigo-700">{w.word}</span>
                    <span className="text-xs text-slate-500 truncate ml-2">
                      {w.nativeTranslation}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="border-t border-slate-100 pt-2 flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setQuickSearchOpen(false)
                  setUploadModalOpen(true)
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5 text-indigo-600" />
                Upload PDF ({modKeyLabel}O)
              </button>
              <button
                onClick={() => {
                  setQuickSearchOpen(false)
                  navigate('/read?listen=1')
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                Listen in Read Mode
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Cmd+O Global PDF Upload Modal */}
      <PdfUploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onUploaded={(book) => {
          setActiveBookId(book.id)
          navigate('/read')
        }}
      />
    </div>
  )
}
