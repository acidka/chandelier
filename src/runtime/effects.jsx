// effects (0.4). ES3. Live effects through PageItem.applyEffect(LiveEffect XML). The XML is undocumented: the forms
// here come from MIT-licensed community work (mark1bean/live-effect-functions-for-illustrator) and from the art
// styles Illustrator writes into uncompressed .ai files, and each was checked live (Illustrator 29.1, 2026-11-24).
// A malformed XML string fails with MRAP. Effects can't be read back from scripts (no API), only rendered.
// Lengths in session units; colours "Fill color" = "<model> <components 0..1>": 0 gray (ink), 1 CMYK, 5 RGB.
(function (A) {
  var BL = ['normal', 'multiply', 'screen', 'overlay', 'soft_light', 'hard_light', 'color_dodge', 'color_burn', 'darken',
    'lighten', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'];
  function blend(n, d) {
    if (n === undefined) return d;
    for (var i = 0; i < BL.length; i++) if (BL[i] === n) return i;
    throw new Error('Unknown blend "' + n + '". Use one of: ' + BL.join(', ') + '.');
  }
  function r(v) { return Math.round(v * 10000) / 10000; }
  function num(v, d) { return v === undefined ? d : +v; }
  function len(v, d) { return v === undefined ? d : A.u(+v); } // defaults are pt
  function fill(spec, d) {
    var c = A.color(spec === undefined ? d : spec), t = c.typename, k = 1;
    if (t === 'SpotColor') { k = c.tint / 100; c = c.spot.color; t = c.typename; }
    if (t === 'CMYKColor') return '1 ' + r(c.cyan * k / 100) + ' ' + r(c.magenta * k / 100) + ' ' + r(c.yellow * k / 100) + ' ' + r(c.black * k / 100);
    if (t === 'GrayColor') return '0 ' + r(c.gray * k / 100);
    if (t === 'RGBColor') return '5 ' + r(1 - (1 - c.red / 255) * k) + ' ' + r(1 - (1 - c.green / 255) * k) + ' ' + r(1 - (1 - c.blue / 255) * k);
    throw new Error('An effect colour must be CMYK, RGB or gray (or a swatch of one), not ' + spec + '.');
  }
  function le(name, data, colorKey, color) {
    var x = '<LiveEffect name="' + name + '"><Dict data="' + data + ' "';
    return x + (colorKey ? '><Entry name="' + colorKey + '" valueType="F"><Fill color="' + color + '"/></Entry></Dict>' : '/>') + '</LiveEffect>';
  }
  var WARP = ['arc', 'arc_lower', 'arc_upper', 'arch', 'bulge', 'shell_lower', 'shell_upper', 'flag', 'wave', 'fish', 'rise', 'fisheye', 'inflate', 'squeeze', 'twist'];
  function pct(e, k, d) {
    var v = num(e[k], d);
    if (!(v >= -100 && v <= 100)) throw new Error('warp: ' + k + ' must be -100 to 100.');
    return r(v / 100);
  }
  var JOIN = { round: 0, bevel: 1, miter: 2 };
  var FX = {
    drop_shadow: function (e) {
      return le('Adobe Drop Shadow', 'I blnd ' + blend(e.blend, 1) + ' R opac ' + r(num(e.opacity, 75) / 100) + ' R horz ' + r(len(e.x, 7)) + ' R vert ' + r(len(e.y, 7)) +
        ' R blur ' + r(len(e.blur, 5)) + ' B usePSLBlur 1 I csrc 0 R dark 100 B pair 1', 'sclr', fill(e.color, 'gray(100)'));
    },
    outer_glow: function (e) {
      return le('Adobe Outer Glow', 'I blnd ' + blend(e.blend, 1) + ' R opac ' + r(num(e.opacity, 75) / 100) + ' R blur ' + r(len(e.blur, 5)) + ' B usePSLBlur 1', 'sclr', fill(e.color, 'gray(100)'));
    },
    inner_glow: function (e) {
      return le('Adobe Inner Glow', 'I blnd ' + blend(e.blend, 2) + ' I gtyp ' + (e.from === 'center' ? 1 : 0) + ' R opac ' + r(num(e.opacity, 75) / 100) + ' R blur ' + r(len(e.blur, 5)), 'gclr', fill(e.color, 'gray(0)'));
    },
    round_corners: function (e) { return le('Adobe Round Corners', 'R radius ' + r(len(e.radius, 10))); },
    feather: function (e) { return le('Adobe Fuzzy Mask', 'R Radius ' + r(len(e.radius, 10))); },
    blur: function (e) { return le('Adobe PSL Gaussian Blur', 'R PrevDocScale 1 I PrevDres 300 R blur ' + r(len(e.radius, 3))); },
    offset: function (e) {
      var j = JOIN[e.joins || 'miter'];
      if (j === undefined) throw new Error('joins must be miter, round or bevel.');
      return le('Adobe Offset Path', 'R ofst ' + r(len(e.distance, 5)) + ' I jntp ' + j + ' R mlim ' + num(e.miter_limit, 4));
    },
    roughen: function (e) {
      var s = r(len(e.size, 5));
      return le('Adobe Roughen', 'R asiz ' + s + ' R size ' + s + ' R absoluteness 1 R dtal ' + num(e.detail, 10) + ' R roundness ' + (e.smooth ? 1 : 0));
    },
    zigzag: function (e) {
      return le('Adobe Zigzag', 'R amount ' + r(len(e.size, 4)) + ' R relAmount 0 R absoluteness 1 R ridges ' + num(e.ridges, 4) + ' R roundness ' + (e.smooth ? 1 : 0));
    },
    pucker_bloat: function (e) { return le('Adobe Punk and Bloat', 'R d_factor ' + num(e.amount, 20)); },
    // DeformStyle outside 1-15 can crash Illustrator: only the names in WARP get through
    warp: function (e) {
      var k = 0, i;
      for (i = 0; i < WARP.length; i++) if (WARP[i] === e.style) k = i + 1;
      if (!k) throw new Error('warp needs style: ' + WARP.join(', ') + '.');
      return le('Adobe Deform', 'I DeformStyle ' + k + ' B Rotate ' + (e.vertical ? 1 : 0) + ' R DeformValue ' + pct(e, 'bend', 50) +
        ' R DeformVert ' + pct(e, 'distort_y', 0) + ' R DeformHoriz ' + pct(e, 'distort_x', 0));
    },
    transform: function (e) {
      var sx = num(e.scale_x, num(e.scale, 100)), sy = num(e.scale_y, num(e.scale, 100)), deg = num(e.rotate, 0);
      return le('Adobe Transform', 'R scaleH_Percent ' + sx + ' R scaleV_Percent ' + sy + ' R scaleH_Factor ' + r(sx / 100) + ' R scaleV_Factor ' + r(sy / 100) +
        ' R moveH_Pts ' + r(len(e.x, 0)) + ' R moveV_Pts ' + r(-len(e.y, 0)) + ' R rotate_Degrees ' + deg + ' R rotate_Radians ' + r(deg * Math.PI / 180) +
        ' I numCopies ' + num(e.copies, 0) + ' I pinPoint 4 B scaleLines 0 B transformPatterns 1 B transformObjects 1 B reflectX 0 B reflectY 0 B randomize 0');
    }
  };
  A.effectXml = function (e) {
    if (e.xml) return String(e.xml);
    var f = FX[e.type];
    if (!f) {
      var names = []; for (var k in FX) if (FX.hasOwnProperty(k)) names.push(k);
      names.push('fade');
      throw new Error('Unknown effect "' + e.type + '". Use one of: ' + names.join(', ') + ', or {xml}.');
    }
    return f(e);
  };

  // -- fade: an opacity mask with a linear gradient ------------------------------------
  // No script call makes an opacity mask. A small PDF whose only group has a soft mask (/SMask) is opened, its group
  // copied into the document and its content swapped for the item (idea: ie3jp/illustrator-mcp-server PR #82, MIT).
  // The mask stays where it is when a script moves the group (quirk C54): the art would vanish. So the group's note holds
  // the options and its place (tags.add() fails on 29.1); A.fadeMoved finds moved ones, and a fade on a fade group makes the mask again.
  var TAG = 'chandelier-fade ', FADE = { to: 'right', start: 0, end: 100, opacity: 0 };
  function fadeTag(it) {
    if (it.typename !== 'GroupItem') return null;
    try { var s = String(it.note); return s.indexOf(TAG) === 0 ? s.slice(TAG.length) : null; } catch (e) { return null; }
  }
  function place(it) { var b = it.geometricBounds; return [Math.round(b[0]), Math.round(b[1]), Math.round(b[2]), Math.round(b[3])]; }
  A.fadeMoved = function (it) {
    var t = fadeTag(it);
    if (t === null) return false;
    var a = t.split('|')[1].split(','), b = place(it);
    for (var i = 0; i < 4; i++) if (Math.abs(a[i] - b[i]) > 1) return true;
    return false;
  };
  function fadeOptions(e, tag) {
    var o = {}, was = tag === null ? null : tag.split('|')[0].split(','), i = 0, k;
    for (k in FADE) if (FADE.hasOwnProperty(k)) { o[k] = e[k] !== undefined ? e[k] : (was ? (k === 'to' ? was[i] : +was[i]) : FADE[k]); i++; }
    if (o.to !== 'left' && o.to !== 'right' && o.to !== 'up' && o.to !== 'down') throw new Error('fade: to must be left, right, up or down.');
    if (!(o.start >= 0 && o.start < o.end && o.end <= 100)) throw new Error('fade: start and end are % of the item, 0 <= start < end <= 100.');
    if (!(o.opacity >= 0 && o.opacity <= 100)) throw new Error('fade: opacity (at the end) must be 0 to 100.');
    return o;
  }
  function fadePdf(b, o, cmyk) {
    var n = function (v) { return String(Math.round(v * 1000) / 1000); };
    var from = o.start / 100, to = o.end / 100, w = b[2] - b[0], h = b[1] - b[3], ax;
    if (o.to === 'right') ax = [b[0] + w * from, 0, b[0] + w * to, 0];
    else if (o.to === 'left') ax = [b[2] - w * from, 0, b[2] - w * to, 0];
    else if (o.to === 'down') ax = [0, b[1] - h * from, 0, b[1] - h * to];
    else ax = [0, b[3] + h * from, 0, b[3] + h * to];
    for (var i = 0; i < 4; i++) ax[i] = n(ax[i]);
    var box = [n(b[0] - 1), n(b[3] - 1), n(w + 2), n(h + 2)].join(' ') + ' re', cs = cmyk ? '/DeviceCMYK' : '/DeviceRGB';
    function stream(d, s) { return '<<' + d + '/Length ' + s.length + '>>\nstream\n' + s + '\nendstream'; }
    function form(c, res) { return '/Type/XObject/Subtype/Form/BBox[' + [n(b[0] - 1), n(b[3] - 1), n(b[2] + 1), n(b[1] + 1)].join(' ') + ']/Group<</S/Transparency/CS' + c + '/I true>>/Resources<<' + res + '>>'; }
    var obj = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
      '<</Type/Page/Parent 2 0 R/MediaBox[0 0 1000 1000]/Contents 4 0 R/Group<</S/Transparency/CS' + cs + '>>/Resources<</XObject<</X 5 0 R>>/ExtGState<</G 6 0 R>>>>>>',
      stream('', 'q /G gs /X Do Q'), stream(form(cs, ''), (cmyk ? '0 0 0 1 k ' : '0 0 0 rg ') + box + ' f'),
      '<</Type/ExtGState/SMask<</Type/Mask/S/Luminosity/G 7 0 R>>>>', stream(form('/DeviceGray', '/Shading<</S 8 0 R>>'), 'q ' + box + ' W n /S sh Q'),
      '<</ShadingType 2/ColorSpace/DeviceGray/Coords[' + ax.join(' ') + ']/Extend[true true]/Function<</FunctionType 2/Domain[0 1]/C0[1]/C1[' + n(o.opacity / 100) + ']/N 1>>>>'];
    var s = '%PDF-1.5\n', off = [];
    for (i = 0; i < obj.length; i++) { off.push(s.length); s += (i + 1) + ' 0 obj\n' + obj[i] + '\nendobj\n'; }
    var x = s.length;
    s += 'xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n';
    for (i = 0; i < off.length; i++) s += ('0000000000' + off[i]).slice(-10) + ' 00000 n \n';
    return s + 'trailer\n<</Size ' + (obj.length + 1) + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF\n';
  }
  A.fadePdf = fadePdf;
  function maskGroup(c) {
    for (var i = 0; i < c.pageItems.length; i++) {
      var p = c.pageItems[i];
      if (p.typename !== 'GroupItem') continue;
      if (!p.clipped) return p;
      if ((p = maskGroup(p))) return p;
    }
    return null;
  }
  function importMask(doc, layer, b, o) {
    var cmyk = doc.documentColorSpace === DocumentColorSpace.CMYK, tmp = null;
    var f = new File(Folder.temp.fsName + '/chandelier-fade-' + new Date().getTime() + '.pdf');
    try {
      f.encoding = 'BINARY'; f.lineFeed = 'Unix';
      if (!f.open('w')) throw new Error('fade: cannot write a temporary file in ' + Folder.temp.fsName + '.');
      f.write(fadePdf(b, o, cmyk)); f.close();
      tmp = app.open(f, cmyk ? DocumentColorSpace.CMYK : DocumentColorSpace.RGB);
      var m = maskGroup(tmp);
      if (!m) throw new Error('fade: Illustrator did not import the opacity mask.');
      return m.duplicate(layer, ElementPlacement.PLACEATBEGINNING);
    } finally {
      if (tmp) { try { tmp.close(SaveOptions.DONOTSAVECHANGES); } catch (e) {} }
      try { f.remove(); } catch (e2) {}
      app.activeDocument = doc;
    }
  }
  function unfade(g) { var c = g.pageItems[0]; c.move(g, ElementPlacement.PLACEBEFORE); try { g.remove(); } catch (e) {} return c; }
  // Illustrator adds an offset when it copies between the two documents. The last one is the first guess: a right one
  // saves opening the PDF a second time.
  // shortcut: one PDF per item (~1.5 s each), put all masks of a call in one PDF when many items at once matter
  var sh = [0, 0];
  function fade(it, e, doc) {
    var tag = fadeTag(it), o = fadeOptions(e, tag), art = tag === null ? it : it.pageItems[0], m = null, k;
    var b = art.visibleBounds;
    for (k = 0; k < 3 && !m; k++) {
      m = importMask(doc, A.layerOf(it), [b[0] - sh[0], b[1] - sh[1], b[2] - sh[0], b[3] - sh[1]], o);
      var g = m.geometricBounds, dx = (g[0] + g[2] - b[0] - b[2]) / 2, dy = (g[1] + g[3] - b[1] - b[3]) / 2;
      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) { m.remove(); m = null; sh[0] += dx; sh[1] += dy; }
    }
    if (!m) throw new Error('fade: could not line the mask up with the item.');
    var fill = m.pageItems[0];
    try { // the art goes in last: what fails before leaves it as it was
      m.move(it, ElementPlacement.PLACEBEFORE);
      m.name = tag === null ? 'Fade' : it.name;
      m.blendingMode = tag === null ? art.blendingMode : it.blendingMode;
      if (tag !== null) m.opacity = it.opacity;
      art.move(m, ElementPlacement.PLACEATEND);
    } catch (err) { try { m.remove(); } catch (e2) {} throw err; }
    fill.remove();
    m.note = TAG + [o.to, o.start, o.end, o.opacity].join(',') + '|' + place(m).join(',');
    if (tag !== null) { try { it.remove(); } catch (e3) {} }
    return m;
  }

  // Clearing: there is no API to remove an effect, and "Reduce to Basic Appearance" isn't scriptable (MRAP). The
  // [Default] graphic style replaces the whole appearance; the item's own basic paint is put back afterwards.
  function basic(p) {
    var o = { t: p.typename };
    try { o.op = p.opacity; o.bm = p.blendingMode; } catch (e) {}
    if (o.t === 'PathItem') { o.f = p.filled; o.fc = p.fillColor; o.s = p.stroked; o.sc = p.strokeColor; o.sw = p.strokeWidth; o.d = p.strokeDashes; }
    return o;
  }
  function restore(p, o) {
    if (o.t === 'PathItem') {
      p.filled = o.f; if (o.f) p.fillColor = o.fc;
      p.stroked = o.s; if (o.s) { p.strokeColor = o.sc; p.strokeWidth = o.sw; p.strokeDashes = o.d; }
    }
    try { p.opacity = o.op; p.blendingMode = o.bm; } catch (e) {}
  }
  function clear(it, doc) {
    var t = it.typename;
    if (t !== 'PathItem' && t !== 'CompoundPathItem' && t !== 'GroupItem') throw new Error('clear works on paths, compound paths and groups (not ' + t + '): use history undo for others.');
    // the paths under it keep their paint: remember every path's basic paint, restyle, put it back
    var ps = t === 'PathItem' ? [it] : A.paintables(it), saved = [], i;
    for (i = 0; i < ps.length; i++) saved.push(basic(ps[i]));
    var top = basic(it);
    doc.graphicStyles[0].applyTo(it);
    for (i = 0; i < ps.length; i++) restore(ps[i], saved[i]);
    if (t !== 'PathItem') { try { it.opacity = top.op; it.blendingMode = top.bm; } catch (e) {} }
  }

  A.cmd.effects = function (a) {
    var items = A.refs(a.refs), doc = A.doc(), xs = [], i, j;
    if (!items.length) throw new Error('No items for ' + A.json(a.refs) + '.');
    var add = a.add || [];
    if (!add.length && !a.clear) throw new Error('Give add: [{type, ...}] and/or clear: true.');
    for (j = 0; j < add.length; j++) xs.push(add[j].type === 'fade' && !add[j].xml ? null : A.effectXml(add[j]));
    for (i = 0; i < items.length; i++) {
      if (a.clear) {
        var was = fadeTag(items[i]) !== null;
        if (was) items[i] = unfade(items[i]);
        if (!was || /^(PathItem|CompoundPathItem|GroupItem)$/.test(items[i].typename)) clear(items[i], doc);
      }
      for (j = 0; j < xs.length; j++) {
        if (xs[j] === null) { items[i] = fade(items[i], add[j], doc); continue; }
        try { items[i].applyEffect(xs[j]); } catch (e) {
          throw new Error('Illustrator refused effect ' + (add[j].type || 'xml') + ' on ' + (items[i].name || items[i].typename) + (A.isMrap(e) ? ' (malformed LiveEffect XML?)' : ': ' + e.message));
        }
      }
    }
    var out = A.outList(items);
    out.effects = add.length;
    out.note = 'box includes the effects (visible bounds)';
    return out;
  };
})($.global.AIA);
