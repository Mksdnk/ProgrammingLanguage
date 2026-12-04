"use strict";

const SnakeProfiles = (() => {
  const key = "material-snake.v1";
  const options = {
    mode: ["solo", "arena", "duel"],
    size: ["small", "medium", "large", "endless"],
    speed: ["relaxed", "normal", "fast"],
    palette: ["iris", "moss", "peach", "sky"],
    theme: ["dark", "light", "system"],
    skin: ["soft", "pixel", "pearl"]
  };
  const defaults = { mode: "solo", size: "medium", speed: "normal", palette: "iris", theme: "dark", skin: "soft" };

  function defaultState() {
    return { profiles: [], active: "", opponent: "", guest: { ...defaults }, guestScores: {} };
  }

  function cleanSettings(settings = {}) {
    return Object.fromEntries(Object.entries(defaults).map(([name, fallback]) => [
      name, options[name].includes(settings?.[name]) ? settings[name] : fallback
    ]));
  }

  function cleanScores(scores) {
    return Object.fromEntries(Object.entries(scores || {}).filter(([name, value]) => {
      const [mode, size, speed, extra] = name.split("/");
      return extra === undefined && options.mode.includes(mode) && options.size.includes(size)
        && options.speed.includes(speed) && Number.isSafeInteger(value) && value > 0;
    }));
  }

  function clean(raw) {
    if (!raw || !Array.isArray(raw.profiles)) return defaultState();
    const profiles = raw.profiles.filter(profile =>
      typeof profile?.id === "string" && profile.id && typeof profile.name === "string" && profile.name.trim()
    ).map(profile => ({
      id: profile.id,
      name: profile.name.trim().slice(0, 24),
      settings: cleanSettings(profile.settings),
      scores: cleanScores(profile.scores)
    }));
    return {
      profiles,
      active: profiles.some(profile => profile.id === raw.active) ? raw.active : "",
      opponent: profiles.some(profile => profile.id === raw.opponent && profile.id !== raw.active) ? raw.opponent : "",
      guest: cleanSettings(raw.guest),
      guestScores: cleanScores(raw.guestScores)
    };
  }

  class Store {
    constructor(getStorage = () => globalThis.localStorage) {
      this.available = true;
      this.state = defaultState();
      try {
        this.storage = getStorage();
        const raw = this.storage.getItem(key);
        if (raw) this.state = clean(JSON.parse(raw));
      } catch (error) {
        if (!(error instanceof SyntaxError)) this.available = false;
      }
    }

    save() {
      try {
        this.storage.setItem(key, JSON.stringify(this.state));
        this.available = true;
      } catch {
        this.available = false;
      }
    }

    profile(id) {
      return this.state.profiles.find(profile => profile.id === id);
    }

    get settings() {
      return this.profile(this.state.active)?.settings ?? this.state.guest;
    }

    add(name) {
      const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      this.state.profiles.push({ id, name, settings: { ...this.settings }, scores: {} });
      this.select(id);
    }

    rename(id, name) {
      const profile = this.profile(id);
      if (!profile) return;
      profile.name = name;
      this.save();
    }

    select(id) {
      this.state.active = this.profile(id) ? id : "";
      if (this.state.opponent === id) this.state.opponent = "";
      this.save();
    }

    selectOpponent(id) {
      this.state.opponent = id !== this.state.active && this.profile(id) ? id : "";
      this.save();
    }

    remove(id) {
      this.state.profiles = this.state.profiles.filter(profile => profile.id !== id);
      if (this.state.active === id) this.state.active = "";
      if (this.state.opponent === id) this.state.opponent = "";
      this.save();
    }

    update(name, value) {
      if (!options[name]?.includes(value)) return;
      this.settings[name] = value;
      this.save();
    }

    record(id, category, score) {
      const scores = id ? this.profile(id)?.scores : this.state.guestScores;
      if (!scores || score <= (scores[category] ?? 0)) return;
      scores[category] = score;
      this.save();
    }

    best(id, category) {
      const scores = id ? this.profile(id)?.scores : this.state.guestScores;
      return scores?.[category] ?? 0;
    }

    reset() {
      this.state = defaultState();
      try {
        this.storage.removeItem(key);
        this.available = true;
      } catch {
        this.available = false;
      }
    }
  }

  return { Store, key };
})();
