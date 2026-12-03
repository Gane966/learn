"""Core set: Data analysis & interpretation (10 topics). All numeric answers are computed from the chart data."""
from fractions import Fraction as F
from lib import Q, only, fmt

# ---------------- Tabular data ----------------
t = 'd_table'
ST = ['Rampur', 'Sitapur', 'Devgarh', 'Kalyani', 'Nandpur']
D = {'Rampur': [40, 48, 60], 'Sitapur': [55, 50, 66], 'Devgarh': [30, 36, 42], 'Kalyani': [62, 70, 77], 'Nandpur': [25, 30, 33]}
YR = ['2022', '2023', '2024']
TAB = {'type': 'table', 'title': 'Passengers handled (in lakh)', 'columns': ['Station'] + YR, 'rows': [[s] + D[s] for s in ST]}
tot = [sum(D[s][i] for s in ST) for i in range(3)]
Q(t, 'Percentage change between two years', "By what percentage did passengers at Rampur increase from 2023 to 2024?", ['25%', '20%', '12%', '30%'],
  "(60 − 48) ÷ 48 × 100 = 25%.", chk=F(D['Rampur'][2] - D['Rampur'][1], D['Rampur'][1]) * 100, chart=TAB)
Q(t, 'Column total', "What was the total number of passengers (in lakh) at all five stations in 2024?", ['278', '281', '268', '290'],
  "60 + 66 + 42 + 77 + 33 = 278.", chk=tot[2], chart=TAB)
Q(t, 'Column average', "What was the average number of passengers per station (in lakh) in 2022?", ['42.4', '42', '43.5', '53'],
  "Total 2022 = 212; 212 ÷ 5 = 42.4.", chk=F(tot[0], 5), chart=TAB)
Q(t, 'Ratio of two cells', "What is the ratio of passengers at Sitapur to those at Kalyani in 2022?", ['55 : 62', '62 : 55', '50 : 70', '11 : 14'],
  "Sitapur 55, Kalyani 62: 55 : 62 (already in lowest terms).",
  chk=(lambda r: f"{r.numerator} : {r.denominator}")(F(D['Sitapur'][0], D['Kalyani'][0])), chart=TAB)
best = max(ST, key=lambda s: F(D[s][2] - D[s][0], D[s][0]))
Q(t, 'Highest growth rate', "Which station had the highest percentage growth from 2022 to 2024?", ['Rampur', 'Devgarh', 'Nandpur', 'Kalyani'],
  "Growth: Rampur 50%, Sitapur 20%, Devgarh 40%, Kalyani about 24%, Nandpur 32%.", chk=best, chart=TAB)
Q(t, 'Share of a total (approximation)', "Kalyani's passengers in 2023 were approximately what percent of the total for all five stations that year?",
  ['30%', '25%', '35%', '28%'], "Total 2023 = 234; 70 ÷ 234 × 100 ≈ 29.9%, about 30%.",
  chk=round(F(D['Kalyani'][1], tot[1]) * 100), chart=TAB)
Q(t, 'Spotting a decrease', "In how many stations did the number of passengers fall from one year to the next at least once?", ['1', '0', '2', '3'],
  "Only Sitapur fell (55 to 50, from 2022 to 2023).",
  chk=sum(1 for s in ST if D[s][1] < D[s][0] or D[s][2] < D[s][1]), chart=TAB)
Q(t, 'Difference between totals', "By how much (in lakh) did the total for all stations in 2024 exceed that in 2022?", ['66', '56', '70', '62'],
  "278 − 212 = 66.", chk=tot[2] - tot[0], chart=TAB)
Q(t, 'Row total', "What was Kalyani's total over the three years (in lakh)?", ['209', '199', '219', '147'],
  "62 + 70 + 77 = 209.", chk=sum(D['Kalyani']), chart=TAB)
Q(t, 'Comparing two cells as a percentage', "In 2024, Nandpur's passengers were approximately what percent of Kalyani's?", ['43%', '40%', '47%', '233%'],
  "33 ÷ 77 × 100 ≈ 42.9%, about 43%.", chk=round(F(33, 77) * 100), chart=TAB)

