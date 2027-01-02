// Replace these two placeholders with your project's public browser credentials.
const SUPABASE_URL = "https://hafdgigalcqkeppzakck.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_arMRESCHACkrDgpPYZiNFQ_Jb4kA_9W";

document.addEventListener("siteadminready", ({ detail: signal }) => {
  const modes = document.querySelector(".site-mode");
  const [view, edit] = modes.children;
  modes.hidden = false;

  function setEditing(editing) {
    if (document.body.classList.contains("is-editing") === editing) return;
    document.body.classList.toggle("is-editing", editing);
    view.setAttribute("aria-pressed", String(!editing));
    edit.setAttribute("aria-pressed", String(editing));
    document.dispatchEvent(new CustomEvent("sitemodechange", { detail: { editing } }));
  }

  view.addEventListener("click", () => setEditing(false), { signal });
  edit.addEventListener("click", () => setEditing(true), { signal });
  signal.addEventListener("abort", () => {
    setEditing(false);
    modes.hidden = true;
  }, { once: true });
});

function initializeAuth() {
  if (!window.supabase?.createClient) {
    setupAccountPopup(null, "The Supabase browser bundle could not load. Check vendor/supabase/supabase.js.");
    return;
  }

  if (!SUPABASE_URL.startsWith("https://") || !SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_")) {
    setupAccountPopup(null, "Set the Supabase project URL and publishable key in main.js to enable login and signup.");
    return;
  }

  let client;
  try {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  } catch {
    setupAccountPopup(null, "Could not start Supabase. Check the project URL and publishable key in main.js.");
    return;
  }
  setupPlanPrices(client);
  setupAccountPopup(client);
}

initializeAuth();
