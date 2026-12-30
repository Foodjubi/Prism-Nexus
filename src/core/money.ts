export const SCALE = 100n;
export function parseMoney(input: string): bigint {
  const s = input.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s) || s.length > 100)
    throw Error("Montant invalide (2 décimales maximum)");
  const [a, b = ""] = s.split(".");
  return BigInt(a) * SCALE + BigInt(b.padEnd(2, "0"));
}
export function formatMoney(v: bigint | string): string {
  const n = BigInt(v),
    a = n < 0n ? -n : n;
  const whole = (a / SCALE).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const rem = a % SCALE;
  return (
    (n < 0n ? "−" : "") +
    whole +
    (rem ? "," + rem.toString().padStart(2, "0") : "")
  );
}
export function toInput(v: bigint | string): string {
  const a = BigInt(v);
  return (
    (a / SCALE).toString() +
    (a % SCALE ? "." + (a % SCALE).toString().padStart(2, "0") : "")
  );
}

export const TOKEN_MARK = "\uE000";
/** UI only; never use in input or persistence. */
export const displayMoney = (v: bigint | string): string => TOKEN_MARK + formatMoney(v);
