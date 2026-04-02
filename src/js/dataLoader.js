export async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to load ${path}: ${response.status}`);
  }
  return response.json();
}

export async function loadGameData() {
  const [config, phases, pillars, skills, locations, schoolEvents, transitionEvents, workEvents, endings] = await Promise.all([
    loadJson("data/config.json"),
    loadJson("data/phases.json"),
    loadJson("data/pillars.json"),
    loadJson("data/skills.json"),
    loadJson("data/locations.json"),
    loadJson("data/events_school.json"),
    loadJson("data/events_transition.json"),
    loadJson("data/events_work.json"),
    loadJson("data/endings.json")
  ]);

  return {
    config,
    phases,
    pillars,
    skills,
    locations,
    events: [...schoolEvents, ...transitionEvents, ...workEvents],
    endings
  };
}
