 // Bmyptla - shared JavaScript for every page
// Each feature first checks that its elements exist on the page,
// so this one file can be loaded on index.html, about.html and workout.html.

// Tells the CSS that JavaScript is working (turns on animations and the phone menu).
// If this file ever fails to load, this line never runs, so the page still shows everything.
document.documentElement.classList.add("js");

// True when the visitor turned on "reduce motion" on their device
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ===== 1. MOBILE MENU (every page) =====
function setupMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("#primary-nav");
  if (!toggle || !nav) return;

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
  }

  toggle.addEventListener("click", function () {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    setMenu(!isOpen);
  });

  // Escape closes the menu and puts focus back on the button
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      toggle.focus();
    }
  });

  // Close the menu after picking a link
  nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      setMenu(false);
    });
  });
}

// ===== 2. STICKY HEADER SHADOW (every page) =====
function setupStickyHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  function update() {
    header.classList.toggle("is-scrolled", window.scrollY > 10);
  }

  window.addEventListener("scroll", update, { passive: true });
  update();
}

// ===== 3. SCROLL REVEAL: sections fade and slide in (every page) =====
function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (items.length === 0) return;

  // No animation: show everything right away
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach(function (item) {
      item.classList.add("is-visible");
    });
    return;
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target); // animate only once
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });

  items.forEach(function (item) {
    observer.observe(item);
  });
}

// ===== 4. ANIMATED STAT COUNTERS (index.html) =====
function setupCounters() {
  const counters = document.querySelectorAll(".stat-number[data-count]");
  if (counters.length === 0) return;

  // The final numbers are already in the HTML, so with no animation we are done
  if (prefersReducedMotion || !("IntersectionObserver" in window)) return;

  function countUp(element) {
    const target = Number(element.dataset.count);
    const suffix = element.dataset.suffix || "";
    const duration = 1600; // milliseconds
    const startTime = performance.now();

    function frame(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // fast start, smooth finish
      element.textContent = Math.round(target * eased) + suffix;
      if (progress < 1) {
        requestAnimationFrame(frame);
      }
    }

    requestAnimationFrame(frame);
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        countUp(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(function (counter) {
    counter.textContent = "0" + (counter.dataset.suffix || "");
    observer.observe(counter);
  });
}

// ===== 5. DOM INTERACTION: show / hide workout details (workout.html) =====
function setupWorkoutToggles() {
  const toggleButtons = document.querySelectorAll(".details-toggle");

  toggleButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      const panelId = button.getAttribute("aria-controls");
      const detailsPanel = document.querySelector("#" + panelId);
      const isOpen = button.getAttribute("aria-expanded") === "true";

      // Flip the state: open -> closed, closed -> open
      button.setAttribute("aria-expanded", String(!isOpen));
      detailsPanel.hidden = isOpen;
      button.textContent = isOpen ? "Show Routine" : "Hide Routine";
    });
  });
}

// ===== 6. 300 REP TRACKER (workout.html) =====
// Every round: 10 squats + push-ups that go up by 2 (2, 4, 6...).
// The last round is shortened so the total lands exactly on 300.
function setupRepTracker() {
  const tracker = document.querySelector("#rep-tracker");
  if (!tracker) return;

  const GOAL = 300;
  const SQUATS = 10;
  const PUSHUP_STEP = 2;

  const trackerBox = tracker.querySelector(".tracker");
  const roundText = document.querySelector("#tracker-round");
  const totalText = document.querySelector("#tracker-total");
  const leftText = document.querySelector("#tracker-left");
  const progressBar = document.querySelector("#tracker-progress");
  const progressFill = document.querySelector("#tracker-fill");
  const nextText = document.querySelector("#tracker-next");
  const doneButton = document.querySelector("#tracker-done");
  const resetButton = document.querySelector("#tracker-reset");
  const message = document.querySelector("#tracker-message");

  let round = 0;
  let total = 0;

  // Works out the reps for the next round
  function getNextRound() {
    const number = round + 1;
    let pushups = PUSHUP_STEP * number;
    const remaining = GOAL - total;

    if (SQUATS + pushups > remaining) {
      pushups = Math.max(remaining - SQUATS, 0);
    }

    return { number: number, squats: SQUATS, pushups: pushups };
  }

  // Updates every number, the bar and the "next round" text
  function render() {
    const percent = Math.round((total / GOAL) * 100);

    roundText.textContent = round;
    totalText.textContent = total;
    leftText.textContent = GOAL - total;
    progressFill.style.width = percent + "%";
    progressBar.setAttribute("aria-valuenow", total);
    progressBar.setAttribute("aria-valuetext", total + " of " + GOAL + " reps (" + percent + "%)");

    if (total >= GOAL) {
      nextText.textContent = "Routine complete!";
      doneButton.disabled = true;
      trackerBox.classList.add("is-complete");
    } else {
      const next = getNextRound();
      nextText.textContent = "Round " + next.number + ": " + next.squats + " squats + " + next.pushups + " push-ups";
      doneButton.disabled = false;
      trackerBox.classList.remove("is-complete");
    }
  }

  doneButton.addEventListener("click", function () {
    const next = getNextRound();
    round = next.number;
    total += next.squats + next.pushups;
    render();

    if (total >= GOAL) {
      message.textContent = "300 reps done in " + round + " rounds! You trained like the BOSS.";
      resetButton.focus(); // the Round Done button is now disabled, so move focus
    } else {
      message.textContent = "Round " + round + " done. " + (GOAL - total) + " reps to go!";
    }
  });

  resetButton.addEventListener("click", function () {
    round = 0;
    total = 0;
    render();
    message.textContent = "Tracker reset. Let's go again!";
    doneButton.focus();
  });

  render();
}

