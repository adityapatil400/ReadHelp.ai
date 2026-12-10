import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from '@/context/AppContext'
import { AppShell } from '@/components/layout/AppShell'
import { DashboardPage } from '@/pages/DashboardPage'
import { LibraryPage } from '@/pages/LibraryPage'
import { ReadModePage } from '@/pages/ReadModePage'
import { VocabularyPage } from '@/pages/VocabularyPage'
import { LearningProgressPage } from '@/pages/LearningProgressPage'
import { SettingsPage } from '@/pages/SettingsPage'

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="library" element={<LibraryPage />} />
            <Route path="read" element={<ReadModePage />} />
            <Route path="listen" element={<Navigate to="/read?listen=1" replace />} />
            <Route path="tutor" element={<Navigate to="/read?tab=tutor" replace />} />
            <Route path="vocabulary" element={<VocabularyPage />} />
            <Route path="progress" element={<LearningProgressPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="about" element={<Navigate to="/settings?tab=about" replace />} />
          </Route>

          {/* Clean redirects for any legacy /app/* bookmarks or shortcuts */}
          <Route path="/app" element={<Navigate to="/" replace />} />
          <Route path="/app/dashboard" element={<Navigate to="/" replace />} />
          <Route path="/app/library" element={<Navigate to="/library" replace />} />
          <Route path="/app/read" element={<Navigate to="/read" replace />} />
          <Route path="/app/listen" element={<Navigate to="/read?listen=1" replace />} />
          <Route path="/app/tutor" element={<Navigate to="/read?tab=tutor" replace />} />
          <Route path="/app/vocabulary" element={<Navigate to="/vocabulary" replace />} />
          <Route path="/app/progress" element={<Navigate to="/progress" replace />} />
          <Route path="/app/settings" element={<Navigate to="/settings" replace />} />
          <Route path="/app/about" element={<Navigate to="/settings?tab=about" replace />} />
          <Route path="/tech-stack" element={<Navigate to="/settings?tab=about" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}

export default App
