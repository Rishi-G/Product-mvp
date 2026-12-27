// "doing" and "topic" are how the skill sounds inside a question.
export const role = { title: 'Senior Product Designer', skills: [
  { name: 'User research', weight: 3, doing: 'run user research', topic: 'user research' },
  { name: 'Design systems', weight: 3, doing: 'worked on a design system', topic: 'design system' },
  { name: 'Prototyping', weight: 2, doing: 'built prototypes', topic: 'prototyping' },
  { name: 'Accessibility', weight: 1, doing: 'worked on accessibility', topic: 'accessibility' },
  { name: 'Stakeholders', weight: 1, doing: 'worked with stakeholders', topic: 'stakeholder' },
] }
export const candidates = [
  { id: 'Ananya Rao', look: 3, proof: { 'User research': 'claim', 'Design systems': 'claim', Prototyping: 'claim', Accessibility: 'claim', Stakeholders: 'claim' } },
  { id: 'Meera Nair', look: 0, proof: { 'User research': 'reference', 'Design systems': 'link', Prototyping: 'demo' } },
  { id: 'Kabir Sethi', look: 2, proof: { 'User research': 'link', 'Design systems': 'claim', Prototyping: 'link', Stakeholders: 'reference' } },
  { id: 'Dev Malhotra', look: 1, proof: { 'Design systems': 'demo', Prototyping: 'link', Accessibility: 'link', 'User research': 'none' } },
]
