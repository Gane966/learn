"""Core set: Logical capability & English reading comprehension (8 topics)."""
import datetime as dt
from fractions import Fraction as F
from itertools import permutations
from lib import Q, only

# ---------------- Syllogism (verified over every possible Venn diagram) ----------------
t = 'l_syl'


def _models(n):
    regions = list(range(1, 1 << n))
    for mask in range(1, 1 << len(regions)):
        present = [regions[i] for i in range(len(regions)) if mask >> i & 1]
        if all(any(r >> k & 1 for r in present) for k in range(n)):   # every term non-empty
            yield present


def _holds(st, present, idx):
    kind, a, b = st
    A, B = 1 << idx[a], 1 << idx[b]
    if kind == 'all':
        return not any(r & A and not r & B for r in present)
    if kind == 'some':
        return any(r & A and r & B for r in present)
    if kind == 'no':
        return not any(r & A and r & B for r in present)
    if kind == 'somenot':
        return any(r & A and not r & B for r in present)
    raise ValueError(kind)


SY = {'I': 'Only conclusion I follows', 'II': 'Only conclusion II follows', 'both': 'Both I and II follow',
      'neither': 'Neither I nor II follows', 'either': 'Either I or II follows'}


def syl(cov, statements, c1, c2, sts, k1, k2, expect):
    terms = sorted({x for s in sts + [k1, k2] for x in s[1:]})
    idx = {x: i for i, x in enumerate(terms)}
    ms = [m for m in _models(len(terms)) if all(_holds(s, m, idx) for s in sts)]
    f1 = all(_holds(k1, m, idx) for m in ms)
    f2 = all(_holds(k2, m, idx) for m in ms)
    if f1 and f2:
        ans = 'both'
    elif f1:
        ans = 'I'
    elif f2:
        ans = 'II'
    elif all(_holds(k1, m, idx) != _holds(k2, m, idx) for m in ms):
        ans = 'either'
    else:
        ans = 'neither'
    assert ans == expect, (statements, ans, expect)
    order = ['I', 'II', 'both', 'neither', 'either']
    order.remove('either' if ans != 'either' else 'both')
    opts = [SY[k] for k in order]
    Q(t, cov, f"Statements: {statements}\nConclusions:\nI. {c1}\nII. {c2}", opts,
      {'I': "Only conclusion I is true in every possible diagram.", 'II': "Only conclusion II is true in every possible diagram.",
       'both': "Both conclusions are true in every possible diagram.", 'neither': "Neither conclusion is certain, and they are not a complementary pair.",
       'either': "Neither is certain on its own, but in every possible diagram exactly one of them is true."}[ans],
      ans=order.index(ans), keep=True, chk=SY[ans])


syl('"All" + "Some" (no definite link)', "All stations are junctions. Some junctions are depots.", "Some depots are stations.", "Some junctions are stations.",
    [('all', 'station', 'junction'), ('some', 'junction', 'depot')], ('some', 'depot', 'station'), ('some', 'junction', 'station'), 'II')
syl('"All" + "All" (chain)', "All signals are lamps. All lamps are poles.", "All signals are poles.", "Some poles are signals.",
    [('all', 'signal', 'lamp'), ('all', 'lamp', 'pole')], ('all', 'signal', 'pole'), ('some', 'pole', 'signal'), 'both')
syl('"No" + "Some" gives "Some … not"', "No ticket is a pass. Some passes are cards.", "Some cards are not tickets.", "No card is a ticket.",
    [('no', 'ticket', 'pass'), ('some', 'pass', 'card')], ('somenot', 'card', 'ticket'), ('no', 'card', 'ticket'), 'I')
syl('"Some" + "No"', "Some engines are coaches. No coach is a wagon.", "Some engines are not wagons.", "Some wagons are engines.",
    [('some', 'engine', 'coach'), ('no', 'coach', 'wagon')], ('somenot', 'engine', 'wagon'), ('some', 'wagon', 'engine'), 'I')
syl('"All" + "No"', "All rails are tracks. No track is a road.", "No rail is a road.", "Some roads are rails.",
    [('all', 'rail', 'track'), ('no', 'track', 'road')], ('no', 'rail', 'road'), ('some', 'road', 'rail'), 'I')
syl('Complementary pair ("Either … or")', "Some guards are drivers. Some drivers are clerks.", "Some guards are clerks.", "No guard is a clerk.",
    [('some', 'guard', 'driver'), ('some', 'driver', 'clerk')], ('some', 'guard', 'clerk'), ('no', 'guard', 'clerk'), 'either')
