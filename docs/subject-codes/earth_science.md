# Earth & Space Science error codes

Generated from `backend/birdbrains/subjects/earth_science.json` by `backend/tools/subject_codes_doc.py`. Edit the JSON, not this page.

Courses: SNC1W, SNC2D, SES4U. 49 codes.

| Pillar | Name | Points | Slip | Scope |
|---|---|---|---|---|
| CON | Concepts | 2 |  | The student holds a wrong idea about Earth, the sky, weather, climate, rocks or time. |
| STR | Strategy & Setup | 2 |  | The ideas are sound, but the reasoning is set up wrongly: the wrong process, viewpoint or scale of evidence, a missed link, or an unfair test. |
| PRC | Procedure | 2 |  | The plan is right, but carrying out a method goes wrong (rock layers, half-life, maps and contours, seismograms, identification tests, graphs). |
| FAC | Calculation & Recall | 2 | yes | Reasoning is sound; a term, label, order, fact, number, unit or rounding slips. |
| COM | Communication | 1 | yes | The science may be right, but the answer is not what was asked, uses loose words, lacks labels or units, or is not explained. |
| TST | Test Habits | 1 | yes | How the student handles the test: blanks, traps, giving up, not checking, not using provided tables. |

## CON: Concepts

### `CON_SKY_MOTION` Day, Night and Seasons Misconception

- **Shown as:** Mixed up what causes day, night and seasons. _Earth spinning gives day and night; Earth's tilt as it goes around the Sun gives seasons, not its distance from the Sun._
- **Means:** Explains day and night by the Sun moving around Earth, or seasons by Earth's distance from the Sun instead of the tilt of its axis.
- **Example:** 'Summer is when Earth is closest to the Sun.'
- **Not `CON_MOON_PHASES`:** For the phases of the Moon or eclipses, use CON_MOON_PHASES.
- **Not `FAC_EARTH_TERM_RECALL`:** If the explanation is right and only 'rotates' and 'revolves' are swapped, use FAC_EARTH_TERM_RECALL.
- **Next step:** Tier 1: globe-and-lamp model; compare sunlight angle in June and December at one city.

### `CON_MOON_PHASES` Moon Phase or Eclipse Misconception

- **Shown as:** Mixed up Moon phases and Earth's shadow. _Half of the Moon is always lit; phases are how much of that half we can see. Earth's shadow only matters in a lunar eclipse._
- **Means:** Explains Moon phases by Earth's shadow or by clouds, or mixes up solar and lunar eclipses.
- **Example:** 'The crescent is Earth's shadow on the Moon.'
- **Not `CON_SKY_MOTION`:** For day, night or seasons, use CON_SKY_MOTION.
- **Not `FAC_ORDER_RECALL`:** If the cause is right and only the order of the phases is wrong, use FAC_ORDER_RECALL.
- **Next step:** Tier 1: ball-and-lamp phase model, then sketch the Sun, Earth and Moon for a full and a new Moon.

### `CON_GRAVITY_IN_SPACE` Gravity in Space Misconception

- **Shown as:** Thinks there is no gravity in space. _Gravity reaches through space; it keeps the Moon and satellites in orbit. Astronauts float because they are falling around Earth._
- **Means:** Believes gravity stops outside an atmosphere, or that orbiting objects have no force on them.
- **Example:** 'Astronauts float because there is no gravity.'
- **Not `FAC_SCIENCE_FACT_RECALL`:** If the idea is right and one number or name is wrong, use FAC_SCIENCE_FACT_RECALL.
- **Next step:** Tier 1: cannonball-to-orbit drawing; mark the gravity arrow on a satellite.

### `CON_WEATHER_VS_CLIMATE` Weather and Climate Confused

