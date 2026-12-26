import { expect, test } from 'vitest'
import { score, rank } from './logic.js'
import { role, candidates } from './data.js'
test('a resume that claims everything proves little', () => { const r = score(candidates[0], role); expect(r.claimed).toBe(100); expect(r.proven).toBe(20) })
test('proof beats claims in the ranking', () => expect(rank(candidates, role)[0].id).toBe('Candidate 2'))
test('the next question targets the heaviest unproven skill', () => expect(score(candidates[3], role).ask).toContain('User research'))
test('nobody is dropped', () => expect(rank(candidates, role)).toHaveLength(candidates.length))
