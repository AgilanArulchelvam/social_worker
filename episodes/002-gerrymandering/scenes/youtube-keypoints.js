// Key-point cards (creator, 8 Dec 2026: "the viewer need to read some of the details and follow the
// voiceover"). One short card per key line, shown from the moment its paragraph is spoken until the
// next card or the scene's end. Every card restates the approved script (v2): no new facts.
// Appended after the scene builders: it wraps each SW.SCENES entry and adds the cards to its layer.
(function () {
  const SW = window.SW;
  const Y = '#E6BE66';
  const b = (s) => `<b style="color:${Y};font-weight:700">${s}</b>`;
  // [paragraph, html, position]: bl bottom-left (above the source line), br bottom-right,
  // bc bottom-centre (on the map scenes, under the sheet), tl top-left (below a scene title)
  const KP = [
    [1, `${b('50 voters')} in one town`],
    [2, `Half ${b('Yellow')} · half ${b('Red')}`],
    [4, `Yellow wins ${b('4 of 5 seats')} with no more supporters`],
    [10, `The answer: ${b('the lines on the map')}`],
    [13, `${b('Districts:')} the map cut into areas`],
    [14, `Each district elects ${b('one representative')}`],
    [15, `Most votes in a district ${b('wins its seat')}`],
    [16, `${b('Census:')} everyone counted, so districts keep about the same number of people`],
    [17, `${b('Redistricting')} is normal, and needed`],
    [18, `The problem: lines drawn ${b('to help one party')}`],
    [19, `Lines about ${b('the result')}, not the people`],
    [25, `New lines · ${b('not one voter moves')}`, 'bc'],
    [29, `Step 1: ${b('10 Red voters')} in one district`, 'bc'],
    [31, `Step 2: the other ${b('15 Red voters')} spread over four districts`, 'bc'],
    [32, `In each: Yellow ${b('6 or 7')} · Red ${b('3 or 4')}`, 'bc'],
    [36, `Nobody changed their vote`, 'bc'],
    [40, `${b('Packing:')} the other side's voters squeezed into a few districts`, 'bc'],
    [41, `They win there ${b('by a huge margin')}`, 'bc'],
    [44, `${b('Cracking:')} a group split across many districts`, 'bc'],
    [45, `Too few to win ${b('in any of them')}`, 'bc'],
    [48, `${b('Pack')} some voters · ${b('crack')} the rest`, 'bc'],
    [49, `Far ${b('more seats')} than votes`, 'bc'],
    [52, `The map was drawn ${b('to help his party')}`, 'br'],
    [53, `A newspaper cartoon: ${b('half map, half salamander')}`],
    [56, `Gerry lost his own election · ${b('his party kept control')}`],
    [59, `The link between ${b('votes and seats')} can be bent`],
    [60, `${b('1')} · Elections become less of a contest`],
    [62, `${b('2')} · Voters can lose their say`],
    [64, `${b('3')} · Safe seats: less pressure to listen to the other side`],
    [66, `Does every vote have ${b('a fair chance to count?')}`],
    [69, `${b('Way 1:')} independent commissions, not politicians`],
    [70, `${b('Way 2:')} rules every district must follow`],
    [71, `${b('Way 3:')} open maps the public can question`],
    [72, `${b('Way 4:')} courts, in some cases`],
    [74, `Lines can follow ${b('a river, a city limit or a community')}`],
    [75, `No single answer ${b('works everywhere')}`],
    [77, `Lines should ${b('represent the people')}, not protect those in power`],
    [80, `${b('Delimitation:')} India's redrawing of lines, using the census`],
    [81, `Seats per state ${b('frozen for 50 years')}, on the 1971 census`, 'bl:560'],
    [82, `Slower population growth · ${b('would lose seats')}`, 'br'],
    [84, `${b('A change to the Constitution')}`],
    [87, `A debate about ${b('how many seats each state gets')}`],
    [89, `Next: constituencies ${b('inside each state')} redrawn on the latest census`],
    [91, `With the chair: ${b('the Election Commission')} and the state's Election Commissioner`],
    [92, `${b('Compact areas')} that follow the land and existing borders`],
    [93, `Redrawing as population changes is ${b('normal')}`],
    [94, `Gerrymandering = lines drawn ${b('for an unfair edge')}`],
    [101, `Who wins · ${b('whose voice is heard')} · who holds power`],
    [103, `Which voters are ${b('grouped together')}`],
  ];
  const POS = {
    bl: { left: '96px', bottom: '130px' },
    br: { right: '96px', bottom: '130px', textAlign: 'right' },
    bc: { left: '50%', bottom: '60px', transform: 'translateX(-50%)' },
    tl: { left: '96px', top: '170px' },
  };
  const card = (layer, html, pos) => {
    const e = SW.html('div', { 'data-text': '', class: 'sw-keypoint' }, layer);
    Object.assign(e.style, {
      position: 'absolute', maxWidth: '1180px', padding: '14px 26px 16px', borderRadius: '6px',
      background: 'rgba(16,30,39,0.84)', borderLeft: `6px solid ${Y}`, boxShadow: '0 6px 24px rgba(0,0,0,0.28)',
      font: '600 48px/1.2 var(--font-text)', color: '#FFF8EA', whiteSpace: pos === 'bc' ? 'nowrap' : 'normal',
    }, POS[pos.split(':')[0]], pos.includes(':') ? { maxWidth: pos.split(':')[1] + 'px' } : {});
    e.innerHTML = html;
    return e;
  };
  for (const id of Object.keys(SW.SCENES)) {
    const build = SW.SCENES[id];
    SW.SCENES[id] = function (tl, ctx, layer, t) {
      build(tl, ctx, layer, t);
      const mine = KP.filter(([n]) => { const s = t.p(n); return s >= t.start - 0.01 && s < t.end; });
      mine.forEach(([n, html, pos], i) => {
        const e = card(layer, html, pos || 'bl');
        const a = t.p(n) + 0.15;
        const next = i + 1 < mine.length ? t.p(mine[i + 1][0]) : Infinity;
        const z = Math.min(next - 0.05, t.end - 0.25, Math.max(t.pEnd(n) + 2.5, a + 3));
        tl.set(e, { autoAlpha: 0 }, 0);
        tl.fromTo(e, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' }, a);
        tl.to(e, { autoAlpha: 0, duration: 0.3, ease: 'power1.in' }, Math.max(a + 0.5, z - 0.3));
      });
    };
  }
})();
