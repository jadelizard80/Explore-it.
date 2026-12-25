import { createStorage } from "./storage.js";

// The only file that knows where the game is hosted. "vite build" makes the
// plain website. "vite build --mode crazygames" adds the CrazyGames SDK, whose
// script tag comes from vite.config.js.
const sdk = import.meta.env.MODE === "crazygames" ? await connect() : null;

async function connect() {
  const found = window.CrazyGames?.SDK;
  // The SDK throws on other sites, after a wait of several seconds.
  if (
    !found ||
    !/(^|\.)crazygames\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)
  )
    return null;
  try {
    await found.init();
    return found.environment === "disabled" ? null : found;
  } catch (error) {
    console.warn("CrazyGames SDK is unavailable", error);
    return null;
  }
}

function saves() {
  try {
    // Throws when "Progress Save" was not selected in the submission form.
    sdk?.data.getItem("aquaShop");
    if (sdk) return sdk.data;
  } catch (error) {
    console.warn("CrazyGames saves are unavailable", error);
  }
  try {
    return window.localStorage;
  } catch {
    return null; // The browser blocks storage inside other sites.
  }
}
export const storage = createStorage(saves());

let playing = false;
// Call with true while the player controls the game and false in menus.
export function setPlaying(value) {
  if (value === playing) return;
  playing = value;
  try {
    if (value) sdk?.game.gameplayStart();
    else sdk?.game.gameplayStop();
  } catch (error) {
    console.warn("CrazyGames event failed", error);
  }
}

// The site can mute the game, whatever the player chose.
export const siteMuted = () => !!sdk?.game.settings?.muteAudio;
export function onSiteMute(listener) {
  sdk?.game.addSettingsChangeListener?.(listener);
}
