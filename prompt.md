Build a fully static front-end web application called **Mizan – Transition Life Simulator**. Do NOT use any backend, database, authentication, API, or server logic. The entire app must run only in the browser with HTML, CSS, and JavaScript. Use JSON files as the only data source for all game content, situations, skills, time rules, choices, progression, endings, and configuration. The architecture must be modular, scalable, and easy to extend later by editing JSON only.

GENERAL CONCEPT:
This is an educational life-simulation and decision-making game about a student passing through a transition period from school life to professional work life. The game teaches soft skills, priorities, time management, self-development, and life balance. The player starts as a student, faces school situations, then transition situations like internships and job search, and finally work situations. The player makes decisions during the day, each decision consumes time, affects life pillars, affects soft skills, and influences the global satisfaction score. The gameplay must feel like a strategy/management/interactive simulation, not like a 2D game, not like a visual novel with images, and not like a map-based game.

IMPORTANT TECHNICAL RULES:
- Static front-end only
- No backend
- No database
- No framework required unless needed, but prefer simple maintainable vanilla JS or a very lightweight setup
- Use JSON files for all content
- All content must be loaded dynamically from JSON
- The system must allow adding new situations, new phases, new locations, new skills, new pillars, new actions, and new endings by editing JSON only
- The code must be clean, modular, reusable, and beginner-readable
- Add comments in the code
- The interface must be modern, game-like, and dashboard-style, but without images
- Use localStorage to save progress because there is no backend
- Provide sample JSON content to demonstrate the system
- Make the logic generic, not hardcoded per situation

MAIN GAME IDEA:
The player lives through a day-by-day timeline. Time advances by hours according to decisions. At different hours and contexts, situations appear. Each situation contains multiple possible decisions. Each decision has:
- text
- duration in hours
- conditions
- effects on pillars
- effects on skills
- optional satisfaction impact
- optional unlock consequences
- optional future flags
- optional follow-up situations
- quality level label such as poor, acceptable, good, excellent

The player must balance:
1. The 7 pillars of life
2. Soft skills
3. Time and priorities
4. Overall satisfaction

CORE SYSTEMS TO IMPLEMENT:

1) PHASES OF LIFE
The story must be divided into 3 phases:
- Phase 1: School life
- Phase 2: Transition period
- Phase 3: Work life

Each phase must have:
- its own pool of situations
- its own goals
- its own contextual events
- its own possible endings or milestones

Example:
- School: exams, classmates, school conflicts, group work, discipline, mosque, gym, family expectations
- Transition: internship, interviews, job search, uncertainty, adapting to change
- Work: deadlines, meetings, stress, leadership, teamwork, conflict management, professional communication

2) TIME SYSTEM
The game must have a day/hour simulation system.
- The day starts at a configurable hour, for example 06:00
- The day ends at a configurable hour, for example 23:00
- Each decision consumes time based on JSON duration
- After a decision, time must advance automatically
- Some situations appear only at specific hours or in specific ranges
- Some choices may become unavailable if there is not enough time left
- The UI must clearly show current day, current hour, and timeline progression
- Add a daily summary at the end of each day
- Add weekly progression possibility for future extension

3) 7 PILLARS OF LIFE
Implement the 7 pillars as core stats. Each one has a numeric value from 0 to 100.
Use these pillars:
- integrite
- besoins
- valeurs
- positivite
- limites
- reseau_relationnel
- present

These names may appear in French in UI:
- Intégrité
- Besoins
- Valeurs
- Positivité
- Limites
- Réseau relationnel
- Présent parfait

Each choice can increase or decrease one or more pillars.
The UI must show them as bars or meters.
The system must allow future addition/removal of pillars from JSON.

4) SATISFACTION SCORE
Implement one global score called Satisfaction.
- Range 0 to 100
- It should not be only manually changed; it should also be recalculated from life balance
- Satisfaction should depend on:
  - average of pillars
  - balance between pillars
  - major skill and life outcomes
  - accumulated regret or neglect
- If one pillar becomes very low, satisfaction should be negatively affected
- The system must support both direct satisfaction effects from choices and automatic recalculation logic
- The UI must highlight satisfaction as the main result indicator