// ===== 7. FORM VALIDATION: contact form (about.html) =====
function setupContactForm() {
  const form = document.querySelector("#contactForm");
  if (!form) return;

  const summary = document.querySelector("#form-errors");
  const success = document.querySelector("#form-success");

  const nameInput = document.querySelector("#name");
  const emailInput = document.querySelector("#email");
  const messageInput = document.querySelector("#message");
  const firstGoal = document.querySelector("#goal-strength");
  const goalRadios = form.querySelectorAll('input[name="goal"]');

  const nameError = document.querySelector("#name-error");
  const emailError = document.querySelector("#email-error");
  const goalError = document.querySelector("#goal-error");
  const messageError = document.querySelector("#message-error");

  // Show an error: red border (aria-invalid) + message text
  function showError(input, errorElement, message) {
    if (input) input.setAttribute("aria-invalid", "true");
    errorElement.textContent = message;
    errorElement.hidden = false;
  }

  // Remove an error
  function clearError(input, errorElement) {
    if (input) input.removeAttribute("aria-invalid");
    errorElement.textContent = "";
    errorElement.hidden = true;
  }

  // Check every required field and return a list of problems
  function validate() {
    const errors = [];

    clearError(nameInput, nameError);
    if (nameInput.value.trim() === "") {
      showError(nameInput, nameError, "Please enter your full name.");
      errors.push({ field: nameInput, text: "Full name is required." });
    }

    clearError(emailInput, emailError);
    if (emailInput.value.trim() === "") {
      showError(emailInput, emailError, "Please enter your email.");
      errors.push({ field: emailInput, text: "Email is required." });
    } else if (!emailInput.validity.valid) {
      showError(emailInput, emailError, "Enter a valid email, like name@email.com.");
      errors.push({ field: emailInput, text: "Email format is not valid." });
    }

    clearError(null, goalError);
    const goalChecked = form.querySelector('input[name="goal"]:checked');
    if (!goalChecked) {
      showError(null, goalError, "Please choose your main goal.");
      errors.push({ field: firstGoal, text: "Main goal is required." });
    }

    clearError(messageInput, messageError);
    if (messageInput.value.trim() === "") {
      showError(messageInput, messageError, "Please write a message.");
      errors.push({ field: messageInput, text: "Message is required." });
    }

    return errors;
  }

  // Build the error summary at the top of the form (links jump to each field)
  function showSummary(errors) {
    summary.innerHTML = "";

    const heading = document.createElement("p");
    const headingText = document.createElement("strong");
    headingText.textContent = errors.length === 1
      ? "There is 1 error in the form:"
      : "There are " + errors.length + " errors in the form:";
    heading.appendChild(headingText);

    const errorList = document.createElement("ul");
    errors.forEach(function (error) {
      const listItem = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#" + error.field.id;
      link.textContent = error.text;
      link.addEventListener("click", function (event) {
        event.preventDefault();
        error.field.focus();
      });
      listItem.appendChild(link);
      errorList.appendChild(listItem);
    });

    summary.appendChild(heading);
    summary.appendChild(errorList);
    summary.hidden = false;
  }

  // When the user clicks "Send Message" (or presses Enter)
  form.addEventListener("submit", function (event) {
    event.preventDefault(); // stop the page from reloading
    success.hidden = true;

    const errors = validate();

    if (errors.length > 0) {
      showSummary(errors);
      errors[0].field.focus(); // move keyboard focus to the first problem
      return;
    }

    summary.hidden = true;
    summary.innerHTML = "";
    form.reset();
    success.textContent = "Thank you! We will contact you within 24 hours.";
    success.hidden = false;
  });

  // Remove each error as soon as the user fixes that field
  nameInput.addEventListener("input", function () {
    if (nameInput.value.trim() !== "") clearError(nameInput, nameError);
  });

  emailInput.addEventListener("input", function () {
    if (emailInput.value.trim() !== "" && emailInput.validity.valid) {
      clearError(emailInput, emailError);
    }
  });

  messageInput.addEventListener("input", function () {
    if (messageInput.value.trim() !== "") clearError(messageInput, messageError);
  });

  goalRadios.forEach(function (radio) {
    radio.addEventListener("change", function () {
      clearError(null, goalError);
    });
  });
}

