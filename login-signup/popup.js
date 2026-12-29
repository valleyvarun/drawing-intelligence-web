(() => {
  const dialog = document.createElement("dialog");
  dialog.className = "account-popup";
  dialog.setAttribute("aria-label", "Login or signup");
  dialog.innerHTML = `
    <div class="account-header">
      <button type="button" aria-pressed="true">Login</button>
      <button type="button" aria-pressed="false">Signup</button>
      <button type="button" class="account-close" aria-label="Close">&times;</button>
    </div>
    <form method="dialog">
      <label>Email
        <input type="email" autocomplete="email" placeholder="you@example.com">
      </label>
      <label>Password
        <input type="password" autocomplete="current-password">
      </label>
      <label hidden>Confirm password
        <input type="password" autocomplete="new-password">
      </label>
      <button type="button" class="button" aria-disabled="true">Login</button>
    </form>
  `;
  document.body.append(dialog);

  const modes = dialog.querySelectorAll("[aria-pressed]");
  const [password, confirmation] = dialog.querySelectorAll('input[type="password"]');
  const action = dialog.querySelector(".button");

  function selectMode(selected) {
    const signup = selected === modes[1];
    for (const mode of modes) {
      mode.setAttribute("aria-pressed", String(mode === selected));
    }
    password.autocomplete = signup ? "new-password" : "current-password";
    confirmation.closest("label").hidden = !signup;
    action.textContent = selected.textContent;
  }

  for (const mode of modes) {
    mode.addEventListener("click", () => selectMode(mode));
  }

  document.querySelector(".header-login").addEventListener("click", () => {
    dialog.showModal();
  });
  dialog.querySelector(".account-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    dialog.querySelector("form").reset();
    selectMode(modes[0]);
  });
})();
