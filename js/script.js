/* ==========================================================================
   script.js — single JavaScript file for the "Progressive Web Apps" site
   IT 3203 Web Development Project — Sami Melles

   Part 1: Site menu toggle (all pages)
   Part 2: Self-assessment quiz (quiz.html only)
           - 10 questions: fill-in-the-blank, multiple choice (radio and
             drop-down), and multi-select (checkboxes)
           - 10-minute time limit with a live countdown
           - grading, per-question results, pass/fail, time spent
           - retake/reset that clears every input and result
   ========================================================================== */

"use strict";

/* --------------------------------------------------------------------------
   PART 1: SITE MENU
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

/* --------------------------------------------------------------------------
   PART 2: QUIZ
   -------------------------------------------------------------------------- */

// Quiz settings
const QUIZ_TIME_LIMIT = 10 * 60;   // 10 minutes, in seconds
const POINTS_PER_QUESTION = 10;    // 10 questions x 10 points = 100
const PASSING_SCORE = 70;          // 70 out of 100 needed to pass

/*
  Answer key. Each entry describes one question:
    type    "blank"  - text input; any string in `accept` is correct
                       (compared in lower case with extra spaces removed)
            "single" - one correct choice (radio buttons or a <select>)
            "multi"  - checkboxes; the user must pick exactly the
                       correct set (all correct ones, no wrong ones)
    answer  what is shown to the user as the correct answer
*/
const ANSWER_KEY = {
  q1: {
    type: "blank",
    accept: ["service worker", "service workers", "serviceworker"],
    answer: "service worker"
  },
  q2: {
    type: "single",
    correct: "b",
    answer: "A JSON file that tells the browser the app's name, icons, colors and display mode"
  },
  q3: {
    type: "single",
    correct: "c",
    answer: "HTTPS (a secure context)"
  },
  q4: {
    type: "multi",
    correct: ["a", "c", "d"],
    answer: "Web app manifest; Service worker; Served over HTTPS"
  },
  q5: {
    type: "blank",
    accept: ["app shell", "application shell", "appshell", "app-shell"],
    answer: "app shell"
  },
  q6: {
    type: "single",
    correct: "stale",
    answer: "Stale-while-revalidate"
  },
  q7: {
    type: "single",
    correct: "a",
    answer: "install → activate → fetch"
  },
  q8: {
    type: "multi",
    correct: ["a", "b", "d"],
    answer: "Works offline or on poor networks; Can be installed to the home screen; One codebase for many platforms"
  },
  q9: {
    type: "blank",
    accept: ["standalone"],
    answer: "standalone"
  },
  q10: {
    type: "single",
    correct: "false",
    answer: "False — on iPhone, web push works only after the PWA is added to the Home Screen"
  }
};

// Quiz state shared by the functions below
let timerId = null;       // id returned by setInterval
let startTime = null;     // Date.now() when the quiz started
let secondsLeft = QUIZ_TIME_LIMIT;
let quizFinished = false;

/* Format a number of seconds as m:ss */
function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes + ":" + String(seconds).padStart(2, "0");
}

