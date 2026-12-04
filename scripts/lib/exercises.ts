import type { ExerciseId } from './paths.ts';

export interface ExerciseInfo {
  id: ExerciseId;
  title: string;
  minutes: number;
  objective: string;
  condition?: 'baseline' | 'capture' | 'shared-memory';
  startingState: string;
  openlore: 'none' | 'publish' | 'read';
}

export const EXERCISES: Record<ExerciseId, ExerciseInfo> = {
  '01': {
    id: '01',
    title: 'The Amnesiac Agent',
    minutes: 15,
    objective: 'Experience a fresh agent session with no durable shared knowledge.',
    condition: 'baseline',
    startingState: 'A fresh copy of ShopFlow with refunds unimplemented. Package READMEs and code only: the architecture decisions live in OpenLore, which this session cannot reach.',
    openlore: 'none',
  },
  '02': {
    id: '02',
    title: 'Teach an Agent to Remember',
    minutes: 15,
    objective: 'Turn an investigation into durable, reviewed knowledge instead of conversation history.',
    condition: 'capture',
    startingState: 'A fresh copy of ShopFlow. OpenLore is running; agent A can read /standards and can only send notes to the review inbox (/proposals/inbox).',
    openlore: 'publish',
  },
  '03': {
    id: '03',
    title: 'Share Knowledge Across Agents',
    minutes: 15,
    objective: 'Prove that reviewed knowledge survives the end of a conversation and reaches a different agent.',
    condition: 'shared-memory',
    startingState: 'A new copy of ShopFlow, identical to Exercise 01 (same snapshot hash); a new session (agent B); read-only access to /standards and /knowledge.',
    openlore: 'read',
  },
  '04': {
    id: '04',
    title: 'Keep Memory Honest',
    minutes: 25,
    objective: 'Follow a memory through its lifecycle: retrieval, provenance, staleness and conflicts.',
    startingState: 'OpenLore with your reviewed notes. A stale, conflicting note is injected; you find it, trace it and retire it.',
    openlore: 'read',
  },
  '05': {
    id: '05',
    title: 'Who Can Remember What',
    minutes: 30,
    objective: 'Control who reads and writes memory: doc sets, private engineering notes and human review of proposed updates.',
    startingState: 'OpenLore with /standards, /knowledge, /proposals and a private /teams/payments doc set.',
    openlore: 'read',
  },
  '06': {
    id: '06',
    title: 'Does Memory Actually Help?',
    minutes: 30,
    objective: 'Measure correctness, context and exploration instead of assuming an improvement.',
    startingState: 'Your run artifacts in runs/ (or genuine recordings in replay mode).',
    openlore: 'none',
  },
};
