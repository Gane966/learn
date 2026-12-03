"""Core set: Basic science (8 topics). g = 10 m/s² unless stated."""
import math
from fractions import Fraction as F
from lib import Q

# ---------------- Units and measurements ----------------
t = 's_units'
Q(t, 'SI units of derived quantities', "What is the SI unit of pressure?", ['Pascal', 'Newton', 'Joule', 'Watt'],
  "Pressure = force/area, measured in pascal (1 Pa = 1 N/m²).")
Q(t, 'Base (fundamental) quantities', "Which of these is a base (fundamental) quantity in the SI system?", ['Electric current', 'Force', 'Velocity', 'Energy'],
  "The seven base quantities are length, mass, time, electric current, temperature, amount of substance and luminous intensity.")
Q(t, 'Energy units: kilowatt-hour', "1 kilowatt-hour (kWh) is equal to:", ['3.6 × 10⁶ J', '3.6 × 10³ J', '1000 J', '36 × 10⁶ J'],
  "1 kWh = 1000 W × 3600 s = 3,600,000 J.", chk="3.6 × 10⁶ J" if 1000 * 3600 == 3_600_000 else None)
Q(t, 'Light-year', "A light-year is a unit of:", ['Distance', 'Time', 'Speed', 'Light intensity'],
  "It is the distance light travels in one year, about 9.46 × 10¹⁵ m.")
Q(t, 'SI prefixes', "The prefix 'mega' stands for:", ['10⁶', '10³', '10⁹', '10⁻⁶'], "Kilo = 10³, mega = 10⁶, giga = 10⁹, micro = 10⁻⁶.")
Q(t, 'Dimensional formula', "What is the dimensional formula of force?", ['[M L T⁻²]', '[M L T⁻¹]', '[M L² T⁻²]', '[M L⁻¹ T⁻²]'],
  "Force = mass × acceleration = [M][L T⁻²].")
Q(t, 'Horsepower', "One horsepower is approximately equal to:", ['746 W', '1000 W', '550 W', '100 W'], "1 hp ≈ 746 watt.")
Q(t, 'Electrical units', "What is the SI unit of electric charge?", ['Coulomb', 'Ampere', 'Volt', 'Ohm'],
  "Charge is measured in coulomb; ampere is the unit of current (1 A = 1 C/s).")
Q(t, 'Base units vs derived units', "Which of these is NOT an SI base unit?", ['Newton', 'Kelvin', 'Mole', 'Candela'],
  "Newton is a derived unit (kg m s⁻²). Kelvin, mole and candela are base units.")
Q(t, 'Converting km/h to m/s', "A train runs at 90 km/h. What is its speed in m/s?", ['25 m/s', '30 m/s', '15 m/s', '324 m/s'],
  "90 × 5/18 = 25 m/s.", chk=90 * F(5, 18))
Q(t, 'Watt', "One watt is equal to:", ['One joule per second', 'One newton per metre', 'One joule per metre', 'One volt per ampere'],
  "Power is the rate of doing work: 1 W = 1 J/s.")

# ---------------- Mass, weight and density ----------------
t = 's_density'
Q(t, 'Density = mass ÷ volume', "A metal block has a mass of 540 g and a volume of 200 cm³. What is its density?",
  ['2.7 g/cm³', '0.37 g/cm³', '27 g/cm³', '1.08 g/cm³'], "540 ÷ 200 = 2.7 g/cm³.", chk=F(540, 200))
Q(t, 'Relative density', "The density of iron is 7,800 kg/m³. What is its relative density? (water = 1,000 kg/m³)", ['7.8', '78', '0.78', '780'],
  "Relative density = 7,800 ÷ 1,000 = 7.8. It has no unit.", chk=F(7800, 1000))
Q(t, 'Unit conversion for density', "A density of 2.7 g/cm³ is the same as:", ['2,700 kg/m³', '270 kg/m³', '27 kg/m³', '0.0027 kg/m³'],
  "1 g/cm³ = 1,000 kg/m³, so 2.7 g/cm³ = 2,700 kg/m³.", chk=F(27, 10) * 1000)
Q(t, 'Floating and sinking', "Which of these will float in water (density 1 g/cm³)?", ['Wood of density 0.6 g/cm³', 'Iron of density 7.8 g/cm³',
                                                                                       'Glass of density 2.5 g/cm³', 'Aluminium of density 2.7 g/cm³'],
  "An object floats if its density is less than that of the liquid; only the wood (0.6) qualifies.")
