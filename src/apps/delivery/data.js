export const agents = [
  { id: 'Refund agent', actsAlone: true, producesWork: true, reversible: false, controls: ['Named owner', 'Activity log', 'Cost limit', 'Success measure', 'Human approval'], monthlyCost: 60000, monthlyValue: 210000 },
  { id: 'Meeting notes agent', actsAlone: false, producesWork: true, reversible: true, controls: ['Named owner', 'Success measure', 'Human approval'], monthlyCost: 9000, monthlyValue: 40000 },
  { id: 'Ticket routing agent', actsAlone: true, producesWork: true, reversible: true, controls: ['Activity log'], monthlyCost: 25000, monthlyValue: 30000 },
  { id: 'Report helper', actsAlone: false, producesWork: false, reversible: true, controls: ['Named owner', 'Success measure'], monthlyCost: 30000, monthlyValue: 18000 },
]
