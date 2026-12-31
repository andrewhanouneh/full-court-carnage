// Switch the game's built-in deterministic clock on before its first animation
// frame. These transport suites explicitly step and render each page. Leave
// REAL=1 and normal interactive/render tests on the browser clock.
module.exports = (page) =>
  page.addInitScript(() => {
    Object.defineProperty(window, '__FCC', {
      configurable: true,
      set(game) {
        game.manual = true;
        Object.defineProperty(window, '__FCC', { value: game, writable: true, configurable: true });
      },
    });
  });