Q(t, 'Weight = mass × g', "What is the weight of a 50 kg mass on Earth? (g = 9.8 m/s²)", ['490 N', '50 N', '500 N', '5.1 N'],
  "W = mg = 50 × 9.8 = 490 N.", chk=50 * F(98, 10))
Q(t, 'Weight on the Moon', "A person has a mass of 60 kg. What is the person's weight on the Moon, where g is one-sixth of Earth's? (Earth g = 10 m/s²)",
  ['100 N', '600 N', '10 N', '60 N'], "Moon g = 10/6 m/s²; weight = 60 × 10/6 = 100 N. The mass is still 60 kg.", chk=60 * F(10, 6))
Q(t, "Archimedes' principle", "A stone weighs 50 N in air and 30 N when fully under water. What is its relative density?", ['2.5', '1.67', '0.6', '20'],
  "Loss of weight (buoyant force) = 20 N. Relative density = weight in air ÷ loss of weight = 50 ÷ 20 = 2.5.", chk=F(50, 50 - 30))
Q(t, 'Volume from mass and density', "What volume does 1.5 kg of oil occupy if its density is 750 kg/m³? (1 m³ = 1,000 litres)",
  ['2 litres', '1.5 litres', '0.5 litres', '1,125 litres'], "V = m/ρ = 1.5 ÷ 750 = 0.002 m³ = 2 litres.", chk=F(15, 10) / 750 * 1000)
Q(t, 'Why ice floats', "Ice floats on water because:", ['Ice is less dense than water', 'Ice is lighter than air',
                                                        'Water is less dense than ice', 'Ice contains air bubbles only'],
  "Water expands when it freezes, so ice (about 0.92 g/cm³) is less dense than water.")
Q(t, 'Fraction submerged when floating', "A wooden block of density 800 kg/m³ floats in water (1,000 kg/m³). What fraction of its volume is under water?",
  ['4/5', '1/5', '1/2', '3/5'], "Fraction submerged = density of block ÷ density of water = 800/1000 = 4/5.", chk=F(800, 1000))

# ---------------- Work, power and energy ----------------
t = 's_work'
Q(t, 'Work = force × displacement', "A force of 25 N moves a trolley 4 m in the direction of the force. How much work is done?",
  ['100 J', '29 J', '6.25 J', '50 J'], "W = F × d = 25 × 4 = 100 J.", chk=25 * 4)
Q(t, 'Power = work ÷ time', "A motor does 3,000 J of work in 1 minute. What is its power?", ['50 W', '3,000 W', '180,000 W', '300 W'],
  "1 minute = 60 s; P = 3,000 ÷ 60 = 50 W.", chk=F(3000, 60))
Q(t, 'Kinetic energy', "What is the kinetic energy of a 4 kg body moving at 5 m/s?", ['50 J', '20 J', '100 J', '10 J'],
  "KE = ½mv² = ½ × 4 × 25 = 50 J.", chk=F(1, 2) * 4 * 5 ** 2)
Q(t, 'Potential energy', "What is the potential energy of a 10 kg load raised 6 m above the ground? (g = 10 m/s²)", ['600 J', '60 J', '16 J', '6,000 J'],
  "PE = mgh = 10 × 10 × 6 = 600 J.", chk=10 * 10 * 6)
Q(t, 'How KE changes with speed', "If the speed of a vehicle is tripled, its kinetic energy becomes:", ['9 times', '3 times', '6 times', '27 times'],
  "KE ∝ v², so it becomes 3² = 9 times.", chk=3 ** 2)
Q(t, 'Work done at an angle', "A force of 20 N pulls a box 5 m along the floor, acting at 60° to the floor. How much work is done?", ['50 J', '100 J', '86.6 J', '25 J'],
  "W = Fd cos θ = 20 × 5 × cos 60° = 100 × 0.5 = 50 J.", chk=20 * 5 * math.cos(math.radians(60)))
Q(t, 'Zero work', "A porter stands still holding a 20 kg suitcase on his head. How much work does he do on the suitcase?", ['Zero', '200 J', '20 J', '2,000 J'],
  "Work needs displacement in the direction of the force. The suitcase does not move, so the work done is zero.")
