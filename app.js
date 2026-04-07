(function () {
  "use strict";

  /** @type {{ en: string, cs: string }[]} */
  let words = [];

  /** @type {"en-cs" | "cs-en"} */
  let mode = "en-cs";

  /** @type {{ en: string, cs: string } | null} */
  let current = null;

  const els = {
    promptLabel: document.getElementById("prompt-label"),
    promptWord: document.getElementById("prompt-word"),
    input: document.getElementById("answer"),
    feedback: document.getElementById("feedback"),
    checkBtn: document.getElementById("check"),
    nextBtn: document.getElementById("next"),
    modeEnCs: document.getElementById("mode-en-cs"),
    modeCsEn: document.getElementById("mode-cs-en"),
    correct: document.getElementById("stat-correct"),
    total: document.getElementById("stat-total"),
    loadError: document.getElementById("load-error"),
  };

  let correctCount = 0;
  let totalCount = 0;

  function normalize(s) {
    return s
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "");
  }

  /**
   * Accepts multiple correct answers separated by ; or | or /
   * @param {string} expected - from vocabulary
   * @param {string} typed - user input
   */
  function matches(expected, typed) {
    const t = normalize(typed);
    if (!t) return false;
    const parts = expected.split(/[;/|]/).map((p) => normalize(p.trim()));
    return parts.some((p) => p === t);
  }

  function pickRandom() {
    if (words.length === 0) return null;
    const i = Math.floor(Math.random() * words.length);
    return words[i];
  }

  function setMode(next) {
    mode = next;
    els.modeEnCs.setAttribute("aria-pressed", mode === "en-cs" ? "true" : "false");
    els.modeCsEn.setAttribute("aria-pressed", mode === "cs-en" ? "true" : "false");
    showNewWord();
  }

  function showNewWord() {
    els.feedback.classList.remove("visible", "ok", "bad");
    els.feedback.textContent = "";
    els.input.value = "";
    current = pickRandom();
    if (!current) {
      els.promptWord.textContent = "—";
      return;
    }
    if (mode === "en-cs") {
      els.promptLabel.textContent = "Přelož do češtiny";
      els.promptWord.textContent = current.en;
      els.input.placeholder = "Český překlad…";
      els.input.setAttribute("lang", "cs");
      els.input.setAttribute("inputmode", "text");
      els.input.setAttribute("autocapitalize", "off");
    } else {
      els.promptLabel.textContent = "Přelož do angličtiny";
      els.promptWord.textContent = current.cs;
      els.input.placeholder = "Anglický překlad…";
      els.input.setAttribute("lang", "en");
      els.input.setAttribute("inputmode", "text");
      els.input.setAttribute("autocapitalize", "off");
    }
    els.input.focus();
  }

  function check() {
    if (!current || words.length === 0) return;

    const expected = mode === "en-cs" ? current.cs : current.en;
    const ok = matches(expected, els.input.value);

    totalCount += 1;
    if (ok) correctCount += 1;
    els.correct.textContent = String(correctCount);
    els.total.textContent = String(totalCount);

    els.feedback.classList.add("visible", ok ? "ok" : "bad");
    if (ok) {
      els.feedback.textContent = "Správně.";
    } else {
      const show = expected.includes(";") || expected.includes("|") || expected.includes("/")
        ? expected.replace(/\s*[;/|]\s*/g, " nebo ")
        : expected;
      els.feedback.textContent = "Špatně. Správně: " + show;
    }
  }

  async function loadVocabulary() {
    try {
      const res = await fetch("vocabulary.json", { cache: "no-store" });
      if (!res.ok) throw new Error(res.statusText);
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Soubor neobsahuje žádná slovíčka.");
      }
      words = data.filter(
        (w) => w && typeof w.en === "string" && typeof w.cs === "string" && w.en.trim() && w.cs.trim()
      );
      if (words.length === 0) throw new Error("Žádná platná dvojice en/cs.");
      els.loadError.textContent = "";
      showNewWord();
    } catch (e) {
      els.loadError.textContent =
        "Nepodařilo se načíst vocabulary.json. Nahrajte soubor vedle stránky nebo spusťte přes lokální server.";
      console.error(e);
    }
  }

  els.modeEnCs.addEventListener("click", () => setMode("en-cs"));
  els.modeCsEn.addEventListener("click", () => setMode("cs-en"));

  els.checkBtn.addEventListener("click", check);
  els.nextBtn.addEventListener("click", showNewWord);

  els.input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (els.feedback.classList.contains("visible")) {
        showNewWord();
      } else {
        check();
      }
    }
  });

  loadVocabulary();
})();