- **Shown as:** Mixed up weather and climate. _Weather is what happens on a day; climate is the pattern over about 30 years._
- **Means:** Treats weather and climate as the same thing in the reasoning, not only in the wording.
- **Example:** 'It was cold this week, so our climate has changed.'
- **Not `FAC_EARTH_TERM_RECALL`:** If the reasoning is right and only the two words are swapped, use FAC_EARTH_TERM_RECALL.
- **Not `STR_SCALE_MISMATCH`:** If the two ideas are known but one short or local example is used against a long-term pattern, use STR_SCALE_MISMATCH.
- **Next step:** Tier 1: sort ten statements into weather or climate and say why.

### `CON_GREENHOUSE_EFFECT` Greenhouse Effect Misconception

- **Shown as:** Mixed up the greenhouse effect. _Greenhouse gases absorb heat coming up from the ground. The ozone layer is a different thing: it blocks ultraviolet light._
- **Means:** Confuses the greenhouse effect with ozone loss, thinks it is only harmful, or has the Sun heating the air mainly directly instead of through the ground.
- **Example:** 'Climate change is caused by the hole in the ozone layer.'
- **Not `CON_WEATHER_VS_CLIMATE`:** For mixing up a day of weather with the climate, use CON_WEATHER_VS_CLIMATE.
- **Not `FAC_SCIENCE_FACT_RECALL`:** If the process is right but a gas is named wrongly, use FAC_SCIENCE_FACT_RECALL.
- **Next step:** Tier 1: draw energy arrows in and out; add greenhouse gases, then the ozone layer, as separate labels.

### `CON_EARTH_INTERIOR_PLATES` Plate and Interior Misconception

- **Shown as:** Mixed up what is inside Earth or how plates move. _Plates are solid rock moving slowly on a hot, mostly solid mantle that flows over a very long time._
- **Means:** Thinks plates float on liquid lava, that only continents move, or that plate movement is sudden and only happens in earthquakes.
- **Example:** 'Plates float on a sea of lava.'
- **Not `FAC_SCIENCE_FACT_RECALL`:** If the idea is right but a landform is matched to the wrong boundary, use FAC_SCIENCE_FACT_RECALL.
- **Not `STR_WRONG_EARTH_PROCESS`:** If plates are understood but the wrong process is chosen for a feature, use STR_WRONG_EARTH_PROCESS.
- **Next step:** Tier 1: label a cross-section as solid, flowing solid or liquid; compare plate speed to fingernail growth.

### `CON_CHANGING_EARTH` Unchanging Earth Misconception

- **Shown as:** Thinks rocks and land never change. _Rocks and land are always being broken down, moved and remade, usually too slowly to see._
- **Means:** Believes landforms or rocks have always been the same, or that rock disappears or comes from nothing instead of being recycled.
- **Example:** 'Mountains have always looked like this.'
- **Not `CON_DEEP_TIME`:** If the change is understood but the length of time is badly wrong, use CON_DEEP_TIME.
- **Not `FAC_ORDER_RECALL`:** If steps of the rock cycle are only in the wrong order, use FAC_ORDER_RECALL.
- **Next step:** Tier 1: follow one grain of sand around the rock cycle in six pictures.

### `CON_DEEP_TIME` Geologic Time Misconception

- **Shown as:** Mixed up how long Earth's history is. _Earth is about 4.6 billion years old. People arrived only in the last sliver of that time._
- **Means:** Puts events from very different times together, or treats thousands, millions and billions of years as about the same.
- **Example:** 'Early people hunted dinosaurs.'
- **Not `PRC_RELATIVE_DATING`:** For reading the order of rock layers wrongly, use PRC_RELATIVE_DATING.
- **Not `FAC_SCIENCE_FACT_RECALL`:** If the scale is right and one date is off, use FAC_SCIENCE_FACT_RECALL.
- **Next step:** Tier 1: timeline on a 4.6 m strip of paper (1 mm = 1 million years).

### `CON_WATER_STATES` Water Cycle Misconception

