"use strict";

(() => {
  const get = id => document.getElementById(id);
  const canvases = [get("view-1"), get("view-2")];
  const profileDialog = get("profiles");
  const confirmation = get("confirmation");
  const preference = window.matchMedia("(prefers-color-scheme: light)");
  const modeInfo = {
    solo: { name: "Одиночная игра", hint: "Собирай яблоки и обходи свой хвост.", game: SnakeEngine.Solo },
    arena: { name: "Общая арена", hint: "Одна карта, две камеры. Побеждает тот, кто выжил.", game: SnakeArena },
    duel: { name: "Дуэль 1 на 1", hint: "У каждого своё поле. Побеждает тот, кто собрал больше яблок.", game: SnakeDuel }
  };
  const movementKeys = {
    ArrowUp: [0, "up"], ArrowDown: [0, "down"], ArrowLeft: [0, "left"], ArrowRight: [0, "right"],
    KeyW: [1, "up"], KeyS: [1, "down"], KeyA: [1, "left"], KeyD: [1, "right"]
  };

  let store = new SnakeProfiles.Store();
  let match = null;
  let phase = "ready";
  let timer = 0;
  let editingId = "";
  let confirmationAction = null;
  const settings = () => store.settings;
  const category = () => [settings().mode, settings().size, settings().speed].join("/");
  const ids = () => [store.state.active, store.state.opponent];
  const playerName = player => store.profile(ids()[player])?.name || `Игрок ${player + 1}`;

  function applyAppearance() {
    document.body.dataset.palette = settings().palette;
    document.body.dataset.theme = settings().theme === "system"
      ? (preference.matches ? "light" : "dark")
      : settings().theme;
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(document.body).getPropertyValue("--background").trim();
    for (const button of get("palettes").querySelectorAll("[data-palette]")) {
      button.setAttribute("aria-pressed", String(button.dataset.palette === settings().palette));
    }
    get("theme").value = settings().theme;
    get("skin").value = settings().skin;
  }

  function draw() {
    if (!match) return;
    match.views.forEach((view, index) => {
      const snake = view.world.snakes[view.index];
      SnakeRender.draw(canvases[index], view, settings().skin, settings().mode === "arena");
      get(`view-score-${index + 1}`).textContent = snake.score;
      get(`view-name-${index + 1}`).textContent = playerName(index) + (snake.alive ? "" : " · выбыл");
    });
    get("best-score").textContent = store.best(store.state.active, category());
    get("storage-warning").hidden = store.available;
  }

  function overlay(title, detail, action, icon) {
    get("overlay-title").textContent = title;
    get("overlay-detail").textContent = detail;
    get("overlay-play").textContent = action;
    get("overlay-icon").textContent = icon;
    get("overlay").hidden = false;
    get("announcement").textContent = title;
  }

  function syncControls() {
    const two = settings().mode !== "solo";
    const active = store.profile(store.state.active);
    const size = SnakeEngine.sizes[settings().size];
    get("active-name").textContent = active?.name ?? "Гость";
    get("avatar").textContent = (active?.name ?? "Г")[0].toUpperCase();
    get("game-title").textContent = modeInfo[settings().mode].name;
    get("board-label").textContent = size.width === Infinity
      ? size.name
      : `${size.name} · ${size.width} × ${size.height}`;
    get("size").value = settings().size;
    get("speed").value = settings().speed;
    get("boards").classList.toggle("split", two);
    get("second-view").hidden = !two;
    get("controls-2").hidden = !two;
    get("second-profile").hidden = !two;
    get("second-profile-label").hidden = !two;
    get("second-profile").replaceChildren(new Option("Гость", ""), ...store.state.profiles
      .filter(profile => profile.id !== store.state.active)
      .map(profile => new Option(profile.name, profile.id)));
    get("second-profile").value = store.state.opponent;
    for (const button of get("modes").querySelectorAll("[data-mode]")) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === settings().mode));
    }
    applyAppearance();
  }

  function newMatch(seed) {
    return new modeInfo[settings().mode].game(SnakeEngine.sizes[settings().size], seed);
  }

  function prepare() {
    clearTimeout(timer);
    phase = "ready";
    syncControls();
    match = newMatch(18);
    get("play").textContent = "Играть";
    get("pause").textContent = "Пауза";
    get("pause").disabled = true;
    overlay("Готовы к игре?", modeInfo[settings().mode].hint, "Начать игру", "↗");
    draw();
  }

  function schedule() {
    timer = setTimeout(tick, SnakeEngine.speeds[settings().speed]);
  }

  function tick() {
    match.tick();
    match.views.forEach(({ world, index }, player) => {
      store.record(ids()[player], category(), world.snakes[index].score);
    });
    draw();
    if (!match.finished) {
      schedule();
      return;
    }
    phase = "over";
    get("pause").disabled = true;
    get("play").textContent = "Сыграть ещё";
    const scores = match.views.map(view => view.world.snakes[view.index].score);
    if (scores.length === 1) {
      overlay(match.world.full ? "Поле заполнено!" : "Раунд окончен", `Счёт · ${scores[0]}`, "Сыграть ещё", "↻");
      return;
    }
    const winner = match.winner;
    overlay(winner === null ? "Ничья" : `Победа · ${playerName(winner)}`, `Счёт · ${scores.join(" : ")}`, "Сыграть ещё", "↻");
  }

  function start() {
    clearTimeout(timer);
    match = newMatch(Math.floor(Math.random() * 4294967296));
    get("play").textContent = "Заново";
    resume();
    draw();
  }

  function resume() {
    phase = "running";
    get("overlay").hidden = true;
    get("pause").disabled = false;
    get("pause").textContent = "Пауза";
    get("stage").focus({ preventScroll: true });
    get("announcement").textContent = "Игра идёт";
    schedule();
  }

  function pause() {
    if (phase !== "running") return;
    clearTimeout(timer);
    phase = "paused";
    get("pause").textContent = "Продолжить";
    overlay("Пауза", "Нажми пробел или продолжи кнопкой.", "Продолжить", "Ⅱ");
  }

  function togglePause() {
    if (phase === "paused") resume();
    else pause();
  }

  function changeSetting(name, value) {
    store.update(name, value);
    if (["theme", "palette", "skin"].includes(name)) {
      applyAppearance();
      draw();
    } else {
      prepare();
    }
  }

  function clearProfileForm() {
    editingId = "";
    get("profile-form").reset();
    get("profile-submit").textContent = "Создать";
  }

  function confirmationFor(title, detail, action) {
    get("confirm-title").textContent = title;
    get("confirm-detail").textContent = detail;
    confirmationAction = action;
    confirmation.returnValue = "";
    confirmation.showModal();
  }

  function profileButton(text, css, label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = css;
    button.textContent = text;
    if (label) button.setAttribute("aria-label", label);
    button.addEventListener("click", action);
    return button;
  }

  function refreshProfiles() {
    const guest = { id: "", name: "Гость" };
    const list = [guest, ...store.state.profiles].map(profile => {
      const row = document.createElement("li");
      const choose = profileButton("", "choose", "", () => {
        store.select(profile.id);
        clearProfileForm();
        prepare();
        refreshProfiles();
      });
      choose.setAttribute("aria-pressed", String(store.state.active === profile.id));
      const name = document.createElement("span");
      name.textContent = profile.name;
      choose.append(name);
      row.append(choose);
      if (profile.id) {
        row.append(profileButton("Имя", "quiet", `Переименовать ${profile.name}`, () => {
          editingId = profile.id;
          get("profile-name").value = profile.name;
          get("profile-submit").textContent = "Сохранить";
          get("profile-name").focus();
          get("profile-name").select();
        }));
        row.append(profileButton("Удалить", "danger", `Удалить профиль ${profile.name}`, () =>
          confirmationFor("Удалить профиль?", `${profile.name} и рекорды этого профиля будут удалены.`, () => {
            store.remove(profile.id);
            clearProfileForm();
            prepare();
            refreshProfiles();
          })
        ));
      }
      return row;
    });
    get("profile-list").replaceChildren(...list);
  }

  get("profiles-open").addEventListener("click", () => {
    pause();
    refreshProfiles();
    profileDialog.showModal();
  });
  get("profiles-close").addEventListener("click", () => profileDialog.close());
  profileDialog.addEventListener("close", clearProfileForm);
  get("profile-form").addEventListener("submit", event => {
    event.preventDefault();
    const input = get("profile-name");
    const name = input.value.trim();
    if (!name) {
      input.setCustomValidity("Введи имя профиля.");
      input.reportValidity();
      return;
    }
    if (editingId) store.rename(editingId, name);
    else store.add(name);
    clearProfileForm();
    prepare();
    refreshProfiles();
  });
  get("profile-name").addEventListener("input", event => event.target.setCustomValidity(""));
  get("reset-all").addEventListener("click", () =>
    confirmationFor("Удалить данные игры?", "Будут удалены все профили, рекорды и настройки Змейки в этом браузере.", () => {
      store.reset();
      clearProfileForm();
      prepare();
      refreshProfiles();
    })
  );
  confirmation.addEventListener("close", () => {
    const action = confirmationAction;
    confirmationAction = null;
    if (confirmation.returnValue === "delete") action?.();
  });

  for (const field of ["size", "speed", "theme", "skin"]) {
    get(field).addEventListener("change", event => changeSetting(field, event.target.value));
  }
  for (const [group, setting] of [["modes", "mode"], ["palettes", "palette"]]) {
    get(group).addEventListener("click", event => {
      const button = event.target.closest(`[data-${setting}]`);
      if (button && button.dataset[setting] !== settings()[setting]) changeSetting(setting, button.dataset[setting]);
    });
  }
  get("second-profile").addEventListener("change", event => {
    store.selectOpponent(event.target.value);
    prepare();
  });
  get("play").addEventListener("click", start);
  get("overlay-play").addEventListener("click", () => phase === "paused" ? resume() : start());
  get("pause").addEventListener("click", togglePause);
  preference.addEventListener("change", () => { applyAppearance(); draw(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });

  window.addEventListener("storage", event => {
    if (event.key !== null && event.key !== SnakeProfiles.key) return;
    const previous = JSON.stringify({ ids: ids(), settings: settings() });
    store = new SnakeProfiles.Store();
    if (previous === JSON.stringify({ ids: ids(), settings: settings() })) {
      syncControls();
      draw();
    } else {
      prepare();
    }
    if (profileDialog.open) refreshProfiles();
  });

  document.addEventListener("keydown", event => {
    if (profileDialog.open || confirmation.open || event.altKey || event.ctrlKey || event.metaKey
        || event.target.closest?.("input,select,textarea")) return;
    if (event.code === "Space" && !event.repeat && !event.target.closest?.("button")) {
      event.preventDefault();
      if (phase === "ready" || phase === "over") start();
      else togglePause();
      return;
    }
    if (event.code === "Escape") {
      pause();
      return;
    }
    const move = movementKeys[event.code];
    if (phase !== "running" || !move) return;
    event.preventDefault();
    if (!event.repeat) match.turn(...move);
  });

  for (const [player, canvas] of canvases.entries()) {
    const pointers = new Map();
    canvas.addEventListener("pointerdown", event => {
      if (phase !== "running" || event.pointerType === "mouse") return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointerup", event => {
      const point = pointers.get(event.pointerId);
      pointers.delete(event.pointerId);
      if (!point || phase !== "running") return;
      const dx = event.clientX - point.x;
      const dy = event.clientY - point.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return;
      const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
      match.turn(player, direction);
    });
    canvas.addEventListener("pointercancel", event => pointers.delete(event.pointerId));
  }

  const resize = new ResizeObserver(draw);
  canvases.forEach(canvas => resize.observe(canvas));
  prepare();
})();
