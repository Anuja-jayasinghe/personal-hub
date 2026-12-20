export const LAST_NOTIFICATION_RUN = "notifications-last-run";
export const LAST_CLEAN_NOTIFICATION_RUN = "notifications-last-clean-run";

export type RunHealth = {
  status: "running" | "complete" | "partial" | "failed";
  emailMessages?: number;
  emailLive?: boolean;
  pushMessages?: number;
  pushLive?: boolean;
  held?: number;
};
