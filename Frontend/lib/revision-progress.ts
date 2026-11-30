export const MAX_FOCUS_DEBT = 120

type AppDebt = { focusDebtMinutes: number }

export function focusDebtBalance(apps: readonly AppDebt[]) {
  return Math.min(MAX_FOCUS_DEBT, apps.reduce((total, app) => total + Math.max(0, app.focusDebtMinutes), 0))
}

export function capFocusDebt<T extends AppDebt>(apps: readonly T[]) {
  let allowance = MAX_FOCUS_DEBT
  return apps.map((app) => {
    const focusDebtMinutes = Math.max(0, Math.min(allowance, app.focusDebtMinutes))
    allowance -= focusDebtMinutes
    return focusDebtMinutes === app.focusDebtMinutes ? app : { ...app, focusDebtMinutes }
  })
}

export function repayFocusDebt<T extends AppDebt>(apps: readonly T[], minutes: number) {
  let credit = Math.max(0, Math.floor(minutes))
  return apps.map((app) => {
    if (!credit || !app.focusDebtMinutes) return app
    const repaid = Math.min(credit, app.focusDebtMinutes)
    credit -= repaid
    return { ...app, focusDebtMinutes: app.focusDebtMinutes - repaid }
  })
}

export function addedUsageDebt(previous: number, next: number, limit: number) {
  return Math.max(0, Math.max(0, next - limit) - Math.max(0, previous - limit)) * 2
}

export function countRevisionStreak(history: readonly { date: string; sessions: number }[], today: string) {
  const complete = new Set(history.filter(({ sessions }) => sessions > 0).map(({ date }) => date))
  const date = new Date(`${today}T12:00:00Z`)
  if (!Number.isFinite(date.getTime())) return 0
  if (!complete.has(today)) date.setUTCDate(date.getUTCDate() - 1)
  let count = 0
  while (complete.has(date.toISOString().slice(0, 10))) {
    count += 1
    date.setUTCDate(date.getUTCDate() - 1)
  }
  return count
}
