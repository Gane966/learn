"""Core set: Mental reasoning (6 topics)."""
from itertools import permutations
from lib import Q, only

LT = lambda i: chr(65 + i % 26)
LI = lambda c: ord(c) - 65
shift = lambda w, k: ''.join(LT(LI(c) + k) for c in w)
opp = lambda w: ''.join(LT(25 - LI(c)) for c in w)

# ---------------- Analogy ----------------
t = 'r_analogy'
Q(t, 'Number analogy: cubes', "3 : 27 :: 5 : ?", ['125', '25', '15', '243'], "27 = 3³, so 5³ = 125.", chk=5 ** 3)
Q(t, 'Number analogy: n² + 1', "7 : 50 :: 9 : ?", ['82', '81', '90', '63'], "50 = 7² + 1, so 9² + 1 = 82.", chk=9 ** 2 + 1)
Q(t, 'Number analogy: squares', "12 : 144 :: 15 : ?", ['225', '180', '196', '256'], "144 = 12², so 15² = 225.", chk=15 ** 2)
Q(t, 'Number analogy: n(n + 1)', "6 : 42 :: 8 : ?", ['72', '64', '56', '80'], "42 = 6 × 7, so 8 × 9 = 72.", chk=8 * 9)
Q(t, 'Number analogy: square roots', "16 : 4 :: 81 : ?", ['9', '27', '8', '3'], "4 = √16, so √81 = 9.", chk=9 if 9 * 9 == 81 else None)
Q(t, 'Letter analogy: fixed shift', "ACE : BDF :: GIK : ?", ['HJL', 'HIJ', 'IKM', 'FHJ'], "Each letter moves one place forward.", chk=shift('GIK', 1))
Q(t, 'Letter analogy: two-way shift', "CX : DW :: EV : ?", ['FU', 'FW', 'DU', 'GT'], "The first letter moves +1 and the second −1.",
  chk=LT(LI('E') + 1) + LT(LI('V') - 1))
Q(t, 'Word analogy: worker and workplace', "Doctor : Hospital :: Teacher : ?", ['School', 'Student', 'Book', 'Lesson'],
  "A doctor works in a hospital; a teacher works in a school.")
Q(t, 'Word analogy: tool and function', "Pen : Write :: Knife : ?", ['Cut', 'Sharp', 'Kitchen', 'Steel'], "A pen is used to write; a knife is used to cut.")
Q(t, 'Word analogy: operator and vehicle', "Driver : Bus :: Pilot : ?", ['Aeroplane', 'Airport', 'Sky', 'Passenger'],
  "A driver operates a bus; a pilot operates an aeroplane.")
Q(t, 'Word analogy: unit and quantity', "Kilogram : Mass :: Kelvin : ?", ['Temperature', 'Length', 'Heat', 'Pressure'],
  "The kilogram is the SI unit of mass; the kelvin is the SI unit of temperature.")

# ---------------- Number series (next term computed from the rule) ----------------
t = 'r_numser'
Q(t, 'Squares', "What comes next? 4, 9, 16, 25, 36, ?", ['49', '45', '48', '42'], "Squares of 2, 3, 4, 5, 6; next is 7² = 49.", chk=7 ** 2)
Q(t, 'Multiply by a constant (geometric)', "What comes next? 2, 6, 18, 54, ?", ['162', '108', '72', '216'], "Each term is multiplied by 3.", chk=54 * 3)
Q(t, 'Differences growing by 2', "What comes next? 3, 5, 9, 15, 23, ?", ['33', '31', '35', '29'], "Differences are 2, 4, 6, 8, so the next is +10.",
  chk=23 + 10)
Q(t, 'Cubes', "What comes next? 1, 8, 27, 64, 125, ?", ['216', '196', '225', '343'], "Cubes of 1 to 5; next is 6³ = 216.", chk=6 ** 3)
Q(t, '× 2 + 1 pattern', "What comes next? 5, 11, 23, 47, ?", ['95', '94', '96', '71'], "Each term is (previous × 2) + 1.", chk=47 * 2 + 1)
Q(t, 'Prime numbers', "What comes next? 2, 3, 5, 7, 11, 13, ?", ['17', '15', '19', '16'], "These are consecutive primes; the next prime after 13 is 17.",
  chk=next(n for n in range(14, 30) if all(n % d for d in range(2, n))))
