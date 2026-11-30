export type UkLearningTrackId = 'gcse' | 'a-level' | 'national-5' | 'higher' | 'advanced-higher' | 'btec' | 't-level' | 'ucat' | 'university'

// Existing saved notes and cards may still refer to a previous track ID.
export type LearningTrackId = UkLearningTrackId | 'class10' | 'class12' | 'jee' | 'btech' | 'upsc' | 'neet' | 'ca'

export interface LearningTrack {
  id: UkLearningTrackId
  label: string
  audience: string
  goal: string
  rhythmTemplate: string[]
  starterTasks: string[]
}

export const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'gcse', label: 'GCSE', audience: 'Secondary school revision',
    goal: 'Revise one topic and practise questions for your own exam board and tier.',
    rhythmTemplate: ['25m learn a topic', '10m retrieval practice', '20m past-paper questions', '5m review the mark scheme'],
    starterTasks: ['Choose one topic from your specification', 'Answer a past-paper question', 'Turn your mistakes into flashcards'],
  },
  {
    id: 'a-level', label: 'A level', audience: 'Sixth form and college',
    goal: 'Build confidence with extended answers, applied problems and synoptic links.',
    rhythmTemplate: ['35m study a concept', '25m exam-style problem', '10m compare with the mark scheme'],
    starterTasks: ['Explain one link between two topics', 'Complete one timed question', 'Note any marks you missed and why'],
  },
  {
    id: 'national-5', label: 'National 5', audience: 'Scotland’s senior phase',
    goal: 'Use your course specification to connect knowledge with practice questions.',
    rhythmTemplate: ['25m review a topic', '20m past-paper practice', '10m revisit errors'],
    starterTasks: ['Check one topic against your course specification', 'Complete one past-paper section'],
  },
  {
    id: 'higher', label: 'Higher', audience: 'Scotland’s senior phase',
    goal: 'Practise using evidence, explaining your reasoning and answering under time pressure.',
    rhythmTemplate: ['30m study a concept', '25m timed practice', '10m review the marking instructions'],
    starterTasks: ['Practise one extended response', 'Identify one improvement using the marking instructions'],
  },
  {
    id: 'advanced-higher', label: 'Advanced Higher', audience: 'Scotland’s senior phase',
    goal: 'Plan independent study and practise applying concepts to unfamiliar problems.',
    rhythmTemplate: ['40m independent study', '25m applied practice', '10m review'],
    starterTasks: ['Break one project milestone into tasks', 'Work through one unfamiliar problem'],
  },
  {
    id: 'btec', label: 'BTEC', audience: 'Vocational study',
    goal: 'Build portfolio evidence and plan revision for assessed units.',
    rhythmTemplate: ['25m review assessment criteria', '35m portfolio or unit work', '10m check evidence'],
    starterTasks: ['Match your evidence to the assignment criteria', 'Plan your next assessment milestone'],
  },
  {
    id: 't-level', label: 'T Level', audience: 'Technical study in England',
    goal: 'Link core concepts with practical and placement evidence.',
    rhythmTemplate: ['30m core knowledge', '25m applied practice', '10m review evidence'],
    starterTasks: ['Practise one core assessment question', 'Record one example from your industry placement'],
  },
  {
    id: 'ucat', label: 'UCAT', audience: 'Medicine and dentistry applicants',
    goal: 'Build timed reasoning skills and review mistakes systematically.',
    rhythmTemplate: ['15m practise a question type', '20m timed set', '15m review'],
    starterTasks: ['Choose one reasoning question type', 'Record why you missed each question'],
  },
  {
    id: 'university', label: 'University', audience: 'Degree and independent study',
    goal: 'Turn lectures into notes you can explain, recall and apply.',
    rhythmTemplate: ['35m read or watch a lecture', '15m retrieve key points', '25m practise or write'],
    starterTasks: ['Summarise a lecture from memory', 'Apply one concept to a new example'],
  },
]

export const DEFAULT_TRACK_ID: UkLearningTrackId = 'gcse'

export const examBoards = ['AQA', 'Pearson Edexcel', 'OCR', 'WJEC', 'Eduqas', 'CCEA', 'Qualifications Scotland', 'Other'] as const
export type ExamBoard = (typeof examBoards)[number]
