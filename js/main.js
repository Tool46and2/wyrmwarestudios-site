/*
  Project:     Wyrmware Studios Website
  File:        js/main.js
  Author:      Jonathan Alvarez
  Date:        December 2026
  Description: Page scripts for the Wyrmware Studios home page.
               - Builds the contact email link from data attributes so the
                 address never appears in the HTML source.
               - Sends the contact form to Web3Forms with fetch() so the
                 page doesn't redirect, and reports the result.
*/

document.addEventListener("DOMContentLoaded", function () {
  setUpEmailLinks();
  setUpContactForm();
});

/* ===== Protected Email Link ===== */
function setUpEmailLinks() {
  var links = document.querySelectorAll(".email-link[data-user][data-domain]");

  links.forEach(function (link) {
    var address = link.dataset.user + "@" + link.dataset.domain;
    link.href = "mailto:" + address;
    link.textContent = address;
  });
}

/* ===== Contact Form ===== */
var FORM_MESSAGES = {
  sending: "Sending...",
  success: "Transmission received. We'll get back to you soon.",
  error: "Something went wrong. Please try again, or email us directly below."
};

function setUpContactForm() {
  var form = document.getElementById("contact-form");
  if (!form) {
    return;
  }

  var button = form.querySelector(".form-submit");
  var status = document.getElementById("form-status");
  var buttonLabel = button.textContent;

  // Fires only after the browser's required-field validation passes
  form.addEventListener("submit", function (event) {
    event.preventDefault();

    // Honeypot: a person never sees this box, so a ticked one means a bot
    if (form.querySelector('input[name="botcheck"]').checked) {
      return;
    }

    var data = Object.fromEntries(new FormData(form));

    button.disabled = true;
    button.textContent = FORM_MESSAGES.sending;
    showStatus(status, "", "");

    fetch(form.action, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(data)
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (result) {
        if (!result.success) {
          throw new Error(result.message || "Submission failed");
        }
        showStatus(status, FORM_MESSAGES.success, "is-success");
        form.reset();
      })
      .catch(function () {
        // Keep what the user typed so they can try again
        showStatus(status, FORM_MESSAGES.error, "is-error");
      })
      .finally(function () {
        button.disabled = false;
        button.textContent = buttonLabel;
        resetCaptcha();
      });
  });
}

function showStatus(element, message, stateClass) {
  element.classList.remove("is-success", "is-error");
  if (stateClass) {
    element.classList.add(stateClass);
  }
  element.textContent = message;
}

// Each hCaptcha token works once, so clear the widget after every attempt
function resetCaptcha() {
  if (window.hcaptcha && typeof window.hcaptcha.reset === "function") {
    try {
      window.hcaptcha.reset();
    } catch (err) {
      // Widget not rendered (e.g. blocked by an extension); nothing to reset
    }
  }
}
