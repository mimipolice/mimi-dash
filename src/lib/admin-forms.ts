import { fromLocalField } from "./lists.ts";

/** What the admin forms send. `text` reads one field of the form. */
type Read = (field: string) => string;

/** An empty limit is left out: the code can then be used any number of times. */
export function couponBody(text: Read, active: boolean) {
  return {
    code: text("code"),
    reward_amount: text("reward_amount"),
    usage_limit: text("usage_limit") || undefined,
    expires_at: fromLocalField(text("expires_at")) || undefined,
    is_active: active,
  };
}

/**
 * The backend calls the short line shortDescription in a new banner and short_description in an
 * existing one, and drops the other name. An empty time is left out of a new banner; in an existing
 * one null takes it away.
 */
export function bannerBody(text: Read, existing: boolean) {
  const none = existing ? null : undefined;
  return {
    title: text("title"),
    [existing ? "short_description" : "shortDescription"]: text("short"),
    url: text("url"),
    severity: text("severity"),
    display_from: fromLocalField(text("display_from")) || none,
    display_until: fromLocalField(text("display_until")) || none,
  };
}
