/** The words for each movement of Venus Points (App.wallet «reason.*»): what has no word of its own is a «movement». */
export const POINT_REASONS = ["welcome", "order", "premium", "unlock", "grant", "ask", "refund", "gift_out", "gift_in", "gift_back", "club", "join_in", "join_out", "trial", "birthday", "invited", "invite", "report"] as const;
export const pointReason = (r: string) => `reason.${(POINT_REASONS as readonly string[]).includes(r) ? r : "other"}` as "reason.other";
