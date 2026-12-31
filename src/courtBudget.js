// Emergency budget for Auto graphics. Keep manual choices, physics, resolution
// adaptation and all gameplay cues. One shader compilation or tab change should
// never trigger a downgrade. Recover slowly to avoid cycling the framebuffers.
export class CourtBudget {
  slow = 0;
  healthy = 0;
  reduced = false;

  sample(dt) {
    if (this.reduced) {
      this.healthy = dt < 0.019 ? this.healthy + dt : Math.max(0, this.healthy - 4 * dt);
      if (this.healthy < 5) return false;
    } else {
      this.slow = dt >= 0.09 ? this.slow + 1 : Math.max(0, this.slow - 2);
      if (this.slow < 3) return false;
    }
    this.slow = this.healthy = 0;
    this.reduced = !this.reduced;
    return true;
  }

  apply(game) {
    const { r, comp, bloom } = game;
    const targets = [comp.renderTarget1, comp.renderTarget2];
    if (!this.original)
      this.original = {
        shadows: r.shadowMap.enabled,
        bloom: bloom.enabled,
        samples: targets.map((t) => t.samples),
      };
    r.shadowMap.enabled = !this.reduced && this.original.shadows;
    bloom.enabled = !this.reduced && this.original.bloom;
    for (const [i, t] of targets.entries()) {
      const samples = this.reduced ? 0 : this.original.samples[i];
      if (samples !== t.samples) {
        // Release the previous multisample buffer before changing its layout.
        t.dispose();
        t.samples = samples;
      }
    }
    if (this.reduced && game.pr > 0.65) {
      game.pr = 0.65;
      game.resize();
    }
  }
}
