export const SKILLS = ["api", "ui", "data", "security"];

export type NewRequest = {
  title: string;
  priority: number;
  skill: string;
  effortPoints: number;
};

export function validateRequest(body: any): { errors: string[]; data?: NewRequest } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { errors: ["Request body must be a JSON object"] };
  }

  const errors: string[] = [];
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const { priority, skill, effortPoints } = body;

  if (title.length < 3 || title.length > 120) {
    errors.push("Title must be 3 to 120 characters");
  }
  if (![1, 2, 3].includes(priority)) {
    errors.push("Priority must be 1, 2 or 3");
  }
  if (!SKILLS.includes(skill)) {
    errors.push("Skill must be one of: " + SKILLS.join(", "));
  }
  if (!Number.isInteger(effortPoints) || effortPoints < 1 || effortPoints > 5) {
    errors.push("Effort points must be a whole number from 1 to 5");
  }

  if (errors.length > 0) return { errors };
  return { errors, data: { title, priority, skill, effortPoints } };
}
