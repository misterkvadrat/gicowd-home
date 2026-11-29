/* Minimal local chess rules for Gicowd's king-and-piece puzzle collection.
   Supports K/Q/R/B/N. No pawns, castling or en-passant are present in this dataset. */
(function (global) {
  'use strict';
  const KING = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const KNIGHT = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
  const ROOK = [[1,0],[-1,0],[0,1],[0,-1]];
  const BISHOP = [[1,1],[1,-1],[-1,1],[-1,-1]];
  const FILES = 'abcdefgh';
  const colorOf = piece => piece === piece.toUpperCase() ? 'w' : 'b';
  const opposite = color => color === 'w' ? 'b' : 'w';
  const inside = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  function squareToIndex(square) {
    if (!/^[a-h][1-8]$/.test(square)) throw new Error('Invalid square: ' + square);
    return (Number(square[1]) - 1) * 8 + FILES.indexOf(square[0]);
  }
  const indexToSquare = index => FILES[index % 8] + (Math.floor(index / 8) + 1);
  function parseFen(fen) {
    const parts = fen.trim().split(/\s+/), rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('Invalid FEN board');
    const board = Array(64).fill(null);
    rows.forEach((row, rowIndex) => {
      let file = 0;
      for (const char of row) {
        if (/^[1-8]$/.test(char)) file += Number(char);
        else {
          if (!'KQRBNkqrbn'.includes(char) || file > 7) throw new Error('Unsupported FEN piece');
          board[(7 - rowIndex) * 8 + file] = char; file++;
        }
      }
      if (file !== 8) throw new Error('Invalid FEN rank');
    });
    return { board, turn: parts[1] === 'b' ? 'b' : 'w' };
  }
  function kingSquare(board, color) { return board.indexOf(color === 'w' ? 'K' : 'k'); }
  function clearPath(board, from, to) {
    const ff = from % 8, fr = Math.floor(from / 8), tf = to % 8, tr = Math.floor(to / 8);
    const df = Math.sign(tf - ff), dr = Math.sign(tr - fr);
    let f = ff + df, r = fr + dr;
    while (f !== tf || r !== tr) {
      if (board[r * 8 + f] !== null) return false;
      f += df; r += dr;
    }
    return true;
  }
  function pieceAttacks(board, from, target) {
    const piece = board[from];
    if (!piece || from === target) return false;
    const type = piece.toUpperCase();
    const df = target % 8 - from % 8;
    const dr = Math.floor(target / 8) - Math.floor(from / 8);
    const adf = Math.abs(df), adr = Math.abs(dr);
    if (type === 'K') return Math.max(adf, adr) === 1;
    if (type === 'N') return (adf === 1 && adr === 2) || (adf === 2 && adr === 1);
    if (type === 'R') return (df === 0 || dr === 0) && clearPath(board, from, target);
    if (type === 'B') return adf === adr && clearPath(board, from, target);
    if (type === 'Q') return (df === 0 || dr === 0 || adf === adr) && clearPath(board, from, target);
    return false;
  }
  function isSquareAttacked(board, target, byColor) {
    for (let from = 0; from < 64; from++) {
      const piece = board[from];
      if (piece && colorOf(piece) === byColor && pieceAttacks(board, from, target)) return true;
    }
    return false;
  }
  function pseudoMoves(board, from) {
    const piece = board[from];
    if (!piece) return [];
    const type = piece.toUpperCase(), color = colorOf(piece);
    const file = from % 8, rank = Math.floor(from / 8), moves = [];
    const add = (f, r) => {
      if (!inside(f, r)) return false;
      const to = r * 8 + f, target = board[to];
      if (target && colorOf(target) === color) return false;
      if (target && target.toUpperCase() === 'K') return false;
      moves.push(to);
      return target === null;
    };
    if (type === 'K' || type === 'N') {
      for (const [df, dr] of (type === 'K' ? KING : KNIGHT)) add(file + df, rank + dr);
      return moves;
    }
    const directions = type === 'Q' ? ROOK.concat(BISHOP) : type === 'R' ? ROOK : type === 'B' ? BISHOP : [];
    for (const [df, dr] of directions) {
      let f = file + df, r = rank + dr;
      while (inside(f, r)) { if (!add(f, r)) break; f += df; r += dr; }
    }
    return moves;
  }
  function makeMove(board, from, to) {
    const next = board.slice(); next[to] = next[from]; next[from] = null; return next;
  }
  function getLegalMoves(board, from, color) {
    const piece = board[from];
    if (!piece || colorOf(piece) !== color) return [];
    return pseudoMoves(board, from).filter(to => {
      const next = makeMove(board, from, to), king = kingSquare(next, color);
      return king !== -1 && !isSquareAttacked(next, king, opposite(color));
    });
  }
  function allLegalMoves(board, color) {
    const result = [];
    for (let from = 0; from < 64; from++) {
      if (board[from] && colorOf(board[from]) === color)
        for (const to of getLegalMoves(board, from, color)) result.push({ from, to });
    }
    return result;
  }
  function isCheckmate(board, color) {
    const king = kingSquare(board, color);
    return king !== -1 && isSquareAttacked(board, king, opposite(color)) && allLegalMoves(board, color).length === 0;
  }
  const toUci = (from, to) => indexToSquare(from) + indexToSquare(to);
  global.GicowdChess = { parseFen, squareToIndex, indexToSquare, colorOf, opposite, kingSquare, isSquareAttacked, getLegalMoves, allLegalMoves, makeMove, isCheckmate, toUci };
})(window);