Q(t, 'Fibonacci-type', "What comes next? 1, 1, 2, 3, 5, 8, ?", ['13', '11', '12', '16'], "Each term is the sum of the two before it: 5 + 8 = 13.", chk=5 + 8)
Q(t, 'Alternating operations', "What comes next? 10, 8, 13, 11, 16, 14, ?", ['19', '12', '17', '18'], "The pattern is −2, +5, −2, +5, …; 14 + 5 = 19.", chk=14 + 5)
Q(t, 'Missing term', "Find the missing number: 6, 11, ?, 36, 56", ['21', '20', '24', '26'], "Differences are 5, 10, 15, 20: 6, 11, 21, 36, 56.",
  chk=only(range(12, 36), lambda x: (x - 11, 36 - x, 56 - 36) == (10, 15, 20)))
Q(t, 'Finding the wrong number', "Which number is wrong in the series 3, 7, 15, 31, 63, 128?", ['128', '63', '15', '31'],
  "Each term is (previous × 2) + 1, so 128 should be 127.", chk=only([3, 7, 15, 31, 63, 128][1:], lambda x: [3, 7, 15, 31, 63, 128][[3, 7, 15, 31, 63, 128].index(x) - 1] * 2 + 1 != x))
Q(t, 'n³ + n² pattern', "What comes next? 2, 12, 36, 80, 150, ?", ['252', '240', '216', '294'], "The terms are n³ + n² for n = 1 to 5; for n = 6: 216 + 36 = 252.",
  chk=6 ** 3 + 6 ** 2)

# ---------------- Letter series ----------------
t = 'r_letser'
Q(t, 'Growing jumps', "What comes next? A, C, F, J, O, ?", ['U', 'T', 'V', 'S'], "Jumps of +2, +3, +4, +5, so next is +6: O → U.", chk=LT(LI('O') + 6))
Q(t, 'Backward jumps', "What comes next? Z, X, V, T, ?", ['R', 'S', 'Q', 'P'], "Each letter moves two places back.", chk=LT(LI('T') - 2))
Q(t, 'Opposite-letter pairs', "What comes next? AZ, BY, CX, DW, ?", ['EV', 'EW', 'FV', 'DV'], "First letters go forward, second letters go back: E and V.",
  chk=LT(4) + LT(25 - 4))
Q(t, 'Fixed jump of 3', "What comes next? B, E, H, K, ?", ['N', 'M', 'O', 'L'], "Each letter moves three places forward.", chk=LT(LI('K') + 3))
Q(t, 'Letter groups', "What comes next? ACE, GIK, MOQ, ?", ['SUW', 'RTV', 'SVY', 'TVX'],
  "Each group is three letters two apart, and each group starts six letters after the previous one.", chk=''.join(LT(LI('M') + 6 + 2 * i) for i in range(3)))
Q(t, 'Pairs skipping one letter', "What comes next? AB, DE, GH, JK, ?", ['MN', 'LM', 'NO', 'MO'], "Pairs of consecutive letters, skipping one letter between pairs.",
  chk=LT(LI('J') + 3) + LT(LI('K') + 3))
Q(t, 'Missing letter (backward)', "Find the missing letter: Q, N, K, ?, E", ['H', 'G', 'I', 'F'], "Each letter moves three places back: K → H → E.",
  chk=LT(LI('K') - 3))
Q(t, 'Repeating letter groups', "What comes next? AAB, BBC, CCD, ?", ['DDE', 'DEE', 'CDD', 'EEF'], "Each group moves one letter forward.", chk=shift('CCD', 1))
Q(t, 'Two interleaved series', "What comes next? Z, A, Y, B, X, C, ?", ['W', 'D', 'V', 'U'],
  "Two series alternate: Z, Y, X, … going back and A, B, C, … going forward. Next comes W.", chk=LT(LI('X') - 1))
Q(t, 'Letters with numbers', "What comes next? A1, C3, E5, G7, ?", ['I9', 'H8', 'I8', 'J10'], "Each letter skips one and the number is its position in the alphabet.",
  chk=f"{LT(8)}{8 + 1}")

