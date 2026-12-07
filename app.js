const puzzle = window.PUZZLE;
const gridEl = document.getElementById("grid");
const listEl = document.getElementById("clue-list");
const acrossTab = document.getElementById("tab-across");
const downTab = document.getElementById("tab-down");
const keycatch = document.getElementById("keycatch");

const rows = puzzle.grid.map((row) => row.split(""));
const height = rows.length;
const width = rows[0].length;
const letters = rows.map((row) => row.map(() => ""));

const saved = loadProgress();
if (saved) {
  saved.forEach((row, r) => {
    if (!letters[r]) return;
    [...row].forEach((ch, c) => {
      if (letters[r][c] !== undefined && /[A-Z]/.test(ch)) letters[r][c] = ch;
    });
  });
}

function cellsFor(entry) {
  if (entry.r == null) return [];
  const cells = [];
  for (let i = 0; i < entry.letters; i += 1) {
    const r = entry.r + (entry.dir === "down" ? i : 0);
    const c = entry.c + (entry.dir === "across" ? i : 0);
    if (!rows[r] || rows[r][c] !== ".") break;
    cells.push([r, c]);
  }
  return cells;
}

const entries = [];
["across", "down"].forEach((dir) => {
  (puzzle[dir] || []).forEach((entry) => {
    entries.push({ ...entry, dir, cells: [] });
  });
});

const starts = [];
entries.forEach((entry) => {
  entry.cells = cellsFor(entry);
  if (!entry.cells.length) return;
  const [r, c] = entry.cells[0];
  let spot = starts.find((item) => item.r === r && item.c === c);
  if (!spot) {
    spot = { r, c };
    starts.push(spot);
  }
});
starts.sort((a, b) => a.r - b.r || a.c - b.c);
const numberAt = new Map();
starts.forEach((spot, index) => numberAt.set(`${spot.r},${spot.c}`, index + 1));
entries.forEach((entry) => {
  if (!entry.cells.length) return;
  const [r, c] = entry.cells[0];
  entry.n = numberAt.get(`${r},${c}`);
});

let direction = "across";
let active = null;
const cellEls = [];

function renderGrid() {
  gridEl.replaceChildren();
  gridEl.classList.add("has-grid");
  gridEl.style.gridTemplateColumns = `repeat(${width}, minmax(0, 1fr))`;
  gridEl.setAttribute("role", "grid");
  gridEl.setAttribute("aria-label", "Crossword");

  rows.forEach((row, r) => {
    cellEls[r] = [];
    row.forEach((kind, c) => {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.setAttribute("role", "gridcell");
      if (kind === "#") {
        cell.classList.add("block");
      } else {
        const num = numberAt.get(`${r},${c}`);
        if (num) {
          const badge = document.createElement("span");
          badge.className = "num";
          badge.textContent = String(num);
          cell.append(badge);
        }
        const letter = document.createElement("span");
        letter.className = "letter";
        letter.textContent = letters[r][c];
        cell.append(letter);
        cell.addEventListener("click", () => selectCell(r, c));
      }
      cellEls[r][c] = cell;
      gridEl.append(cell);
    });
  });
}

function fitPuzzle() {
  const stage = gridEl.closest(".stage");
  const gap = 16;
  const clueMin = Math.min(340, Math.max(220, stage.clientWidth * 0.28));
  const availW = stage.clientWidth - gap - clueMin;
  const availH = stage.clientHeight;
  const cell = Math.max(
    4,
    Math.floor(Math.min((availW - (width + 1)) / width, (availH - (height + 1)) / height))
  );
  const gridW = cell * width + (width + 1);
  const gridH = cell * height + (height + 1);
  gridEl.style.width = `${gridW}px`;
  gridEl.style.height = `${gridH}px`;
  listEl.parentElement.style.height = `${gridH}px`;
}

function entriesIn(dir) {
  const numbered = entries.filter((entry) => entry.dir === dir && entry.n);
  const loose = entries.filter((entry) => entry.dir === dir && !entry.n);
  numbered.sort((a, b) => a.n - b.n);
  return numbered.concat(loose);
}

function renderClues() {
  listEl.replaceChildren();
  listEl.setAttribute("aria-labelledby", direction === "across" ? "tab-across" : "tab-down");
  entriesIn(direction).forEach((entry) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "clue";
    button.setAttribute("aria-pressed", entry === active ? "true" : "false");

    const text = document.createElement("span");
    text.className = "clue-text";
    if (entry.n) {
      const num = document.createElement("span");
      num.className = "clue-num";
      num.textContent = String(entry.n);
      text.append(num);
    }
    text.append(document.createTextNode(entry.clue));
    button.append(text);

    const meta = document.createElement("span");
    meta.className = "clue-meta";
    meta.textContent = `${entry.letters} ${entry.letters === 1 ? "Letter" : "Letters"}`;
    button.append(meta);

    button.addEventListener("click", () => {
      if (!entry.cells.length) {
        active = entry;
        renderClues();
        paint();
        return;
      }
      const next = entry.cells.find(([r, c]) => !letters[r][c]) || entry.cells[0];
      selectCell(next[0], next[1], entry.dir);
    });
    listEl.append(button);
  });
}