# ---------------- Bar charts ----------------
t = 'd_bar'
MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
V = [45, 60, 55, 75, 90, 65]
BAR = {'type': 'bar', 'title': 'Freight loaded (thousand tonnes)', 'labels': MO, 'values': V}
avg = F(sum(V), len(V))
Q(t, 'Highest and lowest bars', "What is the difference between the highest and the lowest monthly freight (thousand tonnes)?", ['45', '35', '50', '30'],
  "May 90 − Jan 45 = 45.", chk=max(V) - min(V), chart=BAR)
Q(t, 'Average of all bars', "What was the average monthly freight (thousand tonnes) over the six months?", ['65', '60', '70', '62.5'],
  "Total 390 ÷ 6 = 65.", chk=avg, chart=BAR)
Q(t, '"A is what percent more than B"', "By what percent was the freight in May more than in April?", ['20%', '15%', '16.67%', '25%'],
  "(90 − 75) ÷ 75 × 100 = 20%. Divide by April, the month being compared against.", chk=F(90 - 75, 75) * 100, chart=BAR)
Q(t, 'Counting bars above the average', "In how many months was the freight above the six-month average?", ['2', '3', '1', '4'],
  "Average = 65. Only April (75) and May (90) are above it; June equals it.", chk=sum(1 for v in V if v > avg), chart=BAR)
Q(t, 'Ratio of two bars', "What is the ratio of freight in February to that in May?", ['2 : 3', '3 : 2', '4 : 5', '1 : 2'],
  "60 : 90 = 2 : 3.", chk=(lambda r: f"{r.numerator} : {r.denominator}")(F(60, 90)), chart=BAR)
Q(t, 'Percentage decrease', "By approximately what percent did freight fall from May to June?", ['27.8%', '25%', '38.5%', '22.2%'],
  "(90 − 65) ÷ 90 × 100 ≈ 27.8%.", chk=round(float(F(90 - 65, 90) * 100), 1), chart=BAR)
Q(t, 'Sum of a group of bars', "What was the total freight (thousand tonnes) in the first quarter (January to March)?", ['160', '150', '170', '155'],
  "45 + 60 + 55 = 160.", chk=sum(V[:3]), chart=BAR)
Q(t, 'Largest month-on-month rise', "Which month showed the largest increase over the previous month?", ['April', 'February', 'May', 'June'],
  "Changes: Feb +15, Mar −5, Apr +20, May +15, Jun −25. The largest rise is April.",
  chk={'Apr': 'April'}[MO[max(range(1, 6), key=lambda i: V[i] - V[i - 1])]], chart=BAR)
Q(t, 'One bar as a share of the total', "March's freight was approximately what percent of the six-month total?", ['14%', '12%', '16%', '18%'],
  "55 ÷ 390 × 100 ≈ 14.1%.", chk=round(F(55, 390) * 100), chart=BAR)
Q(t, 'Projecting from a bar', "If July's freight is 10% more than June's, what will it be (thousand tonnes)?", ['71.5', '75', '70', '72.5'],
  "65 × 1.1 = 71.5.", chk=65 * F(11, 10), chart=BAR)

# ---------------- Line graphs ----------------
t = 'd_line'
Y = ['2019', '2020', '2021', '2022', '2023', '2024']
L = [120, 135, 110, 150, 165, 184]
LINE = {'type': 'line', 'title': 'Ticket revenue (₹ crore)', 'labels': Y, 'values': L}
ch = [L[i] - L[i - 1] for i in range(1, 6)]
lavg = F(sum(L), 6)
Q(t, 'Steepest rise', "In which year was the increase over the previous year the largest?", ['2022', '2024', '2020', '2023'],
  "Changes: 2020 +15, 2021 −25, 2022 +40, 2023 +15, 2024 +19.", chk=Y[1 + ch.index(max(ch))], chart=LINE)
Q(t, 'Percentage fall', "By approximately what percent did revenue fall from 2020 to 2021?", ['18.5%', '22.7%', '25%', '15%'],
  "(135 − 110) ÷ 135 × 100 ≈ 18.5%.", chk=round(float(F(25, 135) * 100), 1), chart=LINE)
Q(t, 'Average of a line', "What was the average annual revenue (₹ crore) from 2019 to 2024?", ['144', '140', '150', '142.5'],
  "Total 864 ÷ 6 = 144.", chk=lavg, chart=LINE)