# ---------------- Coding and decoding ----------------
t = 'r_code'
Q(t, 'Fixed letter shift', "In a code, TRAIN is written as VTCKP. How is BRAKE written in that code?", ['DTCMG', 'CSBLF', 'DTCLG', 'ZPYIC'],
  "Each letter moves two places forward.", chk=shift('BRAKE', 2) if shift('TRAIN', 2) == 'VTCKP' else None)
Q(t, 'Reversed letters', "If SIGNAL is written as LANGIS, how is STATION written?", ['NOITATS', 'NOITTAS', 'SNOITAT', 'TATSNOI'],
  "The letters are written in reverse order.", chk='STATION'[::-1] if 'SIGNAL'[::-1] == 'LANGIS' else None)
Q(t, 'Opposite letters (A↔Z)', "In a code, each letter is replaced by its opposite letter (A↔Z, B↔Y, …). How is CAT written?", ['XZG', 'DBU', 'XZF', 'YAG'],
  "C ↔ X, A ↔ Z, T ↔ G.", chk=opp('CAT'))
Q(t, 'Letter values (sum)', "If BAD = 7 (B = 2, A = 1, D = 4), what is CAB?", ['6', '7', '5', '8'], "C + A + B = 3 + 1 + 2 = 6.",
  chk=sum(LI(c) + 1 for c in 'CAB') if sum(LI(c) + 1 for c in 'BAD') == 7 else None)
Q(t, 'Letter positions', "If RAIL is coded as 18-1-9-12, how is LINE coded?", ['12-9-14-5', '12-9-13-5', '11-9-14-5', '12-8-14-5'],
  "Each letter is replaced by its position in the alphabet.", chk='-'.join(str(LI(c) + 1) for c in 'LINE'))
Q(t, 'Backward shift', "In a code, each letter is replaced by the letter just before it. How is TICKET written?", ['SHBJDS', 'UJDLFU', 'SHBJDT', 'SIBJDS'],
  "T → S, I → H, C → B, K → J, E → D, T → S.", chk=shift('TICKET', -1))
Q(t, 'Swapping positions', "If TRACK is written as KRACT, how is BRAKE written?", ['ERAKB', 'EKARB', 'BRAKE', 'RBAEK'],
  "The first and last letters change places.", chk=(lambda w: w[-1] + w[1:-1] + w[0])('BRAKE') if (lambda w: w[-1] + w[1:-1] + w[0])('TRACK') == 'KRACT' else None)
SENT = {'pin ka ta': 'train is late', 'ka mo pin': 'train is fast', 'ta zo': 'late bus'}
Q(t, 'Sentence (word) coding', "In a code, 'pin ka ta' means 'train is late', 'ka mo pin' means 'train is fast' and 'ta zo' means 'late bus'. What is the code for 'late'?",
  ['ta', 'pin', 'ka', 'zo'], "'late' appears in the first and third sentences; the only code common to both is 'ta'.",
  chk=only(['pin', 'ka', 'ta', 'mo', 'zo'], lambda c: all((c in k.split()) == ('late' in v.split()) for k, v in SENT.items())))
Q(t, 'Letter-value coding of words', "If CAT is coded as 24 (3 + 1 + 20), how is DOG coded?", ['26', '25', '27', '30'], "4 + 15 + 7 = 26.",
  chk=sum(LI(c) + 1 for c in 'DOG') if sum(LI(c) + 1 for c in 'CAT') == 24 else None)
Q(t, 'Alternating +1 and −1', "If GATE is written as HZUD, how is RAIL written?", ['SZJK', 'SBJM', 'QZHK', 'SZJM'],
  "Letters move +1, −1, +1, −1 in turn.", chk=''.join(LT(LI(c) + (1 if i % 2 == 0 else -1)) for i, c in enumerate('RAIL')))

# ---------------- Ranking ----------------
t = 'r_rank'
Q(t, 'Total from both ends', "In a row, Meena is 14th from the front and 23rd from the back. How many people are in the row?", ['36', '37', '35', '38'],
  "14 + 23 − 1 = 36.", chk=14 + 23 - 1)
Q(t, 'Rank from the other end', "In a class of 45, Arun ranks 17th from the top. What is his rank from the bottom?", ['29th', '28th', '30th', '27th'],
  "45 − 17 + 1 = 29.", chk=45 - 17 + 1)
