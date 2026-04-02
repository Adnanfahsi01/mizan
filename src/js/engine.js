import { clampStat, toTotalHours } from "./gameState.js";

// Core simulation helpers are intentionally data-driven so new JSON content works without code edits.

function average(values) {
  if (!values.length) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function stddev(values) {
  if (!values.length) {
    return 0;
  }
  const avg = average(values);
  const variance = average(values.map((value) => (value - avg) ** 2));
  return Math.sqrt(variance);
}

function hasFlag(state, flag) {
  return state.flags.includes(flag);
}

function checkNumericRequirement(value, rule) {
  if (rule.min !== undefined && value < rule.min) {
    return false;
  }
  if (rule.max !== undefined && value > rule.max) {
    return false;
  }
  return true;
}

function checkHourRule(state, hourRule) {
  if (!hourRule) {
    return true;
  }

  if (hourRule.start !== undefined && hourRule.end !== undefined) {
    return state.hour >= hourRule.start && state.hour <= hourRule.end;
  }

  if (Array.isArray(hourRule)) {
    return hourRule.includes(state.hour);
  }

  return true;
}

function evaluateConditions(state, conditions = {}) {
  if (!conditions) {
    return true;
  }

  if (conditions.phaseIn && !conditions.phaseIn.includes(state.currentPhase)) {
    return false;
  }

  if (conditions.locationIn && !conditions.locationIn.includes(state.location)) {
    return false;
  }

  if (conditions.hourRange && !checkHourRule(state, conditions.hourRange)) {
    return false;
  }

  if (conditions.flagsAll && !conditions.flagsAll.every((flag) => hasFlag(state, flag))) {
    return false;
  }

  if (conditions.flagsAny && !conditions.flagsAny.some((flag) => hasFlag(state, flag))) {
    return false;
  }

  if (conditions.notFlags && conditions.notFlags.some((flag) => hasFlag(state, flag))) {
    return false;
  }

  if (conditions.pillars) {
    const isValid = Object.entries(conditions.pillars).every(([pillarId, rule]) => {
      const value = state.pillars[pillarId] ?? 0;
      return checkNumericRequirement(value, rule);
    });

    if (!isValid) {
      return false;
    }
  }

  if (conditions.skills) {
    const isValid = Object.entries(conditions.skills).every(([skillId, rule]) => {
      const value = state.skills[skillId] ?? 0;
      return checkNumericRequirement(value, rule);
    });

    if (!isValid) {
      return false;
    }
  }

  if (conditions.dayMin !== undefined && state.day < conditions.dayMin) {
    return false;
  }

  return true;
}

function numericProgress(value, rule = {}) {
  if (rule.min !== undefined) {
    return Math.max(0, Math.min(1, value / Math.max(1, rule.min)));
  }

  if (rule.max !== undefined) {
    if (value <= rule.max) {
      return 1;
    }
    return Math.max(0, Math.min(1, rule.max / Math.max(1, value)));
  }

  return 1;
}

function getConditionsProgress(state, conditions = {}) {
  if (!conditions || !Object.keys(conditions).length) {
    return 1;
  }

  const checks = [];

  if (conditions.phaseIn) {
    checks.push(conditions.phaseIn.includes(state.currentPhase) ? 1 : 0);
  }

  if (conditions.locationIn) {
    checks.push(conditions.locationIn.includes(state.location) ? 1 : 0);
  }

  if (conditions.hourRange) {
    checks.push(checkHourRule(state, conditions.hourRange) ? 1 : 0);
  }

  if (conditions.dayMin !== undefined) {
    checks.push(Math.max(0, Math.min(1, state.day / Math.max(1, conditions.dayMin))));
  }

  if (conditions.flagsAll) {
    conditions.flagsAll.forEach((flag) => checks.push(hasFlag(state, flag) ? 1 : 0));
  }

  if (conditions.flagsAny) {
    checks.push(conditions.flagsAny.some((flag) => hasFlag(state, flag)) ? 1 : 0);
  }

  if (conditions.notFlags) {
    conditions.notFlags.forEach((flag) => checks.push(hasFlag(state, flag) ? 0 : 1));
  }

  if (conditions.pillars) {
    Object.entries(conditions.pillars).forEach(([pillarId, rule]) => {
      checks.push(numericProgress(state.pillars[pillarId] ?? 0, rule));
    });
  }

  if (conditions.skills) {
    Object.entries(conditions.skills).forEach(([skillId, rule]) => {
      checks.push(numericProgress(state.skills[skillId] ?? 0, rule));
    });
  }

  if (!checks.length) {
    return 1;
  }

  return average(checks);
}

export function getPhaseProgressPercent(state, data) {
  const currentPhase = data.phases.find((phase) => phase.id === state.currentPhase);
  if (!currentPhase) {
    return 0;
  }

  const progress = getConditionsProgress(state, currentPhase.next_phase_conditions || {});
  return Math.round(Math.max(0, Math.min(1, progress)) * 100);
}

function getChoiceQuality(choice, state) {
  let quality = choice.level_label || "acceptable";
  let multiplier = 1;

  for (const modifier of choice.quality_modifiers || []) {
    if (evaluateConditions(state, modifier.if)) {
      if (modifier.set_level_label) {
        quality = modifier.set_level_label;
      }
      if (modifier.effect_multiplier !== undefined) {
        multiplier *= modifier.effect_multiplier;
      }
    }
  }

  return { quality, multiplier };
}

function canAffordTime(state, config, duration) {
  return state.hour + duration <= config.time.dayEndHour;
}

function getEventCooldownRemaining(state, event) {
  const nextAvailable = state.eventCooldowns[event.id];
  if (!nextAvailable) {
    return 0;
  }
  const now = toTotalHours(state.day, state.hour);
  return Math.max(0, nextAvailable - now);
}

function eventAlreadyDone(state, eventId) {
  return state.completedEvents.includes(eventId);
}

function passesEventFilters(state, config, event) {
  if (event.phase !== state.currentPhase) {
    return false;
  }

  if (event.allowed_locations && !event.allowed_locations.includes(state.location)) {
    return false;
  }

  if (event.allowed_hours && !checkHourRule(state, event.allowed_hours)) {
    return false;
  }

  if (event.blocked_conditions && evaluateConditions(state, event.blocked_conditions)) {
    return false;
  }

  if (event.required_conditions && !evaluateConditions(state, event.required_conditions)) {
    return false;
  }

  if (!event.repeatable && eventAlreadyDone(state, event.id)) {
    return false;
  }

  if (getEventCooldownRemaining(state, event) > 0) {
    return false;
  }

  return true;
}

function weightedPick(items) {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) {
      return item;
    }
  }
  return items[0] || null;
}

