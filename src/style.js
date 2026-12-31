/** Whymania Style Rank engine (D to SSS) rewarding creative FPS + basketball variety. */

export const STYLE_TIERS = [
  { rank: 'D', name: 'BENCHWARMER', min: 0, color: '#9aa4c2', mult: 1.0, green: 0 },
  { rank: 'C', name: 'WALK-ON', min: 100, color: '#4de3ff', mult: 1.15, green: 0.008 },
  { rank: 'B', name: 'SIXTH MAN', min: 240, color: '#6dff5c', mult: 1.3, green: 0.015 },
  { rank: 'A', name: 'ALL-STAR', min: 420, color: '#ffd23f', mult: 1.5, green: 0.024 },
  { rank: 'S', name: 'HALL OF CARNAGE', min: 650, color: '#ff7a1a', mult: 1.75, green: 0.032 },
  { rank: 'SS', name: 'UNHINGED', min: 920, color: '#ff2e63', mult: 2.0, green: 0.04 },
  { rank: 'SSS', name: 'WHYMANIA!', min: 1240, color: '#fff2a6', mult: 2.25, green: 0.05 },
];

const MAX_SCORE = 1500;

export class StyleMeter {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.tier = 0;
    this.peakTier = 0;
    this.peakScore = 0;
    this.recentTags = [];
    this.log = [];
    this.decayDelay = 0;
  }

  _tierFor(score) {
    let idx = 0;
    for (let i = STYLE_TIERS.length - 1; i >= 0; i--) {
      if (score >= STYLE_TIERS[i].min) {
        idx = i;
        break;
      }
    }
    return idx;
  }

  add(tag, basePts = 40, label = '') {
    const key = String(tag || 'TRICK').toUpperCase();
    let seen = 0;
    for (let i = 0; i < this.recentTags.length; i++) {
      if (this.recentTags[i] === key) seen++;
    }
    const fresh = seen === 0;
    const varietyMult = seen === 0 ? 1.5 : seen === 1 ? 1.0 : 0.45;
    const gain = Math.max(4, Math.round((Number(basePts) || 0) * varietyMult));
    const prevTier = this.tier;

    this.score = Math.min(MAX_SCORE, this.score + gain);
    this.recentTags.push(key);
    if (this.recentTags.length > 4) this.recentTags.shift();

    this.log.unshift({ label: String(label || key), fresh });
    if (this.log.length > 3) this.log.length = 3;

    this.decayDelay = 3.2;
    this.tier = this._tierFor(this.score);
    if (this.tier > this.peakTier) this.peakTier = this.tier;
    if (this.score > this.peakScore) this.peakScore = this.score;

    return {
      promoted: this.tier > prevTier,
      tier: STYLE_TIERS[this.tier],
      idx: this.tier,
      fresh,
      gain,
    };
  }

  onHit() {
    const prevTier = this.tier;
    this.score = Math.max(0, this.score - 180);
    this.tier = this._tierFor(this.score);
    return {
      dropped: this.tier < prevTier,
      tier: STYLE_TIERS[this.tier],
      idx: this.tier,
    };
  }

  tick(dt) {
    if (dt <= 0 || this.score <= 0) return false;
    if (this.decayDelay > 0) {
      this.decayDelay -= dt;
      return false;
    }
    const prevTier = this.tier;
    const rate = 24 + this.tier * 14;
    this.score = Math.max(0, this.score - rate * dt);
    this.tier = this._tierFor(this.score);
    if (this.score <= 0 && this.log.length) this.log.length = 0;
    return this.tier !== prevTier;
  }

  current() {
    const t = STYLE_TIERS[this.tier];
    const next = STYLE_TIERS[this.tier + 1];
    const progress = next
      ? Math.max(0, Math.min(1, (this.score - t.min) / (next.min - t.min)))
      : 1;
    return {
      ...t,
      idx: this.tier,
      score: Math.round(this.score),
      progress,
      log: this.log,
      peakTier: this.peakTier,
      peakRank: STYLE_TIERS[this.peakTier].rank,
      peakName: STYLE_TIERS[this.peakTier].name,
      showtime: this.tier >= 6,
    };
  }
}
