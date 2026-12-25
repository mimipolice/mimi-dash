import { formatNumber } from "./format.ts";
import { isAmount, isDiscordId } from "./input.ts";

/** An amount as people write it: 5000, 5,000, 5 000 or in full width. NaN when it is no whole number. */
export function readAmount(text: string): number {
  const plain = text.normalize("NFKC").replace(/\s/g, "");
  return /^\d+(,\d{3})*$/.test(plain) ? Number(plain.replaceAll(",", "")) : NaN;
}

/** The same amount in groups of three; anything else stays as it was typed. */
export function groupAmount(text: string): string {
  const amount = readAmount(text);
  return isAmount(amount) ? formatNumber(amount) : text;
}

/** Which of our own sentences belongs to an answer of the backend; null when there is none. */
export function transferTrouble(message: string | undefined | null): string | null {
  if (!message) return "transferFailed";
  const known: [string, string][] = [
    ["not found", "receiverNotFound"],
    ["Insufficient balance", "insufficientBalance"],
    ["too low", "amountTooLow"],
    ["Cannot transfer to yourself", "sameUserTransfer"],
    ["Same user", "sameUserTransfer"],
    ["Rate limit", "rateLimitExceeded"],
    ["Too many", "rateLimitExceeded"],
    ["age requirement", "accountTooNew"],
    ["blacklisted", "blacklisted"],
    ["Invalid transfer amount", "invalidAmount"],
    ["Internal server error", "transferFailed"],
    ["Validation error", "transferFailed"],
  ];
  const said = message.toLowerCase();
  return known.find(([part]) => said.includes(part.toLowerCase()))?.[1] ?? null;
}

/** What is wrong with the two fields before anything is sent. */
export function checkTransfer(to: string, amount: string): { to?: string; amount?: string } {
  const wrong: { to?: string; amount?: string } = {};
  if (!isDiscordId(to.trim())) wrong.to = "invalidRecipient";
  if (!isAmount(readAmount(amount))) wrong.amount = "invalidAmount";
  return wrong;
}
