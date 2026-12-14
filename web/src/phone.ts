/** "(65) 99999-0001", "65999990001" ou "+55 65 99999-0001" → "+5565999990001"; null se não for celular BR. */
export function toE164(input: string): string | null {
  const digits = input.replace(/\D/g, '').replace(/^55(?=\d{11}$)/, '');
  return /^[1-9]{2}9\d{8}$/.test(digits) ? `+55${digits}` : null;
}
