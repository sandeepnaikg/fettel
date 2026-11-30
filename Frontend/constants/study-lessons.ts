import type { UkLearningTrackId } from './learning'

export interface StudyLesson {
  id: string
  title: string
  subject: string
  tracks: UkLearningTrackId[]
  objective: string
  notes: string
  video?: number
  poster?: number
}

export const studyLessons: StudyLesson[] = [
  {
    id: 'brackets', title: 'Expanding brackets', subject: 'Maths', tracks: ['gcse', 'national-5'],
    objective: 'Use the distributive law and check your signs.',
    notes: 'Distributive law: multiply the term outside the bracket by each term inside it.\nExample: 3(2x − 4) = 6x − 12. The negative sign stays with the 4.\nNegative multipliers: −2(x − 5) = −2x + 10 because a negative times a negative is positive.\nCheck an expansion: substitute the same value into both expressions and compare.',
    video: require('../assets/videos/lessons/expanding-brackets.mp4'),
    poster: require('../assets/videos/lessons/expanding-brackets-0.png'),
  },
  {
    id: 'osmosis', title: 'Osmosis', subject: 'Biology', tracks: ['gcse', 'national-5'],
    objective: 'Predict which way water will move across a membrane.',
    notes: 'Osmosis: the net movement of water through a partially permeable membrane from a more dilute solution to a more concentrated solution.\nPartially permeable membrane: lets water molecules through while blocking some solutes.\nPotato in pure water: water enters the cells and the potato chip usually gains mass.',
    video: require('../assets/videos/lessons/osmosis.mp4'),
    poster: require('../assets/videos/lessons/osmosis-0.png'),
  },
  {
    id: 'history', title: 'Reading historical sources', subject: 'History', tracks: ['gcse', 'national-5', 'a-level', 'higher'],
    objective: 'Assess usefulness using evidence, origin and context.',
    notes: 'Provenance: who made a source, when and for what purpose.\nUsefulness: connect a specific detail to the question you are investigating.\nLimits: a factory owner’s letter might explain costs while saying little about how workers felt.\nCorroboration: compare the source with evidence from another viewpoint.',
    video: require('../assets/videos/lessons/historical-sources.mp4'),
    poster: require('../assets/videos/lessons/historical-sources-0.png'),
  },
  {
    id: 'differentiation', title: 'First steps in differentiation', subject: 'Maths', tracks: ['a-level', 'higher', 'advanced-higher'],
    objective: 'Find the gradient of a tangent to a polynomial curve.',
    notes: 'Derivative: the instantaneous rate of change of a function; on a graph it is the gradient of the tangent.\nPower rule: the derivative of axⁿ is anxⁿ⁻¹.\nExample: if y = 3x² − 4x + 7 then dy/dx = 6x − 4 and the gradient at x = 2 is 8.\nStationary point: a point where the first derivative is zero. The sign of the derivative on either side helps classify it.',
  },
  {
    id: 'evidence', title: 'Writing an evidence log', subject: 'Applied study', tracks: ['btec', 't-level', 'university'],
    objective: 'Link an assessment criterion to evidence from your work.',
    notes: 'Criterion: quote or paraphrase the outcome your evidence needs to meet.\nEvidence: record the artefact, timestamp or example that shows what you did.\nReflection: explain what this evidence demonstrates and what you would improve next time.',
  },
  {
    id: 'reasoning', title: 'Reasoning from a passage', subject: 'Reasoning', tracks: ['ucat', 'university'],
    objective: 'Separate what a text supports from what seems plausible.',
    notes: 'Evidence: point to the specific wording relevant to the statement.\nContradiction: the statement conflicts with something the passage says.\nInsufficient information: the passage gives too little evidence to choose between the statement and its opposite.\nQuick check: be wary of words like all or never, which make a statement stronger.',
  },
]
