"use strict";

const SnakeEngine = (() => {
  const sizes = {
    small: { width: 18, height: 15, name: "Компактное поле" },
    medium: { width: 28, height: 22, name: "Обычное поле" },
    large: { width: 42, height: 32, name: "Большое поле" },
    endless: { width: Infinity, height: Infinity, name: "Бесконечное поле" }
  };
  const speeds = { relaxed: 180, normal: 125, fast: 84 };
  const directions = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };
  const location = ({ x, y }) => `${x},${y}`;
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });

  function randomFor(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function spawn(board, slot, count) {
    const endless = !Number.isFinite(board.width);
    const x = endless ? (slot === 0 ? -5 : 5) : Math.floor(board.width * (slot === 0 ? .29 : .71));
    const y = endless ? (count === 1 ? 0 : slot === 0 ? -4 : 4)
      : Math.floor(board.height * (count === 1 ? .5 : slot === 0 ? .32 : .68));
    const direction = slot === 0 ? directions.right : directions.left;
    return {
      body: Array.from({ length: 3 }, (_, index) => ({ x: x - direction.x * index, y })),
      direction, turns: [], score: 0, ticks: 0, alive: true
    };
  }

  class World {
    constructor(board, count, seed) {
      this.board = board;
      this.endless = !Number.isFinite(board.width);
      this.random = randomFor(seed);
      this.snakes = Array.from({ length: count }, (_, slot) => spawn(board, slot, count));
      this.food = new Map();
      this.full = false;
      this.refill();
    }

    turn(slot, name) {
      const snake = this.snakes[slot];
      const direction = directions[name];
      if (!snake?.alive || !direction || snake.turns.length === 2) return;
      const last = snake.turns.at(-1) ?? snake.direction;
      if (direction.x !== last.x && direction.y !== last.y) snake.turns.push(direction);
    }

    outside({ x, y }) {
      return !this.endless && (x < 0 || y < 0 || x >= this.board.width || y >= this.board.height);
    }

    tick() {
      const occupancy = new Set(this.snakes.flatMap(snake => snake.body.map(location)));
      const moves = this.snakes.filter(snake => snake.alive).map(snake => {
        snake.direction = snake.turns.shift() ?? snake.direction;
        const head = add(snake.body[0], snake.direction);
        const key = location(head);
        const grows = this.food.has(key);
        if (!grows) occupancy.delete(location(snake.body.at(-1)));
        return { snake, head, key, grows };
      });
      for (const move of moves) {
        const { snake, head, key, grows } = move;
        const headCollision = moves.some(other => other !== move && other.key === key);
        if (this.outside(head) || occupancy.has(key) || headCollision) {
          snake.alive = false;
          continue;
        }
        snake.body.unshift(head);
        snake.ticks++;
        if (grows) {
          this.food.delete(key);
          snake.score++;
        } else {
          snake.body.pop();
        }
      }
      this.refill();
    }

    refill() {
      const living = this.snakes.filter(snake => snake.alive);
      if (living.length === 0) return;
      const targets = this.endless ? 4 : this.snakes.length;
      if (!this.endless && this.food.size >= targets) return;
      const occupied = new Set(this.snakes.flatMap(snake => snake.body.map(location)));
      const available = point => !occupied.has(location(point)) && !this.food.has(location(point));

      if (!this.endless) {
        const open = [];
        for (let y = 0; y < this.board.height; y++) {
          for (let x = 0; x < this.board.width; x++) {
            if (available({ x, y })) open.push({ x, y });
          }
        }
        while (this.food.size < targets && open.length) {
          const [point] = open.splice(Math.floor(this.random() * open.length), 1);
          this.food.set(location(point), point);
        }
        this.full = this.food.size === 0 && open.length === 0;
        return;
      }

      const distance = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
      const heads = living.map(snake => snake.body[0]);
      for (const [key, point] of this.food) {
        if (heads.every(head => distance(head, point) > 34)) this.food.delete(key);
      }
      for (const head of heads) {
        let nearby = [...this.food.values()].filter(point => distance(head, point) <= 11).length;
        for (let attempt = 0; nearby < targets && attempt < 96; attempt++) {
          const offset = { x: Math.floor(this.random() * 19) - 9, y: Math.floor(this.random() * 19) - 9 };
          const point = add(head, offset);
          if (distance(head, point) < 3 || !available(point)) continue;
          this.food.set(location(point), point);
          nearby++;
        }
      }
    }
  }

  class Solo {
    constructor(board, seed) {
      this.world = new World(board, 1, seed);
      this.views = [{ world: this.world, index: 0, player: 0 }];
    }

    turn(player, direction) {
      if (player === 0) this.world.turn(0, direction);
    }

    tick() { this.world.tick(); }
    get finished() { return !this.world.snakes[0].alive || this.world.full; }
    get winner() { return null; }
  }

  return { sizes, speeds, directions, World, Solo };
})();
