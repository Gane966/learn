"""Core set: Mathematics (15 topics)."""
import math
from fractions import Fraction as F
from itertools import product
from lib import Q, only, fmt

# ---------------- Number system ----------------
t = 'm_num'
Q(t, 'Unit digit of a power', "What is the unit digit of 3^65?", ['3', '9', '7', '1'],
  "Unit digits of powers of 3 repeat 3, 9, 7, 1. 65 ÷ 4 leaves 1, so the unit digit is 3.", chk=pow(3, 65, 10))
Q(t, 'Divisibility by 11', "Which of these numbers is divisible by 11?", ['918082', '918083', '918084', '918086'],
  "For 918082, (9 + 8 + 8) − (1 + 0 + 2) = 22, a multiple of 11.",
  chk=str(only([918082, 918083, 918084, 918086], lambda x: x % 11 == 0)))
Q(t, 'Divisibility by 9 (missing digit)', "What is the smallest digit that can replace * in 5*2431 so that the number is divisible by 9?",
  ['3', '1', '6', '4'], "Digit sum without * is 5 + 2 + 4 + 3 + 1 = 15; the next multiple of 9 is 18, so * = 3.",
  chk=min(d for d in range(10) if (15 + d) % 9 == 0))
Q(t, 'Dividend = divisor × quotient + remainder', "A number divided by 15 gives quotient 22 and remainder 7. What is the number?",
  ['337', '330', '322', '345'], "15 × 22 + 7 = 337.", chk=15 * 22 + 7)
Q(t, 'Number of factors', "How many factors does 360 have?", ['24', '18', '20', '12'],
  "360 = 2³ × 3² × 5, so it has (3 + 1)(2 + 1)(1 + 1) = 24 factors.", chk=sum(1 for d in range(1, 361) if 360 % d == 0))
Q(t, 'Prime numbers', "How many prime numbers are there between 50 and 100?", ['10', '9', '11', '12'],
  "53, 59, 61, 67, 71, 73, 79, 83, 89 and 97: 10 primes.",
  chk=sum(1 for n in range(51, 100) if all(n % d for d in range(2, int(n ** .5) + 1))))
Q(t, 'Sum of first n natural numbers', "What is the sum of the first 50 natural numbers?", ['1,275', '1,250', '2,550', '1,225'],
  "n(n + 1)/2 = 50 × 51 / 2 = 1,275.", chk=sum(range(1, 51)))
Q(t, 'Rational and irrational numbers', "Which of these is an irrational number?", ['√50', '√49', '22/7', '0.333…'],
  "√50 = 5√2 cannot be written as a fraction. √49 = 7, 22/7 is a fraction and 0.333… = 1/3.")
Q(t, 'Remainder of a power (cyclicity)', "What is the remainder when 2^31 is divided by 5?", ['3', '2', '1', '4'],
  "2⁴ = 16 leaves remainder 1 on division by 5. 31 = 4 × 7 + 3, so the remainder equals that of 2³ = 8, which is 3.",
  chk=pow(2, 31, 5))
Q(t, 'Place value and face value', "In 4,73,862, what is the difference between the place value and the face value of 7?",
  ['69,993', '70,007', '70,000', '69,300'], "Place value of 7 is 70,000 and its face value is 7: 70,000 − 7 = 69,993.",
  chk=70000 - 7)
Q(t, 'Trailing zeros of a factorial', "How many zeros are there at the end of 100! (100 factorial)?", ['24', '20', '25', '22'],
  "Count factors of 5: ⌊100/5⌋ + ⌊100/25⌋ = 20 + 4 = 24.",
  chk=len(str(math.factorial(100))) - len(str(math.factorial(100)).rstrip('0')))

# ---------------- LCM and HCF ----------------
t = 'm_lcm'
Q(t, 'HCF by prime factors', "What is the HCF of 84 and 126?", ['42', '21', '14', '84'],
  "84 = 2² × 3 × 7 and 126 = 2 × 3² × 7. Common factors: 2 × 3 × 7 = 42.", chk=math.gcd(84, 126))
Q(t, 'LCM of three numbers', "What is the LCM of 12, 18 and 30?", ['180', '360', '90', '540'],
  "12 = 2² × 3, 18 = 2 × 3², 30 = 2 × 3 × 5. LCM = 2² × 3² × 5 = 180.", chk=math.lcm(12, 18, 30))