Q(t, 'Counting falls', "In how many years did revenue fall compared with the previous year?", ['1', '2', '0', '3'],
  "Only 2021 (135 to 110).", chk=sum(1 for c in ch if c < 0), chart=LINE)
Q(t, 'Overall growth', "By approximately what percent did revenue grow from 2019 to 2024?", ['53.3%', '64%', '34.8%', '46.7%'],
  "(184 − 120) ÷ 120 × 100 ≈ 53.3%.", chk=round(float(F(184 - 120, 120) * 100), 1), chart=LINE)
Q(t, 'Difference between two points', "How much more revenue (₹ crore) was earned in 2023 than in 2019?", ['45', '30', '55', '40'],
  "165 − 120 = 45.", chk=165 - 120, chart=LINE)
Q(t, 'Ratio of two points', "What is the ratio of the revenue in 2019 to that in 2022?", ['4 : 5', '5 : 4', '3 : 4', '2 : 3'],
  "120 : 150 = 4 : 5.", chk=(lambda r: f"{r.numerator} : {r.denominator}")(F(120, 150)), chart=LINE)
Q(t, 'Years above the average', "In how many years was the revenue above the six-year average?", ['3', '2', '4', '1'],
  "Average = 144; 2022 (150), 2023 (165) and 2024 (184) are above it.", chk=sum(1 for v in L if v > lavg), chart=LINE)
Q(t, 'Median of the values', "What is the median annual revenue (₹ crore)?", ['142.5', '144', '135', '150'],
  "Sorted: 110, 120, 135, 150, 165, 184. Median = (135 + 150)/2 = 142.5.", chk=F(sorted(L)[2] + sorted(L)[3], 2), chart=LINE)
Q(t, 'Projecting a trend', "If revenue in 2025 rises by the same amount as it did in 2024, what will it be (₹ crore)?", ['203', '199', '205', '193'],
  "The 2024 rise was 184 − 165 = 19; 184 + 19 = 203.", chk=184 + (184 - 165), chart=LINE)

# ---------------- Pie charts ----------------
t = 'd_pie'
PL = ['Track renewal', 'Rolling stock', 'Signalling', 'Stations', 'Safety']
PV = [30, 25, 15, 20, 10]
TOT = 6000
PIE = {'type': 'pie', 'title': 'Budget of ₹6,000 crore by head', 'labels': PL, 'values': PV}
amt = {l: F(TOT * v, 100) for l, v in zip(PL, PV)}
Q(t, 'Amount for one sector', "How much money (₹ crore) is allotted to Signalling?", ['900', '1,200', '1,500', '600'],
  "15% of 6,000 = 900.", chk=amt['Signalling'], chart=PIE)
Q(t, 'Central angle of a sector', "What is the central angle of the Stations sector?", ['72°', '60°', '20°', '90°'],
  "20% × 360° = 72°.", chk=F(20 * 360, 100), chart=PIE)
Q(t, 'Difference between two sectors', "What is the difference (₹ crore) between the amounts for Track renewal and Safety?", ['1,200', '600', '1,800', '2,400'],
  "(30% − 10%) of 6,000 = 1,200.", chk=amt['Track renewal'] - amt['Safety'], chart=PIE)
Q(t, 'Ratio of two sectors', "What is the ratio of the amount for Rolling stock to that for Stations?", ['5 : 4', '4 : 5', '5 : 3', '25 : 15'],
  "25 : 20 = 5 : 4.", chk=(lambda r: f"{r.numerator} : {r.denominator}")(F(25, 20)), chart=PIE)
Q(t, 'Combined sectors', "What is the combined amount (₹ crore) for Signalling and Safety?", ['1,500', '1,200', '1,800', '2,500'],
  "(15% + 10%) of 6,000 = 1,500.", chk=amt['Signalling'] + amt['Safety'], chart=PIE)
Q(t, 'Effect of changing one sector', "If only the Safety budget is increased by 50%, what will the new total budget be (₹ crore)?", ['6,300', '9,000', '6,600', '6,050'],
  "Safety goes from 600 to 900, so the total becomes 6,300.", chk=TOT + amt['Safety'] / 2, chart=PIE)
Q(t, 'Angle of the largest sector', "What is the central angle of the Track renewal sector?", ['108°', '90°', '120°', '30°'],
  "30% × 360° = 108°.", chk=F(30 * 360, 100), chart=PIE)