5) SOFT SKILLS SYSTEM
Implement a separate skill system, each skill from 0 to 100.
Use these skills based on the project themes:
- comportement_professionnel
- relations_interpersonnelles
- leadership
- management_equipe
- resolution_problemes
- gestion_conflits
- gestion_stress
- gestion_changements
- intelligence_emotionnelle
- intelligence_spirituelle

Display them in a separate section, grouped nicely.
Choices must affect these skills.
Skills must also affect future gameplay:
- High skill can unlock better choices
- Low skill can remove advanced choices
- Some situations must branch depending on current skill level
- Similar future situations should offer improved options if the related skill is higher
Example:
If gestion_conflits is high, a fight/conflict event should unlock better de-escalation choices.
If gestion_stress is high, exam or interview events should unlock calm/structured responses.
If leadership is high, team project situations should unlock better coordination choices.

6) SITUATIONS SYSTEM
All situations must come from JSON and be dynamically rendered.
Each situation object should support:
- id
- phase
- title
- description
- category
- tags
- allowed_locations
- allowed_hours
- required_conditions
- blocked_conditions
- repeatable
- weight/probability
- cooldown
- choices[]
- followup rules
- future consequences
- optional narrative text
- optional skill relation
- optional priority level

Choices array should support:
- id
- text
- duration
- level_label (poor/acceptable/good/excellent)
- effects:
  - pillars
  - skills
  - satisfaction
  - stress-like temporary modifiers if needed
- requirements
- hidden_if
- next_event_id optional
- set_flags
- clear_flags
- consequence_queue optional
- feedback_text

The event engine must be generic:
- read all situations from JSON
- filter by phase, hour, conditions, cooldown, flags, and location
- select one valid situation dynamically
- render it
- apply choice effects
- advance time
- update stats
- queue future consequences if any

7) LOCATIONS / CONTEXTS
Even though there are no maps and no images, implement location/context logic as selectable or event-driven textual areas:
- maison
- ecole
- bibliotheque
- salle_de_sport
- mosquee
- cafe
- travail
- entretien
- stage

The player does not move on a visual map. Instead, location is a textual/game state context.
Some actions directly change location.
Some situations appear only in certain locations.
Example:
- At school, someone starts a fight
- At mosque, reflection or discipline moments
- At gym, discipline and consistency choices
- At work, leadership and deadline situations

8) EDUCATIONAL PROGRESSION
The game must clearly teach soft skills and priorities.
Add systems such as:
- end-of-day recap showing what was learned
- skill-up messages
- brief feedback after each decision explaining why the decision was good or bad
- lesson-oriented wording without making it too school-like
- highlight trade-offs: not every choice should be simply right or wrong
- some choices give short-term benefit but long-term loss
- some choices are difficult now but better later

9) DYNAMIC DECISION QUALITY
Each decision must have a quality level label:
- poor
- acceptable
- good
- excellent

But quality must not be completely hardcoded.
It should be possible for the same action to be better or worse depending on context.
For example:
- Going to gym may be good at one time, but poor if it makes you miss an urgent exam preparation
- Going to mosque may be excellent when spiritual balance is low, but not ideal if used to avoid urgent responsibility
- Studying late at night every day may eventually hurt balance

Design a system where JSON can define conditional modifiers to the displayed quality label or to the effect strength.

10) PLAYER PROGRESSION
The player starts as a student and ends in work life.
Implement:
- milestone system
- promotion to next phase when conditions are met
- examples:
  - complete enough school days
  - reach a minimum skill threshold
  - pass key transition events like internship/interview
- add ending evaluation at the end of the game based on:
  - satisfaction
  - pillar balance
  - skills
  - consistency of decisions

Possible endings:
- balanced successful transition
- skilled but burned out
- socially strong but professionally weak
- disciplined but isolated
- unstable path with low satisfaction
These endings must come from JSON too.

11) SAVE SYSTEM
Use localStorage.
Save:
- current phase
- current day/hour
- current location
- pillars
- skills
- satisfaction
- flags
- completed events
- cooldowns
- queued consequences
- history log
- endings reached
Add buttons:
- new game
- continue
- reset progress

