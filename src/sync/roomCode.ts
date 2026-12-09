/** Sem 0/O, 1/I/L: fácil de ler e digitar no tablet. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;

/** Código aleatório no formato XXXX-XXXX (~8×10¹¹ combinações). */
export function createRoomCode(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const chars = Array.from(random(8), (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `${chars.slice(0, 4)}-${chars.slice(4)}`;
}

/** Aceita o código digitado com minúsculas, espaços ou sem o hífen. */
export function normalizeRoomCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.length !== 8) return null;
  const code = `${raw.slice(0, 4)}-${raw.slice(4)}`;
  return CODE_RE.test(code) ? code : null;
}