Q(t, 'HCF × LCM = product of two numbers', "The HCF of two numbers is 12 and their LCM is 360. One number is 72. What is the other?",
  ['60', '48', '72', '30'], "Other number = 12 × 360 ÷ 72 = 60.", chk=12 * 360 // 72)
Q(t, 'Least number leaving the same remainder', "What is the least number which, when divided by 6, 9 and 15, leaves a remainder of 4 in each case?",
  ['94', '90', '184', '49'], "LCM(6, 9, 15) = 90; add the remainder: 90 + 4 = 94.", chk=math.lcm(6, 9, 15) + 4)
Q(t, 'Greatest number leaving the same remainder', "What is the greatest number that divides 43, 91 and 183, leaving the same remainder in each case?",
  ['4', '8', '12', '2'], "Take the HCF of the differences: 91 − 43 = 48, 183 − 91 = 92, 183 − 43 = 140. HCF(48, 92, 140) = 4.",
  chk=math.gcd(math.gcd(48, 92), 140))
Q(t, 'Greatest number leaving given remainders', "What is the greatest number that divides 285 and 1,249 leaving remainders 9 and 7 respectively?",
  ['138', '69', '46', '276'], "HCF(285 − 9, 1249 − 7) = HCF(276, 1242) = 138.", chk=math.gcd(276, 1242))
Q(t, 'Events coinciding (bells, signals)', "Three bells ring at intervals of 8, 12 and 18 minutes. They ring together at 9:00 AM. When will they next ring together?",
  ['10:12 AM', '10:24 AM', '9:48 AM', '11:12 AM'], "LCM(8, 12, 18) = 72 minutes after 9:00 AM, which is 10:12 AM.",
  chk=f"{9 + math.lcm(8, 12, 18) // 60}:{math.lcm(8, 12, 18) % 60:02d} AM")
Q(t, 'HCF of fractions', "What is the HCF of 2/3, 8/9 and 16/81?", ['2/81', '16/3', '2/3', '1/81'],
  "HCF of fractions = HCF of numerators ÷ LCM of denominators = 2 ÷ 81.",
  chk=F(math.gcd(2, 8, 16), math.lcm(3, 9, 81)))
Q(t, 'LCM of fractions', "What is the LCM of 2/3, 4/9 and 5/6?", ['20/3', '2/9', '10/3', '40/9'],
  "LCM of fractions = LCM of numerators ÷ HCF of denominators = 20 ÷ 3.",
  chk=F(math.lcm(2, 4, 5), math.gcd(3, 9, 6)))
Q(t, 'Largest square tile (HCF application)', "A floor is 6 m 24 cm long and 4 m 32 cm wide. What is the least number of identical square tiles that will exactly cover it?",
  ['117', '108', '126', '99'], "Largest tile side = HCF(624, 432) = 48 cm. Tiles = (624 ÷ 48) × (432 ÷ 48) = 13 × 9 = 117.",
  chk=(624 // math.gcd(624, 432)) * (432 // math.gcd(624, 432)))
Q(t, 'Numbers from ratio and HCF', "Two numbers are in the ratio 3 : 4 and their HCF is 5. What is their LCM?", ['60', '20', '35', '120'],
  "The numbers are 15 and 20, so LCM = 60.", chk=math.lcm(15, 20))

# ---------------- Ratio and proportion ----------------
t = 'm_ratio'
Q(t, 'Dividing an amount in a ratio', "₹1,800 is divided among A, B and C in the ratio 2 : 3 : 4. What is B's share?",
  ['₹600', '₹400', '₹800', '₹450'], "One part = 1,800 ÷ 9 = 200. B gets 3 parts = ₹600.", chk=1800 * 3 // 9)
Q(t, 'Combining ratios (A : B and B : C)', "If A : B = 2 : 3 and B : C = 4 : 5, what is A : C?", ['8 : 15', '2 : 5', '10 : 12', '15 : 8'],
  "A : C = (2 × 4) : (3 × 5) = 8 : 15.", chk=(lambda r: f"{r.numerator} : {r.denominator}")(F(2, 3) * F(4, 5)))
Q(t, 'Mean proportional', "What is the mean proportional between 9 and 16?", ['12', '12.5', '25', '144'],
  "Mean proportional = √(9 × 16) = √144 = 12.", chk=math.isqrt(9 * 16))
Q(t, 'Fourth proportional', "What is the fourth proportional to 4, 9 and 12?", ['27', '16', '36', '48'],
  "4 : 9 = 12 : x, so x = 9 × 12 ÷ 4 = 27.", chk=F(9 * 12, 4))
Q(t, 'Third proportional', "What is the third proportional to 8 and 12?", ['18', '16', '24', '10'],
  "8 : 12 = 12 : x, so x = 12² ÷ 8 = 18.", chk=F(144, 8))
Q(t, 'Ratio after adding to both terms', "Two numbers are in the ratio 3 : 5. If 10 is added to each, the ratio becomes 5 : 7. What is the smaller number?",
  ['15', '25', '10', '20'], "(3x + 10)/(5x + 10) = 5/7 gives 21x + 70 = 25x + 50, so x = 5 and the smaller number is 15.",
  chk=only(range(1, 100), lambda x: 7 * (3 * x + 10) == 5 * (5 * x + 10)) * 3)
Q(t, 'Coins in a ratio', "A bag has 50-paise, ₹1 and ₹2 coins in the ratio 5 : 3 : 2, worth ₹95 in all. How many ₹1 coins are there?",
  ['30', '50', '20', '25'], "Value of one set of parts = 5 × 0.5 + 3 × 1 + 2 × 2 = ₹9.50. 95 ÷ 9.5 = 10, so ₹1 coins = 3 × 10 = 30.",
  chk=3 * F(95) / (F(5, 2) + 3 + 4))
Q(t, 'Income, expenditure and savings', "The incomes of A and B are in the ratio 4 : 3 and their expenses in the ratio 3 : 2. Each saves ₹6,000. What is A's income?",
  ['₹24,000', '₹18,000', '₹30,000', '₹20,000'], "4x − 3y = 6,000 and 3x − 2y = 6,000 give x = 6,000, so A's income = 4x = ₹24,000.",
  chk=4 * only(range(1, 20001), lambda x: (4 * x - 6000) % 3 == 0 and 3 * x - 2 * ((4 * x - 6000) // 3) == 6000))
Q(t, 'Mixtures (changing a ratio by adding water)', "60 litres of a mixture has milk and water in the ratio 2 : 1. How much water must be added to make the ratio 1 : 2?",
  ['60 litres', '40 litres', '30 litres', '20 litres'], "Milk 40 L, water 20 L. For 1 : 2, water must be 80 L, so add 60 L.", chk=40 * 2 - 20)
Q(t, 'Duplicate ratio', "What is the duplicate ratio of 3 : 4?", ['9 : 16', '6 : 8', '√3 : 2', '27 : 64'],
  "Duplicate ratio = ratio of the squares: 9 : 16.", chk=f"{3 ** 2} : {4 ** 2}")

# ---------------- Averages ----------------
t = 'm_avg'
Q(t, 'Simple average', "What is the average of 12, 18, 25, 31 and 44?", ['26', '25', '27', '24'],
  "Sum = 130; 130 ÷ 5 = 26.", chk=F(12 + 18 + 25 + 31 + 44, 5))
Q(t, 'Average after including one more person', "The average weight of 20 students is 45 kg. When the teacher is included, the average rises by 1 kg. What is the teacher's weight?",
  ['66 kg', '65 kg', '46 kg', '67 kg'], "Teacher = 21 × 46 − 20 × 45 = 966 − 900 = 66 kg.", chk=21 * 46 - 20 * 45)
Q(t, 'Average after a replacement', "The average weight of 8 men increases by 2.5 kg when a man weighing 56 kg is replaced by a new man. What does the new man weigh?",
  ['76 kg', '66 kg', '58.5 kg', '80 kg'], "New man = 56 + 8 × 2.5 = 76 kg.", chk=56 + 8 * F(5, 2))
Q(t, 'Consecutive numbers', "The average of five consecutive odd numbers is 35. What is the largest of them?", ['39', '37', '41', '43'],
  "The middle number is the average, 35; the numbers are 31, 33, 35, 37, 39.", chk=35 + 4)
Q(t, 'Average age over time', "Three years ago the average age of a husband, wife and child was 27. Five years ago the average age of the wife and child was 20. What is the husband's present age?",
  ['40 years', '35 years', '45 years', '37 years'], "Present total of all three = 3 × 30 = 90. Wife + child now = 2 × 25 = 50. Husband = 40.",
  chk=3 * (27 + 3) - 2 * (20 + 5))
Q(t, 'Combined (weighted) average', "Section A has 30 students averaging 60 marks and section B has 20 students averaging 70. What is the average of all 50?",
  ['64', '65', '66', '63'], "(30 × 60 + 20 × 70) ÷ 50 = 3,200 ÷ 50 = 64.", chk=F(30 * 60 + 20 * 70, 50))
Q(t, 'Correcting a wrong entry', "The average of 25 numbers was 40, but one number, 36, was wrongly read as 61. What is the correct average?",
  ['39', '41', '38', '40'], "Correct total = 25 × 40 − 61 + 36 = 975; 975 ÷ 25 = 39.", chk=F(25 * 40 - 61 + 36, 25))
Q(t, 'Average of first n natural numbers', "What is the average of the first 40 natural numbers?", ['20.5', '20', '21', '41'],
  "(n + 1)/2 = 41/2 = 20.5.", chk=F(sum(range(1, 41)), 40))
Q(t, 'Runs needed to raise an average', "A batsman's average after 10 innings is 32. How many runs must he score in the 11th innings to raise his average by 4?",
  ['76', '72', '36', '80'], "Needed total = 11 × 36 = 396; already 320; so 76 runs.", chk=11 * 36 - 10 * 32)
Q(t, 'Average of an evenly spaced list', "What is the average of all even numbers from 2 to 100?", ['51', '50', '52', '49'],
  "Evenly spaced, so average = (first + last)/2 = (2 + 100)/2 = 51.", chk=F(sum(range(2, 101, 2)), 50))

# ---------------- Percentages ----------------
t = 'm_pct'
Q(t, 'Percentage of a number', "What is 35% of 840?", ['294', '284', '304', '252'], "0.35 × 840 = 294.", chk=F(35, 100) * 840)
Q(t, 'What percent one number is of another', "72 is what percent of 480?", ['15%', '12%', '18%', '20%'],
  "72 ÷ 480 × 100 = 15%.", chk=F(72, 480) * 100)
Q(t, 'Successive increase and decrease', "A price is increased by 20% and then decreased by 20%. What is the net effect?",
  ['4% decrease', 'No change', '4% increase', '2% decrease'], "Net = 20 − 20 − (20 × 20)/100 = −4, a 4% decrease.",
  chk=f"{int(abs(20 - 20 - 20 * 20 / 100))}% decrease")
Q(t, 'Price rise and consumption', "The price of rice rises by 25%. By what percent must a family cut consumption to keep spending the same?",
  ['20%', '25%', '15%', '22%'], "Cut = 25 ÷ 125 × 100 = 20%.", chk=F(25, 125) * 100)
Q(t, 'Population growth', "A town's population of 50,000 grows by 10% every year. What will it be after 2 years?",
  ['60,500', '60,000', '61,000', '55,000'], "50,000 × 1.1 × 1.1 = 60,500.", chk=50000 * F(11, 10) ** 2)
Q(t, 'Percent more vs percent less', "A's salary is 25% more than B's. By what percent is B's salary less than A's?",
  ['20%', '25%', '15%', '30%'], "25 ÷ 125 × 100 = 20%.", chk=F(25, 125) * 100)
Q(t, 'Pass marks and maximum marks', "To pass, a student needs 40% of the maximum marks. She scores 178 and fails by 22 marks. What are the maximum marks?",
  ['500', '450', '550', '400'], "Pass mark = 178 + 22 = 200 = 40% of maximum, so maximum = 500.", chk=F(200 * 100, 40))
Q(t, 'Elections (winning margin)', "In an election between two candidates, the winner got 58% of the valid votes and won by 2,560 votes. How many valid votes were cast?",
  ['16,000', '15,000', '18,000', '12,800'], "Margin = 58% − 42% = 16% = 2,560, so total = 16,000.", chk=F(2560 * 100, 16))
Q(t, 'Depreciation', "A machine worth ₹1,00,000 depreciates by 10% every year. What will it be worth after 2 years?",
  ['₹81,000', '₹80,000', '₹90,000', '₹82,000'], "1,00,000 × 0.9 × 0.9 = ₹81,000.", chk=100000 * F(9, 10) ** 2)
Q(t, 'Finding a number from a percentage', "If 20% of a number is 120, what is 35% of the same number?", ['210', '240', '200', '180'],
  "The number is 600; 35% of 600 = 210.", chk=F(120 * 100, 20) * F(35, 100))
Q(t, 'Income, expenditure and savings', "A man spends 75% of his income. His income rises by 20% and his expenditure by 10%. By what percent do his savings increase?",
  ['50%', '10%', '30%', '40%'], "Take income 100: savings 25. New income 120, new spending 82.5, new savings 37.5: up 50%.",
  chk=(F(120) - F(75) * F(11, 10) - 25) / 25 * 100)

# ---------------- Profit, loss and discount ----------------
t = 'm_pl'
Q(t, 'Profit percent', "An article bought for ₹800 is sold for ₹920. What is the profit percent?",
  ['15% profit', '12% profit', '13.04% profit', '15% loss'], "Profit = ₹120; 120 ÷ 800 × 100 = 15%.",
  chk=f"{fmt(F(120, 800) * 100)}% profit")
Q(t, 'Selling price from profit percent', "An article costs ₹640. At what price must it be sold for a 25% profit?", ['₹800', '₹780', '₹820', '₹760'],
  "640 × 1.25 = ₹800.", chk=640 * F(5, 4))
Q(t, 'Cost price from selling price', "A trader sells an article for ₹1,080 at a loss of 10%. What was its cost price?",
  ['₹1,200', '₹1,188', '₹1,100', '₹1,180'], "CP = 1,080 ÷ 0.9 = ₹1,200.", chk=F(1080 * 10, 9))
Q(t, 'Discount on marked price', "The marked price of a fan is ₹2,500. What is the selling price after a 12% discount?",
  ['₹2,200', '₹2,300', '₹2,150', '₹2,250'], "2,500 × 0.88 = ₹2,200.", chk=2500 * F(88, 100))
Q(t, 'Successive discounts', "Successive discounts of 20% and 10% equal a single discount of:", ['28%', '30%', '25%', '32%'],
  "20 + 10 − (20 × 10)/100 = 28%.", chk=20 + 10 - F(20 * 10, 100))
Q(t, 'Mark-up and discount together', "A shopkeeper marks goods 40% above cost and gives a 25% discount. What is the result?",
  ['5% profit', '15% profit', '5% loss', 'No profit, no loss'], "Take CP 100: MP 140, SP = 140 × 0.75 = 105, a 5% profit.",
  chk=f"{fmt(140 * F(3, 4) - 100)}% profit")
Q(t, 'Dishonest dealer (false weight)', "A dealer claims to sell at cost price but uses a 900 g weight for 1 kg. What is his gain percent?",
  ['11 1/9%', '10%', '9%', '11%'], "Gain% = (1000 − 900) ÷ 900 × 100 = 11 1/9%.", chk=F(100, 900) * 100)
Q(t, 'Same selling price, profit on one and loss on other', "Two articles are sold for ₹990 each, one at 10% profit and the other at 10% loss. What is the overall result?",
  ['1% loss', 'No profit, no loss', '1% profit', '2% loss'], "CPs are 900 and 1,100 (total 2,000); SPs total 1,980: a 1% loss.",
  chk=f"{fmt((F(990 * 10, 11) + F(990 * 10, 9) - 1980) / (F(990 * 10, 11) + F(990 * 10, 9)) * 100)}% loss")
Q(t, 'Cost of x articles = selling price of y articles', "The cost price of 15 articles equals the selling price of 12 articles. What is the profit or loss percent?",
  ['25% profit', '20% profit', '25% loss', '20% loss'], "Take CP of one article = 1: SP of one = 15/12 = 1.25, so 25% profit.",
  chk=f"{fmt((F(15, 12) - 1) * 100)}% profit")
Q(t, 'Marked price for a target profit after discount', "An item costs ₹600. At what price should it be marked so that after a 10% discount the shopkeeper still makes a 20% profit?",
  ['₹800', '₹780', '₹792', '₹750'], "Required SP = 600 × 1.2 = 720; MP = 720 ÷ 0.9 = ₹800.", chk=600 * F(6, 5) / F(9, 10))
Q(t, 'Changing a loss into a profit', "Selling a watch for ₹1,140 causes a 5% loss. At what price should it be sold to gain 5%?",
  ['₹1,260', '₹1,250', '₹1,197', '₹1,300'], "CP = 1,140 ÷ 0.95 = 1,200; for 5% gain, SP = ₹1,260.", chk=F(1140 * 100, 95) * F(105, 100))

# ---------------- Time, speed and distance ----------------
t = 'm_tsd'
Q(t, 'Converting km/h to m/s', "What is 72 km/h in metres per second?", ['20 m/s', '25 m/s', '18 m/s', '15 m/s'],
  "72 × 5/18 = 20 m/s.", chk=72 * F(5, 18))
Q(t, 'Train passing a pole', "A train 240 m long runs at 54 km/h. How long does it take to pass a signal post?",
  ['16 seconds', '15 seconds', '18 seconds', '12 seconds'], "54 km/h = 15 m/s; 240 ÷ 15 = 16 s.", chk=240 / (54 * F(5, 18)))
Q(t, 'Train crossing a platform', "A 180 m train at 72 km/h crosses a 220 m platform. How long does it take?",
  ['20 seconds', '18 seconds', '11 seconds', '22 seconds'], "Distance = 180 + 220 = 400 m at 20 m/s: 20 s.",
  chk=(180 + 220) / (72 * F(5, 18)))
Q(t, 'Two trains in opposite directions', "Trains 150 m and 200 m long run in opposite directions at 50 km/h and 40 km/h. How long do they take to cross each other?",
  ['14 seconds', '10 seconds', '12 seconds', '16 seconds'], "Relative speed = 90 km/h = 25 m/s; 350 ÷ 25 = 14 s.",
  chk=350 / ((50 + 40) * F(5, 18)))
Q(t, 'Two trains in the same direction', "Trains 120 m and 100 m long run in the same direction at 60 km/h and 42 km/h. How long does the faster take to pass the slower?",
  ['44 seconds', '40 seconds', '22 seconds', '48 seconds'], "Relative speed = 18 km/h = 5 m/s; 220 ÷ 5 = 44 s.",
  chk=220 / ((60 - 42) * F(5, 18)))
Q(t, 'Average speed over equal distances', "A train goes from A to B at 40 km/h and returns at 60 km/h. What is its average speed for the round trip?",
  ['48 km/h', '50 km/h', '45 km/h', '52 km/h'], "Average speed = 2xy/(x + y) = 2 × 40 × 60 / 100 = 48 km/h.", chk=F(2 * 40 * 60, 100))
Q(t, 'Boats and streams', "A boat goes downstream at 18 km/h and upstream at 12 km/h. What is the speed of the stream?",
  ['3 km/h', '6 km/h', '15 km/h', '2 km/h'], "Stream speed = (18 − 12)/2 = 3 km/h.", chk=F(18 - 12, 2))
Q(t, 'Meeting time of two trains', "Two stations are 300 km apart. At 8:00 AM, trains start from each towards the other at 70 km/h and 80 km/h. When do they meet?",
  ['10:00 AM', '9:45 AM', '10:30 AM', '11:00 AM'], "They close the gap at 150 km/h: 300 ÷ 150 = 2 hours, so 10:00 AM.",
  chk=f"{8 + 300 // 150}:00 AM")
Q(t, 'Late and early arrival', "Walking at 4 km/h, a man reaches the station 10 minutes late; at 5 km/h he is 5 minutes early. How far is the station?",
  ['5 km', '4 km', '6 km', '7.5 km'], "d/4 − d/5 = 15/60 hours gives d/20 = 1/4, so d = 5 km.",
  chk=F(15, 60) / (F(1, 4) - F(1, 5)))
Q(t, 'Train passing a moving person', "A 110 m train at 60 km/h passes a man running at 6 km/h towards it. How long does it take?",
  ['6 seconds', '7 seconds', '5 seconds', '8 seconds'], "Relative speed = 66 km/h = 55/3 m/s; 110 ÷ 55/3 = 6 s.",
  chk=110 / ((60 + 6) * F(5, 18)))

# ---------------- Time and work ----------------
t = 'm_work'
Q(t, 'Two people working together', "A can finish a job in 12 days and B in 24 days. How long will they take together?",
  ['8 days', '9 days', '6 days', '18 days'], "1/12 + 1/24 = 3/24 = 1/8, so 8 days.", chk=1 / (F(1, 12) + F(1, 24)))
Q(t, 'Three people working together', "A, B and C can finish a job in 10, 15 and 30 days respectively. How long will they take together?",
  ['5 days', '6 days', '4 days', '8 days'], "1/10 + 1/15 + 1/30 = 6/30 = 1/5, so 5 days.", chk=1 / (F(1, 10) + F(1, 15) + F(1, 30)))
Q(t, 'Pipe and leak', "A pipe fills a tank in 6 hours. A leak empties the full tank in 12 hours. With both working, how long does the tank take to fill?",
  ['12 hours', '8 hours', '4 hours', '10 hours'], "1/6 − 1/12 = 1/12, so 12 hours.", chk=1 / (F(1, 6) - F(1, 12)))
Q(t, 'Men and days (inverse proportion)', "15 men can lay a stretch of track in 20 days. How many days will 25 men take?",
  ['12 days', '15 days', '10 days', '16 days'], "15 × 20 = 25 × d, so d = 12.", chk=F(15 * 20, 25))
Q(t, 'Efficiency', "A is twice as efficient as B. Together they finish a job in 14 days. How long would A alone take?",
  ['21 days', '28 days', '42 days', '18 days'], "Rates 2 : 1 make 3 units/day; job = 42 units; A alone: 42 ÷ 2 = 21 days.", chk=F(14 * 3, 2))
Q(t, 'One leaves, the other finishes', "A can do a job in 20 days and B in 30 days. A works alone for 5 days and leaves. How long will B take to finish the rest?",
  ['22.5 days', '20 days', '25 days', '15 days'], "A does 5/20 = 1/4. B finishes 3/4 of the job: 30 × 3/4 = 22.5 days.", chk=30 * (1 - F(5, 20)))
Q(t, 'Sharing wages by work done', "A can do a job in 6 days and B in 8 days. Together they finish it and earn ₹2,100. What is A's share?",
  ['₹1,200', '₹900', '₹1,050', '₹1,400'], "Shares are in the ratio of rates 1/6 : 1/8 = 4 : 3. A gets 4/7 × 2,100 = ₹1,200.",
  chk=2100 * F(1, 6) / (F(1, 6) + F(1, 8)))
Q(t, 'Men × hours × days', "12 men working 8 hours a day finish a job in 10 days. How many days will 16 men working 5 hours a day take?",
  ['12 days', '10 days', '15 days', '9 days'], "12 × 8 × 10 = 960 man-hours; 16 × 5 = 80 per day; 960 ÷ 80 = 12 days.", chk=F(12 * 8 * 10, 16 * 5))
Q(t, 'Two fill pipes and one outlet', "Pipes A and B fill a tank in 10 and 15 hours; pipe C empties it in 30 hours. If all three are open, how long does the tank take to fill?",
  ['7.5 hours', '6 hours', '8 hours', '9 hours'], "1/10 + 1/15 − 1/30 = 4/30, so 30/4 = 7.5 hours.", chk=1 / (F(1, 10) + F(1, 15) - F(1, 30)))
Q(t, 'Men and women working together', "3 men or 5 women can do a job in 20 days. How long will 6 men and 5 women take together?",
  ['6 2/3 days', '7 days', '6 days', '8 days'], "5 women do the work of 3 men, so the team equals 9 men. Work = 3 × 20 = 60 man-days; 60 ÷ 9 = 6 2/3 days.",
  chk=F(3 * 20, 6 + 3))

# ---------------- Algebra and linear equations ----------------
t = 'm_alg'
Q(t, 'Solving a linear equation', "Solve: 5x − 7 = 3x + 9", ['x = 8', 'x = 1', 'x = 4', 'x = −8'],
  "5x − 3x = 9 + 7, so 2x = 16 and x = 8.", chk="x = " + str(only(range(-20, 21), lambda x: 5 * x - 7 == 3 * x + 9)))
Q(t, 'Sum and difference of two numbers', "The sum of two numbers is 56 and their difference is 14. What is the larger number?", ['35', '21', '42', '28'],
  "Larger = (56 + 14)/2 = 35.", chk=F(56 + 14, 2))
Q(t, 'x + 1/x identities', "If x + 1/x = 5, what is x² + 1/x²?", ['23', '25', '27', '21'],
  "(x + 1/x)² = x² + 2 + 1/x², so x² + 1/x² = 25 − 2 = 23.", chk=5 ** 2 - 2)
Q(t, 'a² + b² from a + b and ab', "If a + b = 9 and ab = 14, what is a² + b²?", ['53', '81', '67', '25'],
  "a² + b² = (a + b)² − 2ab = 81 − 28 = 53.", chk=9 ** 2 - 2 * 14)
Q(t, '(a − b)² identity', "If a + b = 10 and ab = 21, what is (a − b)²?", ['16', '4', '58', '100'],
  "(a − b)² = (a + b)² − 4ab = 100 − 84 = 16.", chk=10 ** 2 - 4 * 21)
Q(t, 'Age problems', "A father is three times as old as his son. In 12 years he will be twice as old as his son. What is the son's present age?",
  ['12 years', '10 years', '15 years', '14 years'], "3s + 12 = 2(s + 12) gives s = 12.",
  chk=only(range(1, 60), lambda s: 3 * s + 12 == 2 * (s + 12)))
Q(t, 'a³ + b³ identity', "If a + b = 5 and ab = 6, what is a³ + b³?", ['35', '125', '90', '215'],
  "a³ + b³ = (a + b)³ − 3ab(a + b) = 125 − 90 = 35.", chk=5 ** 3 - 3 * 6 * 5)
Q(t, 'Roots of a quadratic equation', "What are the roots of x² − 7x + 10 = 0?", ['2 and 5', '−2 and −5', '1 and 10', '−2 and 5'],
  "x² − 7x + 10 = (x − 2)(x − 5), so x = 2 or 5.",
  chk=" and ".join(str(x) for x in range(-20, 21) if x * x - 7 * x + 10 == 0))
Q(t, 'Simultaneous equations', "If 2x + 3y = 12 and x − y = 1, what is x + y?", ['5', '6', '4', '7'],
  "From x = y + 1: 2y + 2 + 3y = 12, so y = 2 and x = 3. x + y = 5.",
  chk=sum(only([(x, y) for x in range(-20, 21) for y in range(-20, 21)], lambda p: 2 * p[0] + 3 * p[1] == 12 and p[0] - p[1] == 1)))
Q(t, 'Substituting values', "If x = 2 and y = −1, what is the value of x² − 3xy + y³?", ['9', '3', '11', '7'],
  "4 − 3(2)(−1) + (−1)³ = 4 + 6 − 1 = 9.", chk=2 ** 2 - 3 * 2 * (-1) + (-1) ** 3)

# ---------------- Arithmetic progression ----------------
t = 'm_ap'
Q(t, 'nth term', "What is the 20th term of the AP 7, 11, 15, …?", ['83', '87', '79', '80'],
  "a + (n − 1)d = 7 + 19 × 4 = 83.", chk=7 + 19 * 4)
Q(t, 'Sum of n terms', "What is the sum of the first 15 terms of 3, 8, 13, …?", ['570', '525', '600', '615'],
  "S = 15/2 × [2 × 3 + 14 × 5] = 15/2 × 76 = 570.", chk=sum(3 + 5 * i for i in range(15)))
Q(t, 'Number of terms', "How many terms are there in the AP 12, 16, 20, …, 196?", ['47', '46', '48', '49'],
  "(196 − 12)/4 + 1 = 47.", chk=len(range(12, 197, 4)))
Q(t, 'Sum of first n odd numbers', "What is the sum of the first 30 odd numbers?", ['900', '930', '870', '961'],
  "Sum of first n odd numbers = n² = 900.", chk=sum(range(1, 60, 2)))
Q(t, 'Counting multiples in a range', "How many three-digit numbers are divisible by 7?", ['128', '129', '127', '126'],
  "From 105 to 994: (994 − 105)/7 + 1 = 128.", chk=sum(1 for n in range(100, 1000) if n % 7 == 0))
Q(t, 'Three numbers in AP', "Three numbers in AP have a sum of 24 and a product of 440. What is the largest?", ['11', '10', '12', '13'],
  "Middle = 8. (8 − d)(8)(8 + d) = 440 gives 64 − d² = 55, so d = 3 and the numbers are 5, 8, 11.",
  chk=max(only([(8 - d, 8, 8 + d) for d in range(1, 8)], lambda x: x[0] * x[1] * x[2] == 440)))
Q(t, 'Which term has a given value', "Which term of the AP 5, 9, 13, … is 101?", ['25th', '24th', '26th', '23rd'],
  "(101 − 5)/4 + 1 = 25.", chk=(101 - 5) // 4 + 1)
Q(t, 'Arithmetic mean', "What is the arithmetic mean of 18 and 42?", ['30', '24', '32', '28'], "(18 + 42)/2 = 30.", chk=F(18 + 42, 2))
Q(t, 'Sum of first n natural numbers', "What is the sum of the first 100 natural numbers?", ['5,050', '5,000', '5,150', '4,950'],
  "100 × 101 / 2 = 5,050.", chk=sum(range(1, 101)))
Q(t, 'Finding the common difference', "The 5th term of an AP is 23 and the 12th term is 51. What is the common difference?", ['4', '3', '5', '7'],
  "7d = 51 − 23 = 28, so d = 4.", chk=F(51 - 23, 12 - 5))

# ---------------- Geometry ----------------
t = 'm_geo'
Q(t, 'Angles of a triangle in a ratio', "The angles of a triangle are in the ratio 2 : 3 : 4. What is the largest angle?", ['80°', '60°', '90°', '70°'],
  "One part = 180 ÷ 9 = 20°; largest = 4 × 20 = 80°.", chk=F(180 * 4, 9))
Q(t, 'Interior angles of a polygon', "What is the sum of the interior angles of an octagon?", ['1080°', '1260°', '900°', '1440°'],
  "(n − 2) × 180° = 6 × 180° = 1080°.", chk=(8 - 2) * 180)
Q(t, 'Exterior angle of a regular polygon', "Each exterior angle of a regular polygon is 24°. How many sides does it have?", ['15', '12', '18', '16'],
  "360 ÷ 24 = 15.", chk=F(360, 24))
Q(t, 'Pythagoras theorem', "The two shorter sides of a right triangle are 9 cm and 12 cm. What is the hypotenuse?",
  ['15 cm', '21 cm', '13 cm', '14 cm'], "√(81 + 144) = √225 = 15 cm.", chk=math.isqrt(9 ** 2 + 12 ** 2))
Q(t, 'Complementary and supplementary angles', "What is the supplement of the complement of 38°?", ['128°', '142°', '52°', '38°'],
  "Complement = 52°; its supplement = 180 − 52 = 128°.", chk=180 - (90 - 38))
Q(t, 'Parallel lines and a transversal', "Two alternate interior angles formed by a transversal on parallel lines are (3x + 10)° and (5x − 30)°. What is the angle?",
  ['70°', '20°', '110°', '80°'], "Alternate angles are equal: 3x + 10 = 5x − 30 gives x = 20, so each angle is 70°.",
  chk=3 * only(range(0, 90), lambda x: 3 * x + 10 == 5 * x - 30) + 10)
Q(t, 'Isosceles triangle', "The vertex angle of an isosceles triangle is 40°. What is each base angle?", ['70°', '40°', '80°', '140°'],
  "(180 − 40)/2 = 70°.", chk=F(180 - 40, 2))
Q(t, 'Angles in a circle (centre and circumference)', "An arc of a circle subtends 110° at the centre. What angle does it subtend at a point on the remaining part of the circle?",
  ['55°', '110°', '70°', '220°'], "The angle at the circumference is half the angle at the centre: 55°.", chk=F(110, 2))
Q(t, 'Exterior angle of a triangle', "An exterior angle of a triangle is 120° and one of the opposite interior angles is 50°. What is the other opposite interior angle?",
  ['70°', '60°', '50°', '130°'], "An exterior angle equals the sum of the two opposite interior angles: 120 − 50 = 70°.", chk=120 - 50)
Q(t, 'Similar triangles (ratio of areas)', "Two similar triangles have corresponding sides in the ratio 3 : 5. What is the ratio of their areas?",
  ['9 : 25', '3 : 5', '27 : 125', '6 : 10'], "Areas of similar figures are in the ratio of the squares of their sides: 9 : 25.",
  chk=f"{3 ** 2} : {5 ** 2}")
Q(t, 'Angle in a semicircle', "AB is a diameter of a circle and C is any other point on the circle. What is angle ACB?", ['90°', '180°', '60°', '45°'],
  "The angle in a semicircle is always a right angle.")

# ---------------- Trigonometry ----------------
t = 'm_trig'
S3 = math.sqrt(3)
Q(t, 'Standard values', "What is the value of sin 30° + cos 60°?", ['1', '1/2', '√3', '2'],
  "sin 30° = cos 60° = 1/2, so the sum is 1.", chk=math.sin(math.radians(30)) + math.cos(math.radians(60)))
Q(t, 'Identity sin²θ + cos²θ = 1', "What is the value of sin²37° + cos²37° + tan 45°?", ['2', '1', '0', '√2'],
  "sin²θ + cos²θ = 1 for any θ, and tan 45° = 1, so the total is 2.",
  chk=math.sin(math.radians(37)) ** 2 + math.cos(math.radians(37)) ** 2 + math.tan(math.radians(45)))
Q(t, 'Heights and distances (45°)', "From a point 40 m from the foot of a tower, the angle of elevation of its top is 45°. How tall is the tower?",
  ['40 m', '40√3 m', '20 m', '80 m'], "tan 45° = 1, so the height equals the distance: 40 m.", chk=40 * math.tan(math.radians(45)))
Q(t, 'Heights and distances (60°)', "From a point 25 m from the foot of a pole, the angle of elevation of its top is 60°. How tall is the pole?",
  ['25√3 m', '25 m', '25/√3 m', '50 m'], "tan 60° = √3, so height = 25√3 m.", chk="25√3 m")
Q(t, 'Heights and distances (30°)', "A tower is 30 m tall. The angle of elevation of its top from a point on the ground is 30°. How far is the point from the foot of the tower?",
  ['30√3 m', '10√3 m', '30 m', '60 m'], "tan 30° = 30/d, so d = 30 ÷ (1/√3) = 30√3 m.", chk=30 / math.tan(math.radians(30)))
Q(t, 'One ratio from another', "If sin θ = 5/13 (θ acute), what is tan θ?", ['5/12', '12/5', '12/13', '13/12'],
  "Opposite 5, hypotenuse 13, so adjacent = 12. tan θ = 5/12.", chk=math.tan(math.asin(5 / 13)))
Q(t, 'Identity sec²θ − tan²θ = 1', "What is the value of 5 sec²θ − 5 tan²θ?", ['5', '1', '0', '10'],
  "5(sec²θ − tan²θ) = 5 × 1 = 5.", chk=5 / math.cos(0.7) ** 2 - 5 * math.tan(0.7) ** 2)
Q(t, 'Complementary angles', "What is the value of sin 72° ÷ cos 18°?", ['1', '0', '√3', '1/2'],
  "sin 72° = cos(90° − 72°) = cos 18°, so the ratio is 1.", chk=math.sin(math.radians(72)) / math.cos(math.radians(18)))
Q(t, 'Combining ratios of 30°', "What is the value of 2 tan 30° ÷ (1 + tan² 30°)?", ['√3/2', '1/2', '1', '√3'],
  "2 tan θ/(1 + tan²θ) = sin 2θ = sin 60° = √3/2.",
  chk=2 * math.tan(math.radians(30)) / (1 + math.tan(math.radians(30)) ** 2))
Q(t, 'Reciprocal ratios', "What is the value of cosec 30°?", ['2', '1/2', '√3', '1'], "cosec 30° = 1/sin 30° = 2.",
  chk=1 / math.sin(math.radians(30)))

# ---------------- Area and volume (π = 22/7) ----------------
t = 'm_mens'
P = F(22, 7)
Q(t, 'Area of a circle', "What is the area of a circle of radius 14 cm? (π = 22/7)", ['616 cm²', '88 cm²', '308 cm²', '1232 cm²'],
  "πr² = 22/7 × 14 × 14 = 616 cm².", chk=P * 14 * 14)
Q(t, 'Circumference of a circle', "What is the circumference of a circle of radius 21 cm? (π = 22/7)", ['132 cm', '66 cm', '1386 cm', '264 cm'],
  "2πr = 2 × 22/7 × 21 = 132 cm.", chk=2 * P * 21)
Q(t, 'Rectangle from perimeter', "A rectangle has a perimeter of 46 m and a length of 15 m. What is its area?", ['120 m²', '345 m²', '105 m²', '128 m²'],
  "Breadth = 46/2 − 15 = 8 m; area = 15 × 8 = 120 m².", chk=15 * (46 // 2 - 15))
Q(t, "Triangle area (Heron's formula)", "What is the area of a triangle with sides 13 cm, 14 cm and 15 cm?", ['84 cm²', '90 cm²', '72 cm²', '96 cm²'],
  "s = 21; area = √(21 × 8 × 7 × 6) = √7056 = 84 cm².", chk=math.sqrt(21 * 8 * 7 * 6))
Q(t, 'Volume of a cylinder', "What is the volume of a cylinder with radius 7 cm and height 10 cm? (π = 22/7)", ['1540 cm³', '440 cm³', '770 cm³', '3080 cm³'],
  "πr²h = 22/7 × 49 × 10 = 1540 cm³.", chk=P * 49 * 10)
Q(t, 'Volume of a cone', "What is the volume of a cone with radius 7 cm and height 12 cm? (π = 22/7)", ['616 cm³', '1848 cm³', '308 cm³', '924 cm³'],
  "⅓πr²h = ⅓ × 22/7 × 49 × 12 = 616 cm³.", chk=P * 49 * 12 / 3)
Q(t, 'Volume of a sphere', "What is the volume of a sphere of radius 21 cm? (π = 22/7)", ['38808 cm³', '19404 cm³', '5544 cm³', '9702 cm³'],
  "4/3 πr³ = 4/3 × 22/7 × 9261 = 38808 cm³.", chk=F(4, 3) * P * 21 ** 3)
Q(t, 'Surface area of a cube', "What is the total surface area of a cube with side 6 cm?", ['216 cm²', '144 cm²', '36 cm²', '256 cm²'],
  "6a² = 6 × 36 = 216 cm².", chk=6 * 6 ** 2)
Q(t, 'Volume of a cuboid', "What is the volume of a cuboid 12 cm × 8 cm × 5 cm?", ['480 cm³', '400 cm³', '560 cm³', '384 cm³'],
  "12 × 8 × 5 = 480 cm³.", chk=12 * 8 * 5)
Q(t, 'Percentage change in area', "The length of a rectangle increases by 20% and its breadth decreases by 10%. What happens to its area?",
  ['8% increase', '10% increase', '2% increase', '8% decrease'], "1.2 × 0.9 = 1.08, an 8% increase.",
  chk=f"{fmt((F(6, 5) * F(9, 10) - 1) * 100)}% increase")
Q(t, 'Area of a trapezium', "A trapezium has parallel sides of 10 cm and 16 cm and a height of 7 cm. What is its area?", ['91 cm²', '182 cm²', '112 cm²', '84 cm²'],
  "½ × (10 + 16) × 7 = 91 cm².", chk=F(10 + 16, 2) * 7)

# ---------------- Probability ----------------
t = 'm_prob'
D2 = list(product(range(1, 7), repeat=2))
Q(t, 'Two dice: a given sum', "Two dice are thrown. What is the probability that the sum is 9?", ['1/9', '1/6', '5/36', '1/12'],
  "(3,6), (4,5), (5,4), (6,3): 4 of 36 outcomes = 1/9.", chk=F(sum(1 for a, b in D2 if a + b == 9), 36))
Q(t, 'Two dice: a doublet', "Two dice are thrown. What is the probability of getting the same number on both?", ['1/6', '1/36', '1/12', '1/3'],
  "6 doublets out of 36 = 1/6.", chk=F(sum(1 for a, b in D2 if a == b), 36))
Q(t, 'Coins: at least one head', "Three coins are tossed. What is the probability of at least one head?", ['7/8', '1/8', '3/8', '1/2'],
  "1 − P(no head) = 1 − 1/8 = 7/8.", chk=F(sum(1 for c in product('HT', repeat=3) if 'H' in c), 8))
Q(t, 'Cards: a king', "A card is drawn from a well-shuffled pack of 52. What is the probability that it is a king?", ['1/13', '1/52', '1/4', '4/13'],
  "4 kings out of 52 = 1/13.", chk=F(4, 52))
Q(t, 'Cards: a face card', "A card is drawn from a pack of 52. What is the probability that it is a face card (jack, queen or king)?", ['3/13', '1/13', '3/52', '4/13'],
  "12 face cards out of 52 = 3/13.", chk=F(12, 52))
Q(t, 'Complementary event', "A bag has 5 red, 3 blue and 2 green balls. One ball is drawn. What is the probability that it is not green?", ['4/5', '1/5', '1/2', '3/10'],
  "8 non-green out of 10 = 4/5.", chk=F(8, 10))
Q(t, 'Two draws without replacement', "Two balls are drawn one after another, without replacement, from a bag of 5 red and 3 blue balls. What is the probability that both are red?",
  ['5/14', '25/64', '5/8', '3/14'], "5/8 × 4/7 = 20/56 = 5/14.", chk=F(5, 8) * F(4, 7))
Q(t, 'Either/or (addition rule)', "A number is chosen at random from 1 to 20. What is the probability that it is a multiple of 3 or 5?", ['9/20', '1/2', '2/5', '7/20'],
  "Multiples of 3: 6, of 5: 4, of both (15): 1. 6 + 4 − 1 = 9, so 9/20.",
  chk=F(sum(1 for n in range(1, 21) if n % 3 == 0 or n % 5 == 0), 20))
Q(t, 'Leap year with 53 Sundays', "What is the probability that a leap year chosen at random has 53 Sundays?", ['2/7', '1/7', '3/7', '53/366'],
  "A leap year has 52 weeks and 2 extra days. 2 of the 7 possible pairs of extra days include a Sunday.", chk=F(2, 7))
Q(t, 'Probability of the opposite event', "The probability of rain tomorrow is 0.35. What is the probability that it will not rain?", ['0.65', '0.35', '0.70', '0.30'],
  "P(not A) = 1 − P(A) = 0.65.", chk=F(65, 100))

# ---------------- Statistics ----------------
t = 'm_stat'
Q(t, 'Mean', "What is the mean of 6, 9, 11, 14 and 20?", ['12', '11', '14', '13'], "Sum 60 ÷ 5 = 12.", chk=F(60, 5))
Q(t, 'Median (odd count)', "What is the median of 15, 7, 21, 9 and 12?", ['12', '21', '9', '15'],
  "Sorted: 7, 9, 12, 15, 21. The middle value is 12.", chk=sorted([15, 7, 21, 9, 12])[2])
Q(t, 'Median (even count)', "What is the median of 4, 8, 15, 6, 10 and 12?", ['9', '10', '8', '9.5'],
  "Sorted: 4, 6, 8, 10, 12, 15. Median = (8 + 10)/2 = 9.", chk=F(sorted([4, 8, 15, 6, 10, 12])[2] + sorted([4, 8, 15, 6, 10, 12])[3], 2))
Q(t, 'Mode', "What is the mode of 3, 5, 7, 5, 9, 5, 7, 3?", ['5', '7', '3', '9'], "5 appears three times, more than any other value.",
  chk=max(set([3, 5, 7, 5, 9, 5, 7, 3]), key=[3, 5, 7, 5, 9, 5, 7, 3].count))
Q(t, 'Range', "What is the range of 23, 45, 12, 67 and 38?", ['55', '67', '44', '45'], "67 − 12 = 55.", chk=67 - 12)
Q(t, 'Mean, median and mode relation', "In a moderately skewed distribution the mean is 30 and the median is 32. Using the empirical relation, what is the mode?",
  ['36', '26', '34', '31'], "Mode = 3 × median − 2 × mean = 96 − 60 = 36.", chk=3 * 32 - 2 * 30)
Q(t, 'Mean of a frequency table', "Values 2, 4, 6 and 8 occur 3, 5, 7 and 5 times respectively. What is the mean?", ['5.4', '5', '6', '4.8'],
  "Σfx = 6 + 20 + 42 + 40 = 108; Σf = 20; mean = 5.4.", chk=F(2 * 3 + 4 * 5 + 6 * 7 + 8 * 5, 20))
Q(t, 'Combined mean of two groups', "40 boys have a mean score of 62 and 60 girls have a mean score of 67. What is the mean of all 100?", ['65', '64.5', '64', '66'],
  "(40 × 62 + 60 × 67) ÷ 100 = 6,500 ÷ 100 = 65.", chk=F(40 * 62 + 60 * 67, 100))
Q(t, 'Effect of adding a constant', "The mean of 20 numbers is 18. If 5 is added to every number, what is the new mean?", ['23', '18', '28', '13'],
  "Adding the same number to every value adds it to the mean: 18 + 5 = 23.", chk=18 + 5)
Q(t, 'Variance', "What is the variance of 2, 4, 6 and 8? (Divide by the number of values.)", ['5', '4', '6', '20'],
  "Mean 5; squared deviations 9, 1, 1, 9 sum to 20; 20 ÷ 4 = 5.", chk=F(sum((x - 5) ** 2 for x in [2, 4, 6, 8]), 4))
