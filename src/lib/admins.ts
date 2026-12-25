/** ADMINS: Discord IDs with commas between them. What stands after a colon in older settings is ignored. */
export function parseAdmins(value: string | undefined): { id: string }[] {
  return (value ?? "")
    .split(",")
    .map((entry) => ({ id: entry.split(":")[0].trim() }))
    .filter((admin) => admin.id);
}