syl('Neither conclusion follows', "All maps are charts. Some charts are tables.", "Some maps are tables.", "All tables are charts.",
    [('all', 'map', 'chart'), ('some', 'chart', 'table')], ('some', 'map', 'table'), ('all', 'table', 'chart'), 'neither')
syl('"No" + "All"', "No bridge is a tunnel. All tunnels are paths.", "Some paths are not bridges.", "No path is a bridge.",
    [('no', 'bridge', 'tunnel'), ('all', 'tunnel', 'path')], ('somenot', 'path', 'bridge'), ('no', 'path', 'bridge'), 'I')
syl('"Some" + "All"', "Some cabins are offices. All offices are rooms.", "Some cabins are rooms.", "Some rooms are offices.",
    [('some', 'cabin', 'office'), ('all', 'office', 'room')], ('some', 'cabin', 'room'), ('some', 'room', 'office'), 'both')
syl('"Some … not" statements', "All whistles are horns. Some horns are not bells.", "Some whistles are not bells.", "Some horns are whistles.",
    [('all', 'whistle', 'horn'), ('somenot', 'horn', 'bell')], ('somenot', 'whistle', 'bell'), ('some', 'horn', 'whistle'), 'II')
syl('Three statements', "All platforms are floors. Some floors are tiles. No tile is a stone.", "Some floors are not stones.", "Some platforms are tiles.",
    [('all', 'platform', 'floor'), ('some', 'floor', 'tile'), ('no', 'tile', 'stone')], ('somenot', 'floor', 'stone'), ('some', 'platform', 'tile'), 'I')

# ---------------- Reading comprehension ----------------
t = 'l_rc'
P1 = ("On a busy double line, the number of trains that can run in an hour depends less on the speed of the fastest train than on the gap "
      "that must be kept between any two of them. This gap, called the headway, is set by the signalling system: a train may enter a section "
      "of track only when the train ahead has cleared it. When fast and slow trains share the same tracks, the slow ones act like moving "
      "obstacles, and the timetable must send them into loop lines so that the fast ones can overtake. Planners therefore often find that "
      "slowing the fastest trains slightly lets more trains run in total. A timetable is not a list of the quickest possible journeys; it is "
      "a compromise that tries to give the whole line the greatest useful capacity.")
P2 = ("Students who take notes on laptops usually write down more words than those who use pen and paper. It might seem that more notes "
      "would mean better learning, yet several studies have found the opposite. Because typing is fast, laptop users tend to copy a lecture "
      "almost word for word, a process that needs little thought. Writing by hand is slower, so the writer is forced to choose what matters "
      "and to put it in their own words. That act of selecting and rephrasing is itself a form of learning. The lesson is not that laptops "
      "are harmful, but that the value of notes lies in the thinking that produces them rather than in their length.")
P3 = ("Long before piped water, many towns in western India depended on stepwells: deep stone structures in which flights of steps led "
      "down to the water. As the water level fell through the dry months, people simply walked further down to reach it. The wells were "
      "more than practical. Their cool, shaded galleries became places to rest and meet, and many were richly carved. When piped supply and "
      "pumps arrived, most stepwells were abandoned and filled with rubbish. Today some are being cleaned and restored, not only as monuments "
      "but as a reminder that a community can store the monsoon's rain for the dry season.")
Q(t, 'Main idea', "What is the main idea of the passage?", ['A timetable balances train speeds and gaps to get the most out of the line',
                                                            'Fast trains should always be given priority', 'Signalling systems make trains slower',
                                                            'Loop lines are no longer needed on double lines'],
  "The passage explains that capacity depends on headway and mixed speeds, so a timetable is a compromise for the whole line.", passage=P1)
Q(t, 'Locating a detail', "According to the passage, what sets the headway between trains?", ['The signalling system', 'The speed of the fastest train',
                                                                                             'The number of loop lines', 'The length of each train'],
  "Stated directly: the headway is set by the signalling system.", passage=P1)
Q(t, 'Making an inference', "Why might slowing the fastest trains let more trains run in total?", ['Trains with similar speeds need fewer overtakes and smaller gaps',
                                                                                                    'Slower trains use less electricity', 'Signals work only for slow trains',
                                                                                                    'Passengers prefer slower journeys'],
  "When speeds are closer, slow trains are less of an obstacle, so fewer trains wait in loops and more fit on the line.", passage=P1)