- **Shown as:** Mixed up the states of water in the water cycle. _Water vapour is an invisible gas. Clouds and steam you can see are tiny drops of liquid water or bits of ice._
- **Means:** Thinks clouds are water vapour, that evaporation needs boiling, or that water is used up or made new.
- **Example:** 'Clouds are made of water vapour.'
- **Not `FAC_ORDER_RECALL`:** If the states are right but the stages are out of order, use FAC_ORDER_RECALL.
- **Next step:** Tier 1: label each part of the water cycle as solid, liquid or gas.


## STR: Strategy & Setup

### `STR_WRONG_EARTH_PROCESS` Wrong Earth Process Chosen

- **Shown as:** Picked the wrong process to explain a feature. _Ask what the feature is made of and what shaped it, then choose the process that can do that._
- **Means:** The ideas are known, but the wrong process is applied: erosion for deposition, volcanism for folding, condensation for precipitation.
- **Example:** Explains a river delta by erosion instead of deposition.
- **Not `CON_EARTH_INTERIOR_PLATES`:** If the student has a wrong idea of plates themselves, use CON_EARTH_INTERIOR_PLATES.
- **Not `COM_IMPRECISE_TERMS`:** If the explanation describes the right process but names it loosely, use COM_IMPRECISE_TERMS.
- **Next step:** Match ten landforms to the process that built or wore them.

### `STR_REFERENCE_FRAME` Wrong Viewpoint Used

