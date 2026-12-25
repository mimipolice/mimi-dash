const MAX_ID = BigInt("9223372036854775807");

/** A Discord ID: digits only, no leading zero, inside 64 bits. */
export function isDiscordId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[1-9]\d{16,19}$/.test(value) &&
    BigInt(value) <= MAX_ID
  );
}

/** Droplets are whole numbers. */
export function isAmount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0;
}

/** The number of an announcement as it stands in an address. */
export function isAnnouncementId(value: string): boolean {
  return /^[1-9]\d{0,14}$/.test(value);
}

/** Codes are numbered the way announcements are. */
export const isCouponId = isAnnouncementId;

/** Banners have a UUID. */
export function isBannerId(value: string): boolean {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}
