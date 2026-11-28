import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";
import { families } from "./data/families.js";
import { variations } from "./data/variations.js";

const $ = (selector) => document.querySelector(selector);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const state = {
  family: "advance",
  variation: variations[0],
  ply: 0,
  chess: new Chess(),
  flipped: false,
  selected: null,
  legal: [],
  studied: new Set(JSON.parse(localStorage.getItem("french-dojo-studied") || "[]")),
};

const pieceGlyph = {
  wK:"♔", wQ:"♕", wR:"♖", wB:"♗", wN:"♘", wP:"♙",
  bK:"♚", bQ:"♛", bR:"♜", bB:"♝", bN:"♞", bP:"♟"
};

function resetToVariation(variation) {
  state.variation = variation;
  state.ply = 0;
  state.chess = new Chess();
  state.selected = null;
  renderStudy();
}

function applyMoves(moves) {
  state.chess.reset();
  for (const san of moves) {
    const move = state.chess.move(san);
    if (!move) throw new Error(`Illegal SAN: ${san}`);
  }
}

function showVariation(variation) {
  resetToVariation(variation);
  $("#hero").classList.add("hidden");
  $("#library").classList.add("hidden");
  $("#progressSection").classList.add("hidden");
  $("#studyLayout").classList.remove("hidden");
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.remove("active"));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderFamilyTabs() {
  const tabs = $("#familyTabs");
  tabs.replaceChildren();
  families.forEach((family) => {
    const count = variations.filter((item) => item.family === family.id).length;
    const tab = el("button", `family-tab ${family.id === state.family ? "active" : ""}`);
    tab.type = "button";
    tab.dataset.family = family.id;
    tab.append(el("strong", "", family.name), el("small", "", `${family.eco} · ${count} studies`));
    tab.addEventListener("click", () => {
      state.family = family.id;
      renderFamilyTabs();
      renderLibrary();
    });
    tabs.append(tab);
  });
}

function renderLibrary() {
  const query = $("#searchInput").value.trim().toLowerCase();
  const difficulty = $("#difficultyFilter").value;
  const grid = $("#variationGrid");
  grid.replaceChildren();
  const items = variations.filter((item) => {
    if (item.family !== state.family) return false;
    if (difficulty !== "all" && item.difficulty !== difficulty) return false;
    return !query || `${item.name} ${item.eco}`.toLowerCase().includes(query);
  });
  items.forEach((item, index) => {
    const card = el("article", "variation-card");
    card.append(el("div", "card-index", String(index + 1).padStart(2, "0")));
    card.append(el("span", "eco-tag", item.eco));
    card.append(el("h3", "", item.name));
    card.append(el("p", "", item.idea));
    const footer = el("div", "card-footer");
    footer.append(el("span", `difficulty ${item.difficulty}`, item.difficulty));
    const study = el("button", "study-button", "Study →");
    study.addEventListener("click", () => showVariation(item));
    footer.append(study);
    card.append(footer);
    card.addEventListener("dblclick", () => showVariation(item));
    grid.append(card);
  });
  if (!items.length) {
    const empty = el("p", "empty-state", "No variations match this filter.");
    grid.append(empty);
  }
}

function renderStudy() {
  const variation = state.variation;
  const family = families.find((item) => item.id === variation.family);
  $("#studyFamily").textContent = family.name;
  $("#studyName").textContent = variation.name;
  $("#studyEco").textContent = variation.eco;
  $("#studyDifficulty").textContent = variation.difficulty;
  $("#markStudied").textContent = state.studied.has(variation.id) ? "Studied ✓" : "Mark as studied";
  renderMoveList();
  renderBoard();
  renderCoach("coach");
  renderAlternatives();
  $("#positionLabel").textContent = state.ply === 0 ? "Starting position" : `Move ${Math.ceil(state.ply / 2)} · ${state.ply % 2 ? "Black" : "White"} to move`;
}

