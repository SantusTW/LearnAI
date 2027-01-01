/** Finds things in a text that do not belong into a chat with an AI. Runs only in the player's browser. */
export type Secret = 'email' | 'phone' | 'account' | 'password';

const digits = (s: string) => s.replace(/\D/g, '').length;

export function secretsIn(text: string): Secret[] {
  const found: Secret[] = [];
  if (/[\w.+-]+@[\w-]+(\.[\w-]+)+/.test(text)) found.push('email');
  // A plus in front means a phone number, however long it is.
  const account = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{2,4}){3,}\b/.test(text) || (text.match(/(?<![+\d])\d(?:[ -]?\d){11,}/g) ?? []).some((n) => digits(n) >= 12);
  if (account) found.push('account');
  // Phone numbers start with a plus or a zero. Prices, years and house numbers do not.
  else if ((text.match(/(?:\+|\b0)\d(?:[ ()/.-]{0,2}\d){6,}/g) ?? []).some((n) => digits(n) >= 8)) found.push('phone');
  if (/\b(password|passcode|passwort|kennwort|pin)\b\s*(?:is|ist|:|=)\s*\S+/i.test(text)) found.push('password');
  return found;
}