// ===== 8. API FETCH: live Los Angeles weather with icon (index.html) =====
// Free API from Open-Meteo, no key needed.
function setupWeather() {
  const weatherStatus = document.querySelector("#weather-status");
  const refreshButton = document.querySelector("#weather-refresh");
  if (!weatherStatus || !refreshButton) return;

  const weatherIcon = document.querySelector("#weather-icon");
  const weatherTemp = document.querySelector("#weather-temp");

  const weatherUrl =
    "https://api.open-meteo.com/v1/forecast" +
    "?latitude=34.05&longitude=-118.24" +
    "&current=temperature_2m,weather_code,wind_speed_10m" +
    "&temperature_unit=fahrenheit&wind_speed_unit=mph" +
    "&timezone=America%2FLos_Angeles";

  // Turn the weather code number into words
  function describeSky(code) {
    if (code === 0) return "clear sky";
    if (code <= 3) return "partly cloudy";
    if (code === 45 || code === 48) return "foggy";
    if (code >= 51 && code <= 57) return "light drizzle";
    if (code >= 61 && code <= 67) return "rain";
    if (code >= 71 && code <= 77) return "snow";
    if (code >= 80 && code <= 82) return "rain showers";
    if (code >= 95) return "thunderstorms";
    return "mixed weather";
  }

  // Turn the weather code number into an icon
  function skyIcon(code) {
    if (code === 0) return "☀️";
    if (code <= 3) return "⛅";
    if (code === 45 || code === 48) return "🌫️";
    if (code >= 95) return "⛈️";
    if (code >= 71 && code <= 77) return "❄️";
    if (code >= 51) return "🌧️";
    return "🌤️";
  }

  // A coach's tip based on the weather
  function trainingTip(temperature, code) {
    if (code >= 51) return "Stay inside today: perfect day for the 2 Dumbbell Workout.";
    if (temperature >= 90) return "It's hot: train early and drink plenty of water.";
    if (temperature <= 50) return "It's cold: warm up longer before you start.";
    return "Great day to take your calisthenics to the park.";
  }

  async function loadWeather() {
    weatherStatus.textContent = "Loading today's weather...";
    if (weatherIcon) weatherIcon.textContent = "⏳";

    try {
      const response = await fetch(weatherUrl);
      if (!response.ok) {
        throw new Error("Weather server answered with status " + response.status);
      }

      const data = await response.json();
      const temperature = Math.round(data.current.temperature_2m);
      const wind = Math.round(data.current.wind_speed_10m);
      const code = data.current.weather_code;
      const sky = describeSky(code);

      if (weatherIcon) weatherIcon.textContent = skyIcon(code);
      if (weatherTemp) weatherTemp.textContent = temperature + "°F";

      weatherStatus.textContent =
        "Los Angeles right now: " + temperature + "°F, " + sky +
        ", wind " + wind + " mph. " + trainingTip(temperature, code);
    } catch (error) {
      // Network problem, server down, or bad data: tell the user in the page
      if (weatherIcon) weatherIcon.textContent = "⚠️";
      if (weatherTemp) weatherTemp.textContent = "--°F";
      weatherStatus.textContent =
        "Sorry, we could not load the weather right now. Please press Try Again.";
      refreshButton.textContent = "Try Again";
    }
  }

  refreshButton.addEventListener("click", function () {
    refreshButton.textContent = "Refresh Weather";
    loadWeather();
  });

  loadWeather();
}

// Start everything (script uses "defer", so the page is already loaded).
// Each feature runs on its own: if one has a problem, the others still work.
[
  setupReveal,
  setupMobileNav,
  setupStickyHeader,
  setupCounters,
  setupWorkoutToggles,
  setupRepTracker,
  setupContactForm,
  setupWeather
].forEach(function (setup) {
  try {
    setup();
  } catch (error) {
    console.error(setup.name + " did not start:", error);
  }
});
