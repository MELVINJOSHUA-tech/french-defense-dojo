const svgNamespace = "http://www.w3.org/2000/svg";
const spriteUrl = new URL("./pieces.svg", import.meta.url);
const pieceIds = { k:"king", q:"queen", r:"rook", b:"bishop", n:"knight", p:"pawn" };

export function createPieceElement(piece) {
  const icon = document.createElementNS(svgNamespace, "svg");
  icon.classList.add("chess-piece", piece.color === "w" ? "white-piece" : "black-piece");
  icon.setAttribute("viewBox", "0 0 100 100");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");

  const use = document.createElementNS(svgNamespace, "use");
  use.setAttribute("href", `${spriteUrl}#piece-${pieceIds[piece.type]}`);
  icon.append(use);
  return icon;
}
