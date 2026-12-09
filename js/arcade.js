const questions = [
  {
    prompt: "Which charm would light a dark corridor?",
    answers: ["Lumen", "Tider", "Morrow"],
    correct: "Lumen",
  },
  {
    prompt: "Which charm would help you find a lost key?",
    answers: ["Frost", "Seek", "Bramble"],
    correct: "Seek",
  },
  {
    prompt: "Which charm would make a small bell ring?",
    answers: ["Chime", "Cinder", "Drift"],
    correct: "Chime",
  },
  {
    prompt: "Which charm would cool a cup of tea?",
    answers: ["Ember", "Frost", "Glimmer"],
    correct: "Frost",
  },
  {
    prompt: "Which charm would lift a feather into the air?",
    answers: ["Anchor", "Morrow", "Drift"],
    correct: "Drift",
  },
];

const game = document.querySelector("[data-spell-game]");

if (game) {
  const content = game.querySelector("#game-content");
  const scoreDisplay = game.querySelector("#game-score span");
  const progressDisplay = game.querySelector("#game-progress");
  const announcer = game.querySelector("#game-announcer");
  let questionIndex = 0;
  let score = 0;

  function startGame() {
    questionIndex = 0;
    score = 0;
    scoreDisplay.textContent = String(score);
    showQuestion();
  }

  function showQuestion() {
    const question = questions[questionIndex];
    const heading = document.createElement("h2");
    heading.className = "game-question";
    heading.tabIndex = -1;
    heading.textContent = question.prompt;

    const options = document.createElement("div");
    options.className = "spell-options";
    options.setAttribute("role", "group");
    options.setAttribute("aria-label", "Choose a spell");

    for (const answer of question.answers) {
      const button = document.createElement("button");
      button.className = "spell-option";
      button.type = "button";
      button.dataset.answer = answer;
      button.textContent = answer;
      options.append(button);
    }

    content.replaceChildren(heading, options);
    heading.focus();
    progressDisplay.textContent = `Question ${questionIndex + 1} of ${questions.length}`;
    announcer.textContent = `Question ${questionIndex + 1}: ${question.prompt}`;
  }

  function finishGame() {
    const heading = document.createElement("h2");
    heading.className = "game-question";
    heading.tabIndex = -1;
    heading.textContent = "Trial complete.";

    const result = document.createElement("p");
    result.className = "game-result";
    result.textContent = `You matched ${score} of ${questions.length} spells.`;

    const restart = document.createElement("button");
    restart.className = "button button-primary";
    restart.type = "button";
    restart.dataset.action = "start";
    restart.textContent = "Play again";

    content.replaceChildren(heading, result, restart);
    heading.focus();
    progressDisplay.textContent = "Spellbook closed";
    announcer.textContent = result.textContent;
  }

  game.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || !game.contains(button)) return;

    if (button.dataset.action === "start") {
      startGame();
      return;
    }

    if (button.dataset.answer) {
      const question = questions[questionIndex];
      const isCorrect = button.dataset.answer === question.correct;
      if (isCorrect) score += 1;
      scoreDisplay.textContent = String(score);

      const options = game.querySelectorAll("[data-answer]");
      for (const option of options) {
        option.disabled = true;
        if (option.dataset.answer === question.correct) option.classList.add("is-correct");
        if (option === button && !isCorrect) option.classList.add("is-incorrect");
      }

      const feedback = document.createElement("p");
      feedback.className = `spell-feedback ${isCorrect ? "is-correct" : "is-incorrect"}`;
      feedback.textContent = isCorrect ? "Right spell." : `Not quite — ${question.correct} was the right spell.`;

      const next = document.createElement("button");
      next.className = "button button-primary";
      next.type = "button";
      next.dataset.action = "next";
      next.textContent = questionIndex === questions.length - 1 ? "See result" : "Next question";
      content.append(feedback, next);
      next.focus();
      announcer.textContent = feedback.textContent;
      return;
    }

    if (button.dataset.action === "next") {
      questionIndex += 1;
      if (questionIndex === questions.length) {
        finishGame();
      } else {
        showQuestion();
      }
    }
  });
}
