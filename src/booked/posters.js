// Original match-program covers, printed again in the arcade and field guide.
const printDefs = `<defs>
 <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(31)"><circle cx="2" cy="2" r="1.5" fill="#27142e"/></pattern>
 <g id="rays" fill="#fff1b4" opacity=".44"><path d="M160 116L-27-6L83-6ZM160 116L123-6L147-6ZM160 116L206-6L253-6ZM160 116L344 21L344 54ZM160 116L348 110L348 145ZM160 116L351 199V238H302ZM160 116L214 240H175ZM160 116L91 240H56ZM160 116L-12 225V169ZM160 116L-8 106V90Z"/></g>
 <g id="glint" fill="#fffbda"><path d="M0-17L4-4L15 0L4 4L0 17L-4 4L-15 0L-4-4Z"/></g>
 <g id="ball" stroke="#29152e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
 <circle r="63" fill="#ff7823"/>
 <path d="M-60-4Q-20 43 20 18Q52 1 51-29C79 35-21 103-60-4Z" fill="#da3522" stroke="none"/>
 <path d="M-59-3Q-25 37 29 17Q-9 64-44 36Z" fill="url(#dots)" opacity=".38" stroke="none"/>
 <path d="M-62-5Q3-20 62 2M-3-62Q-10-8 4 62M-39-49Q2 0-39 48M36-51Q-4 3 43 45" fill="none"/>
 <path d="M-48-23Q-43-34-34-40M-22-45Q-16-49-12-49" fill="none" stroke="#ffe185" stroke-width="7"/>
 </g>
</defs>`;
const gym = `<rect width="320" height="225" fill="#ffbf36"/>
<use href="#rays"/>
<path d="M0 0H320V80L150 130L0 68Z" fill="url(#dots)" opacity=".19"/>
<path d="M0 135L98 125L161 154L234 124L320 134V225H0Z" fill="#773353"/>
<path d="M0 159L104 138L71 234H11ZM226 133L315 169V225H285Z" fill="#54223e"/>
<g stroke="#29152e" stroke-linejoin="round" stroke-linecap="round" stroke-width="4.2">
 <path d="M0 98L89 109L79 83L113 109L128 88L147 114L183 100L207 75L201 107L238 93L233 113L320 99V130L206 146L85 137L0 126Z" fill="#f4c585"/>
 <path d="M102 139L139 106L163 124L193 93L211 145L168 179Z" fill="#29152e"/>
 <path d="M112 229L126 161L152 123L183 142L207 230Z" fill="#45af95"/>
 <path d="M158 173L180 180L193 225H159L174 203Z" fill="#288477" stroke="none"/>
 <path d="M110 194Q154 173 203 190L212 216Q164 201 104 226Z" fill="#fff4c5"/>
 <path d="M111 202Q147 185 201 199M109 212Q152 193 205 208" fill="none" stroke="#e93f30" stroke-width="4"/>
 <path d="M111 169L92 140Q80 125 95 104L83 71Q87 55 101 66L118 97L145 99L188 82L197 49Q207 39 217 51L217 85L204 116L178 165Z" fill="#70deb2"/>
</g>
<use href="#ball" transform="translate(152 79) rotate(-18) scale(.92)"/>
<g stroke="#29152e" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 <path d="M108 160Q90 150 91 132L81 107Q83 95 94 96L122 121L114 87Q112 73 125 73Q133 74 138 86L151 110L153 79Q155 64 169 69Q177 71 175 86L177 109L189 90Q199 77 209 89Q213 96 206 109L188 151L174 166Q148 184 108 160Z" fill="#81e3b5"/>
 <path d="M94 117L114 142L131 149L151 143L177 143L195 126L183 151L172 162Q129 186 106 153Z" fill="#2ea48c" stroke="none"/>
 <path d="M122 123L134 131L157 121M127 109L134 105M159 98L168 98M191 108L198 112M150 143L161 151M161 145L154 152" fill="none" stroke-width="2.8"/>
 <path d="M-5 98L51 104L57 91L77 108L100 110L88 122L109 137L86 136L77 154L66 137L-5 128ZM325 99L272 105L260 91L247 111L218 111L227 125L205 142L230 139L246 151L254 136L325 129Z" fill="#fff1c6"/>
 <path d="M-6 114L51 119L64 115L85 131M327 116L271 119L246 115L232 126" fill="none" stroke-width="3"/>
 <path d="M45 53L73 66L55 72ZM89 13L110 29L92 35ZM247 44L278 33L260 62ZM223 165L252 168L237 182ZM75 177L89 174L81 188Z" fill="#ffedb2"/>
 <path d="M76 25L86 44M224 27L240 12M239 75L263 68" fill="none"/>
</g>
<use href="#glint" transform="translate(69 81) scale(.67)"/><use href="#glint" transform="translate(231 52) scale(.87)"/>`;
const heart = `<rect width="320" height="225" fill="#64d2b7"/>
<use href="#rays"/>
<path d="M0 107L147 171L320 78V225H0Z" fill="url(#dots)" opacity=".23"/>
<g stroke="#29152e" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round">
 <path d="M129 236L144 184Q137 162 157 160Q176 165 163 189L154 235ZM162 238L175 192Q167 172 183 161Q202 162 193 189L184 236Z" fill="#fff1bd"/>
 <path d="M133 200Q174 217 202 201L211 234H114Z" fill="#68264d"/>
 <path d="M132 210Q167 227 202 210" stroke="#ffbc39" fill="none"/>
 <path d="M125 145Q101 120 79 101Q66 86 79 78Q87 73 100 84L128 102L169 100L205 80L222 66Q239 56 242 72L227 110L226 150L188 183L140 182Z" fill="#fff0bf"/>
 <g transform="translate(154 111) rotate(-13)">
  <path d="M-30-28L-43-57L-28-64L-14-42L-15-73H0L4-47L18-68L32-59L25-40L43-43L47-26Z" fill="#f63737"/>
  <path d="M-21-10C-42-53-6-66 17-54Q33-46 31-24L13-19Q15-41-4-37Q-11-31 2-16Z" fill="#ff6747"/>
  <path d="M2-12L19-29L59-41L64-25L37-14L22 3Z" fill="#4ba5b7"/>
  <path d="M-8-17C-42-57-80-24-67 12Q-53 46 9 67Q22 72 33 55C103-24 46-58 1-21Z" fill="#ff3435" stroke-width="5"/>
  <path d="M50-26Q66 5 15 48Q-24 41-51 30Q-16 55 12 64Q26 66 38 42Q68 1 50-26Z" stroke="none" fill="#b31c3f"/>
  <path d="M0-17Q-8 2 7 11L23 40M4 10L25 3L35 6M0 4L-20 19M-6-5L-22-9" fill="none" stroke="#9a183a" stroke-width="3.6"/>
  <path d="M-54 1Q-60-22-37-24M-48 14L-45 18M14-16L24-20" fill="none" stroke="#fff1a6" stroke-width="7"/>
 </g>
 <g fill="#fff0bd">
  <path d="M133 183L105 170L84 147L66 129Q65 115 79 115L97 126L117 145L144 159Q159 165 148 180Z"/>
  <path d="M158 184Q137 181 145 164L166 153L192 140L219 121Q234 113 240 128Q241 139 219 146L205 161L178 182Z"/>
  <path d="M212 114L232 97Q247 90 253 104Q256 116 235 124L217 132Q203 131 205 121Z"/>
  <path d="M204 146L222 141Q240 137 242 151Q241 160 228 162L210 166Q194 159 204 146Z"/>
 </g>
 <path d="M96 126L82 139M118 146L109 166M166 154L177 171M195 141L205 153M232 103L237 113M221 144L224 157M152 175L159 172" stroke-width="3" fill="none"/>
 <g transform="translate(145 44) rotate(-11)">
  <path d="M-43 13L-56-22L-22-10L-3-37L18-10L50-25L40 12Z" fill="#ffc232"/>
  <path d="M-43 4L-3-1L42 2L43 17L-4 13L-43 20Z" fill="#ffe66a"/>
  <path d="M-3-22L6-13L-3-6L-12-13Z" fill="#e62c3a" stroke-width="3"/>
  <circle cx="-56" cy="-22" r="5" fill="#ffdf5b"/><circle cx="-3" cy="-37" r="5" fill="#ffdf5b"/><circle cx="50" cy="-25" r="5" fill="#ffdf5b"/>
 </g>
 <path d="M74 59L47 39M55 72L37 67M247 57L264 36M264 72L290 61" fill="none"/>
</g>
<use href="#glint" transform="translate(213 29) scale(.9)"/><use href="#glint" transform="translate(61 164) scale(.8)"/><use href="#glint" transform="translate(250 183)"/>`;
const cloth = `<rect width="320" height="225" fill="#ff7650"/>
<use href="#rays"/>
<path d="M0 0H320V83L157 140L0 65Z" fill="url(#dots)" opacity=".18"/>
<g stroke="#29152e" stroke-width="4.3" stroke-linejoin="round" stroke-linecap="round">
 <path d="M-5 166Q160 145 325 165V235H-5Z" fill="#9f2647"/>
 <path d="M0 189L322 180M0 215L322 205M26 165L-5 219M71 162L51 229M117 161L113 229M165 160L167 229M215 161L223 232M259 165L280 227M294 165L325 216" fill="none" stroke="#f05751" stroke-width="11"/>
 <ellipse cx="165" cy="189" rx="118" ry="21" fill="#29152e" stroke="none"/>
 <ellipse cx="162" cy="182" rx="115" ry="21" fill="#fff0c9"/>
 <ellipse cx="161" cy="182" rx="103" ry="15" fill="none" stroke="#e6a046" stroke-width="3"/>
 <path d="M124 166L201 165L205 183Q159 196 116 183Z" fill="#e3ac4e"/>
 <path d="M78 124Q19 87 30 133Q45 158 88 152M244 126Q302 85 286 136Q265 157 233 151" stroke-width="14" fill="none"/>
 <path d="M78 124Q19 87 30 133Q45 158 88 152M244 126Q302 85 286 136Q265 157 233 151" stroke="#ffdf72" stroke-width="6" fill="none"/>
 <path d="M57 111Q74 188 161 179Q247 182 260 111Z" fill="#fff2c7"/>
 <path d="M85 147Q163 185 239 144L224 161Q148 194 85 147Z" fill="#99c8bc" stroke="none"/>
 <path d="M66 127Q155 160 252 126" stroke="#b17329" stroke-width="5" fill="none"/>
 <ellipse cx="159" cy="110" rx="103" ry="24" fill="#ffe599"/>
 <ellipse cx="159" cy="111" rx="94" ry="17" fill="#b82b28" stroke-width="3"/>
 <path d="M194 109L245 49Q247 15 268 13Q288 14 281 35Q278 48 254 57L207 116Z" fill="#efc355"/>
 <path d="M253 41L269 23" fill="none" stroke="#fff5be" stroke-width="5"/>
</g>
<use href="#ball" transform="translate(150 83) rotate(26) scale(.82)"/>
<g stroke="#29152e" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.8">
 <path d="M79 114Q117 118 90 89Q111 84 122 104Q146 118 166 105Q200 98 210 83Q216 76 222 82L216 101L239 93L230 112Q184 137 79 114Z" fill="#f34023"/>
 <path d="M96 114L119 113M157 118Q188 115 203 108M206 104L212 100" fill="none" stroke="#ffcc3b" stroke-width="4"/>
 <path d="M145 53Q102 32 112 17Q144 17 145 53Q154 13 180 16Q180 36 145 53Z" fill="#72e3a8"/>
 <path d="M123 29L146 52L167 26" fill="none" stroke-width="2.6"/>
 <path d="M81 83Q56 60 68 53Q84 46 81 83ZM233 71Q226 51 217 55Q211 62 233 71Z" fill="#f44324"/>
 <path d="M138 151L151 156L160 145L168 156L181 149L175 165H144Z" fill="#ffbf2e" stroke-width="3"/>
</g>
<path d="M98 58Q81 50 95 36Q107 24 94 11M197 47Q213 39 204 29Q193 18 210 9" fill="none" stroke="#fff5be" stroke-width="6" stroke-linecap="round"/>
<use href="#glint" transform="translate(51 81) scale(.65)"/><use href="#glint" transform="translate(245 34) scale(.75)"/>`;