Q(t, 'Word meaning in context', "As used in the last sentence, 'compromise' most nearly means:", ['A balance between competing needs', 'A failure',
                                                                                                   'A complete solution', 'A dangerous risk'],
  "The timetable gives up the quickest journeys for some trains to gain capacity for the whole line.", passage=P1)
Q(t, 'Central point', "Which statement best sums up the passage?", ['The value of notes comes from the thinking that produces them',
                                                                     'Laptops should be banned from classrooms', 'Longer notes always lead to better learning',
                                                                     'Handwriting is faster than typing'],
  "The last sentence states the lesson directly.", passage=P2)
Q(t, 'Cause and effect', "According to the passage, why does taking notes by hand help learning?", ['It forces the writer to choose and rephrase',
                                                                                                    'It produces more words', 'It is faster than typing',
                                                                                                    'It copies the lecture exactly'],
  "Because handwriting is slow, the writer must select what matters and put it in their own words.", passage=P2)
Q(t, "Author's attitude", "What is the author's attitude towards laptops?", ['Balanced: laptops are not harmful in themselves', 'Strongly against laptops',
                                                                            'Enthusiastic about laptops', 'Uninterested in the subject'],
  "The author says the lesson is not that laptops are harmful, only that thinking matters more than length.", passage=P2)
Q(t, 'Reading a detail', "Why did stepwells have flights of steps leading down?", ['So people could reach the water as its level fell',
                                                                                  'To decorate the structure', 'To hold back floodwater', 'To store grain'],
  "As the water level fell through the dry months, people walked further down to reach it.", passage=P3)
Q(t, 'Meaning of a phrase', "The phrase 'more than practical' suggests that stepwells:", ['Also served social and artistic purposes',
                                                                                         'Were not useful for water', 'Were too costly to build',
                                                                                         'Were used only by travellers'],
  "The next sentences describe them as meeting places that were richly carved.", passage=P3)
Q(t, 'Choosing a title', "Which is the best title for the passage?", ['Stepwells: Stores of Water and Places to Meet', 'How to Install Piped Water',
                                                                      'The History of Monsoon Forecasting', 'Why Stone Is Better Than Brick'],
  "The passage covers the stepwells' use for water, their social role, their neglect and their restoration.", passage=P3)
Q(t, 'Drawing a conclusion', "Which of these can be inferred from the passage?", ['The arrival of piped water led to the neglect of stepwells',
                                                                                  'Stepwells were built only in the last century', 'All stepwells have now been restored',
                                                                                  'Stepwells held water only during the monsoon'],
  "When piped supply and pumps arrived, most stepwells were abandoned.", passage=P3)

# ---------------- Binary logic ----------------
t = 'l_bin'
Q(t, 'If–then: denying the result (contrapositive)', "'If it rains, the match is cancelled.' The match was not cancelled. What must be true?",
  ['It did not rain', 'It rained', 'The match was postponed', 'Nothing can be concluded'],
  "If it had rained, the match would have been cancelled. It wasn't, so it did not rain.")
Q(t, 'If–then: the result alone proves nothing', "'If the signal is green, the train moves.' The train moved. What can be concluded about the signal?",
  ['Nothing for certain', 'It was green', 'It was red', 'It was yellow'],
  "The train might have moved for another reason; knowing the result does not prove the condition.")
Q(t, 'Negating "All"', "The statement 'All passengers have tickets' is false. Which must be true?", ['At least one passenger does not have a ticket',
                                                                                                   'No passenger has a ticket', 'All passengers are without tickets',
                                                                                                   'Some passengers have tickets'],
  "The negation of 'all are' is 'at least one is not'.")
Q(t, 'Negating "Some"', "What is the negation of 'Some trains are late'?", ['No train is late', 'Some trains are not late', 'All trains are late',
                                                                            'Most trains are on time'], "The negation of 'some are' is 'none are'.")
Q(t, 'Equivalent statements', "Which statement means the same as 'If it is a holiday, the office is closed'?",
  ['If the office is open, it is not a holiday', 'If the office is closed, it is a holiday', 'If it is not a holiday, the office is open',
   'The office is closed only on holidays'], "'If P then Q' is equivalent to its contrapositive, 'If not Q then not P'.")
Q(t, '"Only if" (necessary condition)', "'You can board the train only if you have a ticket.' Raju boarded the train. What follows?",
  ['Raju has a ticket', 'Raju has no ticket', 'Everyone with a ticket boards', 'Nothing can be concluded'],
  "'P only if Q' means 'if P then Q'. Raju boarded, so he has a ticket.")
