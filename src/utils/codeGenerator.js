import { randomInt } from 'node:crypto';

export const BASE62_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const DEFAULT_CODE_LENGTH = 6;

export function generateShortCode(length = DEFAULT_CODE_LENGTH) {
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += BASE62_ALPHABET[randomInt(BASE62_ALPHABET.length)];
  }
  return result;
}