Q(t, 'Energy conservation in free fall', "A ball is dropped from a height of 20 m. With what speed does it hit the ground? (g = 10 m/s², ignore air resistance)",
  ['20 m/s', '200 m/s', '10 m/s', '40 m/s'], "mgh = ½mv² gives v = √(2gh) = √400 = 20 m/s.", chk=math.sqrt(2 * 10 * 20))
Q(t, 'Power of a pump', "A pump lifts 600 kg of water through 10 m in 20 s. What is its power? (g = 10 m/s²)", ['3 kW', '30 kW', '0.3 kW', '60 kW'],
  "Work = 600 × 10 × 10 = 60,000 J; P = 60,000 ÷ 20 = 3,000 W = 3 kW.", chk=F(600 * 10 * 10, 20) / 1000)
Q(t, 'Kinetic energy from momentum', "A 2 kg body has a momentum of 10 kg m/s. What is its kinetic energy?", ['25 J', '50 J', '10 J', '100 J'],
  "KE = p²/2m = 100 ÷ 4 = 25 J.", chk=F(10 ** 2, 2 * 2))

# ---------------- Friction ----------------
t = 's_fric'
Q(t, 'Coefficient of friction', "A force of 30 N is needed to pull a box weighing 100 N along a floor at constant speed. What is the coefficient of kinetic friction?",
  ['0.3', '3', '0.03', '70'], "At constant speed, friction = 30 N. μ = friction ÷ normal force = 30 ÷ 100 = 0.3.", chk=F(30, 100))
Q(t, 'Kinds of friction', "Which kind of friction is usually the smallest?", ['Rolling friction', 'Static friction', 'Sliding friction', 'Limiting friction'],
  "Rolling friction is much less than sliding friction, which is less than static (limiting) friction.")
Q(t, 'Lubrication', "How does oil reduce friction between moving parts of a machine?", ['It forms a thin layer between the surfaces',
                                                                                         'It makes the surfaces rougher', 'It increases the normal force', 'It heats the surfaces'],
  "The oil film keeps the surfaces from rubbing directly against each other.")
Q(t, 'Increasing friction usefully', "Why do tyres have treads (grooves)?", ['To increase grip on the road', 'To reduce the tyre’s weight',
                                                                             'To reduce friction with the road', 'To make the tyre spin faster'],
  "Treads increase friction (grip) and let water escape, which helps braking and turning.")
Q(t, 'Friction and heat', "When brakes slow a train, its kinetic energy is mainly converted into:", ['Heat', 'Potential energy', 'Light', 'Chemical energy'],
  "Friction between the brake blocks and the wheels turns kinetic energy into heat.")
Q(t, 'Static friction adjusts to the applied force', "A 50 N push does not move a heavy box. The limiting friction between the box and floor is 80 N. What is the friction force on the box?",
  ['50 N', '80 N', '30 N', '130 N'], "Below the limit, static friction equals the applied force, so it is 50 N.", chk=min(50, 80))
Q(t, 'Fluid friction (drag)', "Why are trains, aircraft and fish streamlined in shape?", ['To reduce fluid friction (drag)', 'To increase their weight',
                                                                                             'To increase air resistance', 'To increase rolling friction'],
  "A streamlined shape lets air or water flow smoothly around the body, reducing drag.")
Q(t, 'What friction depends on', "For dry surfaces, the force of friction does NOT depend on:", ['The area of contact', 'The nature of the surfaces',
                                                                                                 'The normal force', 'Whether the surfaces are lubricated'],
  "Friction depends on the surfaces and the normal force, but (for dry surfaces) not on the apparent area of contact.")
Q(t, 'Friction helps motion', "We are able to walk because:", ['Friction between our feet and the ground pushes us forward', 'There is no friction on the ground',
                                                               'Gravity pushes us forward', 'Air pushes us forward'],
  "Our foot pushes back on the ground; friction pushes the foot forward. On ice, with little friction, walking is hard.")
Q(t, 'Braking deceleration', "A car of mass 1,000 kg brakes on a road with coefficient of friction 0.5. What is the greatest deceleration friction can give it? (g = 10 m/s²)",
  ['5 m/s²', '50 m/s²', '0.5 m/s²', '500 m/s²'], "Maximum friction = μmg = 0.5 × 1,000 × 10 = 5,000 N; a = 5,000 ÷ 1,000 = 5 m/s².", chk=F(1, 2) * 10)

