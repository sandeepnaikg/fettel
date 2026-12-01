const configuredUrl = process.argv[2] || process.env.EXPO_PUBLIC_API_URL

try {
  if (!configuredUrl) throw new Error('Pass the hosted Tara API URL ending in /v1.')
  const base = new URL(configuredUrl)
  if (base.protocol !== 'https:' || !base.hostname.includes('.') || base.username || base.password ||
      base.pathname.replace(/\/+$/, '') !== '/v1' || base.search || base.hash) {
    throw new Error('Use an HTTPS service URL ending in /v1, without credentials or a query string.')
  }

  const request = async (path) => {
    const result = await fetch(new URL(`/v1/${path}`, base), {
      headers: { Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
    if (!result.ok) throw new Error(`GET /v1/${path} returned HTTP ${result.status}.`)
    return result.json()
  }

  const [health, capabilities] = await Promise.all([request('health'), request('tara/providers')])
  if (health.success !== true || health.data?.environment !== 'production') {
    throw new Error('The service must report a healthy production runtime.')
  }
  const { providers, transcription, studyPacks, studyPackProvider, minimumAge, localPreview } = capabilities
  if (!Array.isArray(providers) || providers.length !== 1 || providers[0] !== 'openai' ||
      !transcription || !studyPacks || studyPackProvider !== 'openai' || minimumAge !== 18 || localPreview) {
    throw new Error('The hosted adult pilot must report only OpenAI, transcription and study packs, and a minimum age of 18.')
  }
  console.log(`Tara HTTPS readiness passed at ${base.origin}. Confirm chat, dictation and study packs on the installed app.`)
} catch (error) {
  console.error(`Tara preview verification failed. ${error.message}`)
  process.exitCode = 1
}