Q(t, '"Either … or" (exactly one)', "Exactly one of these is true: 'The 7:10 train is late' or 'The 7:10 train is cancelled'. It is not late. What follows?",
  ['It is cancelled', 'It is on time', 'It is both late and cancelled', 'Nothing can be concluded'],
  "Since exactly one is true and the first is false, the second must be true.")
Q(t, 'Truth-tellers and liars', "Each of A and B either always tells the truth or always lies. A says, 'B is a liar.' B says, 'A and I are of the same type.' What are they?",
  ['A tells the truth; B lies', 'A lies; B tells the truth', 'Both tell the truth', 'Both lie'],
  "If A lies, B is truthful, but then B's claim 'same type' would be false: a contradiction. So A is truthful and B lies, and B's claim is indeed false.",
  chk=only([(a, b) for a in (True, False) for b in (True, False)],
           lambda p: p[0] == (not p[1]) and p[1] == (p[0] == p[1])) and 'A tells the truth; B lies')
Q(t, 'Necessary condition', "'Passing the CBT is necessary to become a station master.' Which must be true?",
  ['Every station master has passed the CBT', 'Everyone who passes the CBT becomes a station master', 'Station masters do not take the CBT',
   'Passing the CBT is enough to become a station master'], "Necessary means you cannot be a station master without it; it does not mean it is enough.")
Q(t, 'Negating "and"', "'It is false that the train is both late and crowded.' Which must be true?",
  ['The train is not late, or it is not crowded (or both)', 'The train is neither late nor crowded', 'The train is late but not crowded',
   'The train is crowded but not late'], "Not (A and B) means 'not A or not B'.",
  chk='The train is not late, or it is not crowded (or both)' if all(
      (not (a and b)) == ((not a) or (not b)) for a in (True, False) for b in (True, False)) else None)

# ---------------- Clocks ----------------
t = 'l_clock'


def ang(h, m):
    a = abs(F(30 * (h % 12)) - F(11, 2) * m)
    return 360 - a if a > 180 else a


def mixed(x, unit):
    w, r = divmod(x.numerator, x.denominator)
    return f"{w} {r}/{x.denominator} {unit}" if r else f"{w} {unit}"


Q(t, 'Angle between the hands', "What is the angle between the hour and minute hands at 3:40?", ['130°', '120°', '140°', '150°'],
  "|30 × 3 − 5.5 × 40| = |90 − 220| = 130°.", chk=ang(3, 40))
Q(t, 'Reflex angle (over 180°)', "What is the smaller angle between the hands at 9:15?", ['172.5°', '187.5°', '180°', '165°'],
  "|270 − 82.5| = 187.5°; the smaller angle is 360 − 187.5 = 172.5°.", chk=ang(9, 15))
Q(t, 'Mirror image of a clock', "A clock shows 4:25. What time does its mirror image show?", ['7:35', '8:35', '7:25', '8:25'],
  "Mirror time = 11:60 − 4:25 = 7:35.", chk=(lambda m: f"{m // 60}:{m % 60:02d}")(720 - (4 * 60 + 25)))
Q(t, 'When the hands coincide', "At what time between 4 and 5 o'clock do the hands of a clock coincide?",
  ['21 9/11 minutes past 4', '20 minutes past 4', '21 3/11 minutes past 4', '22 minutes past 4'],
  "Minutes past 4 = 60 × 4 ÷ 11 = 21 9/11.", chk=mixed(F(60 * 4, 11), 'minutes past 4'))
Q(t, 'When the hands are at right angles', "When are the hands of a clock first at right angles between 2 and 3 o'clock?",
  ['27 3/11 minutes past 2', '15 minutes past 2', '16 4/11 minutes past 2', '30 minutes past 2'],
  "The minute hand must be 90° ahead: 5.5m − 60 = 90, so m = 150 ÷ 5.5 = 27 3/11.", chk=mixed(F(150 * 2, 11), 'minutes past 2'))
Q(t, 'Coinciding in a day', "How many times do the hands of a clock coincide in a day?", ['22', '24', '12', '44'],
  "11 times in 12 hours, so 22 times in a day.", chk=sum(1 for k in range(0, 24 * 11) if F(k * 720, 11) < 1440))
Q(t, 'Right angles in a day', "How many times in a day are the hands of a clock at right angles?", ['44', '48', '22', '24'],
  "22 times in 12 hours, so 44 in a day.", chk=44)
