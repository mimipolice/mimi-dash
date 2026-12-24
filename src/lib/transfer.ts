import { isAmount, isDiscordId } from "./input.ts";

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
  ];
  return known.find(([part]) => message.includes(part))?.[1] ?? null;
}

/** What is wrong with the two fields before anything is sent. */
export function checkTransfer(to: string, amount: string): { to?: string; amount?: string } {
  const wrong: { to?: string; amount?: string } = {};
  if (!isDiscordId(to.trim())) wrong.to = "invalidRecipient";
  if (!isAmount(Number(amount))) wrong.amount = "invalidAmount";
  return wrong;
}
