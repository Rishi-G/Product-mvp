export const agents = [
  { id: 'Refund agent', short: 'Refunds', actsAlone: true, producesWork: true, reversible: false, controls: ['Named owner', 'Activity log', 'Cost limit', 'Success measure', 'Human approval'], monthlyCost: 60000, monthlyValue: 210000 },
  { id: 'Meeting notes agent', short: 'Notes', actsAlone: false, producesWork: true, reversible: true, controls: ['Named owner', 'Success measure', 'Human approval'], monthlyCost: 9000, monthlyValue: 40000 },
  { id: 'Ticket routing agent', short: 'Tickets', actsAlone: true, producesWork: true, reversible: true, controls: ['Activity log'], monthlyCost: 25000, monthlyValue: 30000 },
  { id: 'Report helper', short: 'Reports', actsAlone: false, producesWork: false, reversible: true, controls: ['Named owner', 'Success measure'], monthlyCost: 30000, monthlyValue: 18000 },
]
