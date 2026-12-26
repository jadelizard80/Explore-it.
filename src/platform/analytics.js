// The only file that knows about PostHog. It reports play from the public
// website and nowhere else: not from development, tests or CrazyGames, where
// players must first see a privacy notice.
const HOST = "jadelizard80.github.io";
// Meant to be public. It can only send events, not read them.
const TOKEN = "phc_CNXqFpKcsnepBUfUhWss5kxPgH6va5GoUGnbifEXktYD";
const START_DELAY = 3000; // Milliseconds, so loading never competes with the game.
const MAX_ERRORS = 10; // Per visit. An error in the loop repeats every frame.

// Vite removes the PostHog code from builds where this is false.
const included = import.meta.env.PROD && import.meta.env.MODE !== "crazygames";
let on =
  included &&
  location.hostname === HOST &&
  !navigator.globalPrivacyControl &&
  navigator.doNotTrack !== "1";
let client = null;
let waiting = []; // What happened before PostHog loaded.

function send(action) {
  if (!on) return;
  if (!client) {
    waiting.push(action);
    return;
  }
  try {
    action(client);
  } catch (error) {
    console.warn("Analytics failed", error);
  }
}

// Call for things a player does, never on every frame.
export function track(event, properties) {
  if (!on) return;
  const timestamp = new Date();
  send((posthog) => posthog.capture(event, properties, { timestamp }));
}

async function connect() {
  try {
    const { PostHog } = await import("posthog-js-lite");
    client = new PostHog(TOKEN, {
      host: "https://us.i.posthog.com",
      persistence: "localStorage",
      autocapture: false,
      // Turn this on for the first A/B test. It adds a request to every visit.
      preloadFeatureFlags: false,
    });
    waiting.forEach(send);
  } catch (error) {
    on = false; // An ad blocker or a network error. The game goes on.
    console.warn("Analytics is unavailable", error);
  }
  waiting = [];
}

if (included && on) {
  let errors = 0;
  const report = (error) => {
    if (error && errors++ < MAX_ERRORS)
      send((posthog) => posthog.captureException(error));
  };
  addEventListener("error", (event) => report(event.error));
  addEventListener("unhandledrejection", (event) => report(event.reason));
  setTimeout(connect, START_DELAY);
}
