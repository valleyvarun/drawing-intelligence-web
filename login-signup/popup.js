function setupAccountPopup(client, configurationError = "") {
  const auth = client?.auth;
  const updatePhoto = client && setupProfilePhoto(client);
  const updateContact = setupContactForm(client, showLogin);
  const headerButton = document.querySelector(".header-login");
  const headerError = document.querySelector(".account-error");
  const account = document.querySelector(".header-account");
  const address = account.querySelector(".header-email");
  const adminLabel = account.querySelector(".header-admin");
  const dialog = document.createElement("dialog");
  dialog.className = "account-popup";
  dialog.setAttribute("aria-label", "Login or signup");
  dialog.innerHTML = `
    <div class="account-header">
      <button type="button" data-mode="login" aria-pressed="true">Login</button>
      <button type="button" data-mode="signup" aria-pressed="false">Signup</button>
      <h2 hidden></h2>
      <button type="button" class="account-close" aria-label="Close">&times;</button>
    </div>
    <form>
      <label>Email
        <input type="email" autocomplete="email" placeholder="you@example.com" required>
      </label>
      <label><span>Password</span>
        <input type="password" autocomplete="current-password" required>
      </label>
      <label hidden>Confirm password
        <input type="password" autocomplete="new-password">
      </label>
      <p class="account-message" role="status"></p>
      <button type="submit" class="button">Login</button>
      <button type="button" class="account-link">Forgot password?</button>
    </form>
  `;
  document.body.append(dialog);

  const form = dialog.querySelector("form");
  const email = form.querySelector('[type="email"]');
  const message = form.querySelector(".account-message");
  const tabs = dialog.querySelectorAll("[data-mode]");
  const title = dialog.querySelector("h2");
  const passwordLabel = form.querySelector("label span");
  const [password, confirmation] = dialog.querySelectorAll('input[type="password"]');
  const action = dialog.querySelector(".button");
  const recoveryLink = form.querySelector(".account-link");
  // Supabase broadcasts recovery events to other tabs. Only the tab that
  // opened the email link should prompt for a new password.
  let recoveryLinkOpened = new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
  let mode = "login";
  let signedIn = false;
  let pending = false;
  let accountId = null;
  let adminCheck = 0;
  let adminSession = null;

  function showField(input, visible) {
    input.closest("label").hidden = !visible;
    input.disabled = !visible;
    input.required = visible;
  }

  function selectMode(next) {
    mode = next;
    const normal = mode === "login" || mode === "signup";
    const newPassword = mode === "signup" || mode === "reset";
    for (const tab of tabs) {
      tab.hidden = !normal;
      tab.setAttribute("aria-pressed", String(tab.dataset.mode === mode));
    }
    title.hidden = normal;
    title.textContent = mode === "updated" ? "Password updated" : "Reset password";
    dialog.setAttribute("aria-label", normal ? "Login or signup" : title.textContent);

    showField(email, mode !== "updated");
    email.readOnly = mode === "reset";
    showField(password, mode === "login" || newPassword);
    showField(confirmation, newPassword);
    passwordLabel.textContent = mode === "reset" ? "New password" : "Password";
    password.autocomplete = newPassword ? "new-password" : "current-password";
    password.value = "";
    confirmation.value = "";
    recoveryLink.hidden = mode !== "login" && mode !== "forgot";
    recoveryLink.textContent = mode === "forgot" ? "Back to login" : "Forgot password?";
    message.textContent = configurationError;
    action.textContent = {
      login: "Login", signup: "Signup", forgot: "Send reset link",
      reset: "Update password", updated: "Done",
    }[mode];
  }

  function setAdmin(isAdmin) {
    adminLabel.hidden = !isAdmin;
    if (!isAdmin) {
      adminSession?.abort();
      adminSession = null;
    } else if (!adminSession) {
      // Optional admin tools share this lifetime across token refreshes.
      adminSession = new AbortController();
      document.dispatchEvent(new CustomEvent("siteadminready", { detail: adminSession.signal }));
    }
  }

  function updateAdminStatus(userId) {
    const check = ++adminCheck;
    if (userId !== accountId) setAdmin(false);
    accountId = userId;
    if (!userId) return;

    // Wait for Supabase to release its auth lock. Ignore results from an
    // earlier session, including requests still running at sign-out.
    setTimeout(async () => {
      if (check !== adminCheck) return;
      let isAdmin = false;
      try {
        const { data, error } = await client.rpc("is_site_admin");
        if (error) throw error;
        isAdmin = data === true;
      } catch (error) {
        if (check !== adminCheck) return;
        // Distinguish a missing database setup from a normal non-admin user.
        console.warn(error?.code === "PGRST202"
          ? "Admin lookup unavailable. Apply supabase/migrations/202612290002_admin_label.sql."
          : "Could not check admin status.", error?.code || "connection error");
      }
      if (check === adminCheck) setAdmin(isAdmin);
    }, 0);
  }

  function updateSession(event, session) {
    const user = session?.user;
    const accountChanged = user?.id !== accountId;
    signedIn = Boolean(user);
    account.hidden = !signedIn;
    address.textContent = user?.email || "";
    updateAdminStatus(user?.id);
    updatePhoto?.(user);
    updateContact(user);
    headerButton.textContent = signedIn ? "Sign Out" : "Login / Signup";
    headerButton.setAttribute("aria-haspopup", signedIn ? "false" : "dialog");
    headerButton.disabled = pending;
    headerError.textContent = "";

    // Supabase validates the email link and supplies the recovery session.
    // USER_UPDATED and token refreshes must not close its form mid-update.
    if (event === "PASSWORD_RECOVERY" && recoveryLinkOpened && user) {
      recoveryLinkOpened = false;
      selectMode("reset");
      email.value = user.email;
      if (!dialog.open) dialog.showModal();
      password.focus();
    } else if (mode === "reset" || mode === "updated") {
      if (accountChanged) dialog.close();
    } else if (signedIn && dialog.open) {
      dialog.close();
    }

    if (event === "INITIAL_SESSION") {
      // A successful implicit callback has already cleared the fragment.
      const params = new URLSearchParams(location.hash.slice(1));
      if (params.get("type") === "recovery" || params.get("error_code") === "otp_expired") {
        recoveryLinkOpened = false;
        history.replaceState(history.state, "", location.pathname + location.search);
        const notice = "This email link is invalid or has expired. Request a new link.";
        if (signedIn) headerError.textContent = notice;
        else {
          selectMode("forgot");
          message.textContent = notice;
          showLogin();
        }
      }
    }
  }

  function setPending(busy) {
    pending = busy;
    headerButton.disabled = busy;
    action.disabled = busy || !auth;
    for (const tab of tabs) tab.disabled = busy;
    recoveryLink.disabled = busy;
    email.readOnly = busy || mode === "reset";
    password.readOnly = confirmation.readOnly = busy;
  }

  function errorMessage(error) {
    if (error.status === 429) return "Please wait a moment before trying again.";
    if (error.name === "AuthRetryableFetchError" || error instanceof TypeError) {
      return "Could not reach Supabase. Check your connection and try again.";
    }
    return error.message || "Authentication failed. Please try again.";
  }

  selectMode("login");
  action.disabled = !auth;
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      if (mode !== tab.dataset.mode) selectMode(tab.dataset.mode);
    });
  }
  recoveryLink.addEventListener("click", () => {
    selectMode(mode === "login" ? "forgot" : "login");
    email.focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!auth || pending) return;
    if (mode === "updated") return dialog.close();
    if (!confirmation.disabled && password.value !== confirmation.value) {
      message.textContent = "Passwords do not match. Please re-enter the confirmation.";
      confirmation.focus();
      return;
    }

    setPending(true);
    try {
      if (mode === "forgot") {
        message.textContent = "Sending reset link…";
        // Return to the site without the current section or query string.
        const redirectTo = location.protocol === "file:" ? undefined : new URL(".", location.href).href;
        const { error } = await auth.resetPasswordForEmail(email.value.trim(), { redirectTo });
        if (error) throw error;
        if (dialog.open && mode === "forgot") {
          selectMode("login");
          message.textContent = "If an account exists for this email, you'll receive a password reset link.";
        }
        return;
      }
      if (mode === "reset") {
        message.textContent = "Updating password…";
        const { error } = await auth.updateUser({ password: password.value });
        if (error) throw error;
        if (dialog.open && mode === "reset") {
          selectMode("updated");
          message.textContent = "Your password has been updated. You're signed in.";
        }
        return;
      }

      const signup = mode === "signup";
      const credentials = { email: email.value.trim(), password: password.value };
      message.textContent = signup ? "Creating account…" : "Signing in…";
      // The database trigger creates the profile when Supabase creates the user.
      const { data, error } = signup
        ? await auth.signUp(credentials)
        : await auth.signInWithPassword(credentials);
      if (error) throw error;
      if (signup && !data.session && dialog.open) {
        selectMode("login");
        message.textContent = "Check your email for a confirmation link. Confirm your address before signing in.";
      }
    } catch (error) {
      if (dialog.open) message.textContent = errorMessage(error);
    } finally {
      setPending(false);
    }
  });

  function showLogin() {
    if (signedIn || dialog.open) return;
    dialog.showModal();
    email.focus();
  }

  headerButton.addEventListener("click", async () => {
    if (!signedIn) return showLogin();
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
    selectMode("login");
  });

  if (auth) {
    auth.onAuthStateChange(updateSession);
  } else {
    updateSession("INITIAL_SESSION", null);
  }
}
