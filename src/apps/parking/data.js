const x = (plate, minutes, ticket, mode, paid, tagPlate) => ({ plate, minutes, ticket, mode, paid, tagPlate })
export const shifts = [
  { id: 'S1 morning', site: 'Lot A, market', attendant: 'Attendant 1', cashHanded: 180, exits: [x('DL01AA1001', 50, 'T101', 'fastag', 40, 'DL01AA1001'), x('UP16BB2002', 130, 'T102', 'cash', 80), x('DL03CC3003', 200, 'T103', 'cash', 100), x('HR26DD4004', 45, 'T104', 'upi', 40)] },
  { id: 'S2 evening', site: 'Lot A, market', attendant: 'Attendant 2', cashHanded: 120, exits: [x('DL08EE5005', 95, null, 'cash', 0), x('DL10FF6006', 310, 'T106', 'cash', 80), x('UP14GG7007', 70, 'T107', 'cash', 60), x('DL05HH8008', 150, 'T108', 'cash', 80), x('DL02JJ9009', 60, 'T109', 'fastag', 40, 'DL02JJ9900')] },
  { id: 'S3 night', site: 'Lot B, hospital', attendant: 'Attendant 3', cashHanded: 60, exits: [x('UP32KK1110', 480, 'T110', 'upi', 180), x('DL07LL1211', 240, 'T111', 'cash', 0), x('DL09MM1312', 65, 'T112', 'cash', 60), x('DL11NN1413', 700, null, 'cash', 0)] },
  { id: 'S4 morning', site: 'Lot B, hospital', attendant: 'Attendant 4', cashHanded: 100, exits: [x('DL12PP1514', 80, 'T114', 'cash', 60), x('DL13QQ1615', 30, 'T115', 'cash', 40), x('UP80RR1716', 125, 'T116', 'fastag', 80, 'UP80RR1716')] },
]
