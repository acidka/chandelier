// create_text, edit_text (phase 2). ES3.
// Never reads ParagraphStyle.characterAttributes (crashes Illustrator, quirk B1): styles are only written/applied.
(function (A) {
  var JUST = { left: 'LEFT', center: 'CENTER', right: 'RIGHT', justify: 'FULLJUSTIFYLASTLINELEFT', justify_all: 'FULLJUSTIFY' };
  var CAPS = { normal: 'NORMAL', all: 'ALLCAPS', small: 'SMALLCAPS', all_small: 'ALLSMALLCAPS' };

  function styleByName(coll, name, what) {
    try { return coll.getByName(name); } catch (e) { throw new Error('No ' + what + ' named "' + name + '".'); }
  }
  // Character attributes on a TextRange. Colours via "fill"/"color".
  A.charStyle = function (r, s) {
    if (s.character_style) styleByName(A.doc().characterStyles, s.character_style, 'character style').applyTo(r, true);
    A.setCharAttrs(r.characterAttributes, s);
  };
  // Text colour. A scripted gradient on characters renders black (quirk C33: whatever origin/length or route), so
  // refuse it instead of producing black text silently (bugs.md #14).
  A.GRAD_TEXT = 'Gradients on live text render black when set by a script (Illustrator, quirk C33): use a solid colour, ' +
    'or outline the text (path_ops {op: "outline_text"}) and fill the outlines with the gradient.';
  A.textColor = function (spec) {
    if (String(spec).indexOf('gradient:') === 0) throw new Error(A.GRAD_TEXT);
    return A.color(spec);
  };
  // Write character attributes (also on a style's characterAttributes: writing is safe, reading is not, B1).
  A.setCharAttrs = function (ca, s) {
    var col = s.fill !== undefined ? s.fill : s.color;
    if (s.font) ca.textFont = A.font(s.font);
    if (s.size !== undefined) ca.size = s.size;
    if (col !== undefined) ca.fillColor = A.textColor(col);
    if (s.stroke !== undefined) { ca.strokeColor = A.textColor(s.stroke); if (s.stroke !== 'none' && s.stroke_width === undefined) ca.strokeWeight = 1; }
    if (s.stroke_width !== undefined) ca.strokeWeight = s.stroke_width;
    if (s.leading !== undefined) { if (s.leading === 'auto') ca.autoLeading = true; else { ca.autoLeading = false; ca.leading = s.leading; } }
    if (s.tracking !== undefined) ca.tracking = s.tracking;
    if (s.baseline_shift !== undefined) ca.baselineShift = s.baseline_shift;
    if (s.underline !== undefined) ca.underline = s.underline;
    if (s.strikethrough !== undefined) ca.strikeThrough = s.strikethrough;
    if (s.caps) ca.capitalization = FontCapsOption[CAPS[s.caps]];
    if (s.horizontal_scale !== undefined) ca.horizontalScale = s.horizontal_scale;
  };
  // [{at (pt), align, leader, decimal}] -> TabStopInfo list. It replaces the paragraph's stops; an empty list doesn't
  // clear them (C47), so it is refused.
  var TAB = { left: 'Left', center: 'Center', right: 'Right', decimal: 'Decimal' }, TAB_KEYS = { at: 1, align: 1, leader: 1, decimal: 1 };
  function tabStops(list) {
    if (!list.length) throw new Error('tabs needs at least one stop; to remove stops apply a paragraph_style without them.');
    var out = [], last = -1;
    for (var i = 0; i < list.length; i++) {
      var t = list[i], o = new TabStopInfo(), k;
      for (k in t) if (t.hasOwnProperty(k) && !TAB_KEYS[k]) throw new Error('tabs: unknown field "' + k + '". Use at, align, leader, decimal.');
      if (!(t.at > last)) throw new Error('tabs: each stop needs at (pt from the text edge), in rising order.');
      if (t.align && !TAB[t.align]) throw new Error('tabs: align must be left, center, right or decimal, not "' + t.align + '".');
      last = o.position = t.at;
      o.alignment = TabStopAlignment[TAB[t.align || 'left']];
      if (t.leader) o.leader = String(t.leader);
      if (t.align === 'decimal') o.decimalCharacter = t.decimal || '.';
      out.push(o);
    }
    return out;
  }
  // Paragraph attributes on a TextRange.
  // Illustrator silently ignores a write that would leave every attribute of a paragraph at its default
  // (e.g. align: "left" on centered text with no other overrides, or space_before: 0 / space_after: 0).
  // When that happens on a TextRange, nudge spaceAfter to 0.01 pt (invisible) and write again so it sticks.
  function fixDefaultPara(r, s) {
    var wantJust = s.align ? Justification[JUST[s.align]] : null;
    var wantBefore = s.space_before !== undefined ? s.space_before : null;
    var wantAfter = s.space_after !== undefined ? s.space_after : null;
    if (!wantJust && wantBefore === null && wantAfter === null) return;
    var paras;
    try { paras = r.paragraphs; } catch (e) { return; }
    if (!paras || !paras.length) return;
    for (var i = 0; i < paras.length; i++) {
      var pa = paras[i].paragraphAttributes;
      var stuck = false;
      try {
        if (wantJust && pa.justification !== wantJust) stuck = true;
        if (wantBefore !== null && Math.abs(pa.spaceBefore - wantBefore) > 0.02) stuck = true;
        if (wantAfter !== null && Math.abs(pa.spaceAfter - wantAfter) > 0.02) stuck = true;
      } catch (e) { continue; }
      if (!stuck) continue;
      try {
        var sa = pa.spaceAfter;
        if (sa === 0 || wantAfter === 0) pa.spaceAfter = 0.01;
        if (wantJust) pa.justification = wantJust;
        if (wantBefore !== null) pa.spaceBefore = wantBefore;
        if (wantAfter !== null && wantAfter !== 0) pa.spaceAfter = wantAfter;
      } catch (e2) {}
    }
  }
  A.paraStyle = function (r, s) {
    if (s.paragraph_style) styleByName(A.doc().paragraphStyles, s.paragraph_style, 'paragraph style').applyTo(r, true);
    A.setParaAttrs(r.paragraphAttributes, s);
    fixDefaultPara(r, s);
  };
  A.setParaAttrs = function (pa, s) {
    if (s.align) { if (!JUST[s.align]) throw new Error('Unknown align "' + s.align + '".'); pa.justification = Justification[JUST[s.align]]; }
    if (s.space_before !== undefined) pa.spaceBefore = s.space_before;
    if (s.space_after !== undefined) pa.spaceAfter = s.space_after;
    if (s.first_indent !== undefined) pa.firstLineIndent = s.first_indent;
    if (s.left_indent !== undefined) pa.leftIndent = s.left_indent;
    if (s.right_indent !== undefined) pa.rightIndent = s.right_indent;
    if (s.hyphenation !== undefined) pa.hyphenation = s.hyphenation;
    if (s.tabs !== undefined) pa.tabStops = tabStops(s.tabs);
  };
  // Illustrator's default composer doesn't join or reorder complex scripts (quirk C55): Arabic and Hebrew come out
  // reversed, Indic letters unjoined. want: "auto" (default; world-ready for such text, else left as it is) | "world" | "latin".
  function complexScript(s) {
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c >= 0x590 && (c <= 0xDFF || (c >= 0xFB1D && c <= 0xFDFF) || (c >= 0xFE70 && c <= 0xFEFE))) return true; }
    return false;
  }
  A.composer = function (r, text, want) {
    if (want === undefined || want === 'auto') { if (!complexScript(String(text))) return; want = 'world'; }
    if (want !== 'world' && want !== 'latin') throw new Error('composer must be auto, world or latin, not "' + want + '".');
    var eng = want === 'world' ? ComposerEngineType.optycaComposer : ComposerEngineType.latinCJKComposer;
    r.paragraphAttributes.composerEngine = eng;
    if (want === 'world') return;
    // latin is the default: ignored where every other attribute is at its default too (C52)
    for (var i = 0; i < r.paragraphs.length; i++) {
      var pa = r.paragraphs[i].paragraphAttributes;
      try { if (pa.composerEngine === eng) continue; } catch (e) { continue; } // an empty paragraph can't be read
      if (pa.spaceAfter === 0) pa.spaceAfter = 0.01;
      pa.composerEngine = eng;
    }
  };
  function textOf(s) {
    var t = s.text !== undefined ? s.text : s.contents;
    if (t === undefined || t === null) throw new Error('text is required.');
    return String(t).replace(/\r\n|\n/g, '\r');
  }
  // Move an item so its visible top-left is at (x, y) in session coordinates.
  A.moveTo = function (it, x, y) {
    var b = A.box(it), p0 = A.P(b[0], b[1]), p1 = A.P(x === undefined ? b[0] : x, y === undefined ? b[1] : y);
    it.translate(p1[0] - p0[0], p1[1] - p0[1]);
  };
  A.overset = function (tf) {
    try {
      if (tf.kind === TextType.POINTTEXT) return false;
      var n = tf.characters.length;
      if (!n) return false;
      if (!tf.lines.length) return true;
      var l = tf.lines[tf.lines.length - 1];
      return l.characterOffset - 1 + l.length < n;
    } catch (e) { return false; }
  };

  function threaded(tf) { try { return tf.kind !== TextType.POINTTEXT && tf.story.textFrames.length > 1; } catch (e) { return false; } }
  // flow: [[x, y, w, h] | {artboard, x, y, w, h}, ...]: the text of area frame tf runs on into new frames there.
  // Only new, empty frames are linked: text already in a target frame ends up scrambled into the story (C47).
  function flow(tf, boxes) {
    if (tf.kind !== TextType.AREATEXT) throw new Error('flow needs area text (w, h).');
    var fr = threaded(tf) ? tf.story.textFrames : null, out = [], prev = tf, c = tf.parent, had = fr ? fr.length : 1, nm = fr ? fr[0].name : tf.name;
    if (fr && fr[fr.length - 1].uuid !== tf.uuid) throw new Error('flow: ' + tf.uuid + ' already runs on into another frame; use the last one, ' + fr[fr.length - 1].uuid + '.');
    function add(x, y, w, h) {
      if (!(w > 0) || !(h > 0) || typeof x !== 'number' || typeof y !== 'number') throw new Error('flow: each frame is [x, y, w, h] or {artboard, x, y, w, h} with w and h > 0.');
      var p = A.P(x, y);
      return c.textFrames.areaText(c.pathItems.rectangle(p[1], p[0], A.u(w), A.u(h)));
    }
    try {
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i], n;
        if (b instanceof Array) n = add(b[0], b[1], b[2], b[3]);
        else if (b.artboard === undefined) n = add(b.x, b.y, b.w, b.h);
        else n = A.at(b.artboard, function () { return add(b.x, b.y, b.w, b.h); });
        out.push(A.track(n));
        if (nm) n.name = nm + '-' + (had + i + 1);
        prev.nextFrame = n;
        prev = n;
      }
    } catch (e) {
      for (var j = out.length - 1; j >= 0; j--) { try { out[j].remove(); } catch (e2) {} }
      throw e;
    }
    return out;
  }

  var flowed = {}; // create_text: frames flow added, by the uuid of the frame they continue
  function makeText(s) {
    var c = A.container(s), kind = s.kind || (s.on_path !== undefined ? 'path' : (s.w !== undefined ? 'area' : 'point')), tf, host = null;
    var text = textOf(s);
    if (kind === 'point') {
      tf = c.textFrames.pointText(A.P(s.x || 0, s.y || 0));
    } else if (kind === 'area') {
      if (!(s.w > 0) || !(s.h > 0)) throw new Error('area text needs w and h (> 0).');
      var p = A.P(s.x || 0, s.y || 0);
      host = c.pathItems.rectangle(p[1], p[0], A.u(s.w), A.u(s.h));
      tf = c.textFrames.areaText(host);
    } else if (kind === 'path') {
      if (s.on_path === undefined) throw new Error('path text needs on_path (a path ref).');
      var src = A.ref(s.on_path);
      if (src.typename !== 'PathItem') throw new Error('on_path must be a path, not ' + src.typename + '.');
      host = s.keep_path ? src.duplicate() : src;
      tf = c.textFrames.pathText(host);
    } else throw new Error('Unknown text kind "' + kind + '". Use point, area or path.');
    A.track(tf);
    try {
      tf.contents = text;
      A.retry(function () {
        A.paraStyle(tf.textRange, s);
        A.charStyle(tf.textRange, s);
        A.composer(tf.textRange, text, s.composer);
      });
      if (s.name) tf.name = s.name;
      var more = s.flow ? flow(tf, s.flow) : [];
      if (more.length) flowed[tf.uuid] = more;
      for (var i = 0; i < more.length; i++) A.applyStyle(more[i], { opacity: s.opacity, blend: s.blend, hidden: s.hidden, locked: s.locked });
      A.applyStyle(tf, { opacity: s.opacity, blend: s.blend, name: s.name, note: s.note, hidden: s.hidden, locked: s.locked });
      if (kind === 'point' && s.y_ref === 'top') A.moveTo(tf, undefined, s.y || 0);
    } catch (e) {
      try { tf.remove(); } catch (e2) {}
      throw e;
    }
    return tf;
  }
  // Point text can't overset: it grows, past its artboard (issue #5: 126 -> 504 pt on a 232 pt artboard, silently).
  // How far a point text frame sticks out of the artboard it overlaps most, in pt (0 = inside; -1 = on no artboard).
  A.overhang = function (tf) {
    try { if (tf.kind !== TextType.POINTTEXT) return 0; } catch (e) { return 0; }
    var b = A.vb(tf), abs = A.doc().artboards, best = null, bestArea = 0;
    for (var i = 0; i < abs.length; i++) {
      var r = abs[i].artboardRect;
      var w = Math.min(b[2], r[2]) - Math.max(b[0], r[0]), h = Math.min(b[1], r[1]) - Math.max(b[3], r[3]);
      if (w > 0 && h > 0 && w * h > bestArea) { bestArea = w * h; best = r; }
    }
    if (!best) return -1;
    var o = Math.max(best[0] - b[0], b[2] - best[2], b[1] - best[1], best[3] - b[3]);
    return o > 0.5 ? o : 0;
  };
  function reportOffArtboard(frames, res, grownFrom) {
    var off = [], notes = [];
    for (var i = 0; i < frames.length; i++) {
      var o = A.overhang(frames[i]);
      if (!o) continue;
      off.push(frames[i].uuid);
      notes.push(frames[i].uuid + (o < 0 ? ' (on no artboard)' : ' (' + (Math.round(A.toU(o) * 10) / 10) + ' ' + A.S.units + ' out)'));
    }
    if (off.length) { res.off_artboard = off; A.warn(off.length + ' point text frame(s) reach past the artboard: ' + notes.join(', ') + '. Shorten the text, lower the size, or use area text (w, h).'); }
    if (grownFrom) {
      var grown = [];
      for (i = 0; i < frames.length; i++) {
        var w0 = grownFrom[frames[i].uuid];
        if (!w0) continue;
        var w1 = A.vb(frames[i]); w1 = w1[2] - w1[0];
        if (w1 > w0 * 1.5) grown.push(frames[i].uuid + ' ' + (Math.round(A.toU(w0) * 10) / 10) + ' -> ' + (Math.round(A.toU(w1) * 10) / 10) + ' ' + A.S.units);
      }
      if (grown.length) A.warn('Point text grew wider: ' + grown.join(', ') + '. Check its neighbours.');
    }
  }
  // -- one text built as a stack of single-line frames ---------------------------------
  // Agents set a paragraph line by line; a person then can't edit it as text. A stack: point text frames of one line in
  // one layer or group, same font, size and colour, one line distance apart, sharing a left, centre or right edge.
  // Tables are left out: three or more texts on each baseline, or lines of three characters or less, or only figures.
  // Returns [{frames (top first), edge}].
  function lineInfo(tf) {
    try {
      if (tf.kind !== TextType.POINTTEXT || tf.locked || tf.hidden || A.layerOf(tf).locked) return null;
      var c = tf.contents;
      if (!c.length || /[\r\n\x03]/.test(c) || Math.abs(tf.matrix.mValueB) > 0.001) return null;
      var ca = A.chars(tf)[0].characterAttributes, b = tf.geometricBounds, an = tf.anchor, p = tf.parent;
      return { tf: tf, text: c, x: an[0], y: an[1], b: b, size: ca.size, just: String(tf.paragraphs[0].paragraphAttributes.justification),
        key: [A.fontName(ca.textFont), ca.size, A.colorStr(ca.fillColor), p.typename === 'Layer' ? 'L' + p.name : p.uuid].join('|') };
    } catch (e) { return null; }
  }
  function edgesOf(p, q) {
    var t = 0.12 * p.size, e = {};
    e.anchor = p.just === q.just && Math.abs(p.x - q.x) <= t;
    e.left = Math.abs(p.b[0] - q.b[0]) <= t;
    e.center = Math.abs(p.b[0] + p.b[2] - q.b[0] - q.b[2]) <= 2 * t;
    e.right = Math.abs(p.b[2] - q.b[2]) <= t;
    return e;
  }
  function firstEdge(e) { return e.anchor ? 'anchor' : (e.left ? 'left' : (e.center ? 'center' : (e.right ? 'right' : null))); }
  A.stacks = function (frames) {
    var L = [], rows = {}, abs = A.doc().artboards, out = [], i, j, k;
    function row(p, d) { return p.ab + ':' + (Math.round(p.y) + d); }
    for (i = 0; i < frames.length; i++) {
      var p = lineInfo(frames[i]);
      if (!p) continue;
      p.ab = -1;
      for (k = 0; k < abs.length; k++) { var r = abs[k].artboardRect; if (p.x >= r[0] && p.x <= r[2] && p.y <= r[1] && p.y >= r[3]) { p.ab = k; break; } }
      rows[row(p, 0)] = (rows[row(p, 0)] || 0) + 1;
      L.push(p);
    }
    L.sort(function (p, q) { return q.y - p.y; });
    for (i = 0; i < L.length; i++) {
      if (L[i].used) continue;
      var run = [L[i]], edges = { anchor: true, left: true, center: true, right: true }, step = 0;
      for (j = i + 1; j < L.length; j++) {
        var last = run[run.length - 1], q = L[j], d = last.y - q.y;
        if (d > 1.75 * last.size) break;
        if (q.used || q.key !== last.key || d < 0.8 * last.size || (step && Math.abs(d - step) > 0.08 * step)) continue;
        var e = edgesOf(run[0], q), both = {};
        for (k in edges) if (edges.hasOwnProperty(k)) both[k] = edges[k] && e[k];
        if (!firstEdge(both)) continue;
        edges = both;
        if (!step) step = d;
        run.push(q);
      }
      if (run.length < 2) continue;
      var table = true, small = true, fr = [];
      for (k = 0; k < run.length; k++) {
        run[k].used = true;
        fr.push(run[k].tf);
        if ((rows[row(run[k], -1)] || 0) + (rows[row(run[k], 0)] || 0) + (rows[row(run[k], 1)] || 0) < 3) table = false;
        if (run[k].text.length > 3 && !/^[\d\s.,:%$+\-\/]+$/.test(run[k].text)) small = false;
      }
      if (!table && !small) out.push({ frames: fr, edge: firstEdge(edges) });
    }
    return out;
  };
  var KEEP = ['textFont', 'size', 'fillColor', 'tracking', 'horizontalScale', 'verticalScale', 'baselineShift', 'capitalization', 'underline', 'strikeThrough', 'overprintFill'];
  function look(ca) {
    var o = { key: '' };
    for (var i = 0; i < KEEP.length; i++) {
      var k = KEEP[i], v;
      try { v = ca[k]; } catch (e) { continue; }
      o[k] = v;
      o.key += '|' + (k === 'textFont' ? A.fontName(v) : (/Color$/.test(k) ? A.colorStr(v) : v));
    }
    o.stroke = 'none';
    try { o.stroke = A.colorStr(ca.strokeColor); o.strokeColor = ca.strokeColor; o.strokeWeight = ca.strokeWeight; } catch (e2) {}
    o.key += '|' + o.stroke + (o.stroke === 'none' ? '' : ' ' + o.strokeWeight);
    return o;
  }
  // Frames (any order) -> one point text in the top one. Every baseline stays where it was (leading per line), and so
  // does the styling of each character. The other frames are removed.
  function joinText(frames, edge) {
    var i, k, L = [], u = null, min = [1e9, 1e9], max = [-1e9, -1e9];
    for (i = 0; i < frames.length; i++) {
      if (frames[i].kind !== TextType.POINTTEXT) throw new Error('join needs point text; ' + frames[i].uuid + ' is not. Put its text in with edit_text {contents}.');
      if (Math.abs(frames[i].matrix.mValueB) > 0.001) throw new Error('join needs level text; ' + frames[i].uuid + ' is rotated.');
      L.push({ tf: frames[i], y: frames[i].anchor[1], x: frames[i].anchor[0], b: frames[i].geometricBounds, size: 12, just: String(frames[i].paragraphs.length ? frames[i].paragraphs[0].paragraphAttributes.justification : '') });
    }
    L.sort(function (p, q) { return q.y - p.y; });
    for (i = 0; i < L.length; i++) L[i].size = A.chars(L[i].tf)[0].characterAttributes.size;
    if (!edge) {
      var all = { anchor: true, left: true, center: true, right: true };
      for (i = 1; i < L.length; i++) { var e = edgesOf(L[0], L[i]); for (k in all) if (all.hasOwnProperty(k)) all[k] = all[k] && e[k]; }
      edge = firstEdge(all);
      if (!edge) throw new Error('join needs texts that share a left, centre or right edge. Join each column on its own.');
    }
    var text = '', runs = [], lead = [], y = 0;
    for (i = 0; i < L.length; i++) {
      var tf = L[i].tf, ch = A.chars(tf), c = tf.contents, start = text.length, prev = null, below = L[i].y;
      min = [Math.min(min[0], L[i].b[0]), 0]; max = [Math.max(max[0], L[i].b[2]), 0];
      if (i) { if (!(y - L[i].y > 0)) throw new Error('join needs one text per line; ' + tf.uuid + ' is on the same line as another.'); text += '\r'; start++; lead.push({ at: start, v: y - L[i].y }); }
      for (k = 0; k < c.length; k++) {
        var lk = look(ch[k].characterAttributes);
        if (k && /[\r\x03]/.test(c.charAt(k - 1))) { var ld = ch[k].characterAttributes.leading; lead.push({ at: start + k, v: ld }); below -= ld; }
        if (prev && prev.look.key === lk.key) prev.len++;
        else { prev = { at: start + k, len: 1, look: lk }; runs.push(prev); }
      }
      text += c;
      y = below; // the baseline of this frame's last line
    }
    u = L[0].tf;
    var base = runs[0].look;
    u.contents = text;
    A.retry(function () {
      var pa = u.textRange.paragraphAttributes, m, r, n;
      pa.spaceBefore = 0; pa.spaceAfter = 0;
      if (edge !== 'anchor') pa.justification = Justification[{ left: 'LEFT', center: 'CENTER', right: 'RIGHT' }[edge]];
      for (m = 0; m < lead.length; m++) {
        n = m + 1 < lead.length ? lead[m + 1].at : text.length;
        r = rangeAt(u, lead[m].at, Math.max(1, n - lead[m].at)).characterAttributes;
        r.autoLeading = false; r.leading = lead[m].v;
      }
      for (m = 0; m < runs.length; m++) {
        if (runs[m].look.key === base.key) continue;
        r = rangeAt(u, runs[m].at, runs[m].len).characterAttributes;
        for (n = 0; n < KEEP.length; n++) if (runs[m].look[KEEP[n]] !== undefined) { try { r[KEEP[n]] = runs[m].look[KEEP[n]]; } catch (e2) {} }
        // a stroke weight alone would switch a stroke on: only where the stroke differs from the first line's
        var sk = runs[m].look;
        if (sk.stroke !== 'none') { r.strokeColor = sk.strokeColor; r.strokeWeight = sk.strokeWeight; }
        else if (base.stroke !== 'none') r.strokeColor = new NoColor();
      }
    });
    var b = u.geometricBounds, dx = 0;
    if (edge === 'left') dx = min[0] - b[0];
    else if (edge === 'right') dx = max[0] - b[2];
    else if (edge === 'center') dx = (min[0] + max[0] - b[0] - b[2]) / 2;
    u.translate(dx, L[0].y - u.anchor[1]);
    for (i = 1; i < L.length; i++) L[i].tf.remove();
    return u;
  }
  function uuids(list) { var o = []; for (var i = 0; i < list.length; i++) o.push(list[i].uuid); return o; }

  A.cmd.create_text = function (a) {
    var firsts, made = [], over = [], i, k;
    flowed = {};
    try { firsts = A.createEach(a, makeText); } catch (e) {
      for (k in flowed) if (flowed.hasOwnProperty(k)) for (i = 0; i < flowed[k].length; i++) { try { flowed[k][i].remove(); } catch (e2) {} }
      throw e;
    }
    for (i = 0; i < firsts.length; i++) made = made.concat([firsts[i]], flowed[firsts[i].uuid] || []);
    var res = A.outList(made);
    for (i = 0; i < made.length; i++) if (A.overset(made[i])) over.push(made[i].uuid);
    if (over.length) { res.overset = over; A.warn(over.length + ' area/path text frame(s) are too small for their text (overset): ' + over.join(', ')); }
    reportOffArtboard(made, res, null);
    var st = a.cells ? [] : A.stacks(firsts); // cells: a table, one text per cell
    for (i = 0; i < st.length; i++) A.warn(st[i].frames.length + ' texts look like the lines of one text ("' + st[i].frames[0].contents.slice(0, 30) + '" ...). Unless they are separate labels, make them one object: edit_text {refs: ' + A.json(uuids(st[i].frames)) + ', join: "lines"}. Next time: one text with "\\n" and leading.');
    return res;
  };

  // -- edit_text ---------------------------------------------------------------------
  // occurrences of needle in hay: [[start, length], ...]
  function findAll(hay, needle, ci) {
    var out = [], h = ci ? hay.toLowerCase() : hay, n = ci ? needle.toLowerCase() : needle, k = 0;
    if (!n.length) return out;
    while ((k = h.indexOf(n, k)) >= 0) { out.push([k, n.length]); k += n.length; }
    return out;
  }
  function rangeAt(tf, start, len) {
    var r = tf.textRange.characters[start];
    r.length = len;
    return r;
  }
  var CHAR_KEYS = ['character_style', 'font', 'size', 'fill', 'color', 'stroke', 'stroke_width', 'leading', 'tracking', 'baseline_shift', 'underline', 'strikethrough', 'caps', 'horizontal_scale'];
  var PARA_KEYS = ['paragraph_style', 'align', 'space_before', 'space_after', 'first_indent', 'left_indent', 'right_indent', 'hyphenation', 'tabs'];
  function anyKey(s, keys) { for (var i = 0; i < keys.length; i++) if (s[keys[i]] !== undefined) return true; return false; }

  function widthOf(tf) { var b = A.vb(tf); return b[2] - b[0]; }
  function scaleRuns(tf, key, k) {
    var rs = A.chars(tf);
    for (var r = 0; r < rs.length; r++) { var ca = rs[r].characterAttributes; ca[key] = ca[key] * k; }
  }
  // returns {uuid, hscale, size} (factors applied) when the frame had to shrink, else null
  function fitWidth(tf, target) {
    var w = widthOf(tf);
    if (!(w > target) || target <= 0) return null;
    var kh = Math.max(0.8, target / w);
    A.retry(function () { scaleRuns(tf, 'horizontalScale', kh); });
    var ks = 1, w2 = widthOf(tf);
    if (w2 > target + 0.01) { ks = target / w2; A.retry(function () { scaleRuns(tf, 'size', ks); }); }
    var out = { uuid: tf.uuid, hscale: Math.round(kh * 1000) / 10, size: Math.round(ks * 1000) / 10, width: A.toU(widthOf(tf)) };
    if (ks < 0.7) A.warn('Text ' + tf.uuid + ' shrank to ' + out.size + ' % of its size to fit max_width: shorten it instead?');
    return out;
  }

  A.cmd.edit_text = function (a) {
    var frames = [], i, j, k, total = 0;
    if (a.refs !== undefined) {
      var rs = A.refs(a.refs);
      for (i = 0; i < rs.length; i++) {
        if (rs[i].typename === 'TextFrame') frames.push(rs[i]);
        else if (rs[i].typename === 'GroupItem') A.walk(function (it) { if (it.typename === 'TextFrame') frames.push(it); }, rs[i]);
      }
    } else if (a.replace || a.join === 'lines') A.walk(function (it) { if (it.typename === 'TextFrame') frames.push(it); });
    else throw new Error('Give refs (text frames or groups), or replace:{find, with} to work on every text frame.');
    if (!frames.length) throw new Error('No text frames in ' + A.json(a.refs) + '.');
    if (a.flow && frames.length !== 1) throw new Error('flow continues one text frame; refs give ' + frames.length + '.');
    var changed = [], widths = {}, fitted = [], joined = [];
    if (a.join) {
      var sets = a.join === 'all' ? [{ frames: frames }] : A.stacks(frames), one = [];
      if (!sets.length) throw new Error('join: "lines" needs stacked lines and found none here (point text, same font, size and colour, one line apart, a shared edge). join: "all" joins exactly the texts in refs.');
      if (a.join === 'all' && frames.length < 2) throw new Error('join: "all" needs at least 2 texts in refs.');
      for (i = 0; i < sets.length; i++) {
        var from = uuids(sets[i].frames), tj = joinText(sets[i].frames, sets[i].edge), gone = [];
        for (j = 0; j < from.length; j++) if (from[j] !== tj.uuid) gone.push(from[j]);
        joined.push({ uuid: tj.uuid, lines: tj.contents.split('\r').length, replaced: gone });
        one.push(tj);
      }
      frames = one;
    }
    for (i = 0; i < frames.length; i++) {
      var tf = frames[i], n = joined.length ? 1 : 0;
      try { if (tf.kind === TextType.POINTTEXT) { var vb0 = A.vb(tf); widths[tf.uuid] = vb0[2] - vb0[0]; } } catch (e) {}
      if (tf.locked) { A.warn('Skipped locked text frame ' + tf.uuid + '.'); continue; }
      // a threaded frame's own contents are only its part of the story: replace the whole story
      if (a.contents !== undefined) { (threaded(tf) ? tf.story.textRange : tf).contents = String(a.contents).replace(/\r\n|\n/g, '\r'); n++; }
      if (a.replace) {
        var find = String(a.replace.find), rep = String(a.replace['with'] === undefined ? '' : a.replace['with']).replace(/\n/g, '\r');
        var hits = findAll(tf.contents, find, a.replace.ignore_case);
        if (a.replace.all === false && hits.length > 1) hits = [hits[0]];
        // replace from the end so earlier offsets stay valid; styling of the first replaced character is kept
        for (k = hits.length - 1; k >= 0; k--) { rangeAt(tf, hits[k][0], hits[k][1]).contents = rep; n++; }
      }
      if (anyKey(a, PARA_KEYS)) { A.retry(function () { A.paraStyle(tf.textRange, a); }); n++; }
      if (anyKey(a, CHAR_KEYS)) { A.retry(function () { A.charStyle(tf.textRange, a); }); n++; }
      if (a.ranges) {
        for (j = 0; j < a.ranges.length; j++) {
          var R = a.ranges[j], spans = [];
          if (R.match !== undefined) {
            spans = findAll(tf.contents, String(R.match), R.ignore_case);
            if (R.nth !== undefined) spans = spans.length > R.nth ? [spans[R.nth]] : [];
          } else {
            var len = tf.contents.length, st = R.start || 0, en = R.end === undefined ? len : R.end;
            if (st < 0) st = Math.max(0, len + st);
            if (en < 0) en = Math.max(0, len + en);
            if (en > st) spans = [[st, Math.min(en, len) - st]];
          }
          for (k = 0; k < spans.length; k++) {
            var rg = rangeAt(tf, spans[k][0], spans[k][1]);
            (function (rg2, R2) { A.retry(function () { if (anyKey(R2, PARA_KEYS)) A.paraStyle(rg2, R2); A.charStyle(rg2, R2); }); })(rg, R);
            n++;
          }
        }
      }
      // new text, and a paragraph style (it clears overrides), need the composer set again
      if (a.composer !== undefined || a.contents !== undefined || a.replace || a.ranges || a.paragraph_style || joined.length) {
        var whole = threaded(tf) ? tf.story.textRange : tf.textRange;
        A.retry(function () { A.composer(whole, whole.contents, a.composer); });
        if (a.composer !== undefined) n++;
      }
      // B8 (issue #5): point text wider than max_width shrinks: horizontal scale first (to 80 % of each run's), then size
      if (a.max_width !== undefined && tf.kind === TextType.POINTTEXT) {
        var fitR = fitWidth(tf, A.u(a.max_width));
        if (fitR) { fitted.push(fitR); n++; }
      }
      var more = a.flow ? flow(tf, a.flow) : [];
      if (more.length) n++;
      if (n) { total += n; changed.push(tf); changed = changed.concat(more); }
    }
    var res = A.outList(changed);
    res.edits = total;
    if (joined.length) res.joined = joined;
    if (fitted.length) res.fitted = fitted;
    var over = [];
    for (i = 0; i < changed.length; i++) if (A.overset(changed[i])) over.push(changed[i].uuid);
    if (over.length) { res.overset = over; A.warn(over.length + ' text frame(s) now overset: ' + over.join(', ')); }
    reportOffArtboard(changed, res, widths);
    return res;
  };
})($.global.AIA);
