import { Num } from "@/components/number";
import { numberParts } from "@/lib/format";
import css from "./forms.module.css";

/** One number over the whole width. The more digits, the smaller they are, so that none leaves the window. */
export function Result({ value, signed = false }: { value: number; signed?: boolean }) {
  const digits = numberParts(value).groups.join("").length + (signed ? 1 : 0);
  return (
    <p className={css.result} style={{ "--digits-shown": digits } as React.CSSProperties}>
      <Num value={value} signed={signed} />
    </p>
  );
}