Q(t, 'One sector as a percent of another', "The amount for Stations is what percent of the amount for Track renewal?", ['66 2/3%', '50%', '150%', '75%'],
  "20 ÷ 30 × 100 = 66 2/3%.", chk=F(20, 30) * 100, chart=PIE)
Q(t, 'Sum of two sectors', "What is the total amount (₹ crore) for Track renewal and Rolling stock together?", ['3,300', '3,000', '3,600', '2,700'],
  "55% of 6,000 = 3,300.", chk=amt['Track renewal'] + amt['Rolling stock'], chart=PIE)
Q(t, 'Same shares, new total', "If next year's budget is ₹7,200 crore with the same percentage shares, how much will Signalling get (₹ crore)?", ['1,080', '900', '1,200', '1,440'],
  "15% of 7,200 = 1,080.", chk=F(7200 * 15, 100), chart=PIE)

# ---------------- Scatter plots ----------------
t = 'd_scatter'
PTS = [[1, 35], [2, 40], [2, 48], [3, 50], [4, 55], [4, 62], [5, 60], [6, 68], [6, 74], [7, 72], [8, 80], [9, 88], [9, 30]]
SC = {'type': 'scatter', 'title': 'Hours of practice per week vs mock score', 'xLabel': 'Hours of practice per week', 'yLabel': 'Mock score', 'points': PTS}
PTS2 = [[1, 82], [2, 78], [3, 70], [4, 66], [5, 58], [6, 50], [7, 47], [8, 38], [9, 30]]
SC2 = {'type': 'scatter', 'title': 'Hours on phone per day vs mock score', 'xLabel': 'Hours on phone per day', 'yLabel': 'Mock score', 'points': PTS2}
Q(t, 'Reading the overall trend', "Ignoring the one unusual point, what kind of relationship does the plot show between practice hours and score?",
  ['Positive correlation', 'Negative correlation', 'No correlation', 'Perfect negative correlation'],
  "Scores generally rise as practice hours rise.", chart=SC)
Q(t, 'Counting points above a value', "How many candidates scored more than 70?", ['4', '3', '5', '6'],
  "74, 72, 80 and 88.", chk=sum(1 for x, y in PTS if y > 70), chart=SC)
Q(t, 'Spotting an outlier', "Which point is the outlier?", ['9 hours, score 30', '1 hour, score 35', '9 hours, score 88', '5 hours, score 60'],
  "Every other candidate with high practice scored high; 9 hours with only 30 breaks the pattern.", chart=SC)
Q(t, 'Counting points to the right of a value', "How many candidates practised more than 5 hours a week?", ['6', '5', '7', '4'],
  "Points at 6, 6, 7, 8, 9 and 9 hours.", chk=sum(1 for x, y in PTS if x > 5), chart=SC)
Q(t, 'Reading the highest point', "What was the highest score, and how many hours did that candidate practise?", ['88, after 9 hours', '80, after 8 hours', '88, after 8 hours', '74, after 6 hours'],
  "The top point is at 9 hours with a score of 88.", chk=(lambda p: f"{p[1]}, after {p[0]} hours")(max(PTS, key=lambda p: p[1])), chart=SC)
Q(t, 'Counting all points', "How many candidates are shown in the plot?", ['13', '12', '9', '10'], "Count the dots: 13.", chk=len(PTS), chart=SC)
Q(t, 'Average of a group', "What was the average score of the candidates who practised exactly 4 hours?", ['58.5', '55', '62', '60'],
  "Two candidates: (55 + 62)/2 = 58.5.", chk=F(sum(y for x, y in PTS if x == 4), sum(1 for x, y in PTS if x == 4)), chart=SC)
Q(t, 'Counting points below a value', "How many candidates scored below 50?", ['4', '3', '5', '2'],
  "35, 40, 48 and 30.", chk=sum(1 for x, y in PTS if y < 50), chart=SC)
Q(t, 'Effect of removing an outlier', "If the outlier is removed, the relationship between practice and score becomes:",
  ['A stronger positive correlation', 'A negative correlation', 'No correlation', 'A weaker positive correlation'],
  "The outlier pulls against the rising trend; without it the points follow the trend more closely.", chart=SC)