12) UI / UX
Design the app as a modern text-based dashboard game without images.
Required layout:
- Top bar: title, current phase, current day, current time, satisfaction
- Left panel: timeline/day progression and current location
- Center panel: current situation card and decision buttons
- Right panel: pillars and skills
- Bottom panel: activity log, previous decisions, and mini feedback

Style requirements:
- clean modern dashboard
- dark or balanced neutral theme
- card-based interface
- color-coded pillars and skills
- decision buttons must clearly show duration and impact summary
- end-of-day modal or summary panel
- no clutter
- responsive design for desktop first, but also usable on tablet/mobile
- no images or illustrations
- no game engine feel
- it should look like an educational simulation app

13) SAMPLE GAMEPLAY EXAMPLES TO INCLUDE
Add sample situations in JSON for all these themes:

A) School conflict:
At school someone tries to start a fight.
Choices:
- fight back
- avoid and walk away
- talk calmly
- call supervisor
Effects must include gestion_conflits, intelligence_emotionnelle, relationships, integrite, etc.
Future similar situations should improve if skill increased.

B) Exam stress:
Before an exam, player feels pressure.
Choices:
- panic
- breathe and plan
- ask for help
- avoid exam
Affect gestion_stress, present, positivite, satisfaction.

C) Group project:
A teammate did not complete work.
Choices:
- blame publicly
- discuss calmly
- do everything alone
- reorganize team plan
Affect leadership, management_equipe, relations_interpersonnelles, limites.

D) Gym decision:
At 13:00 choose between gym, study, mosque, rest.
Each has duration and trade-offs.

E) Mosque / spiritual intelligence:
A prayer-time decision with trade-offs.
Affect intelligence_spirituelle, integrite, valeurs, present.

F) Transition period:
Internship interview or job search stress.
Affect gestion_stress, gestion_changements, comportement_professionnel.

G) Work life:
Deadline, difficult colleague, presentation, leading a meeting.
Affect leadership, professional behavior, stress, conflict, problem solving.

14) JSON-FIRST DATA STRUCTURE
Create separate JSON files such as:
- config.json
- phases.json
- pillars.json
- skills.json
- locations.json
- events_school.json
- events_transition.json
- events_work.json
- endings.json

The code must be able to merge or read all needed JSON files.
Do not hardcode content inside JavaScript except fallback/default logic.

15) EVENT ENGINE REQUIREMENTS
Build a reusable event engine that:
- loads all events from JSON
- checks which events are valid in the current context
- scores/selects a valid event
- supports randomness with controlled weighting
- avoids too much repetition
- supports future event chains
- supports skill-based unlocks
- supports flag-based story consequences
- supports cooldowns
- supports time-locked events
- supports location-specific events
- supports phase progression

16) HISTORY / FEEDBACK
Track a decision history log.
Every choice should produce:
- short immediate feedback
- stat changes
- time spent
- optional learning note
At the end of the day, show:
- main choices made
- which pillars improved
- which pillars weakened
- skills increased
- advice for next day

17) CODE DELIVERABLES
Generate the full static project with:
- index.html
- style.css
- app.js
- modular JS files if needed
- sample JSON files
- clean folder structure
- enough sample data to test all major systems

18) CODE QUALITY
- Use readable variable names
- Keep functions separated by responsibility
- Avoid deeply messy code
- Add comments
- Make it easy to add more JSON later
- Prefer data-driven logic over if-else hardcoding
- Make the system easy for a student developer to understand and extend

19) OPTIONAL NICE-TO-HAVE FEATURES
If possible, add:
- pause menu
- speed option for text/log updates
- filter view for skills vs pillars
- tooltip explanations
- simple onboarding/tutorial
- endgame summary screen
- progress bar toward next phase

20) FINAL GOAL
The final result must feel like a complete static educational simulation game where the player learns time management, priorities, soft skills, self-balance, and transition from student life to work life. It must be fully playable without a backend, and fully extensible by editing JSON files only.

Now generate the full static application code and all sample JSON content.