/** ADMINS: `id:name` with commas between them. The name is a note for people; an entry without one does not count. */
export function parseAdmins(value: string | undefined): { id: string }[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.split(":").map((part) => part.trim()))
    .filter(([id, name]) => id && name)
    .map(([id]) => ({ id }));
}
