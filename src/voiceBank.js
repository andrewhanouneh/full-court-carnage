export const TRACK_TITLES = ['Moon in My Cart', 'Forklift Two-Step'];

const pending = new Map();

function audioBase() {
  const raw = String(globalThis.FCC_AUDIO_BASE || './audio').trim().replace(/\/+$/, '');
  if (!raw || /^(https?:|data:|blob:|\/\/)/i.test(raw) || raw.includes('..') || !/^\.?\/?[a-z0-9._/-]+$/i.test(raw)) {
    return './audio';
  }
  return raw;
}

function loadPack(name) {
  // The downloadable file bundles its own voices. A web folder opened on
  // disk can't fetch sibling JSON, so leave it playable with captions.
  if (globalThis.location?.protocol === 'file:') return null;
  if (!pending.has(name)) {
    const p = fetch(`${audioBase()}/${name}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((data) => {
        if (!data) pending.delete(name);
        return data;
      });
    pending.set(name, p);
  }
  return pending.get(name);
}

export async function getVoiceLine(i, phase) {
  if (!Number.isInteger(i) || i < 0 || !Number.isInteger(phase) || phase < 0) return null;
  if (i >= 42) {
    const rec = await loadPack('encore');
    return rec?.script?.[(i - 42) * 4 + phase] || null;
  }
  if (i >= 33) {
    const radio = await loadPack('radio');
    return radio?.flat?.()[(i - 33) * 4 + phase] || null;
  }
  if (i >= 24) {
    const wrong = await loadPack('wrongVoices');
    return wrong?.[i - 24]?.[phase] || null;
  }
  if (i >= 12) {
    const bonus = await loadPack('bonus');
    return bonus?.[i - 12]?.[phase] || null;
  }
  const voices = await loadPack('voices');
  return voices?.[i]?.[phase] || null;
}

export async function getTrackData(index) {
  const rec = await loadPack('encore');
  return rec?.tracks?.[index]?.[1] || null;
}