Q(t, 'People between two persons', "In a row of 40 people, A is 12th from the left and B is 18th from the right. How many people stand between A and B?", ['10', '11', '9', '12'],
  "B is 23rd from the left; between 12th and 23rd there are 10 people.", chk=(40 - 18 + 1) - 12 - 1)
Q(t, 'Interchanging positions', "A is 15th from the left and B is 22nd from the right in a row. They swap places, and A becomes 26th from the left. How many people are in the row?",
  ['47', '48', '36', '41'], "After the swap A is where B was: 26th from the left and 22nd from the right. Total = 26 + 22 − 1 = 47.", chk=26 + 22 - 1)
Q(t, 'Position after moving back', "In a queue of 25, Meena is 9th from the front. Ravi is 4 places behind Meena. What is Ravi's position from the back?", ['13th', '12th', '14th', '16th'],
  "Ravi is 13th from the front; 25 − 13 + 1 = 13th from the back.", chk=25 - (9 + 4) + 1)
Q(t, 'Between two ranks', "In a class of 50, how many students rank between the 10th from the top and the 10th from the bottom?", ['30', '31', '29', '32'],
  "10th from the bottom is 41st from the top; between 10th and 41st there are 30 students.", chk=(50 - 10 + 1) - 10 - 1)
Q(t, 'Rank from relative positions', "In a class of 30, Ravi is 8th from the top and Asha is 5 ranks below Ravi. What is Asha's rank from the bottom?", ['18th', '17th', '19th', '13th'],
  "Asha is 13th from the top; 30 − 13 + 1 = 18th from the bottom.", chk=30 - (8 + 5) + 1)
HT = "Among five friends, A is taller than B, C is shorter than D but taller than A, and E is the shortest."
Q(t, 'Ordering by comparison', HT + " Who is the second tallest?", ['C', 'D', 'A', 'B'], "Order from tallest: D, C, A, B, E.",
  chk=(lambda o: o[1])(only([o for o in permutations('ABCDE')],
                            lambda o: o.index('A') < o.index('B') and o.index('D') < o.index('C') < o.index('A') and o[-1] == 'E')))
Q(t, 'Same position from both ends', "A tree is 7th from either end of a row of trees. How many trees are in the row?", ['13', '14', '12', '15'],
  "7 + 7 − 1 = 13.", chk=7 + 7 - 1)
Q(t, 'Position behind someone', "In a queue of 30, P is 11th from the front and Q is 5 places behind P. What is Q's position from the back?", ['15th', '14th', '16th', '20th'],
  "Q is 16th from the front; 30 − 16 + 1 = 15th from the back.", chk=30 - (11 + 5) + 1)

# ---------------- Arrangements (each checked by trying every arrangement) ----------------
t = 'r_arr'


def solve(people, n, cons, circular=False):
    sols = []
    for p in permutations(range(n), len(people)):
        s = dict(zip(people, p))
        if circular and s[people[0]] != 0:
            continue                       # fix one seat to remove rotations
        if all(c(s) for c in cons):
            sols.append(s)
    assert len(sols) == 1, (people, len(sols))
    return sols[0]


A1 = ("Seven people A, B, C, D, E, F and G sit in a row facing north. D sits exactly in the middle. A sits third to the left of D. "
      "B sits immediately to the right of D. C sits immediately to the left of D. E sits at one of the ends. G is not next to E.")
# positions 0..6 from the left; facing north, right = +1
s1 = solve('ABCDEFG', 7, [lambda s: s['D'] == 3, lambda s: s['A'] == s['D'] - 3, lambda s: s['B'] == s['D'] + 1, lambda s: s['C'] == s['D'] - 1,
                          lambda s: s['E'] in (0, 6), lambda s: abs(s['G'] - s['E']) != 1])
Q(t, 'Linear row (facing north)', "Who sits second from the right end?", ['F', 'B', 'E', 'G'],
  "From the left: A, G, C, D, B, F, E. Second from the right is F.", chk=[p for p in s1 if s1[p] == 5][0], passage=A1)
Q(t, 'Linear row (facing north)', "Who sits between A and C?", ['G', 'F', 'B', 'E'], "From the left: A, G, C, D, B, F, E.",
  chk=[p for p in s1 if s1[p] == 1][0], passage=A1)
A2 = ("Six people J, K, L, M, N and O sit around a circular table facing the centre. J sits opposite M. K sits immediately to the left of J. "
      "N sits second to the right of K. O sits immediately to the right of M.")