const ink = '#29152e',
  honey = '#ffcf46',
  chalk = '#fff4d9',
  jade = '#70edc4',
  rose = '#f14963';
const ball = (x, y, r) => '<use href="#ball" transform="translate(' + x + ' ' + y + ') scale(' + r + ')"/>';
const glint = (x, y, r = 1) => '<use href="#glint" transform="translate(' + x + ' ' + y + ') scale(' + r + ')"/>';
const path = (d, fill = 'none', color = ink, w = 5) =>
  '<path d="' + d + '" fill="' + fill + '" stroke="' + color + '" stroke-width="' + w + '"/>';
const circle = (x, y, r, fill = chalk, c = ink, w = 5) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  fill +
  '" stroke="' +
  c +
  '" stroke-width="' +
  w +
  '"/>';
const spin = (args, s) => '<g transform="' + args + '">' + s + '</g>';
const eyes = (x, y) =>
  spin(
    'translate(' + x + ' ' + y + ')',
    circle(-12, 0, 14) + circle(12, -3, 14) + circle(-9, 3, 6, ink, 'none') + circle(14, 1, 6, ink, 'none'),
  );
const wheel = (x) => circle(x, 161, 23, ink) + circle(x, 161, 11, chalk, rose, 4);
const rays = path(
  'M53 80 23 58M47 97 9 93M51 112 24 122M260 85 293 58M269 98 311 97M267 116 292 129',
  'none',
  ink,
  6,
);
const rim = spin(
  'translate(203 129) rotate(12)',
  path('M-54 7 -34 79H36L53 7M-28 8 17 78M35 10 -15 77M-45 37 34 62M46 37 -36 61', 'none', chalk, 5) +
    '<ellipse rx="65" ry="13" fill="#e83b4c" stroke="#29152e" stroke-width="5"/><ellipse rx="52" ry="5" fill="#29152e"/>',
);