Q(t, 'Negative correlation', "What does this second plot show about phone use and mock scores?", ['Negative correlation: more phone use, lower scores',
                                                                                                  'Positive correlation: more phone use, higher scores',
                                                                                                  'No relationship', 'Scores do not change'],
  "The points fall from left to right.", chart=SC2)

# ---------------- Venn diagrams ----------------
t = 'd_venn'
OA, BOTH, OB, TOTAL = 45, 25, 60, 150
V2 = {'type': 'venn2', 'title': f'{TOTAL} commuters surveyed', 'sets': ['Metro', 'Bus'], 'onlyA': OA, 'both': BOTH, 'onlyB': OB}
Q(t, 'Neither set', f"How many of the {TOTAL} commuters use neither the metro nor the bus?", ['20', '25', '45', '0'],
  "150 − (45 + 25 + 60) = 20.", chk=TOTAL - OA - BOTH - OB, chart=V2)
Q(t, 'Total in one set', "How many commuters use the metro?", ['70', '45', '25', '130'],
  "Only metro + both = 45 + 25 = 70.", chk=OA + BOTH, chart=V2)
Q(t, 'Exactly one set', "How many commuters use exactly one of the two?", ['105', '130', '25', '80'],
  "45 + 60 = 105.", chk=OA + OB, chart=V2)
Q(t, 'At least one set (union)', "How many commuters use at least one of the two?", ['130', '105', '150', '155'],
  "n(A ∪ B) = 45 + 25 + 60 = 130.", chk=OA + BOTH + OB, chart=V2)
Q(t, 'One set but not the other', "How many commuters use the bus but not the metro?", ['60', '85', '25', '45'],
  "That is the 'bus only' region: 60.", chk=OB, chart=V2)
R3 = {'a': 12, 'b': 15, 'c': 10, 'ab': 6, 'ac': 4, 'bc': 5, 'abc': 3}
V3 = {'type': 'venn3', 'title': 'Candidates who cleared each section', 'sets': ['Maths', 'Reasoning', 'English'], 'regions': R3}
Q(t, 'Exactly two of three sets', "How many candidates cleared exactly two sections?", ['15', '18', '3', '37'],
  "6 + 4 + 5 = 15 (the region in all three is not counted).", chk=R3['ab'] + R3['ac'] + R3['bc'], chart=V3)
Q(t, 'Total in one of three sets', "How many candidates cleared Maths?", ['25', '12', '22', '30'],
  "12 + 6 + 4 + 3 = 25.", chk=R3['a'] + R3['ab'] + R3['ac'] + R3['abc'], chart=V3)
Q(t, 'At least two of three sets', "How many candidates cleared at least two sections?", ['18', '15', '21', '3'],
  "Exactly two (15) + all three (3) = 18.", chk=R3['ab'] + R3['ac'] + R3['bc'] + R3['abc'], chart=V3)
Q(t, 'Exactly one of three sets', "How many candidates cleared only one section?", ['37', '55', '18', '40'],
  "12 + 15 + 10 = 37.", chk=R3['a'] + R3['b'] + R3['c'], chart=V3)
Q(t, 'One set but not another', "How many candidates cleared Reasoning but not English?", ['21', '29', '15', '24'],
  "Reasoning only (15) + Maths and Reasoning only (6) = 21.", chk=R3['b'] + R3['ab'], chart=V3)

# ---------------- Multi-source data ----------------
t = 'd_multi'
DEP = ['Operations', 'Commercial', 'Engineering', 'Mechanical', 'Accounts']
PCT = [30, 25, 20, 15, 10]
RAT = [(5, 1), (3, 2), (7, 1), (2, 1), (1, 1)]
STAFF = 2400
MULTI = [{'type': 'pie', 'title': 'Distribution of 2,400 staff by department', 'labels': DEP, 'values': PCT},
         {'type': 'table', 'title': 'Ratio of men to women in each department', 'columns': ['Department', 'Men : Women'],
          'rows': [[d, f"{m} : {w}"] for d, (m, w) in zip(DEP, RAT)]}]
