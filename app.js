const puzzle = window.PUZZLE || { across: [], down: [], gif: null, gifLabel: "", grid: null };

const gridEl = document.getElementById("grid");
const gifEl = document.getElementById("gif");
const listEl = document.getElementById("clue-list");
const acrossTab = document.getElementById("tab-across");
const downTab = document.getElementById("tab-down");

let direction = "across";
let selectedKey = null;

function lettersLabel(count) {
  if (count == null || count === "") return "";
  const n = Number(count);
  if (!Number.isFinite(n)) return String(count);
  return `${n} ${n === 1 ? "Letter" : "Letters"}`;
}

function renderGrid() {
  gridEl.replaceChildren();
  gridEl.classList.remove("has-grid");
  const rows = puzzle.grid;
  if (!rows || !rows.length) return;

  const width = Math.max(...rows.map((row) => row.length));
  gridEl.classList.add("has-grid");
  gridEl.style.gridTemplateColumns = `repeat(${width}, 1fr)`;
  gridEl.setAttribute("role", "grid");
  gridEl.setAttribute("aria-label", "Crossword grid");

  rows.forEach((row) => {
    for (let x = 0; x < width; x += 1) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.setAttribute("role", "gridcell");
      if ((row[x] || "#") === "#") cell.classList.add("block");
      gridEl.append(cell);
    }
  });
}

function renderGif() {
  gifEl.replaceChildren();
  if (puzzle.gif) {
    const img = document.createElement("img");
    img.src = puzzle.gif;
    img.alt = puzzle.gifLabel || "Solved puzzle";
    gifEl.append(img);
    return;
  }
  gifEl.textContent = puzzle.gifLabel || "";
}

function renderClues() {
  const clues = puzzle[direction] || [];
  listEl.replaceChildren();
  listEl.setAttribute("aria-labelledby", direction === "across" ? "tab-across" : "tab-down");

  clues.forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "clue";
    const key = `${direction}-${index}`;
    button.setAttribute("aria-pressed", key === selectedKey ? "true" : "false");

    const text = document.createElement("span");
    text.className = "clue-text";
    text.textContent = item.clue || "Question";
    button.append(text);

    const metaText = lettersLabel(item.letters);
    if (metaText) {
      const meta = document.createElement("span");
      meta.className = "clue-meta";
      meta.textContent = metaText;
      button.append(meta);
    }

    button.addEventListener("click", () => {
      selectedKey = selectedKey === key ? null : key;
      renderClues();
    });

    listEl.append(button);
  });
}

function setDirection(next) {
  direction = next;
  selectedKey = null;
  acrossTab.setAttribute("aria-selected", next === "across" ? "true" : "false");
  downTab.setAttribute("aria-selected", next === "down" ? "true" : "false");
  renderClues();
}

acrossTab.addEventListener("click", () => setDirection("across"));
downTab.addEventListener("click", () => setDirection("down"));

renderGrid();
renderGif();
renderClues();
