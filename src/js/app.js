import { loadGameData } from "./dataLoader.js";
import { clearSave, loadGame, saveGame } from "./storage.js";
import { createInitialState } from "./gameState.js";
import { applyChoice, applyLocationChange, getVisibleChoices, pickNextEvent } from "./engine.js";
import {
  pushFeedback,
  renderDailySummary,
  renderEnding,
  renderHistory,
  renderLocationButtons,
  renderSituation,
  renderStats,
  renderTimeline,
  renderTopBar
} from "./ui.js";

const elements = {
  topMeta: document.getElementById("topMeta"),
  timelineView: document.getElementById("timelineView"),
  locationView: document.getElementById("locationView"),
  locationButtons: document.getElementById("locationButtons"),
  situationTitle: document.getElementById("situationTitle"),
  situationCategory: document.getElementById("situationCategory"),
  situationDescription: document.getElementById("situationDescription"),
  situationMeta: document.getElementById("situationMeta"),
  choicesContainer: document.getElementById("choicesContainer"),
  pillarsSection: document.getElementById("pillarsSection"),
  skillsSection: document.getElementById("skillsSection"),
  pillarsContainer: document.getElementById("pillarsContainer"),
  skillsContainer: document.getElementById("skillsContainer"),
  feedbackView: document.getElementById("feedbackView"),
  historyList: document.getElementById("historyList"),
  newGameBtn: document.getElementById("newGameBtn"),
  continueBtn: document.getElementById("continueBtn"),
  resetBtn: document.getElementById("resetBtn"),
  summaryModal: document.getElementById("summaryModal"),
  summaryContent: document.getElementById("summaryContent"),
  closeSummaryBtn: document.getElementById("closeSummaryBtn"),
  endingModal: document.getElementById("endingModal"),
  endingContent: document.getElementById("endingContent"),
  restartAfterEnding: document.getElementById("restartAfterEnding"),
  logSpeed: document.getElementById("logSpeed"),
  tutorialModal: document.getElementById("tutorialModal"),
  closeTutorialBtn: document.getElementById("closeTutorialBtn")
};

let data;
let state;
let currentEvent;

// Keep filter state persistent so users can focus on pillar or skill tracking.
function applyStatFilterUI() {
  const filter = state.settings.statFilter || "all";
  document.querySelectorAll(".stat-switch .btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === filter);
  });

  const showPillars = filter === "all" || filter === "pillars";
  const showSkills = filter === "all" || filter === "skills";

  elements.pillarsSection.style.display = showPillars ? "block" : "none";
  elements.skillsSection.style.display = showSkills ? "block" : "none";
}

function buildSessionFromSaved(savedState) {
  if (!savedState) {
    return createInitialState(data);
  }

  return {
    ...createInitialState(data),
    ...savedState,
    settings: {
      ...createInitialState(data).settings,
      ...(savedState.settings || {})
    }
  };
}

function persist() {
  saveGame(state);
}

function getEventAndChoices() {
  currentEvent = pickNextEvent(state, data);
  if (!currentEvent) {
    return { event: null, choices: [] };
  }
  const choices = getVisibleChoices(currentEvent, state, data.config);
  return { event: currentEvent, choices };
}

async function refreshUI(feedbackText = "Choose your next move carefully.") {
  renderTopBar(state, data, elements);
  renderTimeline(state, data, elements);
  renderStats(state, data, elements);
  renderHistory(state, elements);
  applyStatFilterUI();

  renderLocationButtons(state, data, elements, async (locationId) => {
    applyLocationChange(state, locationId);
    persist();
    await refreshUI(`Location changed to ${locationId}.`);
  });

  const { event, choices } = getEventAndChoices();
  renderSituation(event, choices, elements, async (choice) => {
    if (!currentEvent || state.isGameFinished) {
      return;
    }

    const result = applyChoice(state, data, currentEvent, choice);
    persist();

    const speed = Number(state.settings.logSpeed || 0);
    const skillUpText = result.skillUps.length
      ? ` Skill-up: ${result.skillUps.join(", ")}.`
      : "";
    await pushFeedback(elements, `${result.feedback}${skillUpText}`, speed);

    if (result.daySummary) {
      renderDailySummary(result.daySummary, elements, data, state);
    }

    if (result.milestoneMessage) {
      await pushFeedback(elements, `${result.feedback}${skillUpText} ${result.milestoneMessage}`, speed);
    }

    if (result.ending) {
      renderEnding(result.ending, state, elements);
    }

    await refreshUI(`${result.feedback}${skillUpText}`);
  });

  const speed = Number(state.settings.logSpeed || 0);
  await pushFeedback(elements, feedbackText, speed);
}

function attachControls() {
  elements.newGameBtn.addEventListener("click", async () => {
    state = createInitialState(data);
    persist();
    await refreshUI("A new journey begins. Build balance with intention.");
  });

  elements.continueBtn.addEventListener("click", async () => {
    const saved = loadGame();
    state = buildSessionFromSaved(saved);
    await refreshUI("Progress loaded. Continue your transition journey.");
  });

  elements.resetBtn.addEventListener("click", async () => {
    clearSave();
    state = createInitialState(data);
    await refreshUI("Progress reset. You can now start fresh.");
  });

  elements.closeSummaryBtn.addEventListener("click", () => {
    elements.summaryModal.close();
  });

  elements.restartAfterEnding.addEventListener("click", async () => {
    elements.endingModal.close();
    state = createInitialState(data);
    persist();
    await refreshUI("New journey started after ending review.");
  });

  elements.logSpeed.addEventListener("change", (event) => {
    state.settings.logSpeed = Number(event.target.value);
    persist();
  });

  document.querySelectorAll(".stat-switch .btn").forEach((button) => {
    button.addEventListener("click", () => {
      state.settings.statFilter = button.dataset.filter;
      applyStatFilterUI();
      persist();
    });
  });

  elements.closeTutorialBtn.addEventListener("click", () => {
    elements.tutorialModal.close();
    state.settings.tutorialSeen = true;
    persist();
  });
}

async function bootstrap() {
  data = await loadGameData();
  state = buildSessionFromSaved(loadGame());

  elements.logSpeed.value = String(state.settings.logSpeed || 0);

  attachControls();
  await refreshUI();

  if (!state.settings.tutorialSeen) {
    elements.tutorialModal.showModal();
  }
}

bootstrap().catch((error) => {
  console.error(error);
  elements.feedbackView.textContent = `Failed to start game: ${error.message}`;
});