N = {d: F(STAFF * p, 100) for d, p in zip(DEP, PCT)}
MEN = {d: N[d] * m / (m + w) for d, (m, w) in zip(DEP, RAT)}
WOM = {d: N[d] - MEN[d] for d in DEP}
Q(t, 'Combining a share and a ratio', "How many women work in the Commercial department?", ['240', '360', '600', '200'],
  "Commercial = 25% of 2,400 = 600; women = 600 × 2/5 = 240.", chk=WOM['Commercial'], chart=MULTI)
Q(t, 'Men in one department', "How many men work in Engineering?", ['420', '480', '60', '400'],
  "Engineering = 480; men = 480 × 7/8 = 420.", chk=MEN['Engineering'], chart=MULTI)
Q(t, 'Total across departments', "How many women work in the whole organisation?", ['660', '720', '600', '540'],
  "120 + 240 + 60 + 120 + 120 = 660.", chk=sum(WOM.values()), chart=MULTI)
Q(t, 'Finding the largest group', "Which department has the most women?", ['Commercial', 'Operations', 'Mechanical', 'Accounts'],
  "Women: Operations 120, Commercial 240, Engineering 60, Mechanical 120, Accounts 120.", chk=max(DEP, key=lambda d: WOM[d]), chart=MULTI)
Q(t, 'Difference within a department', "How many more men than women work in Operations?", ['480', '600', '360', '120'],
  "Operations = 720: men 600, women 120. Difference = 480.", chk=MEN['Operations'] - WOM['Operations'], chart=MULTI)
Q(t, 'Overall percentage', "What percentage of all staff are women?", ['27.5%', '25%', '30%', '22.5%'],
  "660 ÷ 2,400 × 100 = 27.5%.", chk=sum(WOM.values()) / STAFF * 100, chart=MULTI)
Q(t, 'Ratio across departments', "What is the ratio of men in Mechanical to men in Accounts?", ['2 : 1', '3 : 2', '1 : 2', '4 : 3'],
  "Mechanical men = 240, Accounts men = 120: 2 : 1.", chk=(lambda r: f"{r.numerator} : {r.denominator}")(MEN['Mechanical'] / MEN['Accounts']), chart=MULTI)
Q(t, 'Percentage within a department', "What percentage of the Accounts staff are women?", ['50%', '10%', '25%', '40%'],
  "The ratio is 1 : 1, so half (50%).", chk=WOM['Accounts'] / N['Accounts'] * 100, chart=MULTI)
Q(t, 'Total of the other group', "How many men work in the organisation?", ['1,740', '1,800', '1,660', '1,200'],
  "2,400 − 660 = 1,740.", chk=sum(MEN.values()), chart=MULTI)
Q(t, 'Effect of a change on a ratio', "If Engineering hires 40 more women, what will its new ratio of men to women be?", ['21 : 5', '7 : 1', '21 : 3', '6 : 1'],
  "Men 420, women 60 + 40 = 100: 420 : 100 = 21 : 5.",
  chk=(lambda r: f"{r.numerator} : {r.denominator}")(MEN['Engineering'] / (WOM['Engineering'] + 40)), chart=MULTI)

# ---------------- Data sufficiency ----------------
t = 'd_ds'
I_ = 'Statement I alone is sufficient'
II = 'Statement II alone is sufficient'
EI = 'Either statement alone is sufficient'
BT = 'Both statements together are needed'
NE = 'Even both statements together are not sufficient'


def ds(cov, q, ans, exp):
    allo = [I_, II, EI, BT, NE]
    drop = NE if ans != NE else EI
    opts = [o for o in allo if o != drop]
    Q(t, cov, q, opts, exp, ans=opts.index(ans), keep=True, chk=ans)


ds('One statement gives a unique value', "What is the value of the integer x?\nI. 2x − 5 = 11\nII. x² = 64", I_,
   "I gives x = 8. II gives x = 8 or −8, which is not a single value.")
ds('Both statements needed together', "Is the integer n divisible by 6?\nI. n is divisible by 2.\nII. n is divisible by 3.", BT,
   "Divisible by 6 means divisible by both 2 and 3. Each statement alone leaves the question open.")
ds('Either statement works alone', "What is the area of a square?\nI. Its perimeter is 36 cm.\nII. Its diagonal is 9√2 cm.", EI,
   "I gives side 9 cm. II gives side 9√2 ÷ √2 = 9 cm. Either alone gives area 81 cm².")
