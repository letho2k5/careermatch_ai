/** Password limits accepted by the shared Web registration and recovery APIs. */
export function isValidAccountPassword(value: string): boolean {
  return value.length >= 12 && value.length <= 128;
}
