// The lift cutaway and souvenir use the same cast on both floors.
// Coordinates local to the top of the shirt. No network names in SVG.
const skin = ['#9c573b', '#ffa573', '#cf7358', '#804533', '#ffbf7a', '#b96b45'];
const paper = '#fff1c5',
  ink = '#27182c';
export function face(i, party = false) {
  const lou = i === 2,
    band = i === 0;
  const hair = lou ? '#cfbc98' : band ? '#522948' : '#342134';
  return (
    '<g stroke="' +
    ink +
    '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path fill="' +
    (lou ? '#57c9b5' : band ? '#ed486a' : i === 1 ? '#5889dc' : '#ff984d') +
    '" d="M-36 32 Q-41 -4 -7 -2 L6 -2 Q37 0 36 32Z"/>' +
    (lou
      ? '<path d="M-19 1L0 22 16 2M0 22V32" fill="' + paper + '"/><path d="M16 20h9" stroke-width="5"/>'
      : '<path d="M-16 -1L0 10 16 -1M-15 27h30" stroke="' + paper + '" stroke-width="5" fill="none"/>') +
    '<circle cy="-19" r="23" fill="' +
    skin[i % skin.length] +
    '"/>' +
    '<path d="M-23 -18Q-31 -44 -6 -46Q19 -50 23 -26 Q7 -34 0 -28 Q-4 -25 -14 -29L-18 -17Z" fill="' +
    hair +
    '"/>' +
    (band
      ? '<path d="M-21 -35 L-23 -58 Q-1 -67 22 -55 L19 -31Z" fill="#fa4e70"/><path d="M0 -59l12 -16Q4 -90 -1 -74Z" fill="#ffdc42"/><path d="M-22 -40L21 -37" stroke="#ffdc42" stroke-width="6"/>'
      : '<path d="M-22 -30 Q-22 -57 3 -53Q21 -52 23 -30 Q38 -28 34 -24 Q18 -26 -22 -30Z" fill="' +
        (lou ? (party ? '#ffd84f' : '#34b391') : '#688eff') +
        '"/>' +
        '<path fill="#fff3bb" d="M6 -50L9 -44L15 -43L10 -38L11 -33L6 -36L1 -33L2 -38L-2 -43L4 -44Z" stroke-width="1.5"/>') +
    '<g transform="translate(4 0)">' +
    (party
      ? '<path d="M-15 -18q4 -8 8 0 M4 -18q4 -8 8 0" fill="none"/>'
      : '<ellipse cx="-10" cy="-20" rx="1.4" ry="2.4"/><ellipse cx="8" cy="-20" rx="1.4" ry="2.4"/>') +
    (lou
      ? '<path fill="' +
        hair +
        '" d="M0 -15 Q-13 -17 -18 -7 Q-6 -5 0 -9 Q5 -5 14 -8 Q12 -17 0 -15Z"/>' +
        (party ? '<path d="M-4 -5q4 6 9 0" fill="#fff"/>' : '<path d="M-5 -3q4 -4 7 -1" fill="none"/>')
      : '<path d="M-8 -10Q1 3 8 -11Z" fill="#fff"/>') +
    '</g></g>'
  );
}
export function ticket(i) {
  return '<svg viewBox="-31 -67 64 81" aria-hidden="true">' + face(i, true) + '</svg>';
}
export function lift() {
  return (
    '<svg viewBox="0 0 151 108" aria-hidden="true"><rect width="151" height="108" fill="#533855"/>' +
    '<path d="M13 0v108M131 0v108M25 0v108M124 0v108" stroke="#24132e" stroke-width="6"/>' +
    '<path d="M0 82h151 M0 33h151" stroke="#96607c" stroke-width="8"/>' +
    '<g transform="translate(64 90) rotate(-12)">' +
    face(2) +
    '</g>' +
    '<g stroke="#27182c" stroke-width="4"><path d="M94 98L116 29" stroke-width="15"/><path d="M94 98L116 29" stroke="#46bbac" stroke-width="7"/>' +
    '<path d="M111 26Q104 18 114 16Q127 16 123 27L117 35L108 34Z" fill="#cf7358"/>' +
    '<path d="M0 0H151V12H0Z" fill="#ffb938"/><path d="M6 0L20 12M38 0L52 12M70 0L84 12M102 0L116 12M134 0L148 12" stroke-width="8"/></g></svg>'
  );
}
export function teamPhoto(g, es) {
  // Leave the unclaimed seat empty. Lou is in the middle even after a loss.
  const where = [128, 330, 224];
  return (
    '<svg viewBox="0 0 456 181" role="img" aria-label="' +
    (es ? 'Foto de quienes subieron al autobús' : 'Photo of the crew who caught the bus') +
    '">' +
    '<rect width="456" height="181" fill="#ffd45a"/><path d="M0 44 Q59 -2 164 6H456V162H0Z" fill="#f4a127" stroke="' +
    ink +
    '" stroke-width="6"/>' +
    '<rect x="39" y="30" width="382" height="110" rx="23" fill="#35223c"/><path d="M55 55H405 M55 67H405" stroke="#856c92" stroke-width="5"/>' +
    where
      .map((x, i) =>
        g.seats & (1 << i)
          ? '<g transform="translate(' +
            x +
            ' ' +
            (i === 2 ? 107 : 112) +
            ') rotate(' +
            (i === 0 ? 9 : -8) +
            ') scale(' +
            (i === 2 ? 1.46 : 1.19) +
            ')">' +
            face(i, true) +
            '</g>'
          : '',
      )
      .join('') +
    '<path d="M0 145h456v37H0Z" fill="#ffe882" stroke="' +
    ink +
    '" stroke-width="5"/>' +
    '<g fill="#fa465b" stroke="' +
    ink +
    '" stroke-width="4"><circle cx="39" cy="164" r="9"/><circle cx="416" cy="164" r="9"/></g>' +
    '<text x="228" y="171" font-family="system-ui,sans-serif" font-weight="1000" font-size="21" letter-spacing="2" text-anchor="middle" fill="' +
    ink +
    '">' +
    (g.seats & 4 ? (es ? 'LOU Y COMPAÑÍA' : 'LOU &amp; CO.') : es ? 'TURNO DE NOCHE' : 'NIGHT SHIFT') +
    '</text></svg>'
  );
}