function renderMoveList() {
  const list = $("#moveList");
  list.replaceChildren();
  const row = el("div", "move-row");
  row.append(el("button", "move-index mainline-active", "Start"));
  row.addEventListener("click", () => goToPly(0));
  list.append(row);
  for (let i = 0; i < state.variation.moves.length; i += 2) {
    const moveRow = el("div", "move-row");
    moveRow.append(el("span", "move-number", `${i / 2 + 1}.`));
    [i, i + 1].forEach((index) => {
      if (index >= state.variation.moves.length) return;
      const move = el("button", `move-token ${index < state.ply ? "played" : ""}`, state.variation.moves[index]);
      move.addEventListener("click", () => goToPly(index + 1));
      moveRow.append(move);
    });
    list.append(moveRow);
  }
}

function goToPly(ply) {
  state.ply = Math.max(0, Math.min(ply, state.variation.moves.length));
  state.chess = new Chess();
  for (let i = 0; i < state.ply; i++) state.chess.move(state.variation.moves[i]);
  state.selected = null;
  renderStudy();
}

function renderBoard() {
  const board = $("#chessboard");
  board.replaceChildren();
  const position = state.chess.board();
  const ranks = state.flipped ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
  const files = state.flipped ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
  const history = state.chess.history({ verbose:true });
  const last = history.at(-1);
  let checkSquare = null;
  if (state.chess.isCheck()) {
    const turn = state.chess.turn();
    for (const rank of ranks) for (const file of files) {
      const piece = position[rank][file];
      if (piece && piece.color === turn && piece.type === "k") checkSquare = `${"abcdefgh"[file]}${8 - rank}`;
    }
  }
  files.forEach((fileIndex) => {
    if (!state.flipped) board.setAttribute("data-files", "abcdefgh");
  });
  for (const rank of ranks) {
    for (const file of files) {
      const squareName = `${"abcdefgh"[file]}${8 - rank}`;
      const piece = position[rank][file];
      const square = el("button", `square ${(rank + file) % 2 ? "dark" : "light"}`);
      square.setAttribute("role", "gridcell");
      square.setAttribute("aria-label", piece ? `${squareName} ${piece.color === "w" ? "white" : "black"} ${piece.type}` : squareName);
      if (state.selected === squareName) square.classList.add("selected");
      if (last && (last.from === squareName || last.to === squareName)) square.classList.add("last-move");
      if (checkSquare === squareName) square.classList.add("in-check");
      if (state.legal.includes(squareName)) square.classList.add(piece ? "capture" : "legal");
      if (piece) {
        const pieceNode = el("span", `chess-piece ${piece.color === "w" ? "white-piece" : "black-piece"}`, pieceGlyph[`${piece.color}${piece.type.toUpperCase()}`]);
        square.append(pieceNode);
      }
      if (rank === (state.flipped ? 0 : 7)) {
        square.append(el("span", "coordinate file-coordinate", "abcdefgh"[file]));
      }
      if (file === (state.flipped ? 7 : 0)) {
        square.append(el("span", "coordinate rank-coordinate", String(8 - rank)));
      }
      square.addEventListener("click", () => handleSquare(squareName));
      board.append(square);
    }
  }
}

function handleSquare(square) {
  const piece = state.chess.get(square);
  if (state.selected) {
    const move = state.chess.moves({ square: state.selected, verbose:true }).find((item) => item.to === square);
    if (move) {
      try {
        state.chess.move(move);
        state.ply = state.variation.moves.findIndex((san, index) => index >= state.ply && san === move.san);
        if (state.ply < 0) state.ply = state.chess.history().length;
        else state.ply += 1;
        state.selected = null;
        state.legal = [];
        renderStudy();
        return;
      } catch (_) {}
    }
  }
  if (piece && piece.color === state.chess.turn()) {
    state.selected = square;
    state.legal = state.chess.moves({ square, verbose:true }).map((item) => item.to);
  } else {
    state.selected = null;
    state.legal = [];
  }
  renderBoard();
}

