import { formatHour, getWeekFromDay } from "./gameState.js";
import { getPhaseProgressPercent } from "./engine.js";

const qualityTextMap = {
  poor: "Poor",
  acceptable: "Acceptable",
  good: "Good",
  excellent: "Excellent"
};

function makeChip(text) {
  const span = document.createElement("span");
  span.className = "chip";
  span.textContent = text;
  return span;
}

function createMeter(label, value, color) {
  const item = document.createElement("div");
  item.className = "meter";

  const head = document.createElement("div");
  head.className = "meter-head";
  head.innerHTML = `<span>${label}</span><strong>${value}</strong>`;

  const bar = document.createElement("div");
  bar.className = "bar";

  const fill = document.createElement("span");
  fill.style.width = `${value}%`;
  fill.style.background = `linear-gradient(90deg, ${color}, #8ce0cf)`;

  bar.append(fill);
  item.append(head, bar);
  return item;
}

function summarizeChoiceEffects(choice) {
  const effects = choice.effects || {};
  const parts = [`${choice.duration}h`];

  const pillarEffects = Object.entries(effects.pillars || {})
    .slice(0, 2)
    .map(([id, value]) => `${id}:${value > 0 ? "+" : ""}${value}`)
    .join(", ");

  const skillEffects = Object.entries(effects.skills || {})
    .slice(0, 2)
    .map(([id, value]) => `${id}:${value > 0 ? "+" : ""}${value}`)
    .join(", ");

  if (pillarEffects) {
    parts.push(`Pillars ${pillarEffects}`);
  }
  if (skillEffects) {
    parts.push(`Skills ${skillEffects}`);
  }

  if (effects.satisfaction) {
    parts.push(`Sat ${effects.satisfaction > 0 ? "+" : ""}${effects.satisfaction}`);
  }

  return parts.join(" | ");
}

export function renderTopBar(state, data, elements) {
  const phase = data.phases.find((item) => item.id === state.currentPhase);
  const phaseProgress = getPhaseProgressPercent(state, data);
  elements.topMeta.innerHTML = "";

  [
    `Phase: ${phase?.label || state.currentPhase}`,
    `Day: ${state.day}`,
    `Week: ${getWeekFromDay(state.day)}`,
    `Time: ${formatHour(state.hour)}`,
    `Phase Progress: ${phaseProgress}%`,
    `Satisfaction: ${state.satisfaction}`
  ].forEach((item) => elements.topMeta.append(makeChip(item)));
}

export function renderTimeline(state, data, elements) {
  const { dayStartHour, dayEndHour } = data.config.time;
  const remaining = Math.max(0, dayEndHour - state.hour);
  const used = Math.max(0, state.hour - dayStartHour);

  elements.timelineView.innerHTML = `
    <p><strong>Hours used:</strong> ${used}</p>
    <p><strong>Hours left:</strong> ${remaining}</p>
    <p><strong>Day range:</strong> ${String(dayStartHour).padStart(2, "0")}:00 - ${String(dayEndHour).padStart(2, "0")}:00</p>
    <p><strong>Progress:</strong> ${Math.round((used / (dayEndHour - dayStartHour)) * 100)}%</p>
  `;

  const location = data.locations.find((loc) => loc.id === state.location);
  elements.locationView.textContent = location?.label || state.location;
}

export function renderLocationButtons(state, data, elements, onChangeLocation) {
  elements.locationButtons.innerHTML = "";
  const availableLocations = data.locations.filter((loc) => {
    if (!loc.phases || !loc.phases.length) {
      return true;
    }
    return loc.phases.includes(state.currentPhase);
  });

  for (const location of availableLocations) {
    const button = document.createElement("button");
    button.className = "btn small";
    if (state.location === location.id) {
      button.classList.add("active");
    }
    button.textContent = location.label;
    button.title = location.description;
    button.addEventListener("click", () => onChangeLocation(location.id));
    elements.locationButtons.append(button);
  }
}