ds('Not enough information', "How old is Ravi?\nI. Ravi is 5 years older than Sunil.\nII. Sunil's age is two-thirds of Mohan's age.", NE,
   "No actual age is given, so even together the statements cannot fix Ravi's age.")
ds('Speed from two crossings', "What is the speed of the train?\nI. It crosses a 300 m platform in 25 seconds.\nII. It crosses a signal post in 10 seconds.", BT,
   "Together: L + 300 = 25v and L = 10v give v = 20 m/s. Alone, each has two unknowns.")
ds('Ratio is enough for a percentage', "What is the profit percent on an article?\nI. Its cost price is ₹400.\nII. Its selling price is 5/4 of its cost price.", II,
   "II gives profit = 1/4 of CP = 25%. I gives no selling price.")
ds('Two routes to the same answer', "On which day of the week was the meeting held?\nI. It was held three days after Monday.\nII. It was held on the day before Friday.", EI,
   "I gives Thursday; II also gives Thursday.")
ds('Sign information beats squares', "Is x greater than y? (x and y are real numbers)\nI. x² > y²\nII. x > 0 and y < 0", II,
   "II: a positive number is always greater than a negative one. I fails, e.g. x = −3, y = 1.")
ds('Ranking gives a count', "How many students are in the class?\nI. Rohan is 12th from the top and 20th from the bottom.\nII. There are 5 more boys than girls.", I_,
   "I gives 12 + 20 − 1 = 31. II only gives a difference.")
ds('Digits problems need both clues', "What is the two-digit number?\nI. The sum of its digits is 9.\nII. The number is 9 more than the number formed by reversing its digits.", BT,
   "II gives tens digit − units digit = 1; with I, the digits are 5 and 4, so the number is 54.")

# ---------------- Data arrangement and inference ----------------
t = 'd_arr'
FOOT = {'A': 4.2, 'B': 3.8, 'C': 5.1, 'D': 3.6, 'E': 4.9}
Q(t, 'Median after sorting', "Monthly footfall (lakh) at five stations: A 4.2, B 3.8, C 5.1, D 3.6, E 4.9. Which station has the median footfall?",
  ['A', 'E', 'B', 'C'], "Sorted: 3.6 (D), 3.8 (B), 4.2 (A), 4.9 (E), 5.1 (C). The middle one is A.",
  chk=sorted(FOOT, key=FOOT.get)[2])
Q(t, 'Successive percentage changes', "Ticket sales rose by 10% in January and fell by 10% in February. Compared with the start of January, sales at the end of February were:",
  ['1% lower', 'Unchanged', '1% higher', '10% lower'], "1.10 × 0.90 = 0.99, which is 1% lower.",
  chk=f"{fmt((1 - F(11, 10) * F(9, 10)) * 100)}% lower")
Q(t, 'Second-highest value', "The scores of six trainees are 62, 75, 58, 81, 69 and 77. What is the second-highest score?", ['77', '81', '75', '69'],
  "In descending order: 81, 77, 75, 69, 62, 58.", chk=sorted([62, 75, 58, 81, 69, 77])[-2])
Q(t, 'Valid inference from a rule', "Every train that stops at Junction X also stops at Station Y. Train 204 does not stop at Station Y. What follows?",
  ['Train 204 does not stop at Junction X', 'Train 204 stops at Junction X', 'No train stops at Station Y', 'Every train stops at Junction X'],
  "If 204 stopped at X, it would have to stop at Y. It doesn't, so it cannot stop at X.")
Q(t, 'Position in an ordered list', "The heights (cm) of seven poles are 450, 520, 480, 610, 395, 560 and 505. When arranged in ascending order, what is the position of the 505 cm pole?",
  ['4th', '3rd', '5th', '6th'], "Ascending: 395, 450, 480, 505, 520, 560, 610. 505 is 4th.",
  chk=sorted([450, 520, 480, 610, 395, 560, 505]).index(505) + 1)
Q(t, 'Inference from changing totals', "A depot's revenue rose every quarter this year, but its profit fell in the third quarter. Which must be true?",
  ['Costs rose by more than revenue in the third quarter', 'Revenue fell in the third quarter', 'Profit fell in every quarter',
   'The third quarter had the lowest revenue'], "Profit = revenue − cost. Revenue rose while profit fell, so costs must have risen by more.")
