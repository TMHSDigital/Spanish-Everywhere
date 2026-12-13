// The port for npm run serve, from the PORT environment variable.
// Plain digits from 0 to 65535 are used as given; 0 asks the operating
// system for any free port. Anything else, including no value, means 8080.
export const DEFAULT_PORT = 8080;

export function portFromEnv(value) {
  const text = (value ?? "").trim();
  if (!/^\d+$/.test(text)) return DEFAULT_PORT;
  const port = Number(text);
  return port <= 65535 ? port : DEFAULT_PORT;
}
