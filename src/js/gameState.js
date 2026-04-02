function buildInitialStats(definitions, defaultValue) {
  return definitions.reduce((acc, item) => {
    acc[item.id] = item.start ?? defaultValue;
    return acc;
  }, {});
}

function cloneStats(stats) {
  return { ...stats };
}

export function createInitialState(data) {
  const { config, phases, pillars, skills } = data;
  const firstPhase = phases[0];
  const pillarStats = buildInitialStats(pillars, config.defaults.pillarStart);
  const skillStats = buildInitialStats(skills, config.defaults.skillStart);

  return {
    currentPhase: firstPhase.id,
    day: 1,
    hour: config.time.dayStartHour,
    location: config.defaultLocation,
    pillars: pillarStats,
    skills: skillStats,
    satisfaction: config.defaults.satisfactionStart,
    satisfactionBias: 0,
    flags: [],
    completedEvents: [],
    eventCooldowns: {},
    consequenceQueue: [],
    history: [],
    endingsReached: [],
    dayChoices: [],
    dayStartPillars: cloneStats(pillarStats),
    dayStartSkills: cloneStats(skillStats),
    lastEventId: null,
    isGameFinished: false,
    settings: {
      logSpeed: 0,
      statFilter: "all",
      tutorialSeen: false
    }
  };
}

export function clampStat(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function toTotalHours(day, hour) {
  return (day - 1) * 24 + hour;
}

export function fromTotalHours(totalHours) {
  const day = Math.floor(totalHours / 24) + 1;
  const hour = totalHours % 24;
  return { day, hour };
}

export function formatHour(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function getWeekFromDay(day) {
  return Math.floor((day - 1) / 7) + 1;
}
