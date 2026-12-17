// transform_items, duplicate_items (phase 2). ES3.
(function (A) {
  // session delta -> document delta
  A.dxy = function (dx, dy) {
    return A.S.origin === 'document' ? [A.u(dx || 0), A.u(dy || 0)] : [A.u(dx || 0), -A.u(dy || 0)];
  };
  function center(b) { return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  function union(items) {
    var b = A.gb(items[0]).slice(0);
    for (var i = 1; i < items.length; i++) {
      var g = A.gb(items[i]);
      b = [Math.min(b[0], g[0]), Math.max(b[1], g[1]), Math.max(b[2], g[2]), Math.min(b[3], g[3])];
    }
    return b;
  }
  // anchor name -> point (document coords) of bounds [l,t,r,b]
  var AP = { top_left: [0, 0], top: [0.5, 0], top_right: [1, 0], left: [0, 0.5], center: [0.5, 0.5], right: [1, 0.5],
    bottom_left: [0, 1], bottom: [0.5, 1], bottom_right: [1, 1] };
  function anchorPoint(b, name) {
    var f = AP[name || 'center'];
    if (!f) throw new Error('Unknown origin "' + name + '".');
    return [b[0] + f[0] * (b[2] - b[0]), b[1] - f[1] * (b[1] - b[3])];
  }
  // Apply a linear map M (2x2, document coords) about point P: transform about the item's own centre, then
  // translate by M(C-P)+P-C. Never depends on Illustrator's ruler/document origin.
  function linearAbout(it, kind, val, P, s) {
    var C = center(A.gb(it)), v = [C[0] - P[0], C[1] - P[1]], m;
    var lw = s.scale_strokes ? null : 100;
    if (kind === 'rotate') {
      var r = val * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
      it.rotate(val, true, true, true, true, Transformation.CENTER);
      m = [cs * v[0] - sn * v[1], sn * v[0] + cs * v[1]];
    } else { // scale [sx%, sy%] (reflect = negative)
      var sx = val[0] / 100, sy = val[1] / 100;
      it.resize(val[0], val[1], true, true, true, true, lw === null ? Math.sqrt(Math.abs(sx * sy)) * 100 : lw, Transformation.CENTER);
      m = [sx * v[0], sy * v[1]];
    }
    it.translate(m[0] + P[0] - C[0], m[1] + P[1] - C[1]);
  }
  // One transform step on a list of items.
  function transformOnce(items, s) {
    var i, ub = s.as_group ? union(items) : null;
    function pivot(it) {
      if (s.origin instanceof Array) return A.P(s.origin[0], s.origin[1]);
      return anchorPoint(ub || A.gb(it), s.origin);
    }
    for (i = 0; i < items.length; i++) {
      var it = items[i], P;
      if (s.scale !== undefined || s.sx !== undefined || s.sy !== undefined) {
        P = pivot(it);
        var sx = s.sx !== undefined ? s.sx : (s.scale !== undefined ? s.scale : 100), sy = s.sy !== undefined ? s.sy : (s.scale !== undefined ? s.scale : 100);
        linearAbout(it, 'scale', [sx, sy], P, s);
      }
      // the server sends "reflect" as "flip": every ExtendScript object has a built-in .reflect (quirk C13)
      if (typeof s.flip === 'string') {
        P = pivot(it);
        linearAbout(it, 'scale', s.flip === 'horizontal' ? [-100, 100] : [100, -100], P, { scale_strokes: true });
      }
      if (s.rotate) {
        P = pivot(it);
        // session angle: positive = clockwise on screen when y grows down (artboard origin)
        linearAbout(it, 'rotate', A.S.origin === 'document' ? s.rotate : -s.rotate, P, s);
      }
      if (s.dx || s.dy) { var d = A.dxy(s.dx, s.dy); it.translate(d[0], d[1]); }
    }
  }
  A.cmd.transform_items = function (a) {
    var items = A.refs(a.refs), i;
    if (!items.length) throw new Error('No items for ' + A.json(a.refs) + '.');
    for (i = 0; i < items.length; i++) if (items[i].locked) throw new Error('Item ' + (items[i].name || items[i].uuid) + ' is locked.');
    if (!a.copies) { transformOnce(items, a); return A.outList(items); }
    // step and repeat: each copy is the previous one transformed again
    var made = [], prev = items;
    for (var c = 0; c < a.copies; c++) {
      var next = [];
      for (i = 0; i < prev.length; i++) next.push(A.track(prev[i].duplicate()));
      transformOnce(next, a);
      for (i = 0; i < next.length; i++) made.push(next[i]);
      prev = next;
    }
    return A.outList(made);
  };

  // -- duplicate_items ---------------------------------------------------------------
  function dest(a) {
    if (a.parent !== undefined || a.layer) return A.container(a);
    return null;
  }
  function dup(it, to) {
    var d = to ? it.duplicate(to, ElementPlacement.PLACEATBEGINNING) : it.duplicate();
    return A.track(d);
  }
  // Copy into another open document (B11, issue #5): same position relative to the artboard (the item's artboard, or
  // from_artboard -> the target's active artboard, or each of to_artboards there), into the target's layer `layer`
  // (created if missing) or its active layer. Illustrator brings the swatches and styles the copies use.
  function toDocument(a, items, doc) {
    var t = A.docByName(a.to_document);
    if (t === doc) throw new Error('to_document is the document the items are in: leave it out to copy within it.');
    // a document in the background reports 1 artboard (Illustrator 29.1, quirk C44): work with it in front, then back
    var fr0 = [], i;
    for (i = 0; i < items.length; i++) {
      var f = a.from_artboard !== undefined ? a.from_artboard : A.abOf(items[i], doc);
      if (f === null) f = doc.artboards.getActiveArtboardIndex();
      if (f >= doc.artboards.length) throw new Error('Artboard ' + f + ' does not exist.');
      var r0 = doc.artboards[f].artboardRect, g0 = A.gb(items[i]);
      fr0.push([g0[0] - r0[0], r0[1] - g0[1]]); // the item's offset from its artboard's top-left, measured here
    }
    app.activeDocument = t;
    try { return copyInto(a, items, doc, t, fr0); } finally { app.activeDocument = doc; }
  }
  function copyInto(a, items, doc, t, fr0) {
    var made = [], i, k;
    if (a.parent !== undefined) throw new Error('parent is a group of this document: with to_document give layer (a layer of "' + t.name + '").');
    var L = null;
    if (a.layer && a.layer !== '@active') {
      L = A.findLayer(a.layer, t);
      if (!L) { L = t.layers.add(); L.name = a.layer; }
    } else L = t.activeLayer;
    if (L.locked || !L.visible) throw new Error('Layer "' + L.name + '" of "' + t.name + '" is ' + (L.locked ? 'locked' : 'hidden') + ': unlock or show it, or give another layer.');
    var targets = a.to_artboards === 'all' ? null : a.to_artboards, n = t.artboards.length;
    if (targets === null) { targets = []; for (k = 0; k < n; k++) targets.push(k); }
    if (targets === undefined) targets = [t.artboards.getActiveArtboardIndex()];
    for (k = 0; k < targets.length; k++) if (targets[k] < 0 || targets[k] >= n) throw new Error('Artboard ' + targets[k] + ' does not exist in "' + t.name + '" (it has ' + n + ').');
    for (i = 0; i < items.length; i++) {
      for (k = 0; k < targets.length; k++) {
        var tr = t.artboards[targets[k]].artboardRect;
        var d = items[i].duplicate(L, ElementPlacement.PLACEATBEGINNING), g = A.gb(d);
        // place by the copy's own bounds: Illustrator maps coordinates between documents its own way
        d.translate(tr[0] + fr0[i][0] - g[0], tr[1] - fr0[i][1] - g[1]);
        if (a.name_suffix) d.name = (items[i].name || '') + String(a.name_suffix).replace('{artboard}', targets[k]);
        made.push({ it: d, ab: targets[k] });
      }
    }
    var out = [];
    for (i = 0; i < made.length && i < 100; i++) {
      var o = { uuid: made[i].it.uuid }, b = A.vb(made[i].it), r = t.artboards[made[i].ab].artboardRect;
      if (made[i].it.name) o.name = made[i].it.name;
      o.type = A.kindOf(made[i].it.typename);
      o.artboard = made[i].ab;
      o.box = [A.toU(b[0] - r[0]), A.toU(r[1] - b[1]), A.toU(b[2] - b[0]), A.toU(b[1] - b[3])];
      out.push(o);
    }
    var res = { document: t.name, layer: L.name, count: made.length, items: out };
    if (made.length > 100) res.more = (made.length - 100) + ' more not listed';
    res.note = 'The copies are in "' + t.name + '"; this session still works in "' + doc.name + '" (documents activate to switch). Their uuids are refs only there.';
    return res;
  }
  A.cmd.duplicate_items = function (a) {
    var items = A.refs(a.refs), doc = A.doc(), made = [], i, j, k, d;
    if (!items.length) throw new Error('No items for ' + A.json(a.refs) + '.');
    if (a.to_document !== undefined) return toDocument(a, items, doc);
    var to = dest(a);
    if (a.to_artboards !== undefined) {
      var targets = [];
      if (a.to_artboards === 'all') { for (k = 0; k < doc.artboards.length; k++) targets.push(k); } else targets = a.to_artboards;
      for (i = 0; i < items.length; i++) {
        var from = a.from_artboard !== undefined ? a.from_artboard : A.abOf(items[i], doc);
        if (from === null) throw new Error('Item ' + (items[i].name || items[i].uuid) + ' is on no artboard: give from_artboard.');
        var fr = doc.artboards[from].artboardRect;
        for (k = 0; k < targets.length; k++) {
          var t = targets[k];
          if (t === from) continue;
          if (t < 0 || t >= doc.artboards.length) throw new Error('Artboard ' + t + ' does not exist.');
          var tr = doc.artboards[t].artboardRect;
          d = dup(items[i], to);
          d.translate(tr[0] - fr[0], tr[1] - fr[1]);
          if (a.name_suffix) d.name = (items[i].name || '') + String(a.name_suffix).replace('{artboard}', t);
          made.push(d);
        }
      }
      return A.outList(made);
    }
    var rows = a.rows || 1, cols = a.cols || 1, count = a.count || 1;
    if (rows > 1 || cols > 1) {
      // grid: step = the selection's size + gap, unless step_x / step_y are given
      var ub = union(items), w = (ub[2] - ub[0]) / A.unit(), h = (ub[1] - ub[3]) / A.unit();
      var stx = a.step_x !== undefined ? a.step_x : w + (a.gap_x || 0), sty = a.step_y !== undefined ? a.step_y : h + (a.gap_y || 0);
      for (j = 0; j < rows; j++) for (k = 0; k < cols; k++) {
        if (j === 0 && k === 0) continue;
        for (i = 0; i < items.length; i++) {
          d = dup(items[i], to);
          var g = A.dxy(k * stx, j * sty);
          d.translate(g[0], g[1]);
          made.push(d);
        }
      }
      return A.outList(made);
    }
    for (var n = 1; n <= count; n++) {
      for (i = 0; i < items.length; i++) {
        d = dup(items[i], to);
        var o = A.dxy((a.dx || 0) * n, (a.dy || 0) * n);
        d.translate(o[0], o[1]);
        made.push(d);
      }
    }
    return A.outList(made);
  };
})($.global.AIA);
