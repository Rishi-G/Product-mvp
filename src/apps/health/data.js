const f = ['Discharge summary', 'Final bill', 'Investigation reports', 'Pharmacy bill']
export const NOW = 600
export const claims = [
  { id: 'C-201', patient: 'Gopal Rawat', look: 4, stage: 'final', implant: true, docs: f, approved: 180000, bill: 214000, admitDiagnosis: 'Knee arthritis', finalDiagnosis: 'Knee arthritis', roomRent: 5000, roomCap: 5000, sentAt: null },
  { id: 'C-202', patient: 'Sunita Iyer', look: 3, stage: 'preauth', docs: ['Policy card', 'Photo ID', 'Doctor note', 'Cost estimate'], sentAt: 525 },
  { id: 'C-203', patient: 'Lakshmi Barua', look: 5, stage: 'final', docs: f, approved: 90000, bill: 82000, admitDiagnosis: 'Fever, cause unknown', finalDiagnosis: 'Dengue', roomRent: 7000, roomCap: 6000, sentAt: null },
  { id: 'C-204', patient: 'Imran Sheikh', look: 2, stage: 'final', docs: f, approved: 60000, bill: 58000, admitDiagnosis: 'Appendicitis', finalDiagnosis: 'Appendicitis', roomRent: 4000, roomCap: 5000, sentAt: 455 },
  { id: 'C-205', patient: 'Dev Chauhan', look: 1, stage: 'preauth', docs: ['Policy card', 'Doctor note'], sentAt: null },
]
