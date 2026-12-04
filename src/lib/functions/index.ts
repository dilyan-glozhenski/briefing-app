export const newPriorityId = () => `p_${crypto.randomUUID()}`;
export const newRunId = () => crypto.randomUUID();
export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);