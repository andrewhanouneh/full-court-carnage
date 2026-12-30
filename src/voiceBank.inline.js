import radio from './radio.json';
import record from './encore.json';
import original from './voices.json';
import bonus from './bonus.json';
import wrong from './wrongVoices.json';

const voices = original.concat(
  bonus,
  wrong,
  radio.flat().reduce((rows, line, i) => {
    (rows[i >> 2] ??= []).push(line);
    return rows;
  }, []),
);

export const TRACK_TITLES = record.tracks.map((t) => t[0]);

export async function getVoiceLine(i, phase) {
  return i >= 42 ? record.script[(i - 42) * 4 + phase] || null : voices[i]?.[phase] || null;
}

export async function getTrackData(index) {
  return record.tracks[index]?.[1] || null;
}