function entryAt(r, c, dir) {
  return entries.find((entry) => entry.dir === dir && entry.cells.some(([rr, cc]) => rr === r && cc === c));
}

function selectCell(r, c, dir) {
  const preferred = dir || direction;
  let entry = entryAt(r, c, preferred) || entryAt(r, c, preferred === "across" ? "down" : "across");
  if (!dir && active && active.cells[active.cursor] && active.cells[active.cursor][0] === r && active.cells[active.cursor][1] === c) {
    const other = active.dir === "across" ? "down" : "across";
    const swap = entryAt(r, c, other);
    if (swap) entry = swap;
  }
  if (!entry) return;
  direction = entry.dir;
  active = entry;
  active.cursor = entry.cells.findIndex(([rr, cc]) => rr === r && cc === c);
  acrossTab.setAttribute("aria-selected", direction === "across" ? "true" : "false");
  downTab.setAttribute("aria-selected", direction === "down" ? "true" : "false");
  renderClues();
  paint();
  const button = [...listEl.querySelectorAll(".clue")].find((node) => node.getAttribute("aria-pressed") === "true");
  if (button) button.scrollIntoView({ block: "nearest" });
  keycatch.focus({ preventScroll: true });
}

function paint() {
  for (let r = 0; r < height; r += 1) {
    for (let c = 0; c < width; c += 1) {
      const cell = cellEls[r][c];
      if (!cell || cell.classList.contains("block")) continue;
      cell.classList.remove("in-word", "active");
      const letter = cell.querySelector(".letter");
      if (letter) letter.textContent = letters[r][c];
    }
  }
  if (!active || !active.cells.length) return;
  active.cells.forEach(([r, c], index) => {
    const cell = cellEls[r][c];
    cell.classList.add("in-word");
    if (index === active.cursor) cell.classList.add("active");
  });
}

function move(step) {
  if (!active || !active.cells.length) return;
  const next = active.cursor + step;
  if (next < 0 || next >= active.cells.length) return;
  const [r, c] = active.cells[next];
  selectCell(r, c, active.dir);
}

function typeLetter(char) {
  if (!active || !active.cells.length) return;
  const [r, c] = active.cells[active.cursor];
  letters[r][c] = char.toUpperCase();
  saveProgress();
  if (active.cursor < active.cells.length - 1) move(1);
  else paint();
}

function erase() {
  if (!active || !active.cells.length) return;
  const [r, c] = active.cells[active.cursor];
  if (letters[r][c]) {
    letters[r][c] = "";
    saveProgress();
    paint();
    return;
  }
  if (active.cursor > 0) {
    const [pr, pc] = active.cells[active.cursor - 1];
    letters[pr][pc] = "";
    saveProgress();
    move(-1);
  }
}

function saveProgress() {
  try {
    localStorage.setItem("crossword-progress", JSON.stringify(letters.map((row) => row.join(""))));
  } catch (error) {
    /* private mode can block storage */
  }
}

function loadProgress() {
  try {
    const raw = localStorage.getItem("crossword-progress");
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function setDirection(next) {
  direction = next;
  acrossTab.setAttribute("aria-selected", next === "across" ? "true" : "false");
  downTab.setAttribute("aria-selected", next === "down" ? "true" : "false");
  if (active && active.dir !== next) active = null;
  renderClues();
  paint();
}

acrossTab.addEventListener("click", () => setDirection("across"));
downTab.addEventListener("click", () => setDirection("down"));

keycatch.addEventListener("input", () => {
  const char = keycatch.value.replace(/[^a-z]/gi, "").slice(-1);
  keycatch.value = "";
  if (char) typeLetter(char);
});

document.addEventListener("keydown", (event) => {
  if (!active) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (/^[a-z]$/i.test(event.key)) {
    event.preventDefault();
    typeLetter(event.key);
    keycatch.value = "";
  } else if (event.key === "Backspace") {
    event.preventDefault();
    erase();
  } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    event.preventDefault();
    move(1);
  } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    event.preventDefault();
    move(-1);
  } else if (event.key === " ") {
    event.preventDefault();
    move(1);
  }
});

renderGrid();
renderClues();
paint();
fitPuzzle();
window.addEventListener("resize", fitPuzzle);

document.getElementById("open").addEventListener("click", () => {
  document.getElementById("gate").hidden = true;
  fitPuzzle();
});
