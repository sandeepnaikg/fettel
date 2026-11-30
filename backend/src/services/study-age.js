function ageBandFor(value, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return null
  const birth = new Date(`${value}T12:00:00Z`)
  if (!Number.isFinite(birth.getTime()) || birth.toISOString().slice(0, 10) !== value) return null
  const thisYear = today.getUTCFullYear()
  const beforeBirthday = today.getUTCMonth() < birth.getUTCMonth() ||
    (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() < birth.getUTCDate())
  const age = thisYear - birth.getUTCFullYear() - Number(beforeBirthday)
  return age < 13 || age > 120 ? null : age < 16 ? '13-15' : age < 18 ? '16-17' : 'adult'
}

module.exports = { ageBandFor }
