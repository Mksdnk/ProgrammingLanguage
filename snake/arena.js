"use strict";

class SnakeArena {
  constructor(board, seed) {
    this.world = new SnakeEngine.World(board, 2, seed);
    this.views = [0, 1].map(index => ({ world: this.world, index, player: index }));
  }

  turn(player, direction) { this.world.turn(player, direction); }
  tick() { this.world.tick(); }
  get finished() { return this.world.full || this.world.snakes.some(snake => !snake.alive); }

  get winner() {
    const [first, second] = this.world.snakes;
    if (first.alive !== second.alive) return first.alive ? 0 : 1;
    if (first.score === second.score) return null;
    return first.score > second.score ? 0 : 1;
  }
}
