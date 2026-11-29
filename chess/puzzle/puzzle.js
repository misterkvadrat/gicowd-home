(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const PIECES = {
    K: ['♔', 'король'], Q: ['♕', 'ферзь'], R: ['♖', 'ладья'], B: ['♗', 'слон'], N: ['♘', 'конь'],
    k: ['♚', 'король'], q: ['♛', 'ферзь'], r: ['♜', 'ладья'], b: ['♝', 'слон'], n: ['♞', 'конь']
  };
  const PIECE_NAMES = { king: 'королём', queen: 'ферзём', rook: 'ладьёй', bishop: 'слоном', knight: 'конём' };
  const STORAGE_KEY = 'gicowd.chess.daily.v1';
  const core = window.GicowdChess;
  let puzzles = [], puzzle = null, puzzleIndex = 0, dailyIndex = 0;
  let board = [], originalBoard = [], turn = 'w', orientation = 'white';
  let selectedSquare = null, legalTargets = [], lastMove = null;
  let solved = false, revealed = false, hintUsed = false, isDaily = true;
  let suppressClick = false, resetTimer = null;
  let progress = loadProgress();

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        solvedIds: Array.isArray(saved.solvedIds) ? saved.solvedIds : [],
        dailySolvedDates: Array.isArray(saved.dailySolvedDates) ? saved.dailySolvedDates : [],
        lastDailyDate: typeof saved.lastDailyDate === 'string' ? saved.lastDailyDate : '',
        streak: Number.isFinite(saved.streak) ? saved.streak : 0
      };
    } catch (_) { return { solvedIds: [], dailySolvedDates: [], lastDailyDate: '', streak: 0 }; }
  }
  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (_) { /* storage may be disabled */ }
    updateStats();
  }
  function utcDateKey(date = new Date()) {
    return [date.getUTCFullYear(), String(date.getUTCMonth() + 1).padStart(2, '0'), String(date.getUTCDate()).padStart(2, '0')].join('-');
  }
  function utcDayOfYear(date = new Date()) {
    const start = Date.UTC(date.getUTCFullYear(), 0, 0);
    return Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / 86400000);
  }
  function currentStreak() {
    if (!progress.lastDailyDate) return 0;
    const today = utcDateKey(), yesterday = utcDateKey(new Date(Date.now() - 86400000));
    return progress.lastDailyDate === today || progress.lastDailyDate === yesterday ? progress.streak : 0;
  }
  function formatDate() {
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date());
  }
  function updateStats() {
    const count = new Set(progress.solvedIds).size;
    $('solved-count').textContent = count;
    $('streak-count').textContent = currentStreak();
    $('progress-fill').value = count;
    $('progress-caption').textContent = count + ' из ' + puzzles.length;
  }
  function setStatus(text) { $('status').textContent = text; }
  function setTurnLabel() {
    $('turn-label').textContent = solved || revealed ? 'Позиция завершена' : 'Ход ' + (turn === 'w' ? 'белых' : 'чёрных');
    $('turn-dot').className = 'turn-dot ' + (turn === 'w' ? 'white' : 'black');
  }
  function displaySquares() {
    const result = [];
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const file = orientation === 'white' ? col : 7 - col;
      const rank = orientation === 'white' ? 7 - row : row;
      result.push(rank * 8 + file);
    }
    return result;
  }
  function squareLabel(index) {
    const piece = board[index], coord = core.indexToSquare(index);
    if (!piece) return coord;
    const name = PIECES[piece][1];
    return coord + ', ' + (core.colorOf(piece) === 'w' ? 'белый ' : 'чёрный ') + name;
  }
  function renderBoard() {
    const host = $('board');
    host.replaceChildren();
    for (const index of displaySquares()) {
      const file = index % 8, rank = Math.floor(index / 8);
      const square = document.createElement('button');
      square.type = 'button';
      square.className = 'square ' + ((file + rank) % 2 === 0 ? 'dark' : 'light');
      square.dataset.index = String(index);
      square.setAttribute('aria-label', squareLabel(index));
      square.setAttribute('aria-pressed', selectedSquare === index ? 'true' : 'false');
      if (selectedSquare === index) square.classList.add('selected');
      if (legalTargets.includes(index)) {
        square.classList.add('legal');
        if (board[index]) square.classList.add('capture');
      }
      if (lastMove && index === lastMove.from) square.classList.add('last-from');
      if (lastMove && index === lastMove.to) square.classList.add('last-to');
      if (puzzle && revealed && index === core.squareToIndex(puzzle.solutionUci[0].slice(0, 2))) square.classList.add('hint-square');
      const piece = board[index];
      if (piece) {
        const span = document.createElement('span');
        span.className = 'piece ' + (core.colorOf(piece) === 'w' ? 'white' : 'black');
        span.textContent = PIECES[piece][0];
        span.setAttribute('aria-hidden', 'true');
        square.append(span);
        square.draggable = !solved && !revealed && resetTimer === null && core.colorOf(piece) === turn;
      }
      if (file === (orientation === 'white' ? 0 : 7)) {
        const rankLabel = document.createElement('span');
        rankLabel.className = 'coord rank'; rankLabel.textContent = String(rank + 1); square.append(rankLabel);
      }
      if (rank === (orientation === 'white' ? 0 : 7)) {
        const fileLabel = document.createElement('span');
        fileLabel.className = 'coord file'; fileLabel.textContent = 'abcdefgh'[file]; square.append(fileLabel);
      }
      square.addEventListener('click', () => handleSquareClick(index));
      square.addEventListener('dragstart', event => {
        if (!square.draggable || resetTimer !== null) { event.preventDefault(); return; }
        selectedSquare = index;
        legalTargets = core.getLegalMoves(board, index, turn);
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(index));
      });
      square.addEventListener('dragover', event => { if (selectedSquare !== null && resetTimer === null) event.preventDefault(); });
      square.addEventListener('drop', event => {
        event.preventDefault();
        const raw = event.dataTransfer.getData('text/plain');
        const from = raw === '' ? selectedSquare : Number(raw);
        if (Number.isInteger(from) && from !== null) {
          suppressClick = true;
          handleMove(from, index);
          setTimeout(() => { suppressClick = false; }, 0);
        }
      });
      square.addEventListener('dragend', () => {
        if (!solved && !revealed && resetTimer === null) { selectedSquare = null; legalTargets = []; renderBoard(); }
      });
      host.append(square);
    }
    setTurnLabel();
  }
  function handleSquareClick(index) {
    if (suppressClick || solved || revealed || resetTimer !== null) return;
    if (selectedSquare !== null && legalTargets.includes(index)) { handleMove(selectedSquare, index); return; }
    const piece = board[index];
    if (piece && core.colorOf(piece) === turn) {
      selectedSquare = index;
      legalTargets = core.getLegalMoves(board, index, turn);
      renderBoard();
      setStatus(legalTargets.length ? 'Выбери клетку назначения.' : 'У этой фигуры нет доступных ходов.');
      return;
    }
    selectedSquare = null; legalTargets = []; renderBoard();
  }
  function clearResetTimer() {
    if (resetTimer !== null) { clearTimeout(resetTimer); resetTimer = null; }
  }
  function handleMove(from, to) {
    if (solved || revealed || !puzzle || resetTimer !== null) return;
    const legal = core.getLegalMoves(board, from, turn);
    if (!legal.includes(to)) {
      selectedSquare = null; legalTargets = []; renderBoard();
      setStatus('Такой ход невозможен. Попробуй ещё.'); return;
    }
    const before = board.slice(), mover = turn;
    const next = core.makeMove(board, from, to);
    const mate = core.isCheckmate(next, core.opposite(mover));
    const expected = core.toUci(from, to) === puzzle.solutionUci[0];
    selectedSquare = null; legalTargets = []; board = next; lastMove = { from, to }; renderBoard();
    if (mate && expected) {
      solved = true; recordSolved();
      $('result-panel').hidden = false; $('result-mark').textContent = '✓';
      $('result-title').textContent = 'Мат!'; $('result-detail').textContent = 'Красиво. ' + puzzle.solutionSan[0];
      setStatus('Отлично! Задача решена.'); updateControls(); return;
    }
    if (mate && !expected) {
      board = before; lastMove = null; renderBoard();
      setStatus('В этой позиции есть другой матующий ход. Напиши нам об ошибке в задаче.'); return;
    }
    setStatus('Не мат. Попробуй ещё.');
    resetTimer = setTimeout(() => {
      board = before; lastMove = null; resetTimer = null; renderBoard();
    }, 850);
  }
  function recordSolved() {
    if (!progress.solvedIds.includes(puzzle.id)) progress.solvedIds.push(puzzle.id);
    if (isDaily) {
      const today = utcDateKey();
      if (!progress.dailySolvedDates.includes(today)) {
        const yesterday = utcDateKey(new Date(Date.now() - 86400000));
        progress.streak = progress.lastDailyDate === yesterday ? progress.streak + 1 : 1;
        progress.lastDailyDate = today; progress.dailySolvedDates.push(today);
        if (progress.dailySolvedDates.length > 400) progress.dailySolvedDates = progress.dailySolvedDates.slice(-400);
      }
    }
    saveProgress();
  }
  function updateControls() {
    $('hint-button').disabled = solved || revealed || hintUsed;
    $('solution-button').disabled = solved || revealed;
    $('next-button').disabled = false;
    $('today-button').hidden = isDaily;
    $('hint-panel').hidden = !hintUsed;
    $('result-panel').hidden = !(solved || revealed);
  }
  function loadPuzzle(index, daily = false) {
    clearResetTimer();
    puzzleIndex = (index + puzzles.length) % puzzles.length;
    puzzle = puzzles[puzzleIndex]; isDaily = daily;
    const parsed = core.parseFen(puzzle.fen);
    board = parsed.board; originalBoard = parsed.board.slice(); turn = parsed.turn; orientation = turn === 'w' ? 'white' : 'black';
    selectedSquare = null; legalTargets = []; lastMove = null;
    solved = false; revealed = false; hintUsed = false;
    $('puzzle-number').textContent = (puzzleIndex + 1) + ' / ' + puzzles.length;
    $('puzzle-kind').textContent = isDaily ? 'DAILY CHALLENGE' : 'PRACTICE';
    $('date-label').textContent = isDaily ? formatDate().toUpperCase() : 'PRACTICE · #' + (puzzleIndex + 1);
    $('hint-panel').hidden = true; $('result-panel').hidden = true; $('hint-text').textContent = '';
    if (isDaily && progress.dailySolvedDates.includes(utcDateKey())) {
      const from = core.squareToIndex(puzzle.solutionUci[0].slice(0, 2));
      const to = core.squareToIndex(puzzle.solutionUci[0].slice(2, 4));
      board = core.makeMove(board, from, to); lastMove = { from, to }; solved = true;
      $('result-panel').hidden = false; $('result-mark').textContent = '✓';
      $('result-title').textContent = 'Уже решено';
      $('result-detail').textContent = 'Задача дня закрыта. Возвращайся завтра или решай другие.';
      setStatus('Сегодняшняя задача уже решена.');
    } else setStatus('Найди мат одним ходом.');
    renderBoard(); updateControls();
  }
  function showHint() {
    if (!puzzle || solved || revealed || hintUsed) return;
    hintUsed = true;
    $('hint-text').textContent = 'Мат ставится ' + (PIECE_NAMES[puzzle.attackingPiece] || 'фигурой') + '.';
    $('hint-panel').hidden = false; $('hint-button').disabled = true; setStatus('Подсказка открыта.');
  }
  function showSolution() {
    if (!puzzle || solved || revealed) return;
    clearResetTimer();
    board = originalBoard.slice();
    const from = core.squareToIndex(puzzle.solutionUci[0].slice(0, 2));
    const to = core.squareToIndex(puzzle.solutionUci[0].slice(2, 4));
    board = core.makeMove(board, from, to); lastMove = { from, to }; revealed = true;
    selectedSquare = null; legalTargets = []; renderBoard();
    $('result-panel').hidden = false; $('result-mark').textContent = '↗';
    $('result-title').textContent = 'Решение'; $('result-detail').textContent = puzzle.solutionSan[0];
    setStatus('Решение показано. Эта задача не засчитывается в серию.'); updateControls();
  }
  function goNext() { loadPuzzle(puzzleIndex + 1, false); }
  function goToday() { loadPuzzle(dailyIndex, true); }
  function initTheme() {
    const root = document.documentElement;
    try { const saved = localStorage.getItem('gicowd.theme'); if (saved === 'dark' || saved === 'light') root.dataset.theme = saved; } catch (_) {}
    $('theme-toggle').addEventListener('click', () => {
      const current = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const next = current === 'dark' ? 'light' : 'dark'; root.dataset.theme = next;
      try { localStorage.setItem('gicowd.theme', next); } catch (_) {}
    });
  }
  function initAmbient() {
    let frame = 0;
    document.addEventListener('pointermove', event => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--pointer-x', event.clientX + 'px');
        document.documentElement.style.setProperty('--pointer-y', event.clientY + 'px'); frame = 0;
      });
    }, { passive: true });
  }
  async function init() {
    initTheme(); initAmbient();
    $('hint-button').addEventListener('click', showHint);
    $('solution-button').addEventListener('click', showSolution);
    $('next-button').addEventListener('click', goNext);
    $('today-button').addEventListener('click', goToday);
    try {
      const response = await fetch('../data/puzzles-365.json', { cache: 'force-cache' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (!Array.isArray(data.puzzles) || data.puzzles.length !== 365) throw new Error('Invalid puzzle dataset');
      puzzles = data.puzzles;
      dailyIndex = (utcDayOfYear() - 1) % puzzles.length;
      updateStats(); loadPuzzle(dailyIndex, true);
      $('app').setAttribute('aria-busy', 'false');
    } catch (error) {
      console.error(error);
      $('status').textContent = 'Не удалось загрузить задачи. Проверь, что папка /chess/data/ загружена вместе со страницей.';
      $('turn-label').textContent = 'Нет данных'; $('app').setAttribute('aria-busy', 'false');
    }
  }
  init();
})();
