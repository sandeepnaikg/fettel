export const revisionChallengePath = '/revision-challenge'

export const cellStructureChallenge = {
  id: 'aqa-gcse-biology-cell-structure',
  course: 'AQA GCSE Biology',
  title: 'Cell Structure',
  durationMinutes: 5,
  specification: 'https://www.aqa.org.uk/subjects/biology/gcse/biology-8461/specification/subject-content/cell-biology',
  lesson: [
    { title: 'The nucleus', detail: 'In plant and animal cells, the nucleus contains genetic material that helps control the cell’s activities.' },
    { title: 'Mitochondria', detail: 'Mitochondria are where most aerobic respiration takes place. Respiration transfers energy that the cell can use.' },
    { title: 'Chloroplasts', detail: 'Chloroplasts contain chlorophyll, which absorbs light for photosynthesis. Many plant cells have chloroplasts, including cells in a leaf.' },
  ],
  cards: [
    { front: 'Which structure contains genetic material in a typical animal cell?', back: 'The nucleus.' },
    { front: 'Where does most aerobic respiration happen in an animal cell?', back: 'In the mitochondria.' },
    { front: 'What does chlorophyll do inside a chloroplast?', back: 'It absorbs light for photosynthesis.' },
  ],
  practice: {
    question: 'A muscle cell contracts repeatedly during exercise. Which structure is likely to be especially abundant in the cell?',
    options: ['Chloroplasts', 'Mitochondria', 'Nuclei'],
    correctIndex: 1,
    explanation: 'Muscle contraction needs energy. Mitochondria carry out most aerobic respiration, which transfers energy for the cell to use.',
  },
} as const

export function getRevisionChallengeLink(publicUrl: string | undefined, webOrigin: string | undefined) {
  for (const base of [publicUrl, webOrigin]) {
    if (!base?.trim()) continue
    try {
      const url = new URL(base.trim())
      if (url.protocol !== 'https:' && (base !== webOrigin || url.protocol !== 'http:')) continue
      if (url.username || url.password) continue
      url.pathname = url.pathname.replace(/\/+$/, '') + revisionChallengePath
      url.search = ''
      url.hash = ''
      return url.toString()
    } catch {
      // A web visitor can still share the canonical route on the current site.
    }
  }
  return null
}
