import { expect, test } from 'vitest'
import { levelFor, gate } from './logic.js'
import { agents } from './data.js'
test('level follows freedom to act and undo', () => expect(agents.map(levelFor)).toEqual([4, 2, 3, 1]))
test('decisions', () => expect(agents.map(a => gate(a).decision)).toEqual(['Fix first', 'Go', 'Stop', 'Fix first']))
test('cost above value blocks a go even with all controls', () => { const g = gate(agents[3]); expect(g.missing).toHaveLength(0); expect(g.overspend).toBe(true) })
test('the lower level option names what it still needs', () => { expect(gate(agents[2]).lower).toContain('named owner'); expect(gate(agents[0]).lower).toContain('in place') })
