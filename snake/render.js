"use strict";

const SnakeRender = (() => {
  const tokens = ["board", "grid", "wall", "food", "accent", "second"];
  const colorVariables = () => getComputedStyle(document.body);

  function camera({ world, index }, width, height, shared) {
    if (!world.endless && !shared) {
      const cell = Math.min((width - 20) / world.board.width, (height - 30) / world.board.height, 27);
      return { cell, x: (width - world.board.width * cell) / 2, y: (height - world.board.height * cell) / 2 };
    }
    const cell = Math.max(8, Math.min(25, width / (shared ? 16 : 26), height / 15));
    const head = world.snakes[index].body[0];
    return { cell, x: width / 2 - (head.x + .5) * cell, y: height / 2 - (head.y + .5) * cell };
  }

  function grid(ctx, view, width, height, colors, camera) {
    const { cell, x, y } = camera;
    const { world } = view;
    const left = world.endless ? 0 : Math.max(0, x);
    const right = world.endless ? width : Math.min(width, x + world.board.width * cell);
    const top = world.endless ? 0 : Math.max(0, y);
    const bottom = world.endless ? height : Math.min(height, y + world.board.height * cell);
    const firstX = x + Math.ceil((left - x) / cell) * cell;
    const firstY = y + Math.ceil((top - y) / cell) * cell;

    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let column = firstX; column < right; column += cell) {
      ctx.moveTo(column, top);
      ctx.lineTo(column, bottom);
    }
    for (let row = firstY; row < bottom; row += cell) {
      ctx.moveTo(left, row);
      ctx.lineTo(right, row);
    }
    ctx.stroke();

    if (!world.endless) {
      ctx.strokeStyle = colors.wall;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, world.board.width * cell, world.board.height * cell);
    }
  }

  function rounded(ctx, x, y, size, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, radius);
    ctx.fill();
  }

  function drawSnake(ctx, snake, position, cell, color, skin) {
    ctx.fillStyle = color;
    for (let index = snake.body.length - 1; index >= 0; index--) {
      const [x, y] = position(snake.body[index]);
      const inset = cell * (index === 0 ? .06 : skin === "pearl" ? .15 : .085);
      const size = cell - 2 * inset;
      const radius = skin === "pixel" ? 0 : skin === "pearl" ? size / 2 : size * .26;
      ctx.globalAlpha = (snake.alive ? 1 : .38) * (index === 0 ? 1 : Math.max(.42, .96 - index * .035));
      rounded(ctx, x + inset, y + inset, size, radius);
    }
    const [x, y] = position(snake.body[0]);
    const { direction } = snake;
    ctx.globalAlpha = snake.alive ? .82 : .45;
    ctx.fillStyle = "#161422";
    for (const side of [-1, 1]) {
      const eyeX = x + cell * (.5 + direction.x * .15 + direction.y * side * .17);
      const eyeY = y + cell * (.5 + direction.y * .15 + direction.x * side * .17);
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, Math.max(1, cell * .066), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw(canvas, view, skin, shared) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelsX = Math.round(width * dpr);
    const pixelsY = Math.round(height * dpr);
    if (canvas.width !== pixelsX || canvas.height !== pixelsY) {
      canvas.width = pixelsX;
      canvas.height = pixelsY;
    }
    const ctx = canvas.getContext("2d");
    const css = colorVariables();
    const colors = Object.fromEntries(tokens.map(name => [name, css.getPropertyValue(`--${name}`).trim()]));
    const frame = camera(view, width, height, shared);
    const { cell } = frame;
    const position = point => [frame.x + point.x * cell, frame.y + point.y * cell];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = colors.board;
    ctx.fillRect(0, 0, width, height);
    grid(ctx, view, width, height, colors, frame);

    for (const food of view.world.food.values()) {
      const [x, y] = position(food);
      ctx.fillStyle = colors.food;
      ctx.beginPath();
      ctx.ellipse(x + cell * .5, y + cell * .54, cell * .27, cell * .25, 0, 0, Math.PI * 2);
      ctx.ellipse(x + cell * .60, y + cell * .24, cell * .11, cell * .066, -.55, 0, Math.PI * 2);
      ctx.fill();
    }
    view.world.snakes.forEach((snake, index) => {
      const player = shared ? index : view.player;
      drawSnake(ctx, snake, position, cell, player === 0 ? colors.accent : colors.second, skin);
    });
  }

  return { draw };
})();
