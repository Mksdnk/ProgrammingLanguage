"use strict";

class SnakeDuel {
  constructor(board, seed) {
    this.views = [0, 1].map(player => ({ world: new SnakeEngine.World(board, 1, seed), index: 0, player }));
  }

  turn(player, direction) { this.views[player]?.world.turn(0, direction); }

  tick() {
    for (const { world } of this.views) {
      if (!world.full) world.tick();
    }
  }

  get finished() {
    return this.views.every(({ world }) => world.full || !world.snakes[0].alive);
  }

  get winner() {
    const [first, second] = this.views.map(({ world }) => world.snakes[0]);
    if (first.score !== second.score) return first.score > second.score ? 0 : 1;
    if (first.ticks === second.ticks) return null;
    return first.ticks > second.ticks ? 0 : 1;
  }
}
