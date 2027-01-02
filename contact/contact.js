"use strict";

function setupContactForm(client, showLogin) {
  const form = document.querySelector(".contact-form");
  const message = form.querySelector("textarea");
  const send = form.querySelector('[type="submit"]');
  const status = form.querySelector('[role="status"]');
  const signedOutHint = message.placeholder;
  let account;
  let submissionId;

  // A readonly field can still open the dialog. Use activation instead of
  // focus so dismissing the dialog doesn't immediately open it again.
  message.addEventListener("click", () => {
    if (!account) showLogin();
  });
  message.addEventListener("keydown", event => {
    if (account || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Enter" || event.key.length === 1) {
      event.preventDefault();
      showLogin();
    }
  });
  message.addEventListener("input", () => {
    submissionId = null;
    status.textContent = "";
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (send.disabled) return;
    if (!account) return showLogin();

    const text = message.value.trim();
    if (!text) {
      status.textContent = "Write a message before sending.";
      message.focus();
      return;
    }

    const sender = account;
    send.disabled = message.readOnly = true;
    status.textContent = "Sending…";
    try {
      // Reuse the same ID if the connection drops and the user retries.
      submissionId ??= crypto.randomUUID?.();
      const { data, error } = await client.functions.invoke("contact", {
        body: { message: text, submissionId },
      });
      if (account !== sender) return;
      if (error) throw error;
      if (data?.sent !== true) throw new Error("Send not confirmed");
      message.value = "";
      submissionId = null;
      status.textContent = "Message sent.";
      if (data.confirmationSent === true) status.textContent += " Check your email for a copy.";
      if (data.confirmationSent === false) status.textContent += " We couldn’t send your confirmation email.";
    } catch (error) {
      if (account !== sender) return;
      const code = error?.context?.status;
      if (code === 401) status.textContent = "Your session expired. Sign in again to send.";
      else if (code === 429) status.textContent = "Please wait a moment before sending again.";
      else status.textContent = "Couldn’t send your message. Please try again.";
    } finally {
      if (account === sender) send.disabled = message.readOnly = false;
    }
  });

  // Keep drafts through token refreshes, but never across accounts.
  return user => {
    if (account !== undefined && user?.id === account?.id) return;
    account = user ? { id: user.id } : null;
    submissionId = null;
    message.value = "";
    message.readOnly = !account;
    message.placeholder = account ? "Write your message…" : signedOutHint;
    send.disabled = false;
    status.textContent = "";
  };
}