const designs = {
  hand: [
    rose,
    spin(
      'rotate(-19 152 109)',
      path('M-43 80H73L89 143H-40Z', jade) +
        path('M61 75H90V150H61Z', chalk) +
        path('M95 82Q135 52 153 78L175 106Q191 131 172 135Q177 148 160 150Q154 161 140 151L109 135H89V96Z', honey) +
        path('M363 71H233L217 137H355Z', honey) +
        path('M221 64H253V146H221Z', ink) +
        path('M219 77H187Q152 48 131 82L114 97Q105 120 125 115L150 98L178 137Q196 142 218 122Z', chalk) +
        path('M115 120Q114 111 105 110Q90 115 101 130L124 154Q139 164 142 147ZM163 144 141 128', chalk),
    ) +
      ball(250, 54, 0.54) +
      glint(56, 52) +
      glint(192, 183, 0.7),
  ],
  light: [
    jade,
    path('M170 -7 141 84M177 -7 149 82', honey) +
      path('M124 93 49 230H332L185 92Z', '#fff4a3', 'none') +
      spin(
        'rotate(-22 146 84)',
        path('M90 52H172L199 121H58Z', ink) +
          path('M77 90H185L188 103H71Z', rose) +
          circle(129, 120, 43, honey) +
          circle(129, 120, 32, chalk) +
          path('M111 104 146 137M145 103 113 138', 'none', rose, 10),
      ) +
      ball(220, 137, 0.7) +
      glint(249, 61) +
      glint(70, 170, 0.86),
  ],
  buzzer: [
    honey,
    rays,
    spin(
      'rotate(-13 158 116)',
      path('M139 27V12H183V28M130 22H191V39H130Z', ink) +
        circle(158, 119, 83, rose) +
        circle(158, 119, 68, chalk) +
        path('M158 61V73M158 165V174M101 118H111M204 118H214M158 119 132 96M158 119 188 75', 'none', ink, 8) +
        circle(158, 119, 8, honey),
    ) +
      ball(222, 156, 0.65) +
      glint(64, 44),
  ],
  lens: [
    '#c39af9',
    rays,
    spin(
      'rotate(8 158 124)',
      path('M55 64H111L124 38H197L213 64H270V177H55Z', ink) +
        path('M62 79H262V146H62Z', jade) +
        path('M226 91H251V106H226Z', rose) +
        circle(154, 123, 64, honey) +
        circle(154, 123, 51, ink) +
        ball(153, 122, 0.71),
    ) +
      path('M73 44 51 5 88 31 92 5 105 40 82 62Z', chalk) +
      glint(201, 98, 1.2),
  ],
  crowd: [
    rose,
    path('M12 105 285 76V181L12 210Z', ink) +
      path('M17 129 287 98M16 167 290 135M10 201 289 170', 'none', honey, 9) +
      [0, 1, 2]
        .map((i) =>
          spin(
            'translate(' + (57 + i * 97) + ' ' + (103 - i * 8) + ') rotate(' + (i % 2 ? -9 : 12) + ')',
            path('M-30 1 -46 -45 -33 -49 -12 -24H11L35 -61 45 -50 24 11Z', chalk) +
              circle(0, -29, 25, i % 2 ? honey : jade) +
              eyes(0, -32) +
              path('M-6 -15Q1 -9 9 -19'),
          ),
        )
        .join('') +
      ball(221, 137, 0.89) +
      glint(53, 166),
  ],
  van: [
    jade,
    rays,
    spin(
      'rotate(-6 160 131)',
      path('M52 77H208L237 122H277V162H46Z', rose) +
        path('M57 89H120V115H57ZM155 89H201L219 118H155Z', chalk) +
        path('M71 65 76 32 150 28 157 66Z', honey) +
        path('M59 130H236', 'none', chalk, 9) +
        wheel(92) +
        wheel(229) +
        eyes(226, 121) +
        path('M53 69H209L220 88H45Z', chalk) +
        path('M64 73H88M105 73H127M149 73H171M185 73H205', 'none', rose, 10),
    ) +
      ball(86, 53, 0.45) +
      glint(256, 52),
  ],
  wax: [
    honey,
    path('M0 0H320V24Q298 85 256 59Q269 121 178 78Q109 118 66 66Q24 88 0 44Z', rose) +
      spin(
        'rotate(9 135 142)',
        path('M137 141 188 46 205 50 166 149Z', ink) +
          path('M158 26 233 53 228 66 151 39Z', chalk) +
          path('M72 176 84 107H171L193 176Z', jade) +
          path('M50 153H211L227 181H41Z', rose) +
          path('M50 182H221V202H50Z', ink) +
          eyes(116, 120),
      ) +
      glint(246, 124) +
      ball(260, 164, 0.48),
  ],
  stilt: [
    '#7ecad8',
    path('M87 -2H149L136 83 182 102 171 127H86ZM164 -1H220L209 67 255 81 248 110H170Z', honey) +
      path('M98 126H115L99 247H82ZM186 110H204L224 239H205Z', ink) +
      path('M90 58 143 53M88 32 143 26M170 30 215 26M170 54 210 48', 'none', rose, 13) +
      ball(41, 146, 0.55) +
      ball(254, 161, 0.54) +
      ball(156, 165, 0.71) +
      glint(156, 165, 1.5),
  ],
  fan: [
    jade,
    spin(
      'rotate(8 165 158)',
      Array.from({ length: 13 }, (_, i) =>
        spin(
          'rotate(' + (i - 6) * 13 + ' 162 173)',
          path('M162 175 143 41Q161 35 181 41Z', i % 2 ? chalk : rose, ink, 4),
        ),
      ).join('') +
        circle(162, 173, 21, honey) +
        circle(161, 90, 37, ink) +
        ball(166, 93, 0.58),
    ) +
      glint(48, 142) +
      glint(255, 66),
  ],
  chalk: [
    honey,
    spin(
      'rotate(-6 155 113)',
      path('M34 26H286V196H34Z', '#07746a') +
        path(
          'M60 64 86 89M85 64 60 87M160 144 185 165M186 142 159 167M101 134Q148 42 226 63L211 44M229 63 211 80',
          'none',
          chalk,
          7,
        ) +
        circle(93, 143, 20, 'none', chalk, 6) +
        circle(214, 102, 12, 'none', chalk, 6),
    ) +
      path('M172 194 231 126 290 183 251 226Z', rose) +
      ball(259, 159, 0.51),
  ],
  ref: [
    '#bc93ff',
    rays,
    spin(
      'rotate(-15 160 109)',
      path('M180 46H292V101H228L200 135Z', honey) +
        circle(136, 115, 76, honey) +
        circle(136, 115, 56, '#f89328') +
        path('M112 48H160V69H112Z', ink) +
        eyes(132, 104) +
        path('M95 72 128 88M171 73 142 88M108 143Q125 128 162 143', 'none', ink, 7) +
        path('M239 70H288V83H239Z', ink),
    ) +
      glint(51, 64) +
      glint(250, 143),
  ],
  foul: [
    rose,
    rim,
    ball(166, 91, 1.03) +
      spin(
        'rotate(-8 155 125)',
        [0, 1]
          .map((i) =>
            spin(
              i ? 'translate(319 0) scale(-1 1)' : '',
              path(
                'M76 168Q49 140 50 81Q57 71 66 86L74 103 70 59Q84 46 90 66L95 98 105 62Q118 53 121 70L114 120 131 104Q145 104 139 124L109 171Z',
                jade,
              ) + path('M69 159 117 156V181L69 183Z', chalk),
            ),
          )
          .join(''),
      ) +
      glint(250, 60),
  ],
  ear: [
    honey,
    spin(
      'rotate(-5 168 123)',
      path('M107 92Q-13 -13 83 11L153 98M176 98Q171 50 199 49L222 92Z', jade) +
        path('M68 137Q71 57 172 66Q260 69 249 148L226 196H113Z', jade) +
        circle(129, 121, 22) +
        circle(194, 121, 22) +
        circle(139, 118, 7, ink) +
        circle(202, 118, 7, ink) +
        path('M138 155 164 147 181 159 163 175Z', rose) +
        path('M152 173H172V200H152Z', chalk) +
        path('M202 166 221 178M211 163 204 173M222 170 214 180'),
    ) +
      spin(
        'rotate(14 238 48)',
        path('M193 64 176 15 208 35 239 5 259 36 297 12 280 64Z', rose) + circle(237, 42, 9, honey),
      ) +
      glint(39, 128),
  ],
};

export function poster(kind) {
  let content = { gym, cloth, heart }[kind];
  if (!content) {
    const [bg, ...hero] = designs[kind];
    content =
      '<rect width="320" height="225" fill="' +
      bg +
      '"/><use href="#rays"/>' +
      path('M0 225V141L151 153L320 98V225Z', 'url(#dots)', 'none') +
      '<g stroke-linecap="round" stroke-linejoin="round">' +
      hero.join('') +
      '</g>';
  }
  const suffix = 'bk-' + kind + '-';
  const art = (printDefs + content).replace(/(id="|href="#|url\(#)(dots|rays|ball|glint)/g, '$1' + suffix + '$2');
  return (
    '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 225" preserveAspectRatio="xMidYMid slice">' +
    art +
    '</svg>'
  );
}
