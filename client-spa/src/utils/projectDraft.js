// Each step saves its part of the draft until the API creates the project.
export const DRAFT_PREFIX = "draft:newProject:";

export function projectDraftKeys(user) {
  const owner = user?.id || user?.email || "anon";
  return {
    details: `${DRAFT_PREFIX}step1:${owner}`,
    objectives: `${DRAFT_PREFIX}objectives:${owner}`,
    constraints: `${DRAFT_PREFIX}constraints:${owner}`,
  };
}

export function readDraftDetails(key, fallback = {}) {
  try {
    const details = JSON.parse(sessionStorage.getItem(key));
    if (typeof details?.title !== "string" || typeof details.summary !== "string")
      return fallback;
    return { ...fallback, ...details };
  } catch {
    return fallback;
  }
}

export function readDraftItems(key, field) {
  try {
    const items = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(items))
      return items.filter((item) => typeof item?.[field] === "string");
  } catch {
    // A damaged draft must not prevent opening the form.
  }
  return [];
}

export function clearProjectDraft(keys) {
  for (const key of Object.values(keys)) sessionStorage.removeItem(key);
}

