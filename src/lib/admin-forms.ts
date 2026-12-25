import { isAmount } from "./input.ts";
import { fromLocalField } from "./lists.ts";

/** What the admin forms send. `text` reads one field of the form. */
type Read = (field: string) => string;

/** Fields that cannot be sent as they are, with the sentence for it under "admin". */
export type Wrong = Partial<Record<string, "required" | "wholeNumber" | "dateAndTime">>;

/**
 * Says whether something stands in a field that the browser cannot read, such as 10e in a number
 * field or a date without its time. The text is empty then, as if nothing had been typed.
 */
export function unreadIn(form: HTMLFormElement) {
  return (field: string) => (form.elements.namedItem(field) as HTMLInputElement).validity.badInput;
}
type Unread = ReturnType<typeof unreadIn>;

/** Only a time that is really empty means none. */
const halfTime = (field: string, text: Read, unread: Unread) => unread(field) || (!!text(field) && !fromLocalField(text(field)));

/** Only a limit that is really empty means any number of times. The backend takes 0 for that too. */
export function couponWrong(text: Read, unread: Unread): Wrong {
  const wrong: Wrong = {};
  if (!text("code")) wrong.code = "required";
  if (unread("reward_amount")) wrong.reward_amount = "wholeNumber";
  else if (!text("reward_amount")) wrong.reward_amount = "required";
  const limit = text("usage_limit");
  if (unread("usage_limit") || (limit && !isAmount(Number(limit)))) wrong.usage_limit = "wholeNumber";
  if (halfTime("expires_at", text, unread)) wrong.expires_at = "dateAndTime";
  return wrong;
}

export function bannerWrong(text: Read, unread: Unread): Wrong {
  const wrong: Wrong = {};
  if (!text("title").trim()) wrong.title = "required";
  for (const field of ["display_from", "display_until"]) if (halfTime(field, text, unread)) wrong[field] = "dateAndTime";
  return wrong;
}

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