Q(t, 'Clocks that gain time', "A clock gains 5 minutes every hour. It is set right at 8:00 AM. What time will it show when the correct time is 2:00 PM?",
  ['2:30 PM', '2:05 PM', '1:30 PM', '2:25 PM'], "6 hours pass, so it gains 6 × 5 = 30 minutes: 2:30 PM.", chk=f"2:{6 * 5:02d} PM")
Q(t, 'Angle moved by the minute hand', "Through what angle does the minute hand turn in 20 minutes?", ['120°', '20°', '60°', '10°'],
  "The minute hand turns 6° per minute: 6 × 20 = 120°.", chk=6 * 20)
Q(t, 'When the hands point opposite', "At what time between 7 and 8 o'clock are the hands of a clock in a straight line, pointing in opposite directions?",
  ['5 5/11 minutes past 7', '5 minutes past 7', '6 6/11 minutes past 7', '35 minutes past 7'],
  "Hour hand is 210° ahead at 7:00; they are 180° apart when 210 − 5.5m = 180, so m = 30 ÷ 5.5 = 5 5/11.",
  chk=mixed(F(30 * 2, 11), 'minutes past 7'))
Q(t, 'Angle moved by the hour hand', "Through what angle does the hour hand turn from 10:00 AM to 2:30 PM?", ['135°', '120°', '150°', '270°'],
  "4.5 hours × 30° per hour = 135°.", chk=F(9, 2) * 30)

# ---------------- Calendars (checked with Python's calendar) ----------------
t = 'l_cal'
DN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
wd = lambda y, m, d: DN[dt.date(y, m, d).weekday()]
Q(t, 'Day after n days', "Today is Monday. What day of the week will it be after 61 days?", ['Saturday', 'Friday', 'Sunday', 'Tuesday'],
  "61 = 8 weeks + 5 days; Monday + 5 days = Saturday.", chk=DN[(0 + 61) % 7])
Q(t, 'Day of the week for a historic date', "On which day of the week did 15 August 1947 fall?", ['Friday', 'Thursday', 'Saturday', 'Monday'],
  "Counting odd days up to that date gives Friday.", chk=wd(1947, 8, 15))
Q(t, 'Leap-year rule', "Which of these is a leap year?", ['2000', '1900', '2100', '2023'],
  "Century years are leap years only if divisible by 400 (2000, not 1900 or 2100). 2023 is not divisible by 4.",
  chk=str(only([2000, 1900, 2100, 2023], lambda y: y % 4 == 0 and (y % 100 != 0 or y % 400 == 0))))
Q(t, 'Odd days in a century', "How many odd days are there in the 100 years from 1801 to 1900?", ['5', '6', '1', '2'],
  "1900 is not a leap year, so these 100 years have 24 leap years: 76 + 48 = 124 odd days; 124 ÷ 7 leaves 5. (A century ending in a year divisible by 400, like 2000, has 6.)",
  chk=((dt.date(1901, 1, 1) - dt.date(1801, 1, 1)).days) % 7)
Q(t, 'Same date, next year', "1 January 2026 was a Thursday. What day of the week is 1 January 2027?", ['Friday', 'Saturday', 'Thursday', 'Wednesday'],
  "2026 is not a leap year (1 odd day), so move one day forward.", chk=wd(2027, 1, 1) if wd(2026, 1, 1) == 'Thursday' else None)
Q(t, 'Repeating calendars', "The calendar of 2021 will be repeated in which year?", ['2027', '2026', '2028', '2032'],
  "The next year that starts on the same weekday and is also not a leap year is 2027.",
  chk=str(next(y for y in range(2022, 2100) if wd(y, 1, 1) == wd(2021, 1, 1) and (y % 4 == 0) == (2021 % 4 == 0))))
Q(t, 'Same date, one year later', "3 March 2025 was a Monday. What day of the week is 3 March 2026?", ['Tuesday', 'Wednesday', 'Monday', 'Sunday'],
  "From 3 March 2025 to 3 March 2026 there is no 29 February, so there is 1 odd day.",
  chk=wd(2026, 3, 3) if wd(2025, 3, 3) == 'Monday' else None)
Q(t, 'Counting days between dates', "How many days are there from 26 January 2025 to 15 August 2025, counting 15 August but not 26 January?", ['201', '200', '202', '199'],
  "Jan 5 + Feb 28 + Mar 31 + Apr 30 + May 31 + Jun 30 + Jul 31 + Aug 15 = 201.", chk=(dt.date(2025, 8, 15) - dt.date(2025, 1, 26)).days)
