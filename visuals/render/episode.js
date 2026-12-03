// Episode assembly for `sw render` (WP7). Every scene in the storyboard has a builder in the
// episode's scenes file: SW.SCENES[id] = function (tl, ctx, layer, t). It draws into its own layer
// and asks `t` for times, never writing a second itself:
//   t.start, t.end           the scene's span (from the narration timing)
//   t.p(n), t.pEnd(n)        when paragraph n starts and ends being spoken
// Layers appear at their scene's start with the storyboard's transition and leave at its end.
(function () {
  const SW = window.SW;
  SW.SCENES = SW.SCENES || {};

  SW.buildEpisode = function (tl, ctx, root, timing) {
    const paras = Object.fromEntries(timing.paragraphs.map((p) => [p.n, p]));
    const fade = SW.tokens.motion.transition_s * 0.5;
    timing.scenes.forEach((sc, i) => {
      const build = SW.SCENES[sc.id];
      if (!build) throw new Error(`no scene builder for "${sc.id}" in the episode's scenes file`);
      const layer = SW.html('div', { class: 'sw-scene', 'data-scene': sc.id }, root);
      const last = i === timing.scenes.length - 1;
      const t = {
        start: sc.start, end: last ? timing.duration : sc.end,
        p(n) { if (!paras[n]) throw new Error(`${sc.id}: no paragraph ${n}`); return paras[n].start; },
        pEnd(n) { if (!paras[n]) throw new Error(`${sc.id}: no paragraph ${n}`); return paras[n].end; },
      };
      build(tl, ctx, layer, t);
      // visibility: hidden before the scene, shown at its start, gone at its end
      tl.set(layer, { autoAlpha: 0 }, 0);
      if (sc.transition === 'cut' || i === 0) tl.set(layer, { autoAlpha: 1 }, t.start);
      else tl.fromTo(layer, { autoAlpha: 0 }, { autoAlpha: 1, duration: fade, ease: 'power1.inOut' }, t.start);
      if (!last) tl.set(layer, { autoAlpha: 0 }, t.end + (timing.scenes[i + 1].transition === 'cut' ? 0 : fade));
    });
  };
})();