# ---------------- Speed, velocity and motion ----------------
t = 's_motion'
Q(t, 'v = u + at', "A train starts at 5 m/s and accelerates uniformly at 2 m/s² for 10 s. What is its final velocity?", ['25 m/s', '20 m/s', '15 m/s', '7 m/s'],
  "v = u + at = 5 + 2 × 10 = 25 m/s.", chk=5 + 2 * 10)
Q(t, 's = ut + ½at²', "A body starts from rest with an acceleration of 4 m/s². How far does it travel in 5 s?", ['50 m', '20 m', '100 m', '40 m'],
  "s = ½ × 4 × 25 = 50 m.", chk=F(1, 2) * 4 * 25)
Q(t, 'v² = u² + 2as', "A car starts from rest and accelerates at 2 m/s² over 100 m. What is its final speed?", ['20 m/s', '200 m/s', '10 m/s', '14 m/s'],
  "v² = 0 + 2 × 2 × 100 = 400, so v = 20 m/s.", chk=math.sqrt(2 * 2 * 100))
Q(t, 'Relative velocity', "Two trains run on parallel tracks in the same direction at 60 km/h and 45 km/h. What is the speed of one relative to the other?",
  ['15 km/h', '105 km/h', '52.5 km/h', '45 km/h'], "Same direction: subtract the speeds. 60 − 45 = 15 km/h.", chk=60 - 45)
Q(t, 'Average speed', "A bus covers 120 km in 2 hours and then 60 km in the next 2 hours. What is its average speed?", ['45 km/h', '60 km/h', '30 km/h', '90 km/h'],
  "Total distance ÷ total time = 180 ÷ 4 = 45 km/h.", chk=F(180, 4))
Q(t, 'Free fall', "A stone is dropped from rest and hits the ground after 5 s. From what height was it dropped? (g = 10 m/s²)", ['125 m', '50 m', '250 m', '25 m'],
  "h = ½gt² = ½ × 10 × 25 = 125 m.", chk=F(1, 2) * 10 * 25)
Q(t, 'Distance vs displacement', "An athlete completes one full round of a circular track of radius 7 m. What is the displacement?", ['0 m', '44 m', '14 m', '22 m'],
  "She ends where she started, so displacement is 0 (the distance covered is 44 m).")
Q(t, 'Slope of a velocity–time graph', "The slope of a velocity–time graph gives:", ['Acceleration', 'Displacement', 'Speed', 'Distance'],
  "Slope = change in velocity ÷ time = acceleration.")
Q(t, 'Area under a velocity–time graph', "The area under a velocity–time graph gives:", ['Displacement', 'Acceleration', 'Force', 'Momentum'],
  "Velocity × time = displacement.")
Q(t, 'Stopping distance (uniform retardation)', "A train moving at 72 km/h brakes uniformly and stops in 10 s. How far does it travel while stopping?",
  ['100 m', '200 m', '720 m', '50 m'], "72 km/h = 20 m/s. Distance = average speed × time = 10 × 10 = 100 m.", chk=F(72 * 5, 18) / 2 * 10)
Q(t, 'Uniform circular motion', "In uniform circular motion, the acceleration of the body is directed:", ['Towards the centre', 'Along the direction of motion',
                                                                                                       'Away from the centre', 'It has no acceleration'],
  "Speed is constant but direction keeps changing; this centripetal acceleration points towards the centre.")

# ---------------- Heat and temperature ----------------
t = 's_heat'
Q(t, 'Celsius to Fahrenheit', "Convert 25°C to Fahrenheit.", ['77°F', '45°F', '57°F', '81°F'], "°F = 9/5 × 25 + 32 = 77°F.", chk=F(9, 5) * 25 + 32)
Q(t, 'Fahrenheit to Celsius', "Convert 104°F to Celsius.", ['40°C', '72°C', '36°C', '58°C'], "°C = 5/9 × (104 − 32) = 40°C.", chk=F(5, 9) * (104 - 32))
Q(t, 'Celsius to kelvin', "What is −73°C on the kelvin scale?", ['200 K', '346 K', '−200 K', '273 K'], "K = °C + 273 = 200 K.", chk=-73 + 273)
Q(t, 'Heat Q = mcΔT', "How much heat raises the temperature of 2 kg of water by 15°C? (c = 4,200 J/kg °C)", ['1,26,000 J', '63,000 J', '8,400 J', '30,000 J'],
  "Q = 2 × 4,200 × 15 = 1,26,000 J.", chk=2 * 4200 * 15)