Q(t, 'Finding values from mean, median and range', "Three readings, in ascending order, have a median of 15, a range of 10 and a mean of 16. What is the largest reading?",
  ['21.5', '25', '20', '18'], "Smallest + largest = 48 − 15 = 33 and largest − smallest = 10, so largest = 21.5.",
  chk=F(3 * 16 - 15 + 10, 2))
Q(t, 'Ranking from a list', "Quarterly earnings (₹ lakh): Q1 84, Q2 97, Q3 91, Q4 88. Which quarter ranks third from the top?", ['Q4', 'Q3', 'Q1', 'Q2'],
  "In descending order: Q2 97, Q3 91, Q4 88, Q1 84.", chk=sorted({'Q1': 84, 'Q2': 97, 'Q3': 91, 'Q4': 88}.items(), key=lambda x: -x[1])[2][0])
Q(t, 'Chained percentage increases', "A depot's output rose by 20% one year and by 25% the next. What was the total increase over the two years?",
  ['50%', '45%', '47.5%', '55%'], "1.2 × 1.25 = 1.5, a 50% increase.", chk=(F(6, 5) * F(5, 4) - 1) * 100)
Q(t, 'Missing value from an average', "The average of four readings, 12, 15, x and 20, is 16. What is x?", ['17', '16', '19', '15'],
  "Total = 64, so x = 64 − 47 = 17.", chk=4 * 16 - (12 + 15 + 20))

# ---------------- Statistical curves and distributions ----------------
t = 'd_curve'
Q(t, 'Normal curve: centre', "In a normal distribution, how are the mean, median and mode related?", ['They are all equal', 'Mean > median > mode',
                                                                                                     'Mode > median > mean', 'There is no fixed relation'],
  "The normal curve is symmetric, so all three are at the centre.")
Q(t, '68% rule', "In a normal distribution, about what percentage of values lie within one standard deviation of the mean?", ['68%', '50%', '95%', '99.7%'],
  "The 68–95–99.7 rule: about 68% lie within ±1 SD.")
Q(t, '95% rule', "About what percentage of values lie within two standard deviations of the mean in a normal distribution?", ['95%', '68%', '99.7%', '90%'],
  "About 95% lie within ±2 SD.")
Q(t, '99.7% rule', "About what percentage of values lie within three standard deviations of the mean in a normal distribution?", ['99.7%', '95%', '68%', '100%'],
  "About 99.7% lie within ±3 SD.")
Q(t, 'Positive skew (shape)', "A distribution with a long tail on the right side is called:", ['Positively skewed', 'Negatively skewed', 'Symmetric', 'Normal'],
  "The tail points towards the positive (higher) values.")
Q(t, 'Positive skew (order of averages)', "In a positively skewed distribution, the usual order of the averages is:", ['Mean > Median > Mode', 'Mode > Median > Mean',
                                                                                                                       'Mean = Median = Mode', 'Median > Mean > Mode'],
  "The few very high values pull the mean above the median.")
Q(t, 'Negative skew', "In a negatively skewed distribution, which is usually the smallest?", ['The mean', 'The mode', 'The median', 'They are equal'],
  "A long left tail of low values pulls the mean below the median and mode.")
Q(t, 'Applying the 68% rule', "Test scores are normally distributed with mean 60 and standard deviation 8. About what percentage of candidates scored between 52 and 68?",
  ['68%', '95%', '34%', '50%'], "52 and 68 are one standard deviation either side of the mean.", chk=68 if (60 - 8, 60 + 8) == (52, 68) else None)
Q(t, 'Tail percentage', "With mean 60 and standard deviation 8 (normal distribution), about what percentage of candidates scored above 76?",
  ['2.5%', '5%', '16%', '0.15%'], "76 is two SDs above the mean. 95% lie within ±2 SD, leaving 5% in the two tails, 2.5% in each.",
  chk=F(100 - 95, 2) if 60 + 2 * 8 == 76 else None)
Q(t, 'Standard score (z-score)', "A candidate scored 74 in a test with mean 60 and standard deviation 7. What is the candidate's z-score?", ['2', '14', '1', '0.5'],
  "z = (74 − 60) ÷ 7 = 2.", chk=F(74 - 60, 7))