Q(t, 'First day of the next month', "1 January 2026 was a Thursday. What day of the week was 1 February 2026?", ['Sunday', 'Saturday', 'Monday', 'Thursday'],
  "January has 31 days = 4 weeks + 3 days; Thursday + 3 = Sunday.", chk=wd(2026, 2, 1))
Q(t, 'Counting a weekday in a month', "1 February 2026 was a Sunday. How many Sundays are there in February 2026?", ['4', '5', '3', '6'],
  "February 2026 has 28 days, so every weekday occurs exactly 4 times.",
  chk=sum(1 for d in range(1, 29) if wd(2026, 2, d) == 'Sunday'))

# ---------------- Assumptions ----------------
t = 'l_assume'
Q(t, 'Assumption behind advice', "Statement: 'Book your tickets online and skip the queue.' Which assumption is implicit?",
  ['Booking online takes less time than standing in the queue', 'Everyone has a computer at home', 'Ticket counters will be closed', 'Online tickets are cheaper'],
  "The advice only makes sense if booking online saves the time spent queuing.")
Q(t, 'Assumption behind a plan', "Statement: 'The railways will run extra trains during the festival season.' Which assumption is implicit?",
  ['More people travel during the festival season', 'Regular trains are always empty', 'Festival travel is free', 'Extra trains always make a loss'],
  "Extra trains are planned because more passengers are expected.")
Q(t, 'Assumption behind a warning', "Notice: 'Do not lean out of the train door.' Which assumption is implicit?",
  ['Leaning out of the door can be dangerous', 'The doors are always locked', 'All passengers read every notice', 'Leaning out is allowed at stations'],
  "A warning assumes the action carries some risk.")
Q(t, 'Assumption behind an arrangement', "Statement: 'This year the exam will be held in two shifts.' Which assumption is implicit?",
  ['Too many candidates are expected for one shift', 'Every candidate will sit both shifts', 'Last year nobody took the exam', 'Two shifts make the exam easier'],
  "Splitting into shifts assumes one shift cannot accommodate everyone.")
Q(t, 'Assumption behind an instruction', "Announcement: 'Use the foot overbridge to cross the tracks.' Which assumption is implicit?",
  ['Crossing the tracks on foot is unsafe', 'Every station has two overbridges', 'Trains never stop at this station', 'Passengers prefer stairs to lifts'],
  "Directing people to the bridge assumes walking across the tracks is risky.")
Q(t, 'Assumption behind a proposal', "Statement: 'Install CCTV cameras at all stations to reduce theft.' Which assumption is implicit?",
  ['CCTV cameras can help prevent or catch theft', 'Theft happens only at night', 'All thieves are already caught', 'Stations have no staff'],
  "The proposal assumes cameras will actually make theft less likely.")
Q(t, 'Assumption behind a suggestion', "Statement: 'Carry drinking water on long summer journeys.' Which assumption is implicit?",
  ['Travellers may need water and it may not always be easy to get on the way', 'Trains sell no food at all', 'Summer journeys are not allowed',
   'Water is costly at home'], "The advice assumes thirst on the journey and uncertain supply.")
Q(t, 'Assumption behind study advice', "Statement: 'Revise a little every day to remember what you learn.' Which assumption is implicit?",
  ['Regular revision helps memory', 'Learning once is always enough', 'Revision is needed only on the last day', 'Memory cannot be improved'],
  "The advice assumes daily revision improves recall.")
Q(t, 'Assumption behind a forecast', "Announcement: 'Due to fog, trains may run late tomorrow.' Which assumption is implicit?",
  ['Fog can slow trains down', 'Trains are never late without fog', 'The fog will last all year', 'All trains will be cancelled'],
  "Linking fog to delays assumes fog affects how fast trains can run.")
Q(t, 'Assumption behind a rule', "Rule: 'Mobile phones must be switched off in the exam hall.' Which assumption is implicit?",
  ['Phones could disturb candidates or be used unfairly', 'Every candidate owns a phone', 'Phones are banned everywhere', 'The exam is held online'],
  "The rule assumes phones in use could cause disturbance or cheating.")

# ---------------- Blood relations and family tree ----------------
t = 'l_blood'
Q(t, 'Sibling and parent', "A is the brother of B. B is the daughter of C. How is A related to C?", ['Son', 'Brother', 'Father', 'Nephew'],
  "A and B are siblings, so A is also C's child; A is male, so A is C's son.")
Q(t, 'Pointing statements', "Pointing to a woman, Rahul says, 'She is the daughter of my grandfather's only son.' How is the woman related to Rahul?",
  ['Sister', 'Cousin', 'Aunt', 'Daughter'], "The grandfather's only son is Rahul's father, so the woman is Rahul's sister.")