function createFallbackEvent(state) {
  return {
    id: `fallback_${state.currentPhase}`,
    phase: state.currentPhase,
    title: "Low-Intensity Mission Window",
    description: "No major mission is available right now. Use this window to build steady momentum.",
    category: "routine",
    tags: [state.currentPhase, "routine", "consistency"],
    repeatable: true,
    weight: 1,
    choices: [
      {
        id: "fallback_focus_block",
        text: "Do a focused 1-hour improvement block",
        duration: 1,
        level_label: "good",
        effects: {
          pillars: {
            present: 2,
            integrite: 1
          },
          skills: {
            resolution_problemes: 1,
            comportement_professionnel: 1
          },
          satisfaction: 1
        },
        feedback_text: "Small consistent effort keeps your trajectory positive."
      },
      {
        id: "fallback_recover_then_plan",
        text: "Recover briefly, then plan the next move",
        duration: 1,
        level_label: "good",
        effects: {
          pillars: {
            besoins: 2,
            present: 1,
            positivite: 1
          },
          skills: {
            gestion_stress: 1,
            gestion_changements: 1
          },
          satisfaction: 1
        },
        feedback_text: "Recovery plus planning improved clarity and energy."
      }
    ]
  };
}

function getQueuedEvent(state, events) {
  const now = toTotalHours(state.day, state.hour);
  const queued = state.consequenceQueue.find((item) => item.executeAt <= now);
  if (!queued) {
    return null;
  }

  return events.find((event) => event.id === queued.eventId) || null;
}

