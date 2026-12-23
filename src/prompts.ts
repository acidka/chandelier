// Ready-made task prompts (MCP prompts, prompts/list): the common jobs and every recipe as a slash command in clients
// that show prompts (Claude Desktop, Cursor, VS Code), without the plugin. Unit test server: every recipe is named in a
// prompt, so a new recipe needs a prompt too.
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

type Args = Record<string, string | undefined>;
interface Prompt {
  name: string;
  title: string;
  description: string;
  /** Argument → description; a trailing "?" in the key marks it optional. */
  args: Record<string, string>;
  text: (a: Args) => string;
}

const opt = (v: string | undefined, f: (v: string) => string) => (v ? f(v) : '');
const notes = (a: Args) => opt(a.notes, (n) => '\nNotes: ' + n);
const SAVE = (a: Args) => opt(a.output, (o) => ` documents save {path: "${o}"} (leave it open).`);

export const PROMPTS: Prompt[] = [
  {
    name: 'recreate_design',
    title: 'Recreate a design from an image',
    description: 'Rebuild a flat design (poster, calendar, price list…) from a screenshot or photo as an editable, print-ready Illustrator file.',
    args: { image: 'path of the image', output: 'path of the .ai to save', 'notes?': 'anything else' },
    text: ({ image, output, notes: n }) =>
`Recreate the design in ${image} in Illustrator as an editable CMYK document and save it as ${output}.
1. Look at the image with preview {image: "${image}", grid: true} (pixel size, content_box = the page's pixel box). Find the page format from its aspect ratio (1.414 A-series, 1.294 US Letter, 1.25 8×10 in, 1.0 square).
2. List the parts (titles, rules, grids, repeated blocks, photo areas) and the colour and text roles. Copy the structure, not the artwork: leave photos, logos and brand names out (named placeholder boxes instead) and fix obvious mistakes in the reference.
3. Measure in image pixels (preview {image, region, grid} zooms a part with labelled lines; sample: [[x, y]] gives colours) and convert with one factor (page width in points ÷ page width in pixels). Font size ≈ cap height in px ÷ 0.7 × factor.
4. documents new; one batch of global swatches (one per colour role) and paragraph styles (one per text role); then build with batches (items[] / grid) or one run_script builder. Every text gets its paragraph style; a text of several lines is one object ("\\n" + leading, or area text), never one per line; name layers and groups.
5. preview {reference: "${image}", reference_crop: the page's pixel box, preflight: true}; fix what content_box and differences show (each: kind shifted/missing/extra/changed, shift, items) and what preflight shows; compare once more.
6. documents save {path: "${output}"} (leave it open). Report what differs from the reference and why.${n ? '\nNotes: ' + n : ''}`,
  },
  {
    name: 'print_export',
    title: 'Print check and export',
    description: 'Preflight the active document, fix what blocks printing, and export a PDF/X-4 with bleed.',
    args: { output: 'path of the PDF', 'bleed?': 'e.g. "3 mm" or "0.125 in"; default: the document bleed' },
    text: ({ output, bleed }) =>
`Get the active Illustrator document ready for print and export it to ${output}.
1. document_info {fields: ["artboards"]}: note the colour space, artboards and bleed.
2. preflight. Fix every error (missing fonts, RGB images, overset text, white overprint) or explain why it can't be fixed; mention warnings worth a look (low-res images, hairlines, art at the edge without bleed).
3. export {format: "pdf", artboards: "all", path: "${output}"${bleed ? ', bleed: <' + bleed + ' in session units>' : ''}}: PDF/X-4, trim and bleed boxes set.
4. Report the file, its pages and boxes (from the export result) and what preflight found.`,
  },
  {
    name: 'preflight_fix',
    title: 'Preflight and fix',
    description: 'Preflight the active document, fix what can be fixed safely, and report the rest; no export.',
    args: { 'checks?': 'extra checks, e.g. "trap", "brand: allowed colours Navy, Gold; fonts Inter"' },
    text: ({ checks }) =>
`Preflight the active Illustrator document and fix what can be fixed safely.
1. preflight${checks ? ` (also: ${checks})` : ''}. Read every error and warning with its items.
2. Fix errors one kind at a time in one batch each: RGB in CMYK (swatches {action: "convert"} or the items' fills), overset text (larger frame or smaller size, ask before cutting text), white overprint (modify_items overprint false), missing fonts (fonts {query} for a close one; ask before swapping), black_knockout (path_ops {op: "black"}).
3. Don't change artwork, text or colours a designer chose without asking; list those instead.
4. preflight again and report: what was fixed (counts), what is left and why, warnings worth a look.`,
  },
  {
    name: 'print_product',
    title: 'Set up a print product',
    description: 'A new document for a print product (business card, flyer, booklet, tri-fold, sticker, banner, calendar…) with trim, bleed, safe area, folds and die line.',
    args: { product: 'e.g. "business-card-eu", "booklet-a5", "trifold-a4", "sticker"; "list" names all', 'pages?': 'booklets: a multiple of 4', 'output?': 'path of the .ai to save', 'notes?': 'size, shape, what goes on it' },
    text: (a) =>
`Set up a "${a.product}" print product in Illustrator.
1. status {guide: "print-products"}: the specs (trim, bleed, safe area, ppi, folds) for this product${a.product === 'list' ? '; pick one with the user' : ''}.
2. documents new in CMYK at the product's trim size with its bleed, then run_script {recipe: "print-product", args: [{product: "${a.product}"${opt(a.pages, (p) => `, pages: ${p}`)}}]}: named artboards, non-printing guides and a CutContour die line where the product has one.
3. Keep text and key art inside the safe-area guide; backgrounds run into the bleed.
4. preview {preflight: true} and fix what it shows.${SAVE(a)} Report the artboards, trim and bleed from the recipe's reply.${notes(a)}`,
  },
  {
    name: 'calendar',
    title: 'Make a calendar',
    description: 'A wall or desk calendar: one month per page (or a year on one page), weekends coloured, optional ISO week numbers.',
    args: { year: 'e.g. "2027"', 'size?': 'page size, e.g. "A4 landscape", default A4 portrait', 'week_start?': '"mon" (default) or "sun"', 'output?': 'path of the .ai to save', 'notes?': 'language, colours, week numbers, a cover…' },
    text: (a) =>
`Make a ${a.year} calendar in Illustrator${opt(a.size, (s) => `, ${s} pages`)}.
1. documents new in CMYK with 12 artboards (13 with a cover), 3 mm bleed; or run_script {recipe: "print-product", args: [{product: "list"}]} for a calendar product with its guides.
2. One batch of global swatches (text, weekend, muted) and fonts; then for each month run_script {recipe: "calendar-month", args: [{year: ${a.year}, month: 1…12, week_start: "${a.week_start ?? 'mon'}", week_numbers: …, colors: {…}}]} on that month's artboard (a batch with 12 run_script steps, step artboard 0…11).
3. preview {more: [two or three other artboards], preflight: true}; fix overlaps and overset text.${SAVE(a)}${notes(a)}`,
  },
  {
    name: 'labels_sheet',
    title: 'Labels or business cards on a sheet',
    description: 'A sheet of labels (text per label, optional borders) or business cards from a list of people.',
    args: { kind: '"labels" or "business cards"', data: 'the texts (one per label) or people (name, title, contacts), or a CSV path', 'sheet?': 'e.g. "A4, 3 × 8, 70 × 37 mm"', 'output?': 'path of the .ai to save' },
    text: (a) =>
`Make ${a.kind} in Illustrator from: ${a.data}.
1. documents new in CMYK${opt(a.sheet, (s) => ` (${s})`)}.
2. Labels: run_script {recipe: "labels-sheet", args: [{texts: [...], cols, rows, label_w, label_h, gap_x, gap_y}]}. Business cards: one run_script {recipe: "business-card", args: [{name, title, lines, company, x, y}]} per person (one batch), or for many people build one card as a template and use data_merge (see the data_merge prompt).
3. preview {preflight: true}; fix overset text and anything outside a label or card.${SAVE(a)}`,
  },
  {
    name: 'barcode',
    title: 'Add a barcode or QR code',
    description: 'A scannable EAN-13, UPC-A or QR code as vector art in the active document, with its quiet zone and a size check.',
    args: { type: '"ean13", "upca" or "qr"', data: 'the digits, or the text / URL for QR', 'where?': 'position and size, e.g. "bottom right, 25 mm"' },
    text: (a) =>
`Add a ${a.type} code for "${a.data}" to the active Illustrator document${opt(a.where, (w) => `, ${w}`)}.
1. run_script {recipe: "barcode", args: [{type: "${a.type}", data: "${a.data}", x, y, size}]}: vector art in 100 K with a white quiet zone, grouped and named.
2. Keep the quiet zone clear of other art; EAN/UPC at magnification 0.8–2.0, QR at least 15 mm for print.
3. preflight: the barcode check reports colour, size and quiet-zone problems; fix them and report the code's size.`,
  },
  {
    name: 'style_guide',
    title: 'Style guide or colour chips',
    description: 'A sheet of the document\'s swatches (chips with values) and paragraph styles, or colour chips for a palette.',
    args: { 'colors?': 'a palette instead of the document\'s swatches, e.g. "Navy #1e2a44, Gold cmyk(0,20,90,0)"' },
    text: (a) =>
`Make a style sheet in the active Illustrator document on a new artboard (artboards {add}).
${a.colors
  ? `run_script {recipe: "color-chips", args: [{colors: [${a.colors}] as {name, color} entries, make_swatches: true}]}: chips with names and values, the colours as global swatches.`
  : 'run_script {recipe: "style-guide", args: [{}]}: every global and spot swatch as a chip with values and every paragraph style as a sample line (run_script {recipe: "color-chips"} for chips only).'}
Then preview the artboard and report the swatches and styles it shows.`,
  },
  {
    name: 'data_merge',
    title: 'Variable data from a spreadsheet',
    description: 'Fill a template (certificates, badges, cards, labels) from a CSV or JSON file: one artboard per row, n-up sheets, or one PDF per row.',
    args: { data: 'path of the CSV / JSON', 'mode?': '"artboards" (default), "grid" (n-up sheets) or "files" (one PDF per row)', 'output?': 'folder or file pattern for the result, e.g. "out/{Name}.pdf"' },
    text: (a) =>
`Fill the template on artboard 0 of the active Illustrator document from ${a.data}.
1. The template: {{field}} in any text (keeps its style); an item named {{photo}} (linked image path), {{logo}} (symbol), {{color}} (fill) or {{?vip}} (shown only when set). Build or fix it first if the fields are missing.
2. data_merge {data: "${a.data}", dry_run: true}: fix what missing_in_data and the warnings show.
3. data_merge {data: "${a.data}", mode: "${a.mode ?? 'artboards'}"${opt(a.output, (o) => `, export: {format: "pdf", path: "${o}"}`)}}; for hundreds of rows use offset/limit per document or mode "files".
4. preview two of the results with preflight and report the count, overset text and any rows that failed.`,
  },
  {
    name: 'trapping',
    title: 'Black overprint and traps',
    description: 'Set small black to overprint, add traps where inks meet (when the printer asks for them), and check the result.',
    args: { 'distance?': 'trap width from the printer, e.g. "0.25 pt"', 'process?': 'e.g. "offset", "flexo"' },
    text: (a) =>
`Prepare the active Illustrator document for a press that needs traps${opt(a.process, (p) => ` (${p})`)}.
1. preflight {trap: true}: edges that need a trap, black_knockout and rich_black.
2. path_ops {op: "black", refs: "artboard:0"} (each artboard): small 100 K text and strokes overprint, a keep-away under light items in rich black.
3. path_ops {op: "trap", refs: "artboard:0", distance: ${a.distance ?? 'the printer\'s figure, else 0.25 pt offset / 0.3–0.7 pt flexo'}}: traps on layer "Traps", art unchanged; gradients and images get none (trap_stroke them by hand).
4. preview (overprint shows as printed) and preflight {trap: true} again; report what was trapped and what is left.`,
  },
];

export function registerPrompts(server: McpServer): void {
  for (const p of PROMPTS) {
    const argsSchema: Record<string, z.ZodTypeAny> = {};
    for (const [k, d] of Object.entries(p.args)) {
      argsSchema[k.replace(/\?$/, '')] = k.endsWith('?') ? z.string().optional().describe(d) : z.string().describe(d);
    }
    server.registerPrompt(p.name, { title: p.title, description: p.description, argsSchema },
      (a) => ({ messages: [{ role: 'user' as const, content: { type: 'text' as const, text: p.text(a as Args) } }] }));
  }
}
