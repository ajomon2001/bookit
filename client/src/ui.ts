export function toneFor(id: number): string {
  return `hsl(${(id * 67) % 360} 65% 45%)`;
}