/* Normalize typed answers: lower case, trimmed, single spaces */
function normalize(text) {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

/* Start the quiz: reveal the form and start the countdown */
function startQuiz() {
  const form = document.getElementById("quiz-form");
  const timerBar = document.getElementById("timer-bar");
  const startBtn = document.getElementById("start-btn");

  form.hidden = false;
  timerBar.hidden = false;
  startBtn.hidden = true;

  quizFinished = false;
  secondsLeft = QUIZ_TIME_LIMIT;
  startTime = Date.now();
  updateTimerDisplay();

  // Tick once per second
  timerId = setInterval(function () {
    secondsLeft = QUIZ_TIME_LIMIT - Math.floor((Date.now() - startTime) / 1000);
    if (secondsLeft <= 0) {
      secondsLeft = 0;
      updateTimerDisplay();
      gradeQuiz(true);            // time is up: submit automatically
      return;
    }
    updateTimerDisplay();
  }, 1000);

  // Move keyboard focus to the first question
  document.getElementById("q1-input").focus();
}

/* Show the remaining time; turn red in the last minute */
function updateTimerDisplay() {
  const display = document.getElementById("time-left");
  const timerBar = document.getElementById("timer-bar");
  display.textContent = formatTime(secondsLeft);
  timerBar.classList.toggle("low-time", secondsLeft <= 60);
}

/* Read what the user entered for one question.
   Returns { value, text } where text is a readable version for the table. */
function getUserAnswer(form, id, rule) {
  if (rule.type === "blank") {
    const value = form.elements[id].value;
    return { value: normalize(value), text: value.trim() };
  }

  if (rule.type === "single") {
    const field = form.elements[id];
    // A <select> and a radio group both expose .value
    const value = field.value;
    let text = "";
    if (value) {
      if (field.tagName === "SELECT") {
        text = field.options[field.selectedIndex].text;
      } else {
        const checked = form.querySelector('input[name="' + id + '"]:checked');
        text = checked.parentElement.textContent.trim();
      }
    }
    return { value: value, text: text };
  }

  // "multi": collect every checked checkbox
  const checked = Array.from(form.querySelectorAll('input[name="' + id + '"]:checked'));
  return {
    value: checked.map(function (box) { return box.value; }),
    text: checked.map(function (box) { return box.parentElement.textContent.trim(); }).join("; ")
  };
}

/* Decide whether one answer is correct */
function isCorrect(rule, userValue) {
  if (rule.type === "blank") {
    return rule.accept.indexOf(userValue) !== -1;
  }
  if (rule.type === "single") {
    return userValue === rule.correct;
  }
  // multi: same number of picks and every pick is in the correct list
  return userValue.length === rule.correct.length &&
    userValue.every(function (v) { return rule.correct.indexOf(v) !== -1; });
}

/* Grade the quiz and show the results.
   timeUp = true when called by the timer rather than the Submit button. */
function gradeQuiz(timeUp) {
  if (quizFinished) {
    return;
  }
  quizFinished = true;
  clearInterval(timerId);

  const form = document.getElementById("quiz-form");
  const elapsed = Math.min(QUIZ_TIME_LIMIT, Math.round((Date.now() - startTime) / 1000));
  const rows = [];
  let total = 0;
  let unanswered = 0;

  Object.keys(ANSWER_KEY).forEach(function (id, index) {
    const rule = ANSWER_KEY[id];
    const user = getUserAnswer(form, id, rule);
    const correct = isCorrect(rule, user.value);
    const points = correct ? POINTS_PER_QUESTION : 0;
    total += points;
    if (!user.text) {
      unanswered += 1;
    }

    // Color the question card and add a feedback line under it
    const fieldset = document.getElementById(id + "-box");   // the question card
    fieldset.classList.add(correct ? "correct" : "incorrect");
    const feedback = document.createElement("p");
    feedback.className = "feedback " + (correct ? "correct" : "incorrect");
    feedback.textContent = correct
      ? "✔ Correct (+" + POINTS_PER_QUESTION + ")"
      : "✖ Incorrect. Correct answer: " + rule.answer;
    fieldset.appendChild(feedback);

    rows.push({
      number: index + 1,
      yours: user.text || "(no answer)",
      correct: correct,
      points: points,
      answer: rule.answer
    });
  });

  // Lock the form so answers cannot change after grading
  Array.from(form.elements).forEach(function (el) {
    if (el.id !== "reset-btn") {
      el.disabled = true;
    }
  });

  showResults(total, elapsed, rows, timeUp, unanswered);
}

/* Build the results panel at the top of the quiz */
function showResults(total, elapsed, rows, timeUp, unanswered) {
  const panel = document.getElementById("results");
  const passed = total >= PASSING_SCORE;

  panel.className = "results " + (passed ? "pass" : "fail");
  panel.hidden = false;
  panel.innerHTML = "";

  const banner = document.createElement("p");
  banner.className = "result-banner";
  banner.textContent = passed ? "✔ PASS — well done!" : "✖ FAIL — review the pages and try again.";
  panel.appendChild(banner);

  if (timeUp) {
    const notice = document.createElement("p");
    notice.className = "notice";
    notice.textContent = "Time is up! The quiz was submitted automatically after 10 minutes.";
    panel.appendChild(notice);
  } else if (unanswered > 0) {
    const notice = document.createElement("p");
    notice.className = "notice";
    notice.textContent = unanswered + " question(s) were left blank and scored 0.";
    panel.appendChild(notice);
  }

  // Three summary tiles: score, result, time
  const stats = document.createElement("div");
  stats.className = "result-stats";
  stats.innerHTML =
    '<div class="stat"><span class="stat-label">Total score</span>' +
    '<span class="stat-value">' + total + " / 100</span></div>" +
    '<div class="stat"><span class="stat-label">Result (pass mark ' + PASSING_SCORE + ")</span>" +
    '<span class="stat-value">' + (passed ? "Pass" : "Fail") + "</span></div>" +
    '<div class="stat"><span class="stat-label">Time spent</span>' +
    '<span class="stat-value">' + formatTime(elapsed) + "</span></div>";
  panel.appendChild(stats);

  // Per-question table (stacks into cards on phones via .stack-table)
  const wrap = document.createElement("div");
  wrap.className = "table-wrap";
  const table = document.createElement("table");
  table.className = "stack-table";
  table.innerHTML =
    "<caption>Question-by-question results</caption>" +
    "<thead><tr><th>#</th><th>Your answer</th><th>Result</th>" +
    "<th>Score</th><th>Correct answer</th></tr></thead>";
  const tbody = document.createElement("tbody");

  rows.forEach(function (row) {
    const tr = document.createElement("tr");
    addCell(tr, "#", "Q" + row.number);
    addCell(tr, "Your answer", row.yours);
    const resultCell = addCell(tr, "Result", "");
    const badge = document.createElement("span");
    badge.className = "badge " + (row.correct ? "correct" : "incorrect");
    badge.textContent = row.correct ? "Correct" : "Incorrect";
    resultCell.appendChild(badge);
    const scoreCell = addCell(tr, "Score", row.points + " / " + POINTS_PER_QUESTION);
    scoreCell.classList.add("score-cell", row.correct ? "full" : "zero");
    addCell(tr, "Correct answer", row.answer);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  wrap.appendChild(table);
  panel.appendChild(wrap);

  // Retake button inside the results panel (same action as the bottom one)
  const retake = document.createElement("button");
  retake.type = "button";
  retake.className = "btn";
  retake.textContent = "Retake quiz";
  retake.addEventListener("click", resetQuiz);
  panel.appendChild(retake);

  // Bring the results into view
  panel.scrollIntoView({ behavior: "smooth", block: "start" });
  panel.focus();
}

/* Helper: add a <td> with a data-label (used by the phone layout) */
function addCell(row, label, text) {
  const td = document.createElement("td");
  td.setAttribute("data-label", label);
  td.textContent = text;
  row.appendChild(td);
  return td;
}

/* Retake: clear inputs, colors, feedback, results and the timer */
function resetQuiz() {
  const form = document.getElementById("quiz-form");
  clearInterval(timerId);
  timerId = null;
  quizFinished = false;

  form.reset();                                  // clears every input
  Array.from(form.elements).forEach(function (el) {
    el.disabled = false;
  });
  form.querySelectorAll(".question").forEach(function (q) {
    q.classList.remove("correct", "incorrect");
  });
  form.querySelectorAll(".feedback").forEach(function (p) {
    p.remove();
  });

  const panel = document.getElementById("results");
  panel.hidden = true;
  panel.innerHTML = "";

  // Back to the start screen; the timer restarts when "Start" is pressed
  form.hidden = true;
  document.getElementById("timer-bar").hidden = true;
  document.getElementById("timer-bar").classList.remove("low-time");
  document.getElementById("time-left").textContent = formatTime(QUIZ_TIME_LIMIT);
  const startBtn = document.getElementById("start-btn");
  startBtn.hidden = false;
  startBtn.focus();
}

/* Wire up the quiz buttons (only on quiz.html) */
function initQuiz() {
  const form = document.getElementById("quiz-form");
  if (!form) {
    return;
  }

  document.getElementById("start-btn").addEventListener("click", startQuiz);

  form.addEventListener("submit", function (event) {
    event.preventDefault();                      // stay on the page
    gradeQuiz(false);
  });

  document.getElementById("reset-btn").addEventListener("click", resetQuiz);
}

/* Run when the page has loaded */
document.addEventListener("DOMContentLoaded", function () {
  initMenu();
  initQuiz();
});
