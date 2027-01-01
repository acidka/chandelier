// place, menu_command, history (phase 2). ES3.
(function (A) {
  var VECTOR = /\.(svg|svgz|ai|pdf|eps)$/i;
  // effective resolution of a raster or a placed raster file: pixels per inch along x and y (B10)
  A.ppiOf = function (it) {
    try {
      var m = it.matrix, sx = Math.sqrt(m.mValueA * m.mValueA + m.mValueB * m.mValueB), sy = Math.sqrt(m.mValueC * m.mValueC + m.mValueD * m.mValueD);
      if (sx > 0 && sy > 0) return [Math.round(72 / sx), Math.round(72 / sy)];
    } catch (e) {}
    return null;
  };

  // fit "cover" (B10): scale to fill w x h, centre in the box, clip with a rectangle; returns the clip group
  function cover(it, s) {
    if (s.w === undefined || s.h === undefined) throw new Error('fit "cover" needs w and h.');
    var r = A.rectOf(it, 'geometric'), k = Math.max(s.w / r[2], s.h / r[3]);
    it.resize(k * 100, k * 100, true, true, true, true, 100, Transformation.TOPLEFT);
    var bx = s.x, by = s.y;
    if (bx === undefined || by === undefined) {
      var ab = A.rectOut(A.abRect());
      if (bx === undefined) bx = ab[0] + (ab[2] - s.w) / 2;
      if (by === undefined) by = ab[1] + (ab[3] - s.h) / 2;
    }
    var b = A.rectOf(it, 'geometric');
    A.setGeometry(it, { x: bx + (s.w - b[2]) / 2, y: by + (s.h - b[3]) / 2 });
    var g = A.track(it.parent.groupItems.add());
    g.move(it, ElementPlacement.PLACEBEFORE);
    it.move(g, ElementPlacement.PLACEATEND);
    A.rect(bx, by, s.w, s.h, { parent: g, fill: 'none', stroke: 'none' });
    g.clipped = true;
    return g;
  }

  function fit(it, s) {
    if (s.fit === 'cover') return cover(it, s);
    if (s.w !== undefined || s.h !== undefined) {
      var r = A.rectOf(it, 'geometric'), sx, sy;
      if (s.keep_ratio === false) { sx = s.w !== undefined ? s.w / r[2] : 1; sy = s.h !== undefined ? s.h / r[3] : 1; }
      else {
        var k = Math.min(s.w !== undefined ? s.w / r[2] : Infinity, s.h !== undefined ? s.h / r[3] : Infinity);
        sx = sy = k;
      }
      it.resize(sx * 100, sy * 100, true, true, true, true, 100, Transformation.TOPLEFT);
    }
    var b = A.rectOf(it, 'geometric');
    if (s.x !== undefined || s.y !== undefined) A.setGeometry(it, { x: s.x === undefined ? b[0] : s.x, y: s.y === undefined ? b[1] : s.y });
    else {
      // centre on the reference artboard
      var ab = A.rectOut(A.abRect());
      A.setGeometry(it, { x: ab[0] + (ab[2] - b[2]) / 2, y: ab[1] + (ab[3] - b[3]) / 2 });
    }
  }
  A.fitPlaced = fit;

  // symbols (0.2.1): list / create (items -> symbol, replaced by one instance unless keep) / place / replace / expand / remove
  function symbolByName(doc, name) {
    try { return doc.symbols.getByName(name); } catch (e) { throw new Error('No symbol named "' + name + '".'); }
  }
  function instancesOf(doc, sym) {
    var o = [];
    for (var i = 0; i < doc.symbolItems.length; i++) { try { if (doc.symbolItems[i].symbol === sym || doc.symbolItems[i].symbol.name === sym.name) o.push(doc.symbolItems[i]); } catch (e) {} }
    return o;
  }
  A.cmd.symbols = function (a) {
    var doc = A.doc(), act = a.action || 'list', i, sym, items, out = [];
    if (act === 'list') {
      var counts = {};
      for (i = 0; i < doc.symbolItems.length; i++) { try { var nm = doc.symbolItems[i].symbol.name; counts[nm] = (counts[nm] || 0) + 1; } catch (e) {} }
      for (i = 0; i < doc.symbols.length; i++) out.push({ name: doc.symbols[i].name, instances: counts[doc.symbols[i].name] || 0 });
      return { symbols: out };
    }
    if (act === 'create') {
      if (!a.name) throw new Error('create needs name.');
      items = A.refs(a.refs);
      if (!items.length) throw new Error('create needs refs (the art for the symbol).');
      try { doc.symbols.getByName(a.name); throw new Error('A symbol named "' + a.name + '" exists: pick another name or remove it first.'); } catch (e) { if (/exists/.test(e.message)) throw e; }
      var src = items.length === 1 ? items[0] : A.groupOf(items);
      var b = A.rectOf(src, 'geometric'), parent = src.parent;
      sym = doc.symbols.add(src);
      sym.name = a.name;
      if (a.keep) return { symbol: sym.name, kept: true };
      var inst = parent.symbolItems.add(sym);
      inst.move(src, ElementPlacement.PLACEBEFORE);
      A.setGeometry(inst, { x: b[0], y: b[1] });
      src.remove();
      A.track(inst);
      return { symbol: sym.name, instance: A.out(inst) };
    }
    if (act === 'place') {
      sym = symbolByName(doc, a.name);
      var c = A.container(a), it = c.symbolItems.add(sym);
      A.track(it);
      fit(it, a);
      return A.out(it);
    }
    if (act === 'replace') {
      sym = symbolByName(doc, a.name);
      items = A.refs(a.refs);
      for (i = 0; i < items.length; i++) {
        if (items[i].typename !== 'SymbolItem') throw new Error('Item ' + (items[i].name || items[i].uuid) + ' is not a symbol instance.');
        items[i].symbol = sym;
        out.push(A.out(items[i]));
      }
      return { count: out.length, items: out };
    }
    if (act === 'expand') {
      items = A.refs(a.refs);
      for (i = 0; i < items.length; i++) {
        if (items[i].typename !== 'SymbolItem') continue;
        var p = items[i].parent, n = p.pageItems.length;
        items[i].breakLink();
        out.push(n);
      }
      return { expanded: out.length };
    }
    if (act === 'remove') {
      sym = symbolByName(doc, a.name);
      var ins = instancesOf(doc, sym);
      if (ins.length && !a.force) throw new Error('Symbol "' + a.name + '" has ' + ins.length + ' instance(s): pass force:true to delete them too, or expand them first.');
      for (i = ins.length - 1; i >= 0; i--) ins[i].remove();
      sym.remove();
      return { removed: a.name, instances_removed: ins.length };
    }
    throw new Error('Unknown symbols action "' + act + '".');
  };

  // -- linked files --------------------------------------------------------------------------------------------
  // Point a linked image at another file, fitted inside its old box, centred (rotation stays).
  A.relink = function (it, v) {
    var file = new File(v);
    if (!file.exists) throw new Error('image not found: ' + v);
    var b = it.geometricBounds, w = b[2] - b[0], h = b[1] - b[3], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    it.file = file;
    var nb = it.geometricBounds, nw = nb[2] - nb[0], nh = nb[1] - nb[3];
    if (nw > 0 && nh > 0 && w > 0 && h > 0) { var sc = Math.min(w / nw, h / nh) * 100; it.resize(sc, sc); }
    nb = it.geometricBounds;
    it.translate(cx - (nb[0] + nb[2]) / 2, cy - (nb[1] + nb[3]) / 2);
  };
  function linkPath(it) { try { return it.file.fsName; } catch (e) { return null; } }
  function baseName(p) { return String(p).replace(/^.*[\/\\]/, ''); }
  // [{item, path, missing}] of every linked image. A missing link has no readable file (C46): its old path comes from
  // the document's XMP manifest, which lists the links in placedItems order as of the last save or open. Used only
  // when the order fits every readable link, or when one path is left over; else path is null.
  A.links = function (doc) {
    var out = [], lost = 0, i, P = doc.placedItems;
    for (i = 0; i < P.length; i++) { var p = linkPath(P[i]); if (!p) lost++; out.push({ item: P[i], path: p, missing: !p }); }
    if (!lost) return out;
    var man = String(doc.XMPString).match(/<xmpMM:Manifest>[\s\S]*?<\/xmpMM:Manifest>/), paths = [], re = /<stRef:filePath>([^<]*)</g, m;
    while (man && (m = re.exec(man[0]))) paths.push(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'));
    var fits = paths.length === out.length, live = {}, left = {}, only = null, n = 0;
    for (i = 0; i < out.length; i++) if (out[i].path) { live[out[i].path] = true; if (fits && paths[i] !== out[i].path) fits = false; }
    for (i = 0; i < paths.length; i++) if (!live[paths[i]] && !left[paths[i]]) { left[paths[i]] = true; only = paths[i]; n++; }
    for (i = 0; i < out.length; i++) if (out[i].missing) out[i].path = fits ? paths[i] : (n === 1 ? only : null);
    return out;
  };
  // "file:Logo*.png": every placement of a linked file, by file name
  A.linksNamed = function (pat, doc) {
    var L = A.links(doc), out = [];
    for (var i = 0; i < L.length; i++) if (L[i].path && A.glob(pat, baseName(L[i].path))) out.push(L[i].item);
    return out;
  };
  // Files under a folder by lower-case name: {name: [File, ...]}
  function filesUnder(dir) {
    var by = {}, todo = [dir], n = 0;
    while (todo.length) {
      var fs = todo.pop().getFiles();
      for (var i = 0; i < fs.length; i++) {
        if (fs[i] instanceof Folder) { todo.push(fs[i]); continue; }
        if (++n > 20000) throw new Error('link: more than 20000 files under ' + dir.fsName + ': give a folder closer to the images.');
        var k = '$' + baseName(fs[i].fsName).toLowerCase();
        (by[k] = by[k] || []).push(fs[i]);
      }
    }
    return by;
  }
  // modify_items {link}: a file replaces each image; a folder is searched for each link's own file name. st: shared by
  // one call (folder listings, old paths, what was not found). isDir comes from the server: Folder.exists is true for a file.
  A.setLink = function (it, link, isDir, st) {
    var ims = [], i, j;
    if (it.typename === 'PlacedItem') ims.push(it);
    else if (it.typename === 'GroupItem') A.walk(function (x) { if (x.typename === 'PlacedItem') ims.push(x); }, it);
    if (!ims.length) throw new Error(it.typename === 'RasterItem' ? 'link works on linked images; this one is embedded: place the new file instead' : 'link works on linked images, not on a ' + it.typename);
    if (!isDir) { for (i = 0; i < ims.length; i++) A.relink(ims[i], link); return; }
    st.links = st.links || A.links(A.doc());
    st.dirs = st.dirs || {};
    var by = st.dirs['$' + link] = st.dirs['$' + link] || filesUnder(new Folder(link));
    for (i = 0; i < ims.length; i++) {
      var old = null, u = ims[i].uuid;
      for (j = 0; j < st.links.length; j++) if (st.links[j].item.uuid === u) { old = st.links[j].path; break; }
      var hits = old ? by['$' + baseName(old).toLowerCase()] : null, why = null;
      if (!old) why = 'its old file name is unknown: give the file itself as link';
      else if (!hits) why = 'no file of that name in the folder';
      else if (hits.length > 1) why = hits.length + ' files of that name: ' + hits[0].fsName + ', ' + hits[1].fsName;
      if (why) st.lost.push({ uuid: u, name: ims[i].name || undefined, file: old ? baseName(old) : undefined, why: why });
      else A.relink(ims[i], hits[0].fsName);
    }
  };

  // documents {action: "package"} (src/package.ts): what a document links and uses. It becomes the active one, so the
  // preflight that follows checks it. Fonts come from the XMP of the saved file: all of them, read in one go.
  A.cmd.package_info = function (a) {
    var doc = A.docByName(a.name), L = [], out = [], fonts = [], m, i;
    if (doc !== app.activeDocument) doc.activate();
    L = A.links(doc);
    for (i = 0; i < L.length; i++) out.push({ uuid: L[i].item.uuid, name: L[i].item.name || undefined, path: L[i].path, missing: L[i].missing || undefined });
    var x = String(doc.XMPString), re = /<rdf:li[^>]*>\s*(<stFnt:fontName>[\s\S]*?)<\/rdf:li>/g;
    while ((m = re.exec(x))) {
      var n = m[1].match(/<stFnt:fontName>([^<]*)</), v = m[1].match(/<stFnt:versionString>([^<]*)</);
      fonts.push(n[1] + (v && v[1] ? ' (' + v[1] + ')' : ''));
    }
    return { name: doc.name, path: String(doc.path) !== '' ? doc.fullName.fsName : null, saved: doc.saved, links: out, fonts: fonts, embedded: doc.rasterItems.length };
  };
  // Open the copy, point its links at the copied files, save and close it. The copy has the original's name, so it is
  // only ever touched through the object app.open returned.
  A.cmd.package_relink = function (a) {
    var prev = app.activeDocument, d = app.open(new File(a.path)), to = {}, n = 0, i, k, items = [], undo = [];
    // locked or hidden items, groups and layers refuse changes: open them up, put them back before saving
    function open(o) {
      for (; o && o.typename !== 'Document'; o = o.parent) {
        var L = o.typename === 'Layer';
        if (o.locked) { o.locked = false; undo.push([o, 'locked', true]); }
        if (L ? !o.visible : o.hidden) { o[L ? 'visible' : 'hidden'] = L; undo.push([o, L ? 'visible' : 'hidden', !L]); }
      }
    }
    try {
      if (d.fullName.fsName !== new File(a.path).fsName) throw new Error('Illustrator opened ' + d.fullName.fsName + ' instead of the copy.');
      for (i = 0; i < a.map.length; i++) { to['$' + a.map[i][0]] = a.map[i][1]; to['$' + new File(a.map[i][1]).fsName] = a.map[i][1]; }
      for (i = 0; i < d.placedItems.length; i++) items.push(d.placedItems[i]); // relinking can reorder the collection
      for (i = 0; i < items.length; i++) {
        k = linkPath(items[i]);
        if (k && to['$' + k]) { open(items[i]); A.relink(items[i], to['$' + k]); n++; }
      }
      for (i = undo.length - 1; i >= 0; i--) undo[i][0][undo[i][1]] = undo[i][2];
      A.saveInPlace(d);
    } finally {
      d.close(SaveOptions.DONOTSAVECHANGES);
      prev.activate();
    }
    return { relinked: n };
  };

  A.cmd.place = function (a) {
    var f = new File(a.path);
    if (!f.exists) throw new Error('File not found: ' + a.path);
    var c = A.container(a), it, how;
    var vector = VECTOR.test(a.path), editable = a.editable !== undefined ? a.editable : /\.svgz?$/i.test(a.path);
    if (a.page) { try { app.preferences.PDFFileOptions.pageToOpen = a.page; } catch (e) {} }
    if (editable) {
      if (!vector) throw new Error('editable works for .svg, .ai, .pdf and .eps files, not ' + a.path + '.');
      it = c.groupItems.createFromFile(f);
      how = 'editable';
    } else {
      it = c.placedItems.add();
      try { it.file = f; } catch (e) { try { it.remove(); } catch (e2) {} throw new Error('Illustrator cannot place ' + a.path + (/\.svgz?$/i.test(a.path) ? ' as a link: use editable:true' : '') + ' (' + e.message + ').'); }
      how = 'linked';
    }
    A.track(it);
    var holder = null;
    try {
      holder = fit(it, a) || null;
      if (a.embed && it.typename === 'PlacedItem') {
        var before = c.rasterItems.length;
        it.embed();
        how = 'embedded';
        // embedding replaces the placed item: find the new one (raster images become RasterItems)
        it = null;
        if (holder) it = holder.rasterItems.length ? holder.rasterItems[0] : null;
        else if (c.rasterItems.length > before) it = c.rasterItems[0];
      }
      if (it && a.name) it.name = a.name;
      if (holder) holder.name = a.name || (it ? it.name : '') || f.displayName;
    } catch (e) { try { if (holder) holder.remove(); else if (it) it.remove(); } catch (e2) {} throw e; }
    var res = holder ? A.out(holder) : (it ? A.out(it) : { note: 'embedded' });
    res.how = how;
    if (holder) res.clipped = true;
    if (a.resampled) res.resampled = a.resampled; // B10: done in Node before placing (src/resample.ts)
    if (a.resample_note) A.warn(a.resample_note);
    // effective ppi of a raster (not of vector files); below 300 in a CMYK document: the preflight low_res rule
    if (it && !vector && how !== 'editable') {
      var ppi = A.ppiOf(it);
      if (ppi) {
        res.ppi = ppi;
        if (Math.min(ppi[0], ppi[1]) < 300 && A.doc().documentColorSpace === DocumentColorSpace.CMYK) A.warn('placed at ' + Math.min(ppi[0], ppi[1]) + ' ppi: below 300 for print (preflight low_res)');
      }
    }
    return res;
  };

  A.cmd.menu_command = function (a) {
    if (a.refs !== undefined) {
      var items = A.refs(a.refs), doc = A.doc();
      doc.selection = null;
      for (var i = 0; i < items.length; i++) items[i].selected = true;
    }
    A.syncSelection(); // the command acts on the current selection, also one an earlier call set (Windows)
    // a.unknown: the name isn't on the server's list. It still runs (it can be a plug-in's), but Illustrator rejects a
    // wrong name with the "transient" MRAP error (C45): say what is wrong instead
    try { app.executeMenuCommand(a.command); }
    catch (e) { throw a.unknown && A.isMrap(e) ? new Error(a.unknown) : e; }
    var sel = app.documents.length ? app.activeDocument.selection : null, out = [];
    if (sel instanceof Array) out = sel;
    return A.outList(out, 50);
  };

  A.cmd.history = function (a) {
    var n = a.count || 1, done = 0;
    for (var i = 0; i < n; i++) {
      try { if (a.action === 'redo') app.redo(); else app.undo(); done++; } catch (e) { break; }
    }
    return { action: a.action || 'undo', done: done, note: 'One step = one earlier tool call or batch (the current call cannot undo itself).' };
  };
})($.global.AIA);
