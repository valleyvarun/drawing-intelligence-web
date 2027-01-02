"use strict";

function setupPlanPrices(client) {
  const columns = "plan,monthly_cents,yearly_cents";
  const prices = new Map();
  const cards = document.querySelectorAll(".plan[data-plan]");

  function dollars(cents) {
    return (cents / 100).toFixed(cents % 100 ? 2 : 0);
  }

  function render(card, row) {
    prices.set(row.plan, row);
    for (const period of ["monthly", "yearly"]) {
      const label = card.querySelector("." + period + "-price");
      label.textContent = "$" + dollars(row[period + "_cents"]);
      label.classList.toggle("long-price", label.textContent.length > 7);
    }
  }

  // Show launch prices only before migration. A network failure shouldn't
  // advertise old amounts or make those amounts available for editing.
  async function load() {
    try {
      const { data, error } = await client.from("subscription_prices").select(columns);
      if (error) throw error;
      for (const card of cards) {
        const row = data.find(item => item.plan === card.dataset.plan);
        if (row) render(card, row);
      }
    } catch (error) {
      if (error?.code === "PGRST205" || error?.code === "42P01") {
        for (const label of document.querySelectorAll(".plan-price [data-initial]")) {
          label.textContent = label.dataset.initial;
        }
      }
      console.warn("Could not load subscription prices.", error?.code || "connection error");
    }
  }

  const loaded = load();
  document.addEventListener("siteadminready", ({ detail: signal }) => {
    for (const card of cards) setupEditor(card, signal);
  });

  function setupEditor(card, signal) {
    const plan = card.dataset.plan;
    const form = document.querySelector("#price-editor").content.firstElementChild.cloneNode(true);
    const { monthly, yearly } = form.elements;
    const [reset, save] = form.querySelectorAll("button");
    const status = form.querySelector('[role="status"]');
    const name = card.querySelector("h2").getAttribute("aria-label");
    monthly.setAttribute("aria-label", name + " monthly price in USD");
    yearly.setAttribute("aria-label", name + " yearly price in USD");
    card.querySelector(".plan-options").after(form);
    signal.addEventListener("abort", () => form.remove(), { once: true });

    function restore(message = "") {
      const row = prices.get(plan);
      if (!row || monthly.readOnly) return;
      monthly.value = dollars(row.monthly_cents);
      yearly.value = dollars(row.yearly_cents);
      reset.disabled = save.disabled = true;
      status.textContent = message;
    }

    loaded.then(() => {
      if (!prices.has(plan)) {
        status.textContent = "Prices unavailable. Check the Supabase setup and reload.";
        return;
      }
      monthly.disabled = yearly.disabled = false;
      restore();
    });

    // View always shows published prices. Discard any unsaved draft on exit.
    document.addEventListener("sitemodechange", event => {
      if (!event.detail.editing) restore();
    }, { signal });
    form.addEventListener("reset", event => {
      event.preventDefault();
      restore();
    });
    form.addEventListener("input", () => {
      reset.disabled = save.disabled = false;
      status.textContent = "Unsaved changes";
    });

    function cents(input) {
      const value = input.value.trim().replace(",", ".");
      if (!/^(?:\d{1,6}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) {
        status.textContent = "Enter $0 to $999,999.99 with up to two decimal places.";
        input.focus();
        return null;
      }
      return Math.round(Number(value) * 100);
    }

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (signal.aborted || save.disabled) return;
      const monthly_cents = cents(monthly);
      if (monthly_cents === null) return;
      const yearly_cents = cents(yearly);
      if (yearly_cents === null) return;

      monthly.readOnly = yearly.readOnly = true;
      reset.disabled = save.disabled = true;
      status.textContent = "Saving…";
      try {
        // Match the last read values too, so a stale tab can't overwrite a newer edit.
        const { data, error } = await client.from("subscription_prices")
          .update({ monthly_cents, yearly_cents }).match(prices.get(plan))
          .select(columns).abortSignal(signal).single();
        if (signal.aborted) return;
        if (error) throw error;
        render(card, data);
      } catch (error) {
        status.textContent = error?.code === "PGRST116"
          ? "Prices or access changed. Reload before editing."
          : "Couldn't save prices. Please try again.";
        reset.disabled = save.disabled = false;
        return;
      } finally {
        monthly.readOnly = yearly.readOnly = false;
      }
      restore("Prices saved.");
    });
  }
}
