import {
  BookMarked,
  BookOpen,
  Clock,
  FileCheck2,
  Flame,
  Headphones,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'
import { formatDuration } from '@/lib/utils'

export function LearningProgressPage() {
  const { analytics, books, vocabulary } = useApp()

  const summaryCards = [
    {
      label: 'Total Books Read',
      value: String(Math.max(analytics.totalBooksRead, books.length)),
      icon: BookOpen,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Pages Completed',
      value: String(analytics.totalPagesCompleted),
      icon: FileCheck2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Reading Time',
      value: formatDuration(analytics.totalReadingSeconds),
      icon: Clock,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Total Listening Time',
      value: formatDuration(analytics.totalListeningSeconds),
      icon: Headphones,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'New Words Learned',
      value: String(Math.max(analytics.wordsLearned, vocabulary.length)),
      icon: BookMarked,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Daily Learning Streak',
      value: `${analytics.dailyStreak} day${analytics.dailyStreak === 1 ? '' : 's'}`,
      icon: Flame,
      color: 'bg-amber-50 text-amber-600',
    },
  ]

  const maxWeeklyMinutes = Math.max(
    10,
    ...analytics.weeklyActivity.map((d) => d.readingMinutes + d.listeningMinutes)
  )

  const maxGrowthWords = Math.max(
    10,
    ...analytics.vocabularyGrowth.map((g) => g.totalWords)
  )

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Learning Progress</h1>
        <p className="text-sm text-slate-500">
          Track your reading consistency, audiobook listening, and vocabulary growth.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label}>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">{card.label}</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">{card.value}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weekly Reading & Listening Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Weekly Reading & Listening Activity</CardTitle>
            <CardDescription>Minutes spent reading and listening per day</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
                Reading (min)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-purple-500" />
                Listening (min)
              </span>
            </div>

            <div className="grid grid-cols-7 items-end gap-3 h-52 pt-4 border-b border-slate-100 pb-2">
              {analytics.weeklyActivity.map((pt) => {
                const readH = Math.round((pt.readingMinutes / maxWeeklyMinutes) * 140)
                const listenH = Math.round((pt.listeningMinutes / maxWeeklyMinutes) * 140)
                return (
                  <div key={pt.day} className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-medium text-slate-400">
                      {Math.round(pt.readingMinutes + pt.listeningMinutes)}m
                    </span>
                    <div className="flex w-full max-w-[34px] flex-col justify-end gap-0.5 h-36">
                      {listenH > 0 && (
                        <div
                          className="w-full rounded-t bg-purple-500 transition-all"
                          style={{ height: `${Math.max(4, listenH)}px` }}
                          title={`Listening: ${pt.listeningMinutes}m`}
                        />
                      )}
                      <div
                        className="w-full rounded-t bg-indigo-600 transition-all"
                        style={{ height: `${Math.max(4, readH)}px` }}
                        title={`Reading: ${pt.readingMinutes}m`}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-600">{pt.day}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Vocabulary Growth Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Vocabulary Growth</CardTitle>
            <CardDescription>Cumulative words saved across recent weeks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-56 flex flex-col justify-end pt-4">
              <div className="grid grid-cols-4 items-end gap-5 h-44 border-b border-slate-100 pb-2 px-4">
                {analytics.vocabularyGrowth.map((pt) => {
                  const barHeight = Math.round((pt.totalWords / maxGrowthWords) * 135)
                  return (
                    <div key={pt.week} className="flex flex-col items-center gap-2">
                      <span className="text-xs font-semibold text-indigo-700">
                        {pt.totalWords}
                      </span>
                      <div
                        className="w-full max-w-[48px] rounded-t-lg bg-gradient-to-t from-indigo-600 to-purple-500 transition-all"
                        style={{ height: `${Math.max(8, barHeight)}px` }}
                      />
                      <span className="text-xs font-medium text-slate-600">{pt.week}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