- **Shown as:** Mixed up the view from Earth and the view from space. _Decide first: am I standing on Earth or looking from space? Draw the Sun, Earth and Moon from that view._
- **Means:** Sets up a sky, orbit or tides question from the wrong viewpoint, so directions or lit sides come out reversed.
- **Example:** Shades the wrong half of the Moon because the diagram is drawn from space but read from Earth.
- **Not `CON_MOON_PHASES`:** If the cause itself is wrong (Earth's shadow), use CON_MOON_PHASES.
- **Next step:** Two-view sketch: the same moment from space and from the ground.

### `STR_SCALE_MISMATCH` Scale of Evidence Mismatch

- **Shown as:** Used one day or place to judge a big change. _Match the evidence to the claim: long-term changes need many years and many places._
- **Means:** Uses a short or local example to prove or disprove a long-term or global pattern, or the reverse.
- **Example:** 'It snowed in April, so the planet is not warming.'
- **Not `CON_WEATHER_VS_CLIMATE`:** If weather and climate are treated as the same idea throughout, use CON_WEATHER_VS_CLIMATE.
- **Not `STR_CORRELATION_CAUSATION`:** For claiming one thing causes another from a pattern, use STR_CORRELATION_CAUSATION.
- **Next step:** For each claim, write how long and how wide the evidence must be.

### `STR_SYSTEM_LINK_MISSED` Link Between Earth Systems Missed

- **Shown as:** Left out how one part of Earth affects another. _Ask how the air, water, land and living things each change, and link them with "so"._
- **Means:** Explains an event inside one system only when the question needs the link between air, water, land and life.
- **Example:** Explains a flood by heavy rain alone, with no mention of paved land stopping water soaking in.
- **Not `COM_UNSUPPORTED_ANSWER`:** If no reasoning is given at all, use COM_UNSUPPORTED_ANSWER.
- **Not `STR_IGNORED_CONDITION`:** If the question gave the missing factor and it was ignored, use STR_IGNORED_CONDITION.
- **Next step:** Four-box organiser: air, water, land, life, with arrows between them.

### `STR_CORRELATION_CAUSATION` Correlation as Cause

- **Shown as:** Said one thing causes another from a pattern alone. _A pattern shows a link; cause needs a controlled experiment or a mechanism._
- **Means:** Concludes cause from a correlation, generalises beyond the sample, or ignores a likely third factor.
- **Example:** Says sunspots caused a warm decade because both rose together.
- **Not `STR_SCALE_MISMATCH`:** For evidence that is too short or too local for the claim, use STR_SCALE_MISMATCH.
- **Next step:** Tier 2: 'what else could explain this?' prompt.

### `STR_IGNORED_CONDITION` Ignored Condition

- **Shown as:** Given condition not used. _A condition the question gave was not used, like 'x is positive' or a point on the line._
- **Means:** Leaves a stated condition or given piece of information out of the model, so the answer does not meet it.
- **Example:** Predicts a slope is stable although the question says the soil is soaked.
- **Not `TST_MISREAD_GIVEN`:** If the given was read wrongly, not left out, use TST_MISREAD_GIVEN.
- **Next step:** Tier 2: condition checklist.

### `STR_NO_VIABLE_PLAN` No Viable Plan

- **Shown as:** No clear plan. _The first move here could not lead to the answer. Plan the method before writing._
- **Means:** Starts with a move that cannot reach the answer, or moves symbols around with no method.
- **Example:** Divides the number of half-lives by the age with no link to the question.
- **Not `STR_WRONG_EARTH_PROCESS`:** If there is a clear explanation built on the wrong process, use STR_WRONG_EARTH_PROCESS.
- **Next step:** Plan-first prompt: name the target, the known quantities and the bridge between them before calculating.

### `STR_EXPERIMENT_DESIGN` Experimental Design Flaw

- **Shown as:** Experiment set up unfairly. _Change one thing, measure one thing, and keep everything else the same._
- **Means:** Gets the independent, dependent or controlled variables wrong, leaves out a control or repeats, or designs a test that cannot answer the question.
- **Example:** Tests erosion on two slopes with different soils and different amounts of water.
- **Not `COM_OBSERVATION_VS_INFERENCE`:** This code is about how the investigation is set up; COM_OBSERVATION_VS_INFERENCE is about how results are reported.
- **Next step:** Fair-test frame: I will change ___, measure ___, and keep ___ the same; repeat ___ times.


## PRC: Procedure

### `PRC_RELATIVE_DATING` Relative Dating Error

- **Shown as:** Read the order of rock layers wrongly. _Lower layers are older unless they were tipped over; a fault or intrusion is younger than whatever it cuts._
- **Means:** Applies superposition, cross-cutting or index-fossil rules wrongly when ordering events.
- **Example:** Says a dyke is older than the layers it cuts through.
- **Not `CON_DEEP_TIME`:** For events placed in the wrong era or scale of time, use CON_DEEP_TIME.
- **Not `PRC_HALF_LIFE`:** For calculated ages, use PRC_HALF_LIFE.
- **Next step:** Number the events in a cross-section, writing the rule used beside each.

### `PRC_HALF_LIFE` Half-Life Method Error

- **Shown as:** Used half-life wrongly. _Halve what is left each time, count the halvings, then multiply by the half-life._
- **Means:** Subtracts the same amount each time, counts one half-life too many or few, or uses the fraction decayed instead of the fraction left.
- **Example:** After 2 half-lives says nothing is left.
- **Not `FAC_ARITHMETIC_SLIP`:** If the method is right and one number is off, use FAC_ARITHMETIC_SLIP.
- **Next step:** Table with three columns: half-lives passed, fraction left, years.

### `PRC_MAP_SCALE_CONTOUR` Map, Scale or Contour Error

- **Shown as:** Used a map scale or contour lines wrongly. _Find the contour interval and the scale first. Close lines mean a steep slope._
- **Means:** Misapplies map scale, contour interval, gradient or latitude and longitude, or reads stream direction the wrong way.
- **Example:** Reads widely spaced contour lines as the steepest part of the hill.
- **Not `COM_MAP_CONVENTIONS`:** If the student drew a map that is missing its title, scale or legend, use COM_MAP_CONVENTIONS.
- **Not `FAC_UNIT_CONVERSION`:** For a slip changing centimetres to kilometres, use FAC_UNIT_CONVERSION.
- **Next step:** Draw the side view of a hill from its contour lines.

### `PRC_EPICENTRE_LOCATION` Earthquake Data Method Error

- **Shown as:** Worked out earthquake data wrongly. _Use the gap between P and S arrivals to get a distance, then draw circles from three stations._
- **Means:** Reads the wrong gap on a seismogram, uses arrival time as distance, or uses fewer than three stations.
- **Example:** Uses the S-wave arrival time alone as the distance to the epicentre.
- **Not `PRC_DATA_PROCESSING`:** For a general graphing or averaging error, use PRC_DATA_PROCESSING.
- **Next step:** One worked seismogram, then three circles on a map.

### `PRC_ROCK_MINERAL_ID` Rock or Mineral Identification Error

- **Shown as:** Identified a rock or mineral from too few tests. _Use several tests: hardness, streak, lustre, and crystal or grain size. Colour alone can fool you._
- **Means:** Skips tests or applies a key or hardness scale wrongly, so the identification does not follow from the evidence.
- **Example:** 'It is gold because it is yellow.'
- **Not `FAC_SCIENCE_FACT_RECALL`:** If the tests are right and the name is misremembered, use FAC_SCIENCE_FACT_RECALL.
- **Next step:** Fill a test table before naming any sample.

### `PRC_DATA_PROCESSING` Data Processing Error

- **Shown as:** Processed or graphed the data wrongly. _Choose the graph type for the data, use an even scale, and take rates from the slope._
- **Means:** Processes data wrongly: wrong graph type, uneven scale, rate taken from a single point, averages that include an outlier without comment.
- **Example:** Draws a climate graph with rainfall and temperature on the same uneven scale.
- **Not `PRC_MAP_SCALE_CONTOUR`:** For map scale or contour lines, use PRC_MAP_SCALE_CONTOUR.
- **Next step:** Tier 2: data-handling checklist.

### `PRC_STEP_OMITTED` Step Omission

- **Shown as:** Skipped a step. _A needed step in the method was skipped._
- **Means:** Skips a required step of the procedure, so the result does not follow.
- **Example:** Finds how many half-lives passed but never turns it into years before comparing ages.
- **Not `PRC_INCOMPLETE_SOLUTION`:** If the work is right and only the last step is missing, use PRC_INCOMPLETE_SOLUTION.
- **Next step:** Faded worked example: complete the one missing step in an otherwise finished solution.

### `PRC_INCOMPLETE_SOLUTION` Stopped Before the End

- **Shown as:** Stopped one step early. _Read the question again when you think you are done: is your last line the thing it asked for?_
- **Means:** Correct work that stops before the requested quantity or form is reached.
- **Example:** Counts 3 half-lives and stops, when the question asked for the age.
- **Not `PRC_STEP_OMITTED`:** If a step in the middle is missing, use PRC_STEP_OMITTED.
- **Next step:** Completion checklist: target quantity, unit, form asked for.


## FAC: Calculation & Recall

### `FAC_ARITHMETIC_SLIP` Arithmetic Slip

- **Shown as:** Calculation slip. _The steps make sense, with a small calculation slip in the numbers._
- **Means:** An isolated arithmetic error with a sound method.
- **Example:** 3 × 5730 = 17 290
- **Not `FAC_COPY_ERROR`:** If a number changed between lines, use FAC_COPY_ERROR.
- **Next step:** Five-item rapid micro-drill on the same operation.

### `FAC_COPY_ERROR` Copy Error

- **Shown as:** Copied a number wrong. _A number or sign changed when copying from one line to the next._
- **Means:** Miscopies a digit, sign or term from one of the student's own lines to the next.
- **Example:** A distance of 384 000 km becomes 348 000 km on the next line.
- **Not `TST_MISREAD_GIVEN`:** If the number was read wrongly from the question, use TST_MISREAD_GIVEN.
- **Next step:** Line-to-line check habit.

### `FAC_UNIT_CONVERSION` Unit Conversion

- **Shown as:** Unit slip. _A unit conversion was off, like centimetres to metres._
- **Means:** Converts units wrongly or mixes units in one calculation.
- **Example:** 4.6 billion years written as 4 600 000 years.
- **Not `COM_MISSING_UNITS`:** If no unit is given at all, use COM_MISSING_UNITS.
- **Next step:** Dimensional conversion bridge: write the factor as a fraction that cancels the old unit.

### `FAC_ROUNDING` Rounding / Precision

- **Shown as:** Rounding slip. _A number was rounded too early or to the wrong decimal place._
- **Means:** Rounds too early, or breaks the precision the question asks for.
- **Example:** Rounds 2.5 half-lives to 2 before finding the age.
- **Not `FAC_ARITHMETIC_SLIP`:** If the arithmetic itself is wrong, use FAC_ARITHMETIC_SLIP.
- **Next step:** Precision rules card: count significant figures in the givens, keep guard digits, round once.

### `FAC_EARTH_TERM_RECALL` Earth Science Term Recall

- **Shown as:** Mixed up two similar Earth science words. _Check pairs that sound alike or go together: rotation and revolution, weathering and erosion, magma and lava._
- **Means:** Knows the idea but writes the wrong technical word for it, often the other word of a pair.
- **Example:** 'Earth revolves on its axis once a day.'
- **Not `COM_IMPRECISE_TERMS`:** If an everyday word is used instead of a subject word, use COM_IMPRECISE_TERMS.
- **Not `STR_WRONG_EARTH_PROCESS`:** If the process itself is wrong, not only its name, use STR_WRONG_EARTH_PROCESS.
- **Next step:** Flash cards in pairs, with one sentence that shows the difference.

### `FAC_FEATURE_LABEL` Feature Labelled Wrongly

- **Shown as:** Labelled a layer or landform wrongly. _Check that each label line ends exactly on the layer or landform it names._
- **Means:** Gives the wrong name to a part of a diagram: layer of Earth or the atmosphere, boundary, planet or landform.
- **Example:** Swaps the labels for the mantle and the outer core.
- **Not `COM_MISSING_LABELS`:** If labels are left off, use COM_MISSING_LABELS.
- **Next step:** Cover-and-label the same diagram until it is right twice.

### `FAC_ORDER_RECALL` Order or Cycle Recall

- **Shown as:** Put the stages or planets in the wrong order. _Say the order out loud and check each step leads to the next one._
- **Means:** Gets the order of planets, Moon phases, eras, atmosphere layers or stages of a cycle wrong.
- **Example:** Mercury, Venus, Mars, Earth
- **Not `CON_WATER_STATES`:** If the stages show a wrong idea about water, use CON_WATER_STATES.
- **Not `PRC_RELATIVE_DATING`:** For ordering rock layers from a diagram, use PRC_RELATIVE_DATING.
- **Next step:** Shuffle cards of the stages and put them back in order.

### `FAC_SCIENCE_FACT_RECALL` Fact Recall Slip

- **Shown as:** Remembered a fact wrongly. _Check this fact in your notes; it is one to memorise._
- **Means:** Misremembers a specific fact: which acids are strong, valence electrons for a group, a solubility rule, a functional group name.
- **Example:** 'Granite is a sedimentary rock.'
- **Not `FAC_EARTH_TERM_RECALL`:** If two paired terms are swapped, use FAC_EARTH_TERM_RECALL.
- **Next step:** Tier 3: spaced-recall quiz on the fact list.


## COM: Communication

### `COM_ANSWERED_DIFFERENT_QUESTION` Answered a Different Question

- **Shown as:** Answered a different question. _The work solved for something slightly different from what the question asked._
- **Means:** Gives a correct answer to a different target than the one asked.
- **Example:** Asked how a volcano forms; describes what an eruption looks like.
- **Not `TST_SKIPPED_PART`:** If one part was answered and another missed, use TST_SKIPPED_PART.
- **Next step:** Prompt deconstruction box: circle the verb, underline the target.

### `COM_MISSING_UNITS` Missing Units

- **Shown as:** Missing units. _The final answer is missing its units._
- **Means:** Omits units on a measurement answer.
- **Example:** Age = 11 460
- **Not `FAC_UNIT_CONVERSION`:** If a unit is given but wrong, use FAC_UNIT_CONVERSION.
- **Next step:** Unit slot habit: draw a box after the answer for the unit.

### `COM_UNSUPPORTED_ANSWER` Unsupported Answer

- **Shown as:** Answer not explained. _The answer is there, but the reason the question asked for is missing._
- **Means:** Gives an answer, claim or 'show that' conclusion without the reasoning or working the question requires.
- **Example:** 'Wind power is bad.' with no reason.
- **Not `COM_WORK_NOT_SHOWN`:** For a calculation with no working, use COM_WORK_NOT_SHOWN.
- **Next step:** Claim-evidence-reasoning frame.

### `COM_WORK_NOT_SHOWN` Work Not Shown

- **Shown as:** Didn't show the work. _Write the formula, then the numbers in it, then the answer._
- **Means:** A calculation answer with no formula, substitution or steps where the question expects them, so the method cannot be checked or credited.
- **Example:** Writes only 17 190 years for a half-life question.
- **Not `COM_UNSUPPORTED_ANSWER`:** For a written claim with no reason, use COM_UNSUPPORTED_ANSWER.
- **Next step:** GRASS layout model: Given, Required, Analysis, Solution, Statement.

### `COM_MISSING_LABELS` Missing Labels / Definitions

- **Shown as:** Labels missing. _A graph, diagram or variable is missing labels, so it is unclear what it shows._
- **Means:** Leaves out axis labels, scales, diagram labels or the 'let x be ...' definition that the work needs.
- **Example:** Draws the rock cycle with arrows but does not name the processes.
- **Not `FAC_FEATURE_LABEL`:** If labels are there but wrong, use FAC_FEATURE_LABEL.
- **Next step:** Graph checklist card.

### `COM_MAP_CONVENTIONS` Map or Graph Conventions Missing

- **Shown as:** Map or graph missing title, legend or scale. _Maps need a title, legend, scale, north arrow and labels; graphs need a title, labelled axes and units._
- **Means:** A map or graph the student made is missing required conventions (title, orientation, date, author, legend, scale, labels).
- **Example:** A weather map with no legend for its symbols.
- **Not `PRC_MAP_SCALE_CONTOUR`:** For reading a given map wrongly, use PRC_MAP_SCALE_CONTOUR.
- **Next step:** Tier 4: TODALSIG checklist.

### `COM_IMPRECISE_TERMS` Imprecise Terms

- **Shown as:** Used an everyday word where a subject term was needed. _Use the exact subject word instead of an everyday one._
- **Means:** The idea is right but is stated with everyday or loose words where a specific scientific term is needed, so the answer is ambiguous.
- **Example:** 'The rock got wrecked by the weather.'
- **Not `FAC_EARTH_TERM_RECALL`:** If a technical word is used but it is the wrong one, use FAC_EARTH_TERM_RECALL.
- **Next step:** Word wall with paired everyday and scientific terms.

### `COM_OBSERVATION_VS_INFERENCE` Observation vs Inference

- **Shown as:** Mixed up what you saw with what it means. _Observations are what you saw, heard or measured; put explanations in the analysis._
- **Means:** In lab or data questions, reports an explanation as if it were observed, or lists observations where an analysis or conclusion is asked for. Includes conclusions that go beyond the data.
- **Example:** 'Observation: this rock came from a volcano.'
- **Not `COM_UNSUPPORTED_ANSWER`:** If a conclusion has no reason at all, use COM_UNSUPPORTED_ANSWER.
- **Next step:** Two-column observation / inference sort.


## TST: Test Habits

### `TST_BLANK` Blank / Time Attrition

- **Shown as:** Left blank. _This part was left blank._
- **Means:** Leaves a question or part with no attempt, from time pressure or a frustration block.
- **Example:** The question on tides has no writing.
- **Not `TST_ABANDONED_WORK`:** If work was started, use TST_ABANDONED_WORK.
- **Next step:** Prerequisite baseline probe on that topic.

### `TST_SKIPPED_PART` Skipped Part

- **Shown as:** Part of the question skipped. _One part of the question was skipped while the others were answered._
- **Means:** Answers some parts of a multi-part question and leaves another out, likely without noticing.
- **Example:** Explains solar eclipses but leaves out lunar eclipses.
- **Not `COM_ANSWERED_DIFFERENT_QUESTION`:** If the answer is about something else entirely, use COM_ANSWERED_DIFFERENT_QUESTION.
- **Next step:** Part checklist habit.

### `TST_DISTRACTOR_TRAP` Distractor Trap

- **Shown as:** Middle step taken as the answer. _A middle step was treated as the final answer._
- **Means:** Takes an intermediate value or a tempting wrong option as the final answer.
- **Example:** Circles 3, the number of half-lives, when the question asked for the age.
- **Not `PRC_INCOMPLETE_SOLUTION`:** If the written work simply stops early, use PRC_INCOMPLETE_SOLUTION.
- **Next step:** 'Is this what was asked?' stop sign.

### `TST_ABANDONED_WORK` Abandoned Work

- **Shown as:** Gave up partway. _A good start was stopped or crossed out before reaching an answer._
- **Means:** Starts a valid approach, then stops or crosses it out partway with no answer.
- **Example:** Starts a labelled diagram of a subduction zone and crosses it out.
- **Not `TST_BLANK`:** If nothing was written, use TST_BLANK.
- **Next step:** First-step confidence warm-up, then the same problem.

### `TST_UNCHECKED_ANSWER` Unchecked Answer

- **Shown as:** Answer not checked. _A quick check would show this answer cannot be right, like a negative length._
- **Means:** Gives an answer a quick check would show is impossible or absurd, and does not notice.
- **Example:** Finds a rock older than Earth and does not notice.
- **Not `FAC_ARITHMETIC_SLIP`:** If the slip that caused it can be seen, use that code instead.
- **Next step:** Estimate-then-check habit.

### `TST_MISREAD_GIVEN` Misread Given

- **Shown as:** Read the question wrong. _A number or sign in the question was read wrong._
- **Means:** Misreads a number, sign or symbol printed in the question.
- **Example:** Reads a half-life of 5730 years as 7530.
- **Not `FAC_COPY_ERROR`:** If it was read correctly first and changed later, use FAC_COPY_ERROR.
- **Next step:** Given-data check habit.

### `TST_UNWORKED_GUESS` Unworked Guess

- **Shown as:** Guessed with no work. _An answer was written with no working, and it is not right._
- **Means:** Writes a wrong final answer with no working shown, suggesting a guess.
- **Example:** Writes "about a million years" with no working.
- **Not `COM_WORK_NOT_SHOWN`:** If the answer is right but unexplained, use COM_WORK_NOT_SHOWN.
- **Next step:** Show-one-step routine.

### `TST_REFERENCE_SHEET_UNUSED` Reference Sheet Not Used

- **Shown as:** Didn't use the data sheet. _If a value or formula is on the data sheet or periodic table, look it up instead of remembering it._
- **Means:** Gets a value, constant or formula wrong that was printed on the provided data sheet, formula sheet or periodic table.
- **Example:** Guesses the hardness of quartz when the Mohs scale is printed on the page.
- **Not `FAC_SCIENCE_FACT_RECALL`:** If nothing was provided, use FAC_SCIENCE_FACT_RECALL.
- **Next step:** Reference-sheet scavenger hunt before the test.