# seats numbered clockwise; facing the centre, left is clockwise (+1)
lf, rt, op = (lambda x: (x + 1) % 6), (lambda x: (x - 1) % 6), (lambda x: (x + 3) % 6)
s2 = solve('JKLMNO', 6, [lambda s: s['M'] == op(s['J']), lambda s: s['K'] == lf(s['J']), lambda s: s['N'] == rt(rt(s['K'])),
                         lambda s: s['O'] == rt(s['M'])], circular=True)
Q(t, 'Circular table (facing the centre)', "Who sits opposite K?", ['L', 'N', 'O', 'M'],
  "Clockwise from J: J, K, O, M, L, N. K and L are three seats apart.", chk=[p for p in s2 if s2[p] == op(s2['K'])][0], passage=A2)
Q(t, 'Circular table (facing the centre)', "Who sits immediately to the left of N?", ['J', 'L', 'K', 'O'],
  "Facing the centre, left is clockwise; the seat clockwise from N is J.", chk=[p for p in s2 if s2[p] == lf(s2['N'])][0], passage=A2)
A3 = ("Five people P, Q, R, S and T sit in a row facing north. Q sits at the left end. R sits second to the right of Q. T is not next to R. "
      "S sits somewhere to the left of T. P sits next to Q.")
s3 = solve('PQRST', 5, [lambda s: s['Q'] == 0, lambda s: s['R'] == s['Q'] + 2, lambda s: abs(s['T'] - s['R']) != 1, lambda s: s['S'] < s['T'],
                        lambda s: abs(s['P'] - s['Q']) == 1])
Q(t, 'Linear row (facing north)', "Who sits in the middle of the row?", ['R', 'S', 'P', 'T'], "From the left: Q, P, R, S, T.",
  chk=[p for p in s3 if s3[p] == 2][0], passage=A3)
Q(t, 'Linear row (facing north)', "Who sits immediately to the left of T?", ['S', 'R', 'P', 'Q'], "From the left: Q, P, R, S, T.",
  chk=[p for p in s3 if s3[p] == s3['T'] - 1][0], passage=A3)
A4 = ("Six people U, V, W, X, Y and Z sit in a row facing north. U sits at the left end and V at the right end. W is fourth from the right end. "
      "X sits immediately to the right of W. Y is not next to U.")
s4 = solve('UVWXYZ', 6, [lambda s: s['U'] == 0, lambda s: s['V'] == 5, lambda s: s['W'] == 6 - 4, lambda s: s['X'] == s['W'] + 1, lambda s: abs(s['Y'] - s['U']) != 1])
Q(t, 'Linear row (facing north)', "Who sits second from the left end?", ['Z', 'Y', 'W', 'X'], "From the left: U, Z, W, X, Y, V.",
  chk=[p for p in s4 if s4[p] == 1][0], passage=A4)
Q(t, 'Counting people between', "How many people sit between Z and Y?", ['2', '1', '3', '0'], "From the left: U, Z, W, X, Y, V. W and X sit between them.",
  chk=abs(s4['Y'] - s4['Z']) - 1, passage=A4)
A5 = ("Five friends sit in a row facing south: K, L, M, N and O. L sits at the extreme right end (their own right). M sits immediately to the left of L. "
      "K sits at the other end. O is not next to K.")
# facing south, a person's right is towards the viewer's left: number seats from their right (0 = extreme right)
s5 = solve('KLMNO', 5, [lambda s: s['L'] == 0, lambda s: s['M'] == s['L'] + 1, lambda s: s['K'] == 4, lambda s: abs(s['O'] - s['K']) != 1])
Q(t, 'Row facing south (directions reverse)', "Who sits exactly in the middle?", ['O', 'N', 'M', 'K'],
  "Counting from their right: L, M, O, N, K. O is in the middle.", chk=[p for p in s5 if s5[p] == 2][0], passage=A5)
Q(t, 'Row facing south (directions reverse)', "Who sits immediately to the right of N (on N's own right)?", ['O', 'K', 'M', 'L'],
  "Counting from their right: L, M, O, N, K. N's right neighbour is O.", chk=[p for p in s5 if s5[p] == s5['N'] - 1][0], passage=A5)