function renderCoach(tab) {
  document.querySelectorAll(".coach-tab").forEach((button) => button.classList.toggle("active", button.dataset.tab === tab));
  const panel = $("#coachContent");
  panel.replaceChildren();
  const v = state.variation;
  if (tab === "coach") {
    panel.append(sectionText("Opening idea", v.idea));
    panel.append(sectionText("Key motifs", v.motifs));
    panel.append(sectionText("Common mistake", v.mistakes));
  } else if (tab === "plans") {
    panel.append(sectionText("White's plan", v.white));
    panel.append(sectionText("Black's plan", v.black));
    panel.append(sectionText("Middlegame", v.middlegame));
  } else {
    panel.append(sectionText("FEN", state.chess.fen()));
    panel.append(sectionText("PGN", state.chess.pgn() || "No moves played"));
  }
}

function sectionText(title, text) {
  const box = el("div", "coach-section");
  box.append(el("h3", "", title), el("p", "", text));
  return box;
}

function renderAlternatives() {
  const list = $("#alternativeList");
  list.replaceChildren();
  list.append(el("p", "eyebrow", "Alternative continuations"));
  if (!state.variation.alternatives.length) {
    list.append(el("p", "alt-empty", "No separate line is included in this study entry."));
    return;
  }
  state.variation.alternatives.forEach((alternative) => {
    const button = el("button", "alternative");
    button.append(el("strong", "", alternative.label), el("span", "", alternative.eco));
    button.addEventListener("click", () => {
      const alt = { ...state.variation, name: alternative.label, eco: alternative.eco, moves: alternative.moves };
      resetToVariation(alt);
    });
    list.append(button);
  });
}

function renderProgress() {
  const summary = $("#progressSummary");
  summary.replaceChildren();
  const percent = Math.round(state.studied.size / variations.length * 100);
  summary.append(el("div", "progress-ring", `${percent}%`));
  summary.append(el("div", "progress-copy"));
  summary.firstElementChild?.nextElementSibling?.append(
    el("h3", "", `${state.studied.size} of ${variations.length} variations studied`),
    el("p", "", "Mark lines after you can explain their pawn break and identify the critical position.")
  );
  const grid = $("#progressGrid");
  grid.replaceChildren();
  families.forEach((family) => {
    const familyItems = variations.filter((item) => item.family === family.id);
    const done = familyItems.filter((item) => state.studied.has(item.id)).length;
    const card = el("article", "progress-card");
    card.append(el("span", "eco-tag", family.eco), el("h3", "", family.name), el("p", "", `${done} / ${familyItems.length} studied`));
    grid.append(card);
  });
}

function showView(view) {
  $("#hero").classList.toggle("hidden", view !== "library");
  $("#library").classList.toggle("hidden", view !== "library");
  $("#studyLayout").classList.toggle("hidden", view === "library" || view === "progress");
  $("#progressSection").classList.toggle("hidden", view !== "progress");
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  if (view === "progress") renderProgress();
  window.scrollTo({ top: 0, behavior:"smooth" });
}

$("#searchInput").addEventListener("input", renderLibrary);
$("#difficultyFilter").addEventListener("change", renderLibrary);
$("#beginStudy").addEventListener("click", () => showVariation(variations[0]));
$("#openLibrary").addEventListener("click", () => {
  $("#library").scrollIntoView({ behavior:"smooth" });
});
$("#brandButton").addEventListener("click", () => showView("library"));
$("#backToLibrary").addEventListener("click", () => showView("library"));
$("#prevButton").addEventListener("click", () => goToPly(state.ply - 1));
$("#nextButton").addEventListener("click", () => goToPly(state.ply + 1));
$("#resetButton").addEventListener("click", () => goToPly(0));
$("#flipButton").addEventListener("click", () => { state.flipped = !state.flipped; renderBoard(); });
$("#markStudied").addEventListener("click", () => {
  const id = state.variation.id;
  if (state.studied.has(id)) state.studied.delete(id); else state.studied.add(id);
  localStorage.setItem("french-dojo-studied", JSON.stringify([...state.studied]));
  $("#markStudied").textContent = state.studied.has(id) ? "Studied ✓" : "Mark as studied";
});
document.querySelectorAll(".nav-link").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll(".coach-tab").forEach((button) => button.addEventListener("click", () => renderCoach(button.dataset.tab)));

renderFamilyTabs();
renderLibrary();
