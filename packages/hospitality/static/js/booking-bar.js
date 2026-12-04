/*
 * Progressive enhancement of the booking bar (cths:bookingBar). The server renders a list of
 * "book directly" links, which visitors without JavaScript use; this script hides it and reveals
 * the form the server rendered hidden. On submit it checks that a property is chosen and that the
 * departure comes after the arrival, then goes to the property's booking link with the dates in the
 * parameters the editor named (data-checkin, data-checkout, data-guests) and in the format the
 * booking engine reads (data-format). Only http and https targets are followed. Error texts come
 * translated from the server and are announced (role="alert").
 */
(() => {
  const formatDate = (iso, format) => {
    const [year, month, day] = iso.split("-");
    if (format === "dmySlash") return `${day}/${month}/${year}`;
    if (format === "mdySlash") return `${month}/${day}/${year}`;
    return iso;
  };

  const nextDay = (iso) => {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10);
  };

  const enhance = (root) => {
    const form = root.querySelector("[data-cths-booking-form]");
    const links = root.querySelector("[data-cths-booking-links]");
    if (!form) return;
    const error = form.querySelector("[data-cths-booking-error]");
    const property = form.elements.namedItem("property");
    const checkIn = form.elements.namedItem("checkIn");
    const checkOut = form.elements.namedItem("checkOut");
    const guests = form.elements.namedItem("guests");
    const { checkin, checkout, guests: guestsParam, format, msgProperty, msgOrder } = form.dataset;

    const today = new Date().toISOString().slice(0, 10);
    if (checkIn) checkIn.min = today;
    if (checkOut) checkOut.min = nextDay(today);
    checkIn?.addEventListener("change", () => {
      if (checkOut && checkIn.value) checkOut.min = nextDay(checkIn.value);
    });

    const fail = (field, message) => {
      error.textContent = message;
      field?.setAttribute("aria-invalid", "true");
      field?.focus();
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      error.textContent = "";
      form
        .querySelectorAll("[aria-invalid]")
        .forEach((field) => field.removeAttribute("aria-invalid"));
      let target;
      try {
        target = new URL(property.value, window.location.href);
      } catch {
        target = undefined;
      }
      if (!property.value || !target || !/^https?:$/.test(target.protocol)) {
        fail(property, msgProperty);
        return;
      }
      if (checkIn?.value && checkOut?.value && checkOut.value <= checkIn.value) {
        fail(checkOut, msgOrder);
        return;
      }
      if (checkin && checkIn?.value)
        target.searchParams.set(checkin, formatDate(checkIn.value, format));
      if (checkout && checkOut?.value) {
        target.searchParams.set(checkout, formatDate(checkOut.value, format));
      }
      if (guestsParam && guests?.value) target.searchParams.set(guestsParam, guests.value);
      window.location.assign(target.href);
    });

    if (links) links.hidden = true;
    form.hidden = false;
  };

  const start = () => document.querySelectorAll("[data-cths-booking]").forEach(enhance);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