export function pickNextEvent(state, data) {
  const queuedEvent = getQueuedEvent(state, data.events);
  if (queuedEvent && passesEventFilters(state, data.config, queuedEvent)) {
    state.consequenceQueue = state.consequenceQueue.filter((item) => item.eventId !== queuedEvent.id);
    return queuedEvent;
  }

  const candidates = data.events
    .filter((event) => passesEventFilters(state, data.config, event))
    .map((event) => {
      const baseWeight = event.weight ?? 1;
      const recentPenalty = state.lastEventId === event.id ? 0.3 : 1;
      return { ...event, weight: baseWeight * recentPenalty };
    });

  return weightedPick(candidates) || createFallbackEvent(state);
}

function applyStatEffects(currentStats, effectStats = {}, multiplier = 1) {
  Object.entries(effectStats).forEach(([id, value]) => {
    currentStats[id] = clampStat((currentStats[id] ?? 50) + value * multiplier);
  });
}

function computeDelta(beforeStats, afterStats) {
  const delta = {};
  for (const key of Object.keys(afterStats)) {
    delta[key] = (afterStats[key] ?? 0) - (beforeStats[key] ?? 0);
  }
  return delta;
}

function updateFlags(state, choice) {
  for (const flag of choice.set_flags || []) {
    if (!state.flags.includes(flag)) {
      state.flags.push(flag);
    }
  }

  if (choice.clear_flags) {
    state.flags = state.flags.filter((flag) => !choice.clear_flags.includes(flag));
  }
}

function queueConsequences(state, choice) {
  const now = toTotalHours(state.day, state.hour);
  for (const consequence of choice.consequence_queue || []) {
    state.consequenceQueue.push({
      eventId: consequence.event_id,
      executeAt: now + (consequence.after_hours || 0)
    });
  }
}

function computeSatisfaction(state, config) {
  const pillarValues = Object.values(state.pillars);
  const skillValues = Object.values(state.skills);

  const pillarAvg = average(pillarValues);
  const pillarBalancePenalty = stddev(pillarValues) * config.satisfaction.balancePenaltyFactor;
  const lowPillarPenalty = pillarValues.filter((value) => value < config.satisfaction.lowPillarThreshold).length * config.satisfaction.lowPillarPenalty;
  const skillContribution = average(skillValues) * config.satisfaction.skillContributionFactor;

  const value = pillarAvg + skillContribution - pillarBalancePenalty - lowPillarPenalty + state.satisfactionBias;
  return clampStat(value);
}

function maybeAdvancePhase(state, data) {
  const currentPhaseIndex = data.phases.findIndex((phase) => phase.id === state.currentPhase);
  const currentPhase = data.phases[currentPhaseIndex];
  const nextPhase = data.phases[currentPhaseIndex + 1];

  if (!nextPhase) {
    return null;
  }

  const conditions = currentPhase.next_phase_conditions || {};
  const conditionsMet = evaluateConditions(state, conditions);
  if (conditionsMet) {
    state.currentPhase = nextPhase.id;
    return `Milestone reached: you advanced to ${nextPhase.label}.`;
  }

  const adaptiveProgress = getConditionsProgress(state, conditions);
  const dayGateReached = state.day >= (conditions.dayMin || 0);
  if (dayGateReached && adaptiveProgress >= 0.75) {
    state.currentPhase = nextPhase.id;
    return `Adaptive milestone reached: you advanced to ${nextPhase.label}.`;
  }

  return null;
}

function evaluateEndings(state, data) {
  const matched = data.endings.find((ending) => evaluateConditions(state, ending.conditions));
  if (!matched) {
    return null;
  }
  state.isGameFinished = true;
  state.endingsReached.push(matched.id);
  return matched;
}