export function renderSituation(event, choices, elements, onPickChoice) {
  if (!event) {
    elements.situationTitle.textContent = "No situation available";
    elements.situationDescription.textContent = "No valid event right now. Move location or advance with safe actions next day.";
    elements.situationCategory.textContent = "Idle";
    elements.situationMeta.innerHTML = "";
    elements.choicesContainer.innerHTML = "";
    return;
  }

  elements.situationTitle.textContent = event.title;
  elements.situationDescription.textContent = event.description;
  elements.situationCategory.textContent = event.category || "General";

  elements.situationMeta.innerHTML = "";
  (event.tags || []).slice(0, 4).forEach((tag) => {
    const tagChip = makeChip(`#${tag}`);
    tagChip.classList.add("muted");
    elements.situationMeta.append(tagChip);
  });

  elements.choicesContainer.innerHTML = "";
  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.className = "choice-btn";
    button.dataset.quality = choice.qualityComputed;
    button.disabled = choice.disabled;

    const qualityText = qualityTextMap[choice.qualityComputed] || "Acceptable";
    button.innerHTML = `
      <strong>${choice.text}</strong>
      <div class="sub">${qualityText} | ${summarizeChoiceEffects(choice)}</div>
    `;

    button.addEventListener("click", () => onPickChoice(choice));
    elements.choicesContainer.append(button);
  });
}

export function renderStats(state, data, elements) {
  elements.pillarsContainer.innerHTML = "";
  elements.skillsContainer.innerHTML = "";

  data.pillars.forEach((pillar) => {
    elements.pillarsContainer.append(
      createMeter(pillar.label, state.pillars[pillar.id], pillar.color || "#36c3a7")
    );
  });

  data.skills.forEach((skill) => {
    elements.skillsContainer.append(
      createMeter(skill.label, state.skills[skill.id], skill.color || "#6e9ff0")
    );
  });
}

export async function pushFeedback(elements, text, speed = 0) {
  elements.feedbackView.textContent = "";
  if (!speed) {
    elements.feedbackView.textContent = text;
    return;
  }

  for (const char of text) {
    elements.feedbackView.textContent += char;
    await new Promise((resolve) => setTimeout(resolve, speed));
  }
}

export function renderHistory(state, elements) {
  elements.historyList.innerHTML = "";
  state.history.slice(0, 12).forEach((entry) => {
    const item = document.createElement("li");
    item.textContent = `Day ${entry.day} ${String(entry.hour).padStart(2, "0")}:00 | ${entry.eventTitle} -> ${entry.choiceText} (${entry.quality})`;
    elements.historyList.append(item);
  });
}

export function renderDailySummary(summary, elements, data, state) {
  if (!summary) {
    return;
  }

  const learned = summary.choices.map((choice) => `<li>${choice.feedback}</li>`).join("");
  const improvedPillars = summary.improvedPillars?.map(([id, value]) => `${id} (+${value})`).join(", ");
  const weakenedPillars = summary.weakenedPillars?.map(([id, value]) => `${id} (${value})`).join(", ");
  const improvedSkills = summary.improvedSkills?.map(([id, value]) => `${id} (+${value})`).join(", ");

  elements.summaryContent.innerHTML = `
    <p><strong>Day ${summary.day} completed.</strong> Reflect before the next day begins.</p>
    <p><strong>Main lessons:</strong></p>
    <ul>${learned || "<li>No major actions recorded today.</li>"}</ul>
    <p><strong>Pillars improved:</strong> ${improvedPillars || "None"}</p>
    <p><strong>Pillars weakened:</strong> ${weakenedPillars || "None"}</p>
    <p><strong>Skills increased:</strong> ${improvedSkills || "None"}</p>
    <p><strong>Advice:</strong> ${summary.advice}</p>
  `;

  elements.summaryModal.showModal();
}

export function renderEnding(ending, state, elements) {
  if (!ending) {
    return;
  }

  elements.endingContent.innerHTML = `
    <p><strong>${ending.title}</strong></p>
    <p>${ending.description}</p>
    <p><strong>Satisfaction:</strong> ${state.satisfaction}</p>
    <p><strong>Recommendation:</strong> ${ending.advice}</p>
  `;
  elements.endingModal.showModal();
}