Q(t, 'Latent heat', "While water is boiling at 100°C, its temperature:", ['Stays constant', 'Keeps rising', 'Falls', 'Rises, then falls'],
  "The heat supplied is used to change liquid into vapour (latent heat), so the temperature stays at 100°C.")
Q(t, 'Modes of heat transfer', "Heat from the Sun reaches the Earth mainly by:", ['Radiation', 'Conduction', 'Convection', 'Evaporation'],
  "Space has no medium, so heat can only travel as radiation.")
Q(t, 'Where Celsius and Fahrenheit agree', "At what temperature do the Celsius and Fahrenheit scales show the same reading?", ['−40°', '0°', '40°', '−32°'],
  "Setting C = 9C/5 + 32 gives C = −40.", chk=-40 if F(9, 5) * -40 + 32 == -40 else None)
Q(t, 'Thermal expansion', "Why are small gaps left between rails on a railway track?", ['To allow the rails to expand in hot weather', 'To save steel',
                                                                                         'To drain rainwater', 'To reduce noise'],
  "Steel expands when heated; without gaps, rails could buckle in summer.")
Q(t, 'Boiling point and pressure', "Water boils below 100°C on high mountains because:", ['Air pressure is lower there', 'It is colder there',
                                                                                          'Gravity is weaker there', 'The water is purer there'],
  "Lower atmospheric pressure lowers the boiling point.")
Q(t, 'Mixing hot and cold water', "2 kg of water at 80°C is mixed with 3 kg of water at 30°C. What is the final temperature? (no heat loss)", ['50°C', '55°C', '45°C', '60°C'],
  "Heat lost = heat gained: 2(80 − T) = 3(T − 30), so T = 50°C.", chk=F(2 * 80 + 3 * 30, 5))
Q(t, 'Specific heat of water', "Coastal places have milder climates than inland places mainly because:", ['Water has a high specific heat capacity',
                                                                                                          'Sea air is always cool', 'Coasts get less sunlight', 'Sand reflects heat'],
  "Water heats and cools slowly, so the sea keeps nearby land from getting very hot or very cold.")

# ---------------- Basic electricity ----------------
t = 's_elec'
Q(t, "Ohm's law", "A current of 2 A flows through a 15 Ω resistor. What is the voltage across it?", ['30 V', '7.5 V', '17 V', '0.13 V'],
  "V = IR = 2 × 15 = 30 V.", chk=2 * 15)
Q(t, 'Resistors in series', "Resistors of 4 Ω, 6 Ω and 10 Ω are joined in series. What is the total resistance?", ['20 Ω', '1.94 Ω', '240 Ω', '10 Ω'],
  "In series, resistances add: 4 + 6 + 10 = 20 Ω.", chk=4 + 6 + 10)
Q(t, 'Resistors in parallel', "Resistors of 6 Ω and 12 Ω are joined in parallel. What is the equivalent resistance?", ['4 Ω', '18 Ω', '9 Ω', '2 Ω'],
  "R = (6 × 12)/(6 + 12) = 72/18 = 4 Ω.", chk=F(6 * 12, 6 + 12))
Q(t, 'Electric power P = V²/R', "What power does a 46 Ω heater use on a 230 V supply?", ['1,150 W', '5 W', '10,580 W', '276 W'],
  "P = V²/R = 52,900 ÷ 46 = 1,150 W.", chk=F(230 ** 2, 46))
Q(t, 'Electricity bill (units)', "A 1,500 W heater runs 2 hours a day for 30 days. At ₹6 per unit (kWh), what is the cost?", ['₹540', '₹90', '₹270', '₹1,080'],
  "Energy = 1.5 kW × 2 h × 30 = 90 kWh; cost = 90 × 6 = ₹540.", chk=F(1500, 1000) * 2 * 30 * 6)
Q(t, 'Fuse', "A fuse wire should have:", ['A low melting point', 'A high melting point', 'Zero resistance', 'Thick insulation'],
  "When too much current flows, the fuse wire heats up and melts, breaking the circuit.")
Q(t, 'Connecting meters', "How is a voltmeter connected to measure the voltage across a resistor?", ['In parallel with the resistor', 'In series with the resistor',
                                                                                                    'Across the fuse', 'In series with the battery only'],
  "A voltmeter goes in parallel (across the component); an ammeter goes in series.")
