/* ==========================================================================
   script.js — single JavaScript file for the "Progressive Web Apps" site
   IT 3203 Web Development Project — Sami Melles

   Site menu toggle (all pages): opens and closes the phone/tablet menu.
   ========================================================================== */

"use strict";

/* --------------------------------------------------------------------------
   SITE MENU
   On phones and tablets the menu is collapsed behind a "Menu" button.
   The button toggles the .open class and keeps aria-expanded in sync
   so screen readers announce whether the menu is open.
   -------------------------------------------------------------------------- */
function initMenu() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) {
    return;
  }

  toggle.addEventListener("click", function () {
    const isOpen = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  // Close the menu with the Escape key and return focus to the button
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });
}

/* Run when the page has loaded */
document.addEventListener("DOMContentLoaded", function () {
  initMenu();
});