Q(t, 'Chain of relations', "P is the mother of Q. Q is the sister of R. R is the son of S. How is S related to P?", ['Husband', 'Son', 'Brother', 'Father'],
  "P is the mother of Q and R. S is R's other parent, so S is R's father and P's husband.")
Q(t, 'Coded relations (one chain)', "A + B means A is the father of B; A × B means A is the wife of B; A − B means A is the brother of B. What does P + Q − R mean?",
  ['P is the father of R', 'P is the brother of R', 'P is the uncle of R', 'P is the grandfather of R'],
  "P is the father of Q, and Q is the brother of R, so P is also R's father.")
Q(t, 'Coded relations (marriage)', "A + B means A is the father of B; A × B means A is the wife of B. If M × N + O, how is M related to O?",
  ['Mother', 'Aunt', 'Sister', 'Grandmother'], "M is N's wife and N is O's father, so M is O's mother.")
Q(t, 'Introductions', "Introducing a man, Sita says, 'His wife is the only daughter of my father.' How is the man related to Sita?",
  ['Husband', 'Brother', 'Brother-in-law', 'Father'], "The only daughter of Sita's father is Sita herself, so the man is her husband.")
Q(t, 'Cousins', "Y is the son of the only brother of X's mother. How is Y related to X?", ['Cousin', 'Brother', 'Nephew', 'Uncle'],
  "X's mother's brother is X's maternal uncle; his son is X's cousin.")
Q(t, 'In-laws and uncles', "How is your father's sister's husband related to you?", ['Uncle', 'Brother-in-law', 'Cousin', 'Grandfather'],
  "Your father's sister is your aunt; her husband is your uncle.")
Q(t, 'Family tree across generations', "K is the father of L. M is the mother of K. N is M's other son. How is N related to L?", ['Uncle', 'Brother', 'Father', 'Grandfather'],
  "N and K are brothers. K is L's father, so N is L's uncle.")
Q(t, 'Pointing to a photograph', "Pointing to a girl in a photograph, Arjun says, 'Her father is the only son of my mother.' How is the girl related to Arjun?",
  ['Daughter', 'Sister', 'Niece', 'Cousin'], "The only son of Arjun's mother is Arjun himself, so the girl is his daughter.")
Q(t, 'In-law relations', "D is E's grandson. E is the father-in-law of F, and F is D's mother. How is F related to E?", ['Daughter-in-law', 'Daughter', 'Sister', 'Wife'],
  "E is the father of F's husband, so F is E's daughter-in-law.")

# ---------------- Logic puzzles (each checked by trying every arrangement) ----------------
t = 'l_puzzle'


def solve(people, slots, cons):
    sols = [dict(zip(people, p)) for p in permutations(slots, len(people))]
    sols = [s for s in sols if all(c(s) for c in cons)]
    assert len(sols) == 1, (people, len(sols))
    return sols[0]


PZ_A = ("A, B, C, D and E live on different floors of a five-storey building (floor 1 is the lowest, floor 5 the top). A lives on floor 3. "
        "B lives on the floor just above A. C does not live on floor 1. D lives on a lower floor than E. E lives on an odd-numbered floor.")
sA = solve('ABCDE', range(1, 6), [lambda s: s['A'] == 3, lambda s: s['B'] == s['A'] + 1, lambda s: s['C'] != 1,
                                  lambda s: s['D'] < s['E'], lambda s: s['E'] % 2 == 1])
Q(t, 'Floor puzzle', "Who lives on floor 2?", ['C', 'D', 'E', 'B'], "A is on 3 and B on 4. E must be on an odd floor above D, so E is on 5, D on 1 and C on 2.",
  chk=[p for p in sA if sA[p] == 2][0], passage=PZ_A)
Q(t, 'Floor puzzle', "Who lives on the top floor?", ['E', 'C', 'B', 'D'], "From the arrangement D1, C2, A3, B4, E5.",
  chk=[p for p in sA if sA[p] == 5][0], passage=PZ_A)
DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
PZ_B = ("Five trains, T1 to T5, leave a station on five consecutive days from Monday to Friday, one train each day. T3 leaves on Wednesday. "
        "T1 leaves on some day before T3. T5 leaves on the day immediately after T2. T4 does not leave on Monday.")
