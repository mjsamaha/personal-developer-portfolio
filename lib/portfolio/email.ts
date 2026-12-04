// Splits at the last "@" so the full address never has to be passed to a client component.
export function splitEmail(
  email: string | undefined,
): { user: string; domain: string } | undefined {
  if (!email) {
    return undefined;
  }

  const at = email.lastIndexOf("@");
  if (at <= 0 || at === email.length - 1) {
    return undefined;
  }

  return { user: email.slice(0, at), domain: email.slice(at + 1) };
}
