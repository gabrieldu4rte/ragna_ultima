/** "lord_knight.png" → "Lord Knight"; "orc-warrior" → "Orc Warrior". */
export const nameFromFile = (fileName: string): string =>
  fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\p{L}/gu, (ch) => ch.toUpperCase());

export const baseName = (path: string): string => path.split('/').pop() ?? path;

export const stripExtension = (path: string): string => path.replace(/\.[^./]+$/, '');