export function getVisibleChoices(event, state, config) {
  return event.choices.map((choice) => {
    const isHidden = choice.hidden_if ? evaluateConditions(state, choice.hidden_if) : false;
    const meetsReq = evaluateConditions(state, choice.requirements);
    const qualityInfo = getChoiceQuality(choice, state);
    const canTake = meetsReq && canAffordTime(state, config, choice.duration);

    return {
      ...choice,
      qualityComputed: qualityInfo.quality,
      effectMultiplier: qualityInfo.multiplier,
      disabled: !canTake,
      hidden: isHidden
    };
  }).filter((choice) => !choice.hidden);
}

function endDayIfNeeded(state, config) {
  if (state.hour < config.time.dayEndHour) {
    return null;
  }

  const pillarDelta = computeDelta(state.dayStartPillars, state.pillars);
  const skillDelta = computeDelta(state.dayStartSkills, state.skills);

  const improvedPillars = Object.entries(pillarDelta).filter(([, value]) => value > 0);
  const weakenedPillars = Object.entries(pillarDelta).filter(([, value]) => value < 0);
  const improvedSkills = Object.entries(skillDelta).filter(([, value]) => value > 0);

  const weakest = Object.entries(state.pillars).sort((a, b) => a[1] - b[1])[0];
  const advice = weakest
    ? `Protect ${weakest[0]} tomorrow with one intentional decision.`
    : "Keep your pillars balanced with intentional priorities.";

  const summary = {
    day: state.day,
    choices: [...state.dayChoices],
    improvedPillars,
    weakenedPillars,
    improvedSkills,
    advice
  };

  state.day += 1;
  state.hour = config.time.dayStartHour;
  state.dayChoices = [];
  state.dayStartPillars = { ...state.pillars };
  state.dayStartSkills = { ...state.skills };

  return summary;
}

export function applyChoice(state, data, event, choice) {
  const beforePillars = { ...state.pillars };
  const beforeSkills = { ...state.skills };
  const multiplier = choice.effectMultiplier ?? 1;
  const effects = choice.effects || {};

  applyStatEffects(state.pillars, effects.pillars, multiplier);
  applyStatEffects(state.skills, effects.skills, multiplier);
  state.satisfactionBias += (effects.satisfaction || 0) * multiplier;

  updateFlags(state, choice);
  queueConsequences(state, choice);

  if (choice.set_location) {
    state.location = choice.set_location;
  }

  if (choice.next_event_id) {
    state.consequenceQueue.push({
      eventId: choice.next_event_id,
      executeAt: toTotalHours(state.day, state.hour)
    });
  }

  state.hour += choice.duration;
  state.completedEvents.push(event.id);
  state.lastEventId = event.id;

  if (event.cooldown) {
    state.eventCooldowns[event.id] = toTotalHours(state.day, state.hour) + event.cooldown;
  }

  state.satisfaction = computeSatisfaction(state, data.config);
  const pillarChange = computeDelta(beforePillars, state.pillars);
  const skillChange = computeDelta(beforeSkills, state.skills);

  const skillUps = Object.entries(skillChange)
    .filter(([, value]) => value >= 2)
    .map(([id, value]) => `${id} +${value}`);

  const historyEntry = {
    day: state.day,
    hour: state.hour,
    phase: state.currentPhase,
    location: state.location,
    eventId: event.id,
    eventTitle: event.title,
    choiceText: choice.text,
    duration: choice.duration,
    quality: choice.qualityComputed,
    feedback: choice.feedback_text || "You made a decision and learned from the trade-off."
  };

  state.history.unshift(historyEntry);
  state.dayChoices.push(historyEntry);

  const daySummary = endDayIfNeeded(state, data.config);
  const milestoneMessage = maybeAdvancePhase(state, data);
  const ending = evaluateEndings(state, data);

  return {
    daySummary,
    milestoneMessage,
    ending,
    feedback: historyEntry.feedback,
    skillUps,
    pillarChange,
    skillChange
  };
}

export function applyLocationChange(state, locationId) {
  state.location = locationId;
}
