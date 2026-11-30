export function studyDateKey(date: Date) {
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${date.getFullYear()}-${month}-${day}`
}

export function daysUntilStudyDate(date: string, today: Date) {
	const target = Date.parse(`${date}T00:00:00Z`)
	if (!Number.isFinite(target) || new Date(target).toISOString().slice(0, 10) !== date) return null
	const current = Date.parse(`${studyDateKey(today)}T00:00:00Z`)
	return Math.max(0, Math.round((target - current) / 86_400_000))
}
