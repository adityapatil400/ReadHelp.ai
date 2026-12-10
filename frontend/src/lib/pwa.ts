import { useEffect, useState } from 'react'

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function isMacOS(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Mac|Macintosh|MacIntel|MacPPC|Mac68K/i.test(navigator.platform || navigator.userAgent)
}

export function isSafariBrowser(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /Safari/i.test(ua) && !/Chrome|Chromium|Edg|Firefox|OPR|Brave/i.test(ua)
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    Boolean(nav.standalone)
  )
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [standalone, setStandalone] = useState<boolean>(() => isStandaloneMode())
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('readhelp_pwa_banner_dismissed') === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)')
    const onDisplayChange = () => setStandalone(isStandaloneMode())
    mq.addEventListener?.('change', onDisplayChange)

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const onAppInstalled = () => {
      setDeferredPrompt(null)
      setStandalone(true)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onAppInstalled)
    return () => {
      mq.removeEventListener?.('change', onDisplayChange)
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable'
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    setDeferredPrompt(null)
    return choice.outcome
  }

  const dismissPrompt = () => {
    setDismissed(true)
    try {
      localStorage.setItem('readhelp_pwa_banner_dismissed', '1')
    } catch {
      // ignore
    }
  }

  const mac = isMacOS()
  const safari = isSafariBrowser()

  return {
    canPromptInstall: Boolean(deferredPrompt) && !standalone,
    showSafariGuide: mac && safari && !standalone,
    isStandalone: standalone,
    isMac: mac,
    dismissed,
    promptInstall,
    dismissPrompt,
  }
}
