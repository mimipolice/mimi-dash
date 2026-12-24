import { idGroups, numberParts } from "@/lib/format";

/** A number on its own: groups of three with a gap, read out as one number. */
export function Num({ value, signed = false }: { value: number | string; signed?: boolean }) {
  const { negative, groups, fraction } = numberParts(value);
  const sign = negative ? "−" : signed && Number(value) > 0 ? "+" : "";
  const point = fraction && `.${fraction}`;
  return (
    <>
      <span className="unseen">{sign + groups.join("") + point}</span>
      <span className="number" aria-hidden>
        {groups.map((g, i) => (
          <span key={i}>{(i ? "" : sign) + g + (i === groups.length - 1 ? point : "")}</span>
        ))}
      </span>
    </>
  );
}

/** A Discord ID with gaps; what is copied from the page is the plain ID. */
export function Id({ value }: { value: string }) {
  return (
    <span className="number">
      {idGroups(value).map((g, i) => (
        <span key={i}>{g}</span>
      ))}
    </span>
  );
}
