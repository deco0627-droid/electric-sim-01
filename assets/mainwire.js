/* 주회로 자동 연결: 약 10초 동안 한 가닥씩 잇고, 도중에 어디든 누르면 한 번에 끝낸다.
   index.html · master.html · contest.html · course.html 이 함께 쓴다. */
window.mainWire = (() => {
  let run = null;

  // 이미 이어진 단자끼리는 다시 잇지 않는다
  function pending(all, wires, key = id => id) {
    const up = new Map();
    const find = k => { while (up.has(k)) k = up.get(k); return k; };
    const join = ([a, b]) => {
      const x = find(key(a)), y = find(key(b));
      if (x === y) return false;
      up.set(x, y);
      return true;
    };
    wires.forEach(join);
    return all.filter(join);
  }

  function finish() {
    if (!run) return;
    const { timer, todo, add, button, label, total, say } = run;
    run = null;
    clearInterval(timer);
    todo.forEach(add);
    button.textContent = label;
    say(`주회로 ${total}가닥을 연결했습니다(퓨즈 1차측까지). 제어회로는 직접 연결하세요.`);
  }

  // button: 누른 버튼, todo: 아직 없는 주회로 전선, add: 전선 한 가닥을 넣고 다시 그리는 함수
  function start(button, todo, add, say, time = 10000) {
    if (run) return finish();
    if (!todo.length) return say("주회로는 이미 모두 연결되어 있습니다.");
    run = { todo: [...todo], add, button, say, label: button.textContent, total: todo.length };
    button.textContent = "⏩ 바로 완성";
    const step = () => {
      run.add(run.todo.shift());
      say(`주회로 연결 중… ${run.total - run.todo.length} / ${run.total} (누르면 바로 완성)`);
      if (!run.todo.length) finish();
    };
    run.timer = setInterval(step, time / todo.length);
    step();
  }

  // 배선 중에 무엇을 누르거나 바꾸면 먼저 끝까지 잇는다. 자동 연결 버튼 자신은 '바로 완성'으로만 쓴다
  addEventListener("click", e => {
    if (!run) return;
    if (run.button.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
    finish();
  }, true);
  addEventListener("change", finish, true);

  return { pending, start, finish };
})();
