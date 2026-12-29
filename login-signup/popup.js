function setupAccountPopup(auth, configurationError = "") {
  const headerButton = document.querySelector(".header-login");
  const headerError = document.querySelector(".account-error");
  const dialog = document.createElement("dialog");
  dialog.className = "account-popup";
  dialog.setAttribute("aria-label", "Login or signup");
  dialog.innerHTML = `
    <div class="account-header">
      <button type="button" aria-pressed="true">Login</button>
      <button type="button" aria-pressed="false">Signup</button>
      <button type="button" class="account-close" aria-label="Close">&times;</button>
    </div>
    <form>
      <label>Email
        <input type="email" autocomplete="email" placeholder="you@example.com" required>
      </label>
      <label>Password
        <input type="password" autocomplete="current-password" required>
      </label>
      <label hidden>Confirm password
        <input type="password" autocomplete="new-password">
      </label>
      <p class="account-message" role="status"></p>
      <button type="submit" class="button">Login</button>
    </form>
  `;
  document.body.append(dialog);

  const form = dialog.querySelector("form");
  const email = form.querySelector('[type="email"]');
  const message = form.querySelector(".account-message");
  const modes = dialog.querySelectorAll("[aria-pressed]");
  const [password, confirmation] = dialog.querySelectorAll('input[type="password"]');
  const action = dialog.querySelector(".button");
  let signedIn = false;
  let pending = false;

  function selectMode(selected) {
    const signup = selected === modes[1];
    for (const mode of modes) {
      mode.setAttribute("aria-pressed", String(mode === selected));
    }
    password.autocomplete = signup ? "new-password" : "current-password";
    confirmation.disabled = !signup;
    confirmation.required = signup;
    confirmation.closest("label").hidden = !signup;
    confirmation.value = "";
    message.textContent = configurationError;
    action.textContent = selected.textContent;
  }

  function updateSession(session) {
    signedIn = Boolean(session);
    headerButton.textContent = signedIn ? "Sign Out" : "Login / Signup";
    headerButton.setAttribute("aria-haspopup", signedIn ? "false" : "dialog");
    headerButton.disabled = pending;
    headerError.textContent = "";
    if (signedIn && dialog.open) dialog.close();
  }

  function setPending(busy) {
    pending = busy;
    headerButton.disabled = busy;
    action.disabled = busy || !auth;
    for (const mode of modes) mode.disabled = busy;
    for (const input of form.querySelectorAll("input")) input.readOnly = busy;
  }

  function errorMessage(error) {
    if (error.name === "AuthRetryableFetchError" || error instanceof TypeError) {
      return "Could not reach Supabase. Check your connection and try again.";
    }
    return error.message || "Authentication failed. Please try again.";
  }

  selectMode(modes[0]);
  action.disabled = !auth;
  for (const mode of modes) {
    mode.addEventListener("click", () => selectMode(mode));
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!auth || pending) return;
    const signup = !confirmation.disabled;
    if (signup && password.value !== confirmation.value) {
      message.textContent = "Passwords do not match. Please re-enter the confirmation.";
      confirmation.focus();
      return;
    }

    const credentials = { email: email.value.trim(), password: password.value };
    setPending(true);
    message.textContent = signup ? "Creating account…" : "Signing in…";
    try {
      // The database trigger creates the profile when Supabase creates the user.
      const { data, error } = signup
        ? await auth.signUp(credentials)
        : await auth.signInWithPassword(credentials);
      if (error) throw error;
      if (signup && !data.session && dialog.open) {
        selectMode(modes[0]);
        password.value = "";
        message.textContent = "Check your email for a confirmation link. Confirm your address before signing in.";
      }
    } catch (error) {
      if (dialog.open) message.textContent = errorMessage(error);
    } finally {
      setPending(false);
    }
  });

  headerButton.addEventListener("click", async () => {
    if (!signedIn) {
      dialog.showModal();
      email.focus();
      return;
    }
    setPending(true);
    headerError.textContent = "";
    try {
      const { error } = await auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch (error) {
      headerError.textContent = "Sign out failed. " + errorMessage(error);
    } finally {
      setPending(false);
    }
  });
  dialog.querySelector(".account-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    form.reset();
    selectMode(modes[0]);
  });

  if (auth) {
    auth.onAuthStateChange((_event, session) => updateSession(session));
  } else {
    updateSession(null);
  }
}
