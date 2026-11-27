export type LearningTrackId =
  | 'class10'
  | 'class12'
  | 'jee'
  | 'btech'
  | 'upsc'
  | 'neet'
  | 'ca';

export type LearningResourceType = 'video' | 'notes' | 'practice';

export interface LearningResource {
  id: string;
  title: string;
  type: LearningResourceType;
  provider: string;
  duration: string;
  url: string;
  icon: string;
  objective: string;
}

export interface LearningTrack {
  id: LearningTrackId;
  label: string;
  audience: string;
  goal: string;
  rhythmTemplate: string[];
  starterTasks: string[];
  resources: LearningResource[];
}

export const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'class10',
    label: 'Class 10',
    audience: 'Board exam foundation',
    goal: 'Finish NCERT core chapters with weekly revision and test loops.',
    rhythmTemplate: [
      '60m concept block',
      '20m notes cleanup',
      '30m PYQ practice',
      '10m reflection',
    ],
    starterTasks: [
      'Complete one NCERT chapter summary',
      'Solve 20 mixed practice questions',
      'Revise weak topics before sleep',
    ],
    resources: [
      {
        id: 'c10-v1',
        title: 'Class 10 Maths One Shot (Triangles)',
        type: 'video',
        provider: 'YouTube Lecture',
        duration: '52 min',
        url: 'https://www.youtube.com/results?search_query=class+10+triangles+one+shot',
        icon: 'play-circle-outline',
        objective: 'Concept clarity and quick formula recap',
      },
      {
        id: 'c10-n1',
        title: 'Science NCERT Short Notes Pack',
        type: 'notes',
        provider: 'Revision Notes',
        duration: '15 min read',
        url: 'https://www.youtube.com/results?search_query=class+10+science+short+notes',
        icon: 'document-text-outline',
        objective: 'Fast recall before mock tests',
      },
      {
        id: 'c10-p1',
        title: 'Board PYQ Sprint (90 Questions)',
        type: 'practice',
        provider: 'Practice Set',
        duration: '45 min',
        url: 'https://www.youtube.com/results?search_query=class+10+board+pyq+practice',
        icon: 'clipboard-outline',
        objective: 'Improve speed and pattern memory',
      },
    ],
  },
  {
    id: 'class12',
    label: 'Class 12',
    audience: 'Board + competitive prep bridge',
    goal: 'Balance board-heavy chapters with exam-grade numerical practice.',
    rhythmTemplate: [
      '75m chapter deep dive',
      '25m derivation recall',
      '30m mixed numericals',
      '15m formula sheet updates',
    ],
    starterTasks: [
      'Revise one board-weightage chapter',
      'Complete one timed sample section',
      'Create a one-page formula sheet',
    ],
    resources: [
      {
        id: 'c12-v1',
        title: 'Class 12 Physics Electrostatics Marathon',
        type: 'video',
        provider: 'YouTube Lecture',
        duration: '1h 10m',
        url: 'https://www.youtube.com/results?search_query=class+12+electrostatics+full+lecture',
        icon: 'play-circle-outline',
        objective: 'Build exam-level conceptual confidence',
      },
      {
        id: 'c12-n1',
        title: 'Organic Chemistry Reaction Map Notes',
        type: 'notes',
        provider: 'Revision Notes',
        duration: '18 min read',
        url: 'https://www.youtube.com/results?search_query=class+12+organic+chemistry+short+notes',
        icon: 'document-text-outline',
        objective: 'Memorize reaction flow quickly',
      },
      {
        id: 'c12-p1',
        title: 'Class 12 Maths Differential PYQ Drill',
        type: 'practice',
        provider: 'Practice Set',
        duration: '50 min',
        url: 'https://www.youtube.com/results?search_query=class+12+differential+calculus+pyq',
        icon: 'clipboard-outline',
        objective: 'Accuracy under timed conditions',
      },
    ],
  },
  {
    id: 'jee',
    label: 'JEE',
    audience: 'JEE Main + Advanced aspirants',
    goal: 'Shift from passive lectures to problem-first execution.',
    rhythmTemplate: [
      '90m concept + PYQ blend',
      '40m error log fixes',
      '30m chapter test',
      '15m revision loop',
    ],
    starterTasks: [
      'Solve one mixed PCM advanced sheet',
      'Fix mistakes from error notebook',
      'Revise formulas with spaced repetition',
    ],
    resources: [
      {
        id: 'jee-v1',
        title: 'JEE Physics Full Revision (Mechanics)',
        type: 'video',
        provider: 'YouTube Lecture',
        duration: '1h 25m',
        url: 'https://www.youtube.com/results?search_query=jee+mechanics+full+revision',
        icon: 'play-circle-outline',
        objective: 'Refresh high-yield mechanics blocks',
      },
      {
        id: 'jee-n1',
        title: 'JEE Formula Book in 30 Minutes',
        type: 'notes',
        provider: 'Revision Notes',
        duration: '30 min read',
        url: 'https://www.youtube.com/results?search_query=jee+formula+book+revision',
        icon: 'document-text-outline',
        objective: 'Fast formula consolidation',
      },
      {
        id: 'jee-p1',
        title: 'JEE Advanced PYQ 3-Year Challenge',
        type: 'practice',
        provider: 'Practice Set',
        duration: '60 min',
        url: 'https://www.youtube.com/results?search_query=jee+advanced+pyq+practice',
        icon: 'clipboard-outline',
        objective: 'Test conceptual depth and speed',
      },
    ],
  },
  {
    id: 'btech',
    label: 'BTech',
    audience: 'Engineering students',
    goal: 'Balance CGPA, coding practice, and project execution weekly.',
    rhythmTemplate: [
      '75m theory study sprint',
      '60m coding implementation',
      '20m notes cleanup',
      '20m placement prep',
    ],
    starterTasks: [
      'Complete one DSA pattern set',
      'Build a mini feature for project portfolio',
      'Revise semester core concept notes',
    ],
    resources: [
      {
        id: 'btech-v1',
        title: 'DSA Roadmap Lecture (Placements)',
        type: 'video',
        provider: 'YouTube Lecture',
        duration: '55 min',
        url: 'https://www.youtube.com/results?search_query=btech+dsa+roadmap+placements',
        icon: 'play-circle-outline',
        objective: 'Map interview preparation priorities',
      },
      {
        id: 'btech-n1',
        title: 'DBMS + OS Quick Revision Notes',
        type: 'notes',
        provider: 'Revision Notes',
        duration: '22 min read',
        url: 'https://www.youtube.com/results?search_query=dbms+os+revision+notes',
        icon: 'document-text-outline',
        objective: 'Placement-ready concept revision',
      },
      {
        id: 'btech-p1',
        title: 'LeetCode 75 Timed Session',
        type: 'practice',
        provider: 'Practice Set',
        duration: '45 min',
        url: 'https://www.youtube.com/results?search_query=leetcode+75+problem+set+guide',
        icon: 'clipboard-outline',
        objective: 'Build coding speed and confidence',
      },
    ],
  },
  {
    id: 'upsc',
    label: 'UPSC',
    audience: 'Civil services aspirants',
    goal: 'Integrate static subjects, current affairs, and answer writing daily.',
    rhythmTemplate: [
      '90m GS subject block',
      '30m current affairs notes',
      '30m answer writing',
      '20m revision + map practice',
    ],
    starterTasks: [
      'Revise one NCERT + standard book chapter',
      'Write one mains answer under timer',
      'Update current affairs monthly notes',
    ],
    resources: [
      {
        id: 'upsc-v1',
        title: 'UPSC Polity Complete Revision',
        type: 'video',
        provider: 'YouTube Lecture',
        duration: '1h 12m',
        url: 'https://www.youtube.com/results?search_query=upsc+polity+revision+lecture',
        icon: 'play-circle-outline',
        objective: 'Revise core constitution topics',
      },
      {
        id: 'upsc-n1',
        title: 'Current Affairs Daily Notes Framework',
        type: 'notes',
        provider: 'Revision Notes',
        duration: '20 min read',
        url: 'https://www.youtube.com/results?search_query=upsc+current+affairs+notes+strategy',
        icon: 'document-text-outline',
        objective: 'Capture high-retention facts and context',
      },
      {
        id: 'upsc-p1',
        title: 'Mains Answer Writing Drill',
        type: 'practice',
        provider: 'Practice Set',
        duration: '40 min',
        url: 'https://www.youtube.com/results?search_query=upsc+mains+answer+writing+practice',
        icon: 'clipboard-outline',
        objective: 'Improve structure and speed in answers',
      },
    ],
  },
  {
    id: 'neet',
    label: 'NEET',
    audience: 'Medical entrance aspirants',
    goal: 'Increase biology retention and timed question accuracy.',
    rhythmTemplate: [
      '70m bio concept review',
      '40m MCQ burst',
      '30m weak-topic chemistry',
      '20m error analysis',
    ],
    starterTasks: [
      'Complete one NCERT biology chapter revision',
      'Solve 100 MCQs with timer',
      'Review mistakes and write short fix notes',
    ],
    resources: [
      {
        id: 'neet-v1',
        title: 'NEET Biology Rapid Revision',
        type: 'video',
        provider: 'YouTube Lecture',
        duration: '58 min',
        url: 'https://www.youtube.com/results?search_query=neet+biology+rapid+revision',
        icon: 'play-circle-outline',
        objective: 'High-yield biology chapter recap',
      },
      {
        id: 'neet-n1',
        title: 'NEET Chemistry Named Reactions Notes',
        type: 'notes',
        provider: 'Revision Notes',
        duration: '17 min read',
        url: 'https://www.youtube.com/results?search_query=neet+chemistry+named+reactions+notes',
        icon: 'document-text-outline',
        objective: 'Retain reaction patterns faster',
      },
      {
        id: 'neet-p1',
        title: 'Full-Length NEET MCQ Practice Session',
        type: 'practice',
        provider: 'Practice Set',
        duration: '60 min',
        url: 'https://www.youtube.com/results?search_query=neet+mcq+practice+session',
        icon: 'clipboard-outline',
        objective: 'Build speed and reduce silly mistakes',
      },
    ],
  },
  {
    id: 'ca',
    label: 'CA',
    audience: 'CA Foundation / Inter / Final learners',
    goal: 'Convert dense theory into short revision and test loops.',
    rhythmTemplate: [
      '80m concept lecture',
      '40m practical question drill',
      '25m summary notes rewrite',
      '15m recall test',
    ],
    starterTasks: [
      'Revise one accounting standard chapter',
      'Solve one tax practical sheet',
      'Summarize law provisions into flash notes',
    ],
    resources: [
      {
        id: 'ca-v1',
        title: 'CA Accounts Concept Marathon',
        type: 'video',
        provider: 'YouTube Lecture',
        duration: '1h 05m',
        url: 'https://www.youtube.com/results?search_query=ca+accounts+full+revision+lecture',
        icon: 'play-circle-outline',
        objective: 'Clarify accounting standards quickly',
      },
      {
        id: 'ca-n1',
        title: 'CA Law Bare Act Short Notes',
        type: 'notes',
        provider: 'Revision Notes',
        duration: '16 min read',
        url: 'https://www.youtube.com/results?search_query=ca+law+short+notes',
        icon: 'document-text-outline',
        objective: 'Retain law keywords and structure',
      },
      {
        id: 'ca-p1',
        title: 'Taxation Problem Solving Sprint',
        type: 'practice',
        provider: 'Practice Set',
        duration: '50 min',
        url: 'https://www.youtube.com/results?search_query=ca+taxation+question+practice',
        icon: 'clipboard-outline',
        objective: 'Improve practical solving accuracy',
      },
    ],
  },
];

export const DEFAULT_TRACK_ID: LearningTrackId = 'jee';