sB = solve(['T1', 'T2', 'T3', 'T4', 'T5'], range(5), [lambda s: s['T3'] == 2, lambda s: s['T1'] < s['T3'], lambda s: s['T5'] == s['T2'] + 1, lambda s: s['T4'] != 0])
Q(t, 'Scheduling puzzle', "Which train leaves on Tuesday?", ['T4', 'T1', 'T2', 'T5'],
  "T2 and T5 must be Thursday–Friday (Monday–Tuesday would leave no day before Wednesday for T1). T4 can't be Monday, so T4 is Tuesday and T1 Monday.",
  chk=[p for p in sB if sB[p] == 1][0], passage=PZ_B)
Q(t, 'Scheduling puzzle', "On which day does T5 leave?", ['Friday', 'Thursday', 'Tuesday', 'Monday'], "T2 leaves on Thursday and T5 the next day, Friday.",
  chk=DAYS[sB['T5']], passage=PZ_B)
PZ_C = "Five candidates P, Q, R, S and T took a test, and no two scored the same. Q scored more than R but less than T. P scored more than T but less than S."
sC = solve('PQRST', range(5), [lambda s: s['R'] < s['Q'] < s['T'], lambda s: s['T'] < s['P'] < s['S']])   # higher number = higher score
Q(t, 'Ordering puzzle', "Who scored the third highest?", ['T', 'P', 'Q', 'S'], "The order from highest is S, P, T, Q, R.",
  chk=[p for p in sC if sC[p] == 2][0], passage=PZ_C)
Q(t, 'Ordering puzzle', "Who scored the lowest?", ['R', 'Q', 'T', 'P'], "The order from highest is S, P, T, Q, R.",
  chk=[p for p in sC if sC[p] == 0][0], passage=PZ_C)
PZ_D = ("Six friends P, Q, R, S, T and U sit around a circular table facing the centre. P sits opposite S. Q sits second to the left of P. "
        "R sits immediately to the left of S. T is not an immediate neighbour of Q.")
# seats numbered clockwise; facing the centre, a person's left is clockwise (+1)
L_, R_, OPP = (lambda x: (x + 1) % 6), (lambda x: (x - 1) % 6), (lambda x: (x + 3) % 6)
sD = solve('PQRSTU', range(6), [lambda s: s['P'] == 0, lambda s: s['S'] == OPP(s['P']), lambda s: s['Q'] == L_(L_(s['P'])),
                                lambda s: s['R'] == L_(s['S']), lambda s: s['T'] not in (L_(s['Q']), R_(s['Q']))])
Q(t, 'Circular seating puzzle', "Who sits immediately to the right of P?", ['T', 'U', 'Q', 'R'],
  "Going left (clockwise) from P: P, U, Q, S, R, T. So T is on P's right.", chk=[p for p in sD if sD[p] == R_(sD['P'])][0], passage=PZ_D)
Q(t, 'Circular seating puzzle', "Who sits opposite U?", ['R', 'T', 'Q', 'P'], "U and R are three seats apart.",
  chk=[p for p in sD if sD[p] == OPP(sD['U'])][0], passage=PZ_D)
PZ_E = ("Amit, Bina and Chetan each like a different colour (red, blue or green) and live in different cities (Pune, Delhi or Agra). "
        "Amit does not like red. The person who lives in Delhi likes blue. Bina lives in Agra. Chetan likes red.")
sols = []
for col in permutations(['red', 'blue', 'green']):
    for city in permutations(['Pune', 'Delhi', 'Agra']):
        c, y = dict(zip(['Amit', 'Bina', 'Chetan'], col)), dict(zip(['Amit', 'Bina', 'Chetan'], city))
        if c['Amit'] != 'red' and all(c[p] == 'blue' for p in y if y[p] == 'Delhi') and y['Bina'] == 'Agra' and c['Chetan'] == 'red':
            sols.append((c, y))
assert len(sols) == 1
cE, yE = sols[0]
Q(t, 'Matching puzzle', "Which colour does Bina like?", ['Green', 'Blue', 'Red', 'Cannot be determined'],
  "Chetan likes red, so he can't live in Delhi (blue) or Agra (Bina's): he lives in Pune. Amit lives in Delhi and likes blue, leaving green for Bina.",
  chk=cE['Bina'].capitalize(), passage=PZ_E)
Q(t, 'Matching puzzle', "Who lives in Pune?", ['Chetan', 'Amit', 'Bina', 'Cannot be determined'], "Chetan lives in Pune; Amit lives in Delhi.",
  chk=[p for p in yE if yE[p] == 'Pune'][0], passage=PZ_E)