Q(t, 'Current = charge ÷ time', "120 C of charge flows through a wire in 1 minute. What is the current?", ['2 A', '120 A', '0.5 A', '7,200 A'],
  "I = Q/t = 120 ÷ 60 = 2 A.", chk=F(120, 60))
Q(t, 'Resistance depends on length and thickness', "A wire is stretched to twice its length (its volume stays the same). Its resistance becomes:", ['4 times', '2 times', 'Half', 'Unchanged'],
  "R ∝ length/area. Doubling the length halves the area, so R becomes 2 × 2 = 4 times.", chk=2 * 2)
Q(t, 'Heating effect H = I²Rt', "A current of 2 A flows through a 10 Ω resistor for 30 s. How much heat is produced?", ['1,200 J', '600 J', '60 J', '400 J'],
  "H = I²Rt = 4 × 10 × 30 = 1,200 J.", chk=2 ** 2 * 10 * 30)
Q(t, 'Equal resistors in parallel', "Four resistors of 8 Ω each are joined in parallel. What is the equivalent resistance?", ['2 Ω', '32 Ω', '8 Ω', '0.5 Ω'],
  "For n equal resistors in parallel, R = 8 ÷ 4 = 2 Ω.", chk=F(8, 4))

# ---------------- Levers and simple machines ----------------
t = 's_lever'
Q(t, 'Principle of the lever', "A load of 400 N is 20 cm from the fulcrum of a lever. What effort is needed at 80 cm from the fulcrum?", ['100 N', '1,600 N', '200 N', '80 N'],
  "Effort × 80 = 400 × 20, so effort = 100 N.", chk=F(400 * 20, 80))
Q(t, 'First-class levers', "A pair of scissors is an example of which class of lever?", ['First class', 'Second class', 'Third class', 'Not a lever'],
  "The fulcrum (the pivot) is between the effort (handles) and the load (blades).")
Q(t, 'Second-class levers', "A nutcracker is an example of which class of lever?", ['Second class', 'First class', 'Third class', 'Not a lever'],
  "The load (nut) is between the fulcrum (hinge) and the effort (handles).")
Q(t, 'Third-class levers', "Which of these is a third-class lever?", ['Fishing rod', 'See-saw', 'Wheelbarrow', 'Bottle opener'],
  "In a fishing rod the effort is between the fulcrum and the load. A see-saw is first class; a wheelbarrow and bottle opener are second class.")
Q(t, 'Mechanical advantage', "A machine lifts a load of 1,200 N with an effort of 300 N. What is its mechanical advantage?", ['4', '0.25', '900', '1,500'],
  "MA = load ÷ effort = 1,200 ÷ 300 = 4.", chk=F(1200, 300))
Q(t, 'Inclined plane', "A ramp is 6 m long and rises 1.5 m. What is its ideal mechanical advantage?", ['4', '9', '0.25', '7.5'],
  "MA = length ÷ height = 6 ÷ 1.5 = 4.", chk=F(6 * 10, 15))
Q(t, 'Fixed pulley', "What is the ideal mechanical advantage of a single fixed pulley?", ['1', '2', '0', '0.5'],
  "It only changes the direction of the force; effort equals load, so MA = 1.")
Q(t, 'Movable pulley', "Using a single movable pulley (ideal, no friction), what effort is needed to lift a 500 N load?", ['250 N', '500 N', '1,000 N', '125 N'],
  "A single movable pulley has MA = 2, so effort = 500 ÷ 2 = 250 N.", chk=F(500, 2))
Q(t, 'Efficiency of a machine', "A machine has a mechanical advantage of 4 and a velocity ratio of 5. What is its efficiency?", ['80%', '125%', '20%', '90%'],
  "Efficiency = MA ÷ VR × 100 = 4 ÷ 5 × 100 = 80%.", chk=F(4, 5) * 100)
Q(t, 'Wheel and axle', "A wheel has a radius of 30 cm and its axle a radius of 5 cm. What is the ideal mechanical advantage?", ['6', '25', '35', '150'],
  "MA = wheel radius ÷ axle radius = 30 ÷ 5 = 6.", chk=F(30, 5))
Q(t, 'Why second-class levers help', "Why does a second-class lever always have a mechanical advantage greater than 1?",
  ['The effort arm is always longer than the load arm', 'The load is always lighter', 'The fulcrum is in the middle', 'It has no friction'],
  "With the load between the fulcrum and the effort, the effort is always farther from the fulcrum than the load.")
