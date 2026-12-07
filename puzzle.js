// Puzzle content goes here. There isn't any yet, so the page
// shows the layout placeholders from the design.
//
// When the puzzle exists, replace the clue lists:
//   { clue: "Birthday greeting", letters: 5 }
// Set `gif` to an image or gif URL to fill the panel under the grid.
// Set `grid` to rows of cells — "#" for a block, " " for an empty square.

const placeholder = () => ({ clue: "Question", letters: 5 });

window.PUZZLE = {
  gif: null,
  gifLabel: "happy birthdat gif",
  grid: null,
  across: Array.from({ length: 11 }, placeholder),
  down: Array.from({ length: 11 }, placeholder),
};
