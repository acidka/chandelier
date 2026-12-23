// Illustrator's internal menu command names, "name<TAB>menu path": for a name that isn't here, menu_command
// suggests the nearest ones when Illustrator rejects it (with a bare MRAP, quirk C45). Merged 2026-12-23 from two MIT-licensed lists:
//   AiCommandPalette data/menu_commands.csv, Copyright (c) 2022 Josh Duncan, https://github.com/joshbduncan/AiCommandPalette
//   AiMenuObject, Copyright (c) ten-A, https://github.com/ten-A/AiMenuObject
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
// documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
// rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
// persons to whom the Software is furnished to do so, subject to the following conditions: the above copyright notice and
// this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS
// PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
// MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
// HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
// ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
const LIST = `
new	File > New
newFromTemplate	File > New from Template
open	File > Open
Adobe Bridge Browse	File > Browse in Bridge
close	File > Close
closeAll	File > Close All
save	File > Save
saveas	File > Save As
saveacopy	File > Save a Copy
saveastemplate	File > Save as Template
Adobe AI Save Selected Slices	File > Save Selected Slices
Adobe Version History File Menu Item	Window > Version History
revert	File > Revert
Search Adobe Stock	File > Search Adobe Stock
AI Place	File > Place
Invite People	File > Invite to Edit
Share For Review	File > Share for Review
Generate Modal File Menu 	File > Generate Vectors
exportForScreens	File > Export > Export for Screens
export	File > Export > Export As
Adobe AI Save For Web	File > Export > Save for Web (Legacy)
exportSelection	File > Export Selection
	File > Open in Firefly Boards
Package Menu Item	File > Package
ai_browse_for_script	File > Scripts > Other Script
document	File > Document Setup
doc-color-cmyk	File > Document Color Mode > CMYK Color
doc-color-rgb	File > Document Color Mode > RGB Color
File Info	File > File Info
Print	File > Print
quit	File > Exit
undo	Edit > Undo
redo	Edit > Redo
cut	Edit > Cut
copy	Edit > Copy
paste	Edit > Paste
pasteFront	Edit > Paste in Front
pasteBack	Edit > Paste in Back
pasteInPlace	Edit > Paste in Place
pasteInAllArtboard	Edit > Paste on All Artboards
pasteWithoutFormatting	Edit > Paste without Formatting
clear	Edit > Clear
Find and Replace	Edit > Find and Replace
Find Next	Edit > Find Next
Auto Spell Check	Edit > Spelling > Auto Spell Check
Check Spelling	Edit > Spelling > Check Spelling
Edit Custom Dictionary...	Edit > Edit Custom Dictionary
Recolor Art Dialog	Edit > Edit Colors > Recolor Artwork
_GenericPluginMenuItem 62	Edit > Edit Colors > Recolor with Preset > Color library
_GenericPluginMenuItem 63	Edit > Edit Colors > Recolor with Preset > Single Color
_GenericPluginMenuItem 64	Edit > Edit Colors > Recolor with Preset > Two Color
_GenericPluginMenuItem 65	Edit > Edit Colors > Recolor with Preset > Three Color
_GenericPluginMenuItem 66	Edit > Edit Colors > Recolor with Preset > Color Harmony
Adjust3	Edit > Edit Colors > Adjust Color Balance
Colors3	Edit > Edit Colors > Blend Front to Back
Colors4	Edit > Edit Colors > Blend Horizontally
Colors5	Edit > Edit Colors > Blend Vertically
Colors8	Edit > Edit Colors > Convert to CMYK
Colors7	Edit > Edit Colors > Convert to Grayscale
Colors9	Edit > Edit Colors > Convert to RGB
Generative Recolor Art Dialog	Edit > Edit Colors > Generative Recolor
Colors6	Edit > Edit Colors > Invert Colors
Overprint2	Edit > Edit Colors > Overprint Black
Saturate3	Edit > Edit Colors > Saturate
EditOriginal Menu Item	Edit > Edit Original
EditGeneratedObjectEditMenu	Edit > Prompt to edit
Transparency Presets	Edit > Transparency Flattener Presets
Print Presets	Edit > Print Presets
PDF Presets	Edit > Adobe PDF Presets
PerspectiveGridPresets	Edit > Perspective Grid Presets
color	Edit > Color Settings
assignprofile	Edit > Assign Profile
KBSC Menu Item	Edit > Keyboard Shortcuts
SWFPresets	Edit > SWF Presets
TouchPref	Edit > Preferences > Touch Workspace
transformagain	Object > Transform > Transform Again
transformmove	Object > Transform > Move
transformrotate	Object > Transform > Rotate
transformreflect	Object > Transform > Reflect
transformscale	Object > Transform > Scale
transformshear	Object > Transform > Shear
Transform v23	Object > Transform > Transform Each
AI Reset Bounding Box	Object > Transform > Reset Bounding Box
sendToFront	Object > Arrange > Bring to Front
sendForward	Object > Arrange > Bring Forward
sendBackward	Object > Arrange > Send Backward
sendToBack	Object > Arrange > Send to Back
Selection Hat 2	Object > Arrange > Send to Current Layer
Horizontal Align Left	Object > Align > Horizontal Align Left
Horizontal Align Center	Object > Align > Horizontal Align Center
Horizontal Align Right	Object > Align > Horizontal Align Right
Horizontal && Vertical Align Center	Horizontal & Vertical Align Center
Vertical Align Top	Object > Align > Vertical Align Top
Vertical Align Center	Object > Align > Vertical Align Center
Vertical Align Bottom	Object > Align > Vertical Align Bottom
Align To Selection	Object > Align > Align To Selection
Align To Key Object	Object > Align > Align To Key Object
Align To Artboard	Object > Align > Align To Artboard
Vertical Distribute Top	Object > Distribute > Vertical Distribute Top
Vertical Distribute Center	Object > Distribute > Vertical Distribute Center
Vertical Distribute Bottom	Object > Distribute > Vertical Distribute Bottom
Horizontal Distribute Left	Object > Distribute > Horizontal Distribute Left
Horizontal Distribute Center	Object > Distribute > Horizontal Distribute Center
Horizontal Distribute Right	Object > Distribute > Horizontal Distribute Right
Vertical Distribute Space	Object > Distribute > Vertical Distribute Space
Horizontal Distribute Space	Object > Distribute > Horizontal Distribute Space
group	Object > Group
ungroup	Object > Ungroup
ungroup all	Object > Ungroup All
lock	Object > Lock > Selection
Selection Hat 5	Object > Lock > All Artwork Above
Selection Hat 7	Object > Lock > Other Layers
unlockAll	Object > Unlock All
hide	Object > Hide > Selection
Selection Hat 4	Object > Hide > All Artwork Above
Selection Hat 6	Object > Hide > Other Layers
showAll	Object > Show All
Remove Background Object Menu	Object > Remove Background
Crop Image	Object > Crop Image
Rasterize 8 menu item	Object > Rasterize
make mesh	Object > Create Gradient Mesh
AI Object Mosaic Plug-in4	Object > Create Object Mosaic
TrimMark v25	Object > Create Trim Marks
Flatten Transparency	Object > Flatten Transparency
Make Pixel Perfect	Object > Make Pixel Perfect
GenAIConsolidatedGenerateVectors	Object > Generative > Generate Vectors
GenAIConsolidatedShapeFill	Object > Generative > Generative Shape Fill
SketchToVectorUnified	Object > Generative > Concept to Vector
GenAIConsolidatedTurntable	Object > Generative > Turntable
GenerateTextTypeMenu	Object > Generative > Text > Rewrite
GenAIConsolidatedGenerateTextGenerate	Object > Generative > Rewrite > Generate Text
GenAIConsolidatedGenerateTextRephraseToFit	Object > Generative > Rewrite > Fit text
GenAIConsolidatedGenerateTextProofread	Object > Generative > Rewrite > Proofread
GenAIConsolidatedGenerateTextTranslate	Object > Generative > Rewrite > Translate
Gen Expand Object Make	Object > Generative > Generative Expand > Make
Gen Expand Object Combine	Object > Generative > Generative Expand > Combine
GenAIConsolidatedBleed	Object > Generative > Print Bleed
GenAIConsolidatedRecolor	Object > Generative > Generative Recolor
GenAIConsolidatedPatterns	Object > Generative > Generate Patterns
GenAIConsolidatedVariations	Object > Generative > Generation History
AISlice Make Slice	Object > Slice > Make
AISlice Release Slice	Object > Slice > Release
AISlice Create from Guides	Object > Slice > Create from Guides
AISlice Create from Selection	Object > Slice > Create from Selection
AISlice Duplicate	Object > Slice > Duplicate Slice
AISlice Combine	Object > Slice > Combine Slices
AISlice Divide	Object > Slice > Divide Slices
AISlice Delete All Slices	Object > Slice > Delete All
AISlice Slice Options	Object > Slice > Slice Options
AISlice Clip to Artboard	Object > Slice > Clip to Artboard
Expand3	Object > Expand
expandStyle	Object > Expand Appearance
join	Object > Path > Join
average	Object > Path > Average
OffsetPath v22	Object > Path > Outline Stroke
OffsetPath v23	Object > Path > Offset Path
Reverse Path Direction	Object > Path > Reverse Path Direction
simplify menu item	Object > Path > Simplify
Add Anchor Points2	Object > Path > Add Anchor Points
Remove Anchor Points menu	Object > Path > Remove Anchor Points
Knife Tool2	Object > Path > Divide Objects Below
Rows and Columns....	Object > Path > Split Into Grid
cleanup menu item	Object > Path > Clean Up
smooth menu item	Object > Path > Smooth
Convert to Shape	Object > Shape > Convert to Shape
Expand Shape	Object > Shape > Expand Shape
Shape Fill Object Menu	Object > Gen Shape Fill
Gen Bleed Object Menu	Object > Print Bleed
Adobe Make Pattern	Object > Pattern > Make
Adobe Edit Pattern	Object > Pattern > Edit Pattern
Adobe Pattern Tile Color	Object > Pattern > Tile Edge Color
Adobe Generative Patterns Panel	Object > Pattern > Generate Patterns
Partial Rearrange Make	Object > Intertwine > Make
Partial Rearrange Release	Object > Intertwine > Release
Partial Rearrange Edit	Object > Intertwine > Edit
Make Radial Repeat	Object > Repeat > Radial
Make Grid Repeat	Object > Repeat > Grid
Make Symmetry Repeat	Object > Repeat > Mirror
Release Repeat Art	Object > Repeat > Release
Repeat Art Options	Object > Repeat > Options
Attach Objects on Path	Object > Objects on Path > Attach
Options Objects on Path	Object > Objects on Path > Options
Expand Objects on Path	Object > Objects on Path > Expand
Path Blend Make	Object > Blend > Make
Path Blend Release	Object > Blend > Release
Path Blend Options	Object > Blend > Blend Options
Path Blend Expand	Object > Blend > Expand
Path Blend Replace Spine	Object > Blend > Replace Spine
Path Blend Reverse Spine	Object > Blend > Reverse Spine
Path Blend Reverse Stack	Object > Blend > Reverse Front to Back
Make Warp	Object > Envelope Distort > Make with Warp
Create Envelope Grid	Object > Envelope Distort > Make with Mesh
Make Envelope	Object > Envelope Distort > Make with Top Object
Release Envelope	Object > Envelope Distort > Release
Envelope Options	Object > Envelope Distort > Envelope Options
Expand Envelope	Object > Envelope Distort > Expand
Edit Envelope Contents	Object > Envelope Distort > Edit Contents
Attach to Active Plane	Object > Perspective > Attach to Active Plane
Release with Perspective	Object > Perspective > Release with Perspective
Show Object Grid Plane	Object > Perspective > Move Plane to Match Object
Edit Original Object	Object > Perspective > Edit Text
Make Planet X	Object > Live Paint > Make
Marge Planet X	Object > Live Paint > Merge
Release Planet X	Object > Live Paint > Release
Planet X Options	Object > Live Paint > Gap Options
Expand Planet X	Object > Live Paint > Expand
Make Image Tracing	Object > Image Trace > Make
Make and Expand Image Tracing	Object > Image Trace > Make and Expand
Release Image Tracing	Object > Image Trace > Release
Expand Image Tracing	Object > Image Trace > Expand
Make Vector Edge	Object > Mockup > Make / Preview
Release Vector Edge	Object > Mockup > Release
Edit Vector Edge	Object > Mockup > Edit
Make Text Wrap	Object > Text Wrap > Make
Release Text Wrap	Object > Text Wrap > Release
Text Wrap Options...	Object > Text Wrap > Text Wrap Options
makeMask	Object > Clipping Mask > Make
releaseMask	Object > Clipping Mask > Release
editMask	Object > Clipping Mask > Edit Mask
compoundPath	Object > Compound Path > Make
noCompoundPath	Object > Compound Path > Release
setCropMarks	Object > Artboards > Convert to Artboards
ReArrange Artboards	Object > Artboards > Rearrange Artboards
Fit Artboard to artwork bounds	Object > Artboards > Fit to Artwork Bounds
Switch Orientation	Object > Artboards > Switch Orientation
Fit Artboard to selected Art	Object > Artboards > Fit to Selected Art
setGraphStyle	Object > Graph > Type
editGraphData	Object > Graph > Data
graphDesigns	Object > Graph > Design
setBarDesign	Object > Graph > Column
setIconDesign	Object > Graph > Marker
Browse Typekit Fonts Menu IllustratorUI	Type > More from Adobe Fonts
alternate glyph palette plugin	Type > Glyphs
point-area	Type > Convert to Area Type / Point Type
area-type-options	Type > Area Type Options
Rainbow	Type > Type on a Path > Rainbow
Skew	Type > Type on a Path > Skew
3D ribbon	Type > Type on a Path > 3D Ribbon
Stair Step	Type > Type on a Path > Stair Step
Gravity	Type > Type on a Path > Gravity
typeOnPathOptions	Type > Type on a Path > Type on a Path Options
updateLegacyTOP	Type > Type on a Path > Update Legacy Type on a Path
threadTextCreate	Type > Threaded Text > Create
releaseThreadedTextSelection	Type > Threaded Text > Release Selection
removeThreading	Type > Threaded Text > Remove Threading
fitHeadline	Type > Fit Headline
Adobe IllustratorUI Resolve Missing Font	Type > Resolve Missing Fonts
Adobe Illustrator Find Font Menu Item	Type > Find/Replace Font
UpperCase Change Case Item	Type > Change Case > UPPERCASE
LowerCase Change Case Item	Type > Change Case > lowercase
Title Case Change Case Item	Type > Change Case > Title Case
Sentence case Change Case Item	Type > Change Case > Sentence case
Adobe Illustrator Smart Punctuation Menu Item	Type > Smart Punctuation
outline	Type > Create Outlines
Adobe Optical Alignment Item	Type > Optical Margin Alignment
ReTypeTypeMenu	Type > Retype
convert list style to text	Type > Bullets and Numbering > Convert to text
~bullet	Type > Insert Special Character > Symbols > Bullet
~copyright	Type > Insert Special Character > Symbols > Copyright Symbol
~ellipsis	Type > Insert Special Character > Symbols > Ellipsis
~paragraphSymbol	Type > Insert Special Character > Symbols > Paragraph Symbol
~registeredTrademark	Type > Insert Special Character > Symbols > Registered Trademark Symbol
~sectionSymbol	Type > Insert Special Character > Symbols > Section Symbol
~trademarkSymbol	Type > Insert Special Character > Symbols > Trademark Symbol
~emDash	Type > Insert Special Character > Hyphens And Dashes > Em Dash
~enDash	Type > Insert Special Character > Hyphens And Dashes > En Dash
~discretionaryHyphen	Type > Insert Special Character > Hyphens And Dashes > Discretionary Hyphen
~doubleLeftQuote	Type > Insert Special Character > Quotation Marks > Double Left Quotation Marks
~doubleRightQuote	Type > Insert Special Character > Quotation Marks > Double Right Quotation Marks
~singleLeftQuote	Type > Insert Special Character > Quotation Marks > Single Left Quotation Marks
~singleRightQuote	Type > Insert Special Character > Quotation Marks > Single Right Quotation Marks
~emSpace	Type > Insert WhiteSpace Character > Em Space
~enSpace	Type > Insert WhiteSpace Character > En Space
~hairSpace	Type > Insert WhiteSpace Character > Hair Space
~thinSpace	Type > Insert WhiteSpace Character > Thin Space
~forcedLineBreak	Type > Insert Break Character > Forced Line Break
showHiddenChar	Type > Show Hidden Characters
type-horizontal	Type > Type Orientation > Horizontal
type-vertical	Type > Type Orientation > Vertical
selectall	Select > All
selectallinartboard	Select > All on Active Artboard
deselectall	Select > Deselect
Find Reselect menu item	Select > Reselect
Inverse menu item	Select > Inverse
Selection Hat 8	Select > Next Object Above
Selection Hat 9	Select > Next Object Below
Find Appearance menu item	Select > Same > Appearance
Find Appearance Attributes menu item	Select > Same > Appearance Attribute
Find Blending Mode menu item	Select > Same > Blending Mode
Find Fill & Stroke menu item	Select > Same > Fill & Stroke
Find Fill Color menu item	Select > Same > Fill Color
Find Opacity menu item	Select > Same > Opacity
Find Stroke Color menu item	Select > Same > Stroke Color
Find Stroke Weight menu item	Select > Same > Stroke Weight
Find Style menu item	Select > Same > Graphic Style
Find Live Shape menu item	Select > Same > Shape
Find Symbol Instance menu item	Select > Same > Symbol Instance
Find Link Block Series menu item	Select > Same > Link Block Series
Find Text Font Family menu item	Select > Same > Font Family
Find Text Font Family Style menu item	Select > Same > Font Family & Style
Find Text Font Family Style Size menu item	Select > Same > Font Family, Style & Size
Find Text Font Size menu item	Select > Same > Font Size
Find Text Fill Color menu item	Select > Same > Text Fill Color
Find Text Stroke Color menu item	Select > Same > Text Stroke Color
Find Text Fill Stroke Color menu item	Select > Same > Text Fill & Stroke Color
Selection Hat 3	Select > Object > All on Same Layers
Selection Hat 1	Select > Object > Direction Handles
Bristle Brush Strokes menu item	Select > Object > Bristle Brush Strokes
Brush Strokes menu item	Select > Object > Brush Strokes
Clipping Masks menu item	Select > Object > Clipping Masks
Stray Points menu item	Select > Object > Stray Points
Text Objects menu item	Select > Object > All Text Objects
Point Text Objects menu item	Select > Object > Point Type Objects
Area Text Objects menu item	Select > Object > Area Type Objects
SmartEdit Menu Item	Select > Start/Stop Global Edit
Selection Hat 10	Select > Save Selection
Selection Hat 11	Select > Edit Selection
Selection Hat 14	Select > Update Selection
Adobe Apply Last Effect	Effect > Apply Last Effect
Adobe Last Effect	Effect > Last Effect
Live Rasterize Effect Setting	Effect > Document Raster Effects Settings
Live Adobe Geometry3D Extrude	Effect > 3D and Materials > Extrude & Bevel
Live Adobe Geometry3D Revolve	Effect > 3D and Materials > Revolve
Live Adobe Geometry3D Inflate	Effect > 3D and Materials > Inflate
Live Adobe Geometry3D Rotate	Effect > 3D and Materials > Rotate
Live Adobe Geometry3D Materials	Effect > 3D and Materials > Materials
Live 3DExtrude	Effect > 3D and Materials > 3D (Classic) > Extrude & Bevel (Classic)
Live 3DRevolve	Effect > 3D and Materials > 3D (Classic) > Revolve (Classic)
Live 3DRotate	Effect > 3D and Materials > 3D (Classic) > Rotate (Classic)
Live Rectangle	Effect > Convert to Shape > Rectangle
Live Rounded Rectangle	Effect > Convert to Shape > Rounded Rectangle
Live Ellipse	Effect > Convert to Shape > Ellipse
Live Trim Marks	Effect > Crop Marks
Live Free Distort	Effect > Distort & Transform > Free Distort
Live Pucker & Bloat	Effect > Distort & Transform > Pucker & Bloat
Live Roughen	Effect > Distort & Transform > Roughen
Live Transform	Effect > Distort & Transform > Transform
Live Scribble and Tweak	Effect > Distort & Transform > Tweak
Live Twist	Effect > Distort & Transform > Twist
Live Zig Zag	Effect > Distort & Transform > Zig Zag
Live Offset Path	Effect > Path > Offset Path
Live Outline Object	Effect > Path > Outline Object
Live Outline Stroke	Effect > Path > Outline Stroke
Live Pathfinder Add	Effect > Pathfinder > Add
Live Pathfinder Intersect	Effect > Pathfinder > Intersect
Live Pathfinder Exclude	Effect > Pathfinder > Exclude
Live Pathfinder Subtract	Effect > Pathfinder > Subtract
Live Pathfinder Minus Back	Effect > Pathfinder > Minus Back
Live Pathfinder Divide	Effect > Pathfinder > Divide
Live Pathfinder Trim	Effect > Pathfinder > Trim
Live Pathfinder Merge	Effect > Pathfinder > Merge
Live Pathfinder Crop	Effect > Pathfinder > Crop
Live Pathfinder Outline	Effect > Pathfinder > Outline
Live Pathfinder Hard Mix	Effect > Pathfinder > Hard Mix
Live Pathfinder Soft Mix	Effect > Pathfinder > Soft Mix
Live Pathfinder Trap	Effect > Pathfinder > Trap
Live Rasterize	Effect > Rasterize
Live Adobe Drop Shadow	Effect > Stylize > Drop Shadow
Live Feather	Effect > Stylize > Feather
Live Inner Glow	Effect > Stylize > Inner Glow
Live Outer Glow	Effect > Stylize > Outer Glow
Live Adobe Round Corners	Effect > Stylize > Round Corners
Live Scribble Fill	Effect > Stylize > Scribble
Live SVG Filters	Effect > SVG Filters > Apply SVG Filter
SVG Filter Import	Effect > SVG Filters > Import SVG Filter
AI_Alpha_1	Effect > SVG Filters > AI_Alpha_1
AI_Alpha_4	Effect > SVG Filters > AI_Alpha_4
AI_BevelShadow_1	Effect > SVG Filters > AI_BevelShadow_1
AI_CoolBreeze	Effect > SVG Filters > AI_CoolBreeze
AI_Dilate_3	Effect > SVG Filters > AI_Dilate_3
AI_Dilate_6	Effect > SVG Filters > AI_Dilate_6
AI_Erode_3	Effect > SVG Filters > AI_Erode_3
AI_Erode_6	Effect > SVG Filters > AI_Erode_6
AI_GaussianBlur_4	Effect > SVG Filters > AI_GaussianBlur_4
AI_GaussianBlur_7	Effect > SVG Filters > AI_GaussianBlur_7
AI_PixelPlay_1	Effect > SVG Filters > AI_PixelPlay_1
AI_PixelPlay_2	Effect > SVG Filters > AI_PixelPlay_2
AI_Shadow_1	Effect > SVG Filters > AI_Shadow_1
AI_Shadow_2	Effect > SVG Filters > AI_Shadow_2
AI_Static	Effect > SVG Filters > AI_Static
AI_Turbulence_3	Effect > SVG Filters > AI_Turbulence_3
AI_Turbulence_5	Effect > SVG Filters > AI_Turbulence_5
AI_Woodgrain	Effect > SVG Filters > AI_Woodgrain
Live Deform Arc	Effect > Warp > Arc
Live Deform Arc Lower	Effect > Warp > Arc Lower
Live Deform Arc Upper	Effect > Warp > Arc Upper
Live Deform Arch	Effect > Warp > Arch
Live Deform Bulge	Effect > Warp > Bulge
Live Deform Shell Lower	Effect > Warp > Shell Lower
Live Deform Shell Upper	Effect > Warp > Shell Upper
Live Deform Flag	Effect > Warp > Flag
Live Deform Wave	Effect > Warp > Wave
Live Deform Fish	Effect > Warp > Fish
Live Deform Rise	Effect > Warp > Rise
Live Deform Fisheye	Effect > Warp > Fisheye
Live Deform Inflate	Effect > Warp > Inflate
Live Deform Squeeze	Effect > Warp > Squeeze
Live Deform Twist	Effect > Warp > Twist
Live PSAdapter_plugin_GEfc	Effect > Effect Gallery
Live PSAdapter_plugin_ClrP	Effect > Artistic > Colored Pencil
Live PSAdapter_plugin_Ct	Effect > Artistic > Cutout
Live PSAdapter_plugin_DryB	Effect > Artistic > Dry Brush
Live PSAdapter_plugin_FlmG	Effect > Artistic > Film Grain
Live PSAdapter_plugin_Frsc	Effect > Artistic > Fresco
Live PSAdapter_plugin_NGlw	Effect > Artistic > Neon Glow
Live PSAdapter_plugin_PntD	Effect > Artistic > Paint Daubs
Live PSAdapter_plugin_PltK	Effect > Artistic > Palette Knife
Live PSAdapter_plugin_PlsW	Effect > Artistic > Plastic Wrap
Live PSAdapter_plugin_PstE	Effect > Artistic > Poster Edges
Live PSAdapter_plugin_RghP	Effect > Artistic > Rough Pastels
Live PSAdapter_plugin_SmdS	Effect > Artistic > Smudge Stick
Live PSAdapter_plugin_Spng	Effect > Artistic > Sponge
Live PSAdapter_plugin_Undr	Effect > Artistic > Underpainting
Live PSAdapter_plugin_Wtrc	Effect > Artistic > Watercolor
Live Adobe PSL Gaussian Blur	Effect > Blur > Gaussian Blur
Live PSAdapter_plugin_RdlB	Effect > Blur > Radial Blur
Live PSAdapter_plugin_SmrB	Effect > Blur > Smart Blur
Live PSAdapter_plugin_AccE	Effect > Brush Strokes > Accented Edges
Live PSAdapter_plugin_AngS	Effect > Brush Strokes > Angled Strokes
Live PSAdapter_plugin_Crsh	Effect > Brush Strokes > Crosshatch
Live PSAdapter_plugin_DrkS	Effect > Brush Strokes > Dark Strokes
Live PSAdapter_plugin_InkO	Effect > Brush Strokes > Ink Outlines
Live PSAdapter_plugin_Spt	Effect > Brush Strokes > Spatter
Live PSAdapter_plugin_SprS	Effect > Brush Strokes > Sprayed Strokes
Live PSAdapter_plugin_Smie	Effect > Brush Strokes > Sumi-e
Live PSAdapter_plugin_DfsG	Effect > Distort > Diffuse Glow
Live PSAdapter_plugin_Gls	Effect > Distort > Glass
Live PSAdapter_plugin_OcnR	Effect > Distort > Ocean Ripple
Live PSAdapter_plugin_ClrH	Effect > Pixelate > Color Halftone
Live PSAdapter_plugin_Crst	Effect > Pixelate > Crystallize
Live PSAdapter_plugin_Mztn	Effect > Pixelate > Mezzotint
Live PSAdapter_plugin_Pntl	Effect > Pixelate > Pointillize
Live PSAdapter_plugin_BsRl	Effect > Sketch > Bas Relief
Live PSAdapter_plugin_ChlC	Effect > Sketch > Chalk & Charcoal
Live PSAdapter_plugin_Chrc	Effect > Sketch > Charcoal
Live PSAdapter_plugin_Chrm	Effect > Sketch > Chrome
Live PSAdapter_plugin_CntC	Effect > Sketch > Conté Crayon
Live PSAdapter_plugin_GraP	Effect > Sketch > Graphic Pen
Live PSAdapter_plugin_HlfS	Effect > Sketch > Halftone Pattern
Live PSAdapter_plugin_NtPr	Effect > Sketch > Note Paper
Live PSAdapter_plugin_Phtc	Effect > Sketch > Photocopy
Live PSAdapter_plugin_Plst	Effect > Sketch > Plaster
Live PSAdapter_plugin_Rtcl	Effect > Sketch > Reticulation
Live PSAdapter_plugin_Stmp	Effect > Sketch > Stamp
Live PSAdapter_plugin_TrnE	Effect > Sketch > Torn Edges
Live PSAdapter_plugin_WtrP	Effect > Sketch > Water Paper
Live PSAdapter_plugin_GlwE	Effect > Stylize > Glowing Edges
Live PSAdapter_plugin_Crql	Effect > Texture > Craquelure
Live PSAdapter_plugin_Grn	Effect > Texture > Grain
Live PSAdapter_plugin_MscT	Effect > Texture > Mosaic Tiles
Live PSAdapter_plugin_Ptch	Effect > Texture > Patchwork
Live PSAdapter_plugin_StnG	Effect > Texture > Stained Glass
Live PSAdapter_plugin_Txtz	Effect > Texture > Texturizer
Live PSAdapter_plugin_Dntr	Effect > Video > De-Interlace
Live PSAdapter_plugin_NTSC	Effect > Video > NTSC Colors
preview	View > Outline / Preview
GPU Preview	View using GPU / CPU
ink	View > Overprint Preview
raster	View > Pixel Preview
proof-document	View > Proof Setup > Working CMYK
proof-mac-rgb	View > Proof Setup > Legacy Macintosh RGB (Gamma 1.8)
proof-win-rgb	View > Proof Setup > Internet Standard RGB (sRGB)
proof-monitor-rgb	View > Proof Setup > Monitor RGB
proof-colorblindp	View > Proof Setup > Color blindness - Protanopia-type
proof-colorblindd	View > Proof Setup > Color blindness - Deuteranopia-type
proof-custom	View > Proof Setup > Customize
proofColors	View > Proof Colors
zoomin	View > Zoom In
zoomout	View > Zoom Out
fitin	View > Fit Artboard in Window
fitall	View > Fit All in Window
AISlice Feedback Menu	View > Show / Hide Slices
AISlice Lock Menu	View > Lock Slices
AI Bounding Box Toggle	View > Show / Hide Bounding Box
TransparencyGrid Menu Item	View > Show / Hide Transparency Grid
actualsize	View > Actual Size
Show Gaps Planet X	View > Show / Hide Live Paint Gaps
Gradient Feedback	View > Show / Hide Gradient Annotator
Live Corner Annotator	View > Show / Hide Corner Widget
edge	View > Show / Hide Edges
Snapomatic on-off menu item	View > Smart Guides
Show Perspective Grid	View > Perspective Grid > Show / Hide Grid
Show Ruler	View > Perspective Grid > Show / Hide Rulers
Snap to Grid	View > Perspective Grid > Snap to Grid
Lock Perspective Grid	View > Perspective Grid > Lock Grid
Lock Station Point	View > Perspective Grid > Lock Station Point
Define Perspective Grid	View > Perspective Grid > Define Grid
XOnePointX[1P-Normal View]	View > Perspective Grid > One Point Perspective > [1P-Normal View]
XTwoPointX[2P-Normal View]	View > Perspective Grid > Two Point Perspective > [2P-Normal View]
XThreePointX[3P-Normal View]	View > Perspective Grid > Three Point Perspective > [3P-Normal View]
Save Perspective Grid as Preset	View > Perspective Grid > Save Grid as Preset
artboard	View > Show / Hide Artboards
pagetiling	View > Show / Hide Print Tiling
showtemplate	View > Show / Hide Template
ruler	View > Rulers > Show / Hide Rulers
rulerCoordinateSystem	View > Rulers > Change to Global Rulers
videoruler	View > Rulers > Show / Hide Video Rulers
textthreads	View > Show / Hide Text Threads
showguide	View > Guides > Show / Hide Guides
lockguide	View > Guides > Lock / Unlock Guides
makeguide	View > Guides > Make Guides
releaseguide	View > Guides > Release Guides
clearguide	View > Guides > Clear Guides
showgrid	View > Show / Hide Grid
snapgrid	View > Snap to Grid
snappoint	View > Snap to Point
newview	View > New View
editview	View > Edit Views
newwindow	Window > New Window
internal palettes posing as plug-in menus-aiassistant	Window > AI Assistant (beta)
cascade	Window > Arrange > Cascade
tile	Window > Arrange > Tile
floatInWindow	Window > Arrange > Float in Window
floatAllInWindows	Window > Arrange > Float All in Windows
consolidateAllWindows	Window > Arrange > Consolidate All Windows
Browse Add-Ons Menu	Window > Find Extensions on Exchange
Adobe Reset Workspace	Window > Reset Workspace
Adobe New Workspace	Window > Workspace > New Workspace
Adobe Manage Workspace	Window > Workspace > Manage Workspaces
_GenericPluginMenuItem 25	Window > Contextual Task Bar
drover control palette plugin	Window > Control
_GenericPluginMenuItem 53	Window > Help Bar
_GenericPluginMenuItem 51	Window > Show Generative Menu
Adobe Advanced Toolbar Menu	Window > Toolbars > Advanced
Adobe Basic Toolbar Menu	Window > Toolbars > Basic
Adobe Quick Toolbar Menu	Window > Toolbars > Getting Started
New Tools Panel	Window > Toolbars > New Toolbar
Manage Tools Panel	Window > Toolbars > Manage Toolbars
Adobe 3D Panel	Window > 3D and Materials
Adobe Action Palette	Window > Actions
AdobeAlignObjects2	Window > Align
Style Palette	Window > Appearance
Adobe Artboard Palette	Window > Artboards
Adobe SmartExport Panel Menu Item	Window > Asset Export
internal palettes posing as plug-in menus-attributes	Window > Attributes
Adobe Blend Palette	Window > Blend
Adobe BrushManager Menu Item	Window > Brushes
Adobe Color Palette	Window > Color
Adobe Harmony Palette	Window > Color Guide
Adobe Illustrator Kuler Panel	Window > Color Themes
Adobe Commenting Palette	Window > Comments
CSS Menu Item	Window > CSS Properties (Deprecated)
DocInfo1	Window > Document Info
Adobe Flattening Preview	Window > Flattener Preview
Generate	Window > Generated Variations
Adobe Gradient Palette	Window > Gradient
Adobe Style Palette	Window > Graphic Styles
Adobe HistoryPanel Menu Item	Window > History
Adobe History Panel Menu Item	Window > History
Adobe Vectorize Panel	Window > Image Trace
internal palettes posing as plug-in menus-info	Window > Info
AdobeLayerPalette1	Window > Layers
Adobe Learn Panel Menu Item	Window > Learn
Adobe CSXS Extension com.adobe.DesignLibraries.angularLibraries	Window > Libraries
Adobe LinkPalette Menu Item	Window > Links
AI Magic Wand	Window > Magic Wand
Adobe Vector Edge Panel	Window > Mockup
AdobeNavigator	Window > Navigator
Adobe PathfinderUI	Window > Pathfinder
Adobe Pattern Panel Toggle	Window > Pattern Options
Adobe Property Palette	Window > Properties
ReTypeWindowMenu	Window > Retype
Adobe Separation Preview Panel	Window > Separations Preview
Adobe Stroke Palette	Window > Stroke
Adobe SVG Interactivity Palette	Window > SVG Interactivity
Adobe Swatches Menu Item	Window > Swatches
Adobe Symbol Palette	Window > Symbols
AdobeTransformObjects1	Window > Transform
Adobe Transparency Palette Menu Item	Window > Transparency
internal palettes posing as plug-in menus-character	Window > Type > Character
Character Styles	Window > Type > Character Styles
alternate glyph palette plugin 2	Window > Type > Glyphs
internal palettes posing as plug-in menus-opentype	Window > Type > OpenType
internal palettes posing as plug-in menus-paragraph	Window > Type > Paragraph
Adobe Paragraph Styles Palette	Window > Type > Paragraph Styles
ReflowWindowMenu	Window > Type > Reflow Viewer
internal palettes posing as plug-in menus-tab	Window > Type > Tabs
Adobe Variables Palette Menu Item	Window > Variables
_Brush Library Menu Item 1	Window > Brush Libraries > Arrows > Arrows_Special
_Brush Library Menu Item 2	Window > Brush Libraries > Arrows > Arrows_Standard
_Brush Library Menu Item 3	Window > Brush Libraries > Arrows > Pattern Arrows
_Brush Library Menu Item 5	Window > Brush Libraries > Artistic > Artistic_Calligraphic
_Brush Library Menu Item 6	Window > Brush Libraries > Artistic > Artistic_ChalkCharcoalPencil
_Brush Library Menu Item 7	Window > Brush Libraries > Artistic > Artistic_Ink
_Brush Library Menu Item 8	Window > Brush Libraries > Artistic > Artistic_Paintbrush
_Brush Library Menu Item 9	Window > Brush Libraries > Artistic > Artistic_ScrollPen
_Brush Library Menu Item 10	Window > Brush Libraries > Artistic > Artistic_Watercolor
_Brush Library Menu Item 12	Window > Brush Libraries > Borders > Borders_Dashed
_Brush Library Menu Item 13	Window > Brush Libraries > Borders > Borders_Decorative
_Brush Library Menu Item 14	Window > Brush Libraries > Borders > Borders_Frames
_Brush Library Menu Item 15	Window > Brush Libraries > Borders > Borders_Geometric
_Brush Library Menu Item 16	Window > Brush Libraries > Borders > Borders_Indigenous
_Brush Library Menu Item 17	Window > Brush Libraries > Borders > Borders_Lines
_Brush Library Menu Item 18	Window > Brush Libraries > Borders > Borders_Novelty
_Brush Library Menu Item 20	Window > Brush Libraries > Bristle Brush > Bristle Brush Library
_Brush Library Menu Item 22	Window > Brush Libraries > Decorative > Decorative_Banners and Seals
_Brush Library Menu Item 23	Window > Brush Libraries > Decorative > Decorative_Scatter
_Brush Library Menu Item 24	Window > Brush Libraries > Decorative > Decorative_Text Dividers
_Brush Library Menu Item 25	Window > Brush Libraries > Decorative > Elegant Curl & Floral Brush Set
_Brush Library Menu Item 27	Window > Brush Libraries > Image Brush > Image Brush Library
_Brush Library Menu Item 29	Window > Brush Libraries > Vector Packs > Grunge brushes vector pack
_Brush Library Menu Item 30	Window > Brush Libraries > Vector Packs > Hand Drawn brushes vector pack
_Brush Library Menu Item 32	Window > Brush Libraries > Wacom 6D Brushes > 6d Art Pen Brushes
AdobeBrushMgrUI Other libraries menu item	Window > Brush Libraries > Other Library
_Art Style Library Menu Item 0	Window > Graphic Style Libraries > 3D Effects
_Art Style Library Menu Item 1	Window > Graphic Style Libraries > Additive for Blob Brush
_Art Style Library Menu Item 2	Window > Graphic Style Libraries > Additive
_Art Style Library Menu Item 3	Window > Graphic Style Libraries > Artistic Effects
_Art Style Library Menu Item 4	Window > Graphic Style Libraries > Buttons and Rollovers
_Art Style Library Menu Item 5	Window > Graphic Style Libraries > Illuminate Styles
_Art Style Library Menu Item 6	Window > Graphic Style Libraries > Image Effects
_Art Style Library Menu Item 7	Window > Graphic Style Libraries > Neon Effects
_Art Style Library Menu Item 8	Window > Graphic Style Libraries > Scribble Effects
_Art Style Library Menu Item 9	Window > Graphic Style Libraries > Textures
_Art Style Library Menu Item 10	Window > Graphic Style Libraries > Type Effects
_Art Style Library Menu Item 11	Window > Graphic Style Libraries > Vonster Pattern Styles
Adobe Art Style Plugin Other libraries menu item	Window > Graphic Style Libraries > Other Library
_Swatch Library Menu Item 1	Window > Swatch Libraries > Art History > Ancient
_Swatch Library Menu Item 2	Window > Swatch Libraries > Art History > Baroque
_Swatch Library Menu Item 3	Window > Swatch Libraries > Art History > Impressionism
_Swatch Library Menu Item 4	Window > Swatch Libraries > Art History > Middle Ages
_Swatch Library Menu Item 5	Window > Swatch Libraries > Art History > Pop Art
_Swatch Library Menu Item 6	Window > Swatch Libraries > Art History > Prehistoric
_Swatch Library Menu Item 7	Window > Swatch Libraries > Art History > Renaissance
_Swatch Library Menu Item 8	Window > Swatch Libraries > Art History > Russian Poster Art
_Swatch Library Menu Item 9	Window > Swatch Libraries > Celebration
_Swatch Library Menu Item 11	Window > Swatch Libraries > Color Books > ANPA Color
_Swatch Library Menu Item 12	Window > Swatch Libraries > Color Books > DIC Color Guide
_Swatch Library Menu Item 13	Window > Swatch Libraries > Color Books > FOCOLTONE
_Swatch Library Menu Item 15	Window > Swatch Libraries > Color Books > HKS E
_Swatch Library Menu Item 14	Window > Swatch Libraries > Color Books > HKS E Process
_Swatch Library Menu Item 17	Window > Swatch Libraries > Color Books > HKS K
_Swatch Library Menu Item 16	Window > Swatch Libraries > Color Books > HKS K Process
_Swatch Library Menu Item 19	Window > Swatch Libraries > Color Books > HKS N
_Swatch Library Menu Item 18	Window > Swatch Libraries > Color Books > HKS N Process
_Swatch Library Menu Item 21	Window > Swatch Libraries > Color Books > HKS Z
_Swatch Library Menu Item 20	Window > Swatch Libraries > Color Books > HKS Z Process
_Swatch Library Menu Item 22	Window > Swatch Libraries > Color Books > PANTONE+ CMYK Coated
_Swatch Library Menu Item 23	Window > Swatch Libraries > Color Books > PANTONE+ CMYK Uncoated
_Swatch Library Menu Item 24	Window > Swatch Libraries > Color Books > PANTONE+ Color Bridge Coated
_Swatch Library Menu Item 25	Window > Swatch Libraries > Color Books > PANTONE+ Color Bridge Uncoated
_Swatch Library Menu Item 26	Window > Swatch Libraries > Color Books > PANTONE+ Metallic Coated
_Swatch Library Menu Item 27	Window > Swatch Libraries > Color Books > PANTONE+ Pastels & Neons Coated
_Swatch Library Menu Item 28	Window > Swatch Libraries > Color Books > PANTONE+ Pastels & Neons Uncoated
_Swatch Library Menu Item 29	Window > Swatch Libraries > Color Books > PANTONE+ Premium Metallics Coated
_Swatch Library Menu Item 30	Window > Swatch Libraries > Color Books > PANTONE+ Solid Coated
_Swatch Library Menu Item 31	Window > Swatch Libraries > Color Books > PANTONE+ Solid Uncoated
_Swatch Library Menu Item 32	Window > Swatch Libraries > Color Books > TOYO 94 COLOR FINDER
_Swatch Library Menu Item 33	Window > Swatch Libraries > Color Books > TOYO COLOR FINDER
_Swatch Library Menu Item 34	Window > Swatch Libraries > Color Books > TRUMATCH
_Swatch Library Menu Item 36	Window > Swatch Libraries > Color Properties > Bright
_Swatch Library Menu Item 37	Window > Swatch Libraries > Color Properties > Cool
_Swatch Library Menu Item 38	Window > Swatch Libraries > Color Properties > Dark
_Swatch Library Menu Item 39	Window > Swatch Libraries > Color Properties > Desaturated
_Swatch Library Menu Item 40	Window > Swatch Libraries > Color Properties > Light
_Swatch Library Menu Item 41	Window > Swatch Libraries > Color Properties > Saturated
_Swatch Library Menu Item 42	Window > Swatch Libraries > Color Properties > Soft
_Swatch Library Menu Item 43	Window > Swatch Libraries > Color Properties > Warm
_Swatch Library Menu Item 44	Window > Swatch Libraries > Corporate
_Swatch Library Menu Item 46	Window > Swatch Libraries > Default Swatches > Art & Illustration
_Swatch Library Menu Item 47	Window > Swatch Libraries > Default Swatches > Mobile
_Swatch Library Menu Item 48	Window > Swatch Libraries > Default Swatches > Print
_Swatch Library Menu Item 49	Window > Swatch Libraries > Default Swatches > Video and Film
_Swatch Library Menu Item 50	Window > Swatch Libraries > Default Swatches > Web
_Swatch Library Menu Item 51	Window > Swatch Libraries > Earthtone
_Swatch Library Menu Item 53	Window > Swatch Libraries > Foods > Beverages
_Swatch Library Menu Item 54	Window > Swatch Libraries > Foods > Fruit
_Swatch Library Menu Item 55	Window > Swatch Libraries > Foods > Ice Cream
_Swatch Library Menu Item 56	Window > Swatch Libraries > Foods > Sweets
_Swatch Library Menu Item 57	Window > Swatch Libraries > Foods > Vegetables
_Swatch Library Menu Item 59	Window > Swatch Libraries > Gradients > Brights
_Swatch Library Menu Item 60	Window > Swatch Libraries > Gradients > Color Combinations
_Swatch Library Menu Item 61	Window > Swatch Libraries > Gradients > Color Harmonies
_Swatch Library Menu Item 62	Window > Swatch Libraries > Gradients > Earthtones
_Swatch Library Menu Item 63	Window > Swatch Libraries > Gradients > Fades
_Swatch Library Menu Item 64	Window > Swatch Libraries > Gradients > Foliage
_Swatch Library Menu Item 65	Window > Swatch Libraries > Gradients > Fruits and Vegetables
_Swatch Library Menu Item 66	Window > Swatch Libraries > Gradients > Gems and Jewels
_Swatch Library Menu Item 67	Window > Swatch Libraries > Gradients > Metals
_Swatch Library Menu Item 68	Window > Swatch Libraries > Gradients > Neutrals
_Swatch Library Menu Item 69	Window > Swatch Libraries > Gradients > Pastels
_Swatch Library Menu Item 70	Window > Swatch Libraries > Gradients > Seasons
_Swatch Library Menu Item 71	Window > Swatch Libraries > Gradients > Simple Radial
_Swatch Library Menu Item 72	Window > Swatch Libraries > Gradients > Skintones
_Swatch Library Menu Item 73	Window > Swatch Libraries > Gradients > Sky
_Swatch Library Menu Item 74	Window > Swatch Libraries > Gradients > Spectrums
_Swatch Library Menu Item 75	Window > Swatch Libraries > Gradients > Stone and Brick
_Swatch Library Menu Item 76	Window > Swatch Libraries > Gradients > Tints and Shades
_Swatch Library Menu Item 77	Window > Swatch Libraries > Gradients > Vignettes
_Swatch Library Menu Item 78	Window > Swatch Libraries > Gradients > Water
_Swatch Library Menu Item 79	Window > Swatch Libraries > Gradients > Wood
_Swatch Library Menu Item 80	Window > Swatch Libraries > Kids Stuff
_Swatch Library Menu Item 81	Window > Swatch Libraries > Metal
_Swatch Library Menu Item 83	Window > Swatch Libraries > Nature > Beach
_Swatch Library Menu Item 84	Window > Swatch Libraries > Nature > Flowers
_Swatch Library Menu Item 85	Window > Swatch Libraries > Nature > Foliage
_Swatch Library Menu Item 86	Window > Swatch Libraries > Nature > Landscape
_Swatch Library Menu Item 87	Window > Swatch Libraries > Nature > Seasons
_Swatch Library Menu Item 88	Window > Swatch Libraries > Nature > Stone and Brick
_Swatch Library Menu Item 89	Window > Swatch Libraries > Neutral
_Swatch Library Menu Item 92	Window > Swatch Libraries > Patterns > Basic Graphics > Basic Graphics_Dots
_Swatch Library Menu Item 93	Window > Swatch Libraries > Patterns > Basic Graphics > Basic Graphics_Lines
_Swatch Library Menu Item 94	Window > Swatch Libraries > Patterns > Basic Graphics > Basic Graphics_Textures
_Swatch Library Menu Item 96	Window > Swatch Libraries > Patterns > Decorative > Decorative Legacy
_Swatch Library Menu Item 97	Window > Swatch Libraries > Patterns > Decorative > Vonster Patterns
_Swatch Library Menu Item 99	Window > Swatch Libraries > Patterns > Nature > Nature_Animal Skins
_Swatch Library Menu Item 100	Window > Swatch Libraries > Patterns > Nature > Nature_Foliage
_Swatch Library Menu Item 102	Window > Swatch Libraries > Scientific > Analogous
_Swatch Library Menu Item 103	Window > Swatch Libraries > Scientific > Complementary
_Swatch Library Menu Item 104	Window > Swatch Libraries > Scientific > Split Complementary
_Swatch Library Menu Item 105	Window > Swatch Libraries > Scientific > Tetrad
_Swatch Library Menu Item 106	Window > Swatch Libraries > Scientific > Triad
_Swatch Library Menu Item 107	Window > Swatch Libraries > Skintones
_Swatch Library Menu Item 108	Window > Swatch Libraries > System (Macintosh)
_Swatch Library Menu Item 109	Window > Swatch Libraries > System (Windows)
_Swatch Library Menu Item 110	Window > Swatch Libraries > Textiles
_Swatch Library Menu Item 111	Window > Swatch Libraries > VisiBone2
_Swatch Library Menu Item 112	Window > Swatch Libraries > Web
AdobeSwatch_ Other libraries menu item	Window > Swatch Libraries > Other Library
_Base Library Menu Item 0	Window > Symbol Libraries > 3D Symbols
_Base Library Menu Item 1	Window > Symbol Libraries > Arrows
_Base Library Menu Item 2	Window > Symbol Libraries > Artistic Textures
_Base Library Menu Item 3	Window > Symbol Libraries > Celebration
_Base Library Menu Item 4	Window > Symbol Libraries > Charts
_Base Library Menu Item 5	Window > Symbol Libraries > Communication
_Base Library Menu Item 6	Window > Symbol Libraries > Dot Pattern Vector Pack
_Base Library Menu Item 7	Window > Symbol Libraries > Fashion
_Base Library Menu Item 8	Window > Symbol Libraries > Florid Vector Pack
_Base Library Menu Item 9	Window > Symbol Libraries > Flowers
_Base Library Menu Item 10	Window > Symbol Libraries > Grime Vector Pack
_Base Library Menu Item 11	Window > Symbol Libraries > Hair and Fur
_Base Library Menu Item 12	Window > Symbol Libraries > Heirloom
_Base Library Menu Item 13	Window > Symbol Libraries > Illuminate Flow Charts
_Base Library Menu Item 14	Window > Symbol Libraries > Illuminate Org Charts
_Base Library Menu Item 15	Window > Symbol Libraries > Illuminate Ribbons
_Base Library Menu Item 16	Window > Symbol Libraries > Indigenous
_Base Library Menu Item 17	Window > Symbol Libraries > Logo Elements
_Base Library Menu Item 18	Window > Symbol Libraries > Mad Science
_Base Library Menu Item 19	Window > Symbol Libraries > Maps
_Base Library Menu Item 20	Window > Symbol Libraries > Mobile
_Base Library Menu Item 21	Window > Symbol Libraries > Nature
_Base Library Menu Item 22	Window > Symbol Libraries > Regal Vector Pack
_Base Library Menu Item 23	Window > Symbol Libraries > Retro
_Base Library Menu Item 24	Window > Symbol Libraries > Sushi
_Base Library Menu Item 25	Window > Symbol Libraries > Tiki
_Base Library Menu Item 26	Window > Symbol Libraries > Web Buttons and Bars
_Base Library Menu Item 27	Window > Symbol Libraries > Web Icons
Adobe Symbol Palette Plugin Other libraries menu item	Window > Symbol Libraries > Other Library
helpcontent	Help > Illustrator Help
whatsNewContent	Help > Tutorials
supportCommunity	Help > Support Community
wishform	Help > Submit Bug/Feature Request
System Info	Help > System Info
_GenericPluginMenuItem 68	Help > Generative Al User Guidelines
_GenericPluginMenuItem 69	Help > About Generative Credits
_GenericPluginMenuItem 1	Help > Manage My Account
_GenericPluginMenuItem 2	Help > Manage My Account
_GenericPluginMenuItem 3	Help > Sign In... / Sign Out
_GenericPluginMenuItem 4	Help > Updates
Help Menu Beta log file	Help > Beta log file
Adobe Actions Batch	Palette > Actions > Batch
Adobe New Fill Shortcut	Palette > Appearance > Add New Fill
Adobe New Stroke Shortcut	Palette > Appearance > Add New Stroke
Adobe New Style Shortcut	Palette > Graphic Styles > New Graphic Style
AdobeLayerPalette2	Palette > Layers > New Layer
AdobeLayerPalette3	Palette > Layers > New Layer with Dialog
Adobe Update Link Shortcut	Palette > Links > Update Link
Adobe New Swatch Shortcut Menu	Palette > Swatches > New Swatch
Adobe New Symbol Shortcut	Palette > Symbols > New Symbol
about	About Illustrator
preference	Preferences > General
selectPref	Preferences > Selection & Anchor Display
keyboardPref	Preferences > Type
unitundoPref	Preferences > Units
guidegridPref	Preferences > Guides & Grid
snapPref	Preferences > Smart Guides
slicePref	Preferences > Slices
hyphenPref	Preferences > Hyphenation
pluginPref	Preferences > Plug-ins & Scratch Disks
UIPref	Preferences > User Interface
GPUPerformancePref	Preferences > Performance
FilePref	Preferences > File Handling
ClipboardPref	Preferences > Clipboard Handling
BlackPref	Preferences > Appearance of Black
DevicesPref	Preferences > Devices
AIToolsPref	Preferences > MCP & Tools (beta)
Debug Panel	Debug Panel
faceSizeUp	Other Text > Point Size Up
faceSizeDown	Other Text > Point Size Down
sizeStepUp	Other Text > Font Size Step Up
sizeStepDown	Other Text > Font Size Step Down
~kernFurther	Other Text > Kern Looser
~kernCloser	Other Text > Kern Tighter
tracking	Other Text > Tracking
clearTrack	Other Text > Clear Tracking
spacing	Other Text > Spacing
clearTypeScale	Other Text > Uniform Type
highlightFont	Other Text > Highlight Font
highlightFont2	Other Text > Highlight Font (Secondary)
leftAlign	Other Text > Left Align Text
centerAlign	Other Text > Center Text
rightAlign	Other Text > Right Align Text
justify	Other Text > Justify Text Left
justifyCenter	Other Text > Justify Text Center
justifyRight	Other Text > Justify Text Right
justifyAll	Other Text > Justify All Lines
toggleAutoHyphen	Other Text > Toggle Auto Hyphenation
toggleLineComposer	Other Text > Toggle Line Composer
~subscript	Other Text > Subscript
~superScript	Other Text > Superscript
~textBold	Other Text > Bold
~textItalic	Other Text > Italic
~textUnderline	Other Text > Underline
lock2	Other Object > Lock Others
hide2	Other Object > Hide Others
repeatPathfinder	Other Object > Repeat Pathfinder
avgAndJoin	Other Object > Average & Join
enterFocus	Other Object > Isolate Selected Object
exitFocus	Other Object > Exit Isolation Mode
switchSelTool	Other Select > Switch Selection Tool
new2	Other Misc > New File (No Dialog)
helpcontent2	Other Misc > Help (Secondary)
undo2	Other Misc > Undo (Secondary)
cut2	Other Misc > Cut (Secondary)
copy2	Other Misc > Copy (Secondary)
paste2	Other Misc > Paste (Secondary)
zoomin2	Other Misc > Zoom In (Secondary)
navigateToNextDocument	Other Misc > Navigate to Next Document
navigateToPreviousDocument	Other Misc > Navigate to Previous Document
navigateToNextDocumentGroup	Other Misc > Navigate to Next Document Group
navigateToPreviousDocumentGroup	Other Misc > Navigate to Previous Document Group
~subscript2	Other Misc > Subscript (Secondary)
~superScript2	Other Misc > Superscript (Secondary)
New
TracingPresets
FileClipboardPref
Rows and Columns….
Text Wrap Options…
Adobe internal composite font plugin
Adobe Kinsoku Settings
Adobe MojiKumi Settings
Selection Hat 12
Dynamic Text
Input Text
Live PSAdapter_plugin_GblR
Live PSAdapter_plugin_USMk
Adobe Save Workspace
AdobeBuiltInToolbox1
Adobe Color Palette Secondary
AdobeNavigator2
`;

const COMMANDS = new Map(LIST.slice(1, -1).split('\n').map((l) => [l.split('\t')[0], l.split('\t')[1] ?? '']));

export const isMenuCommand = (name: string): boolean => COMMANDS.has(name);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Edits between two strings (Levenshtein), as a share of the longer one. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] / Math.max(a.length, b.length, 1);
}

/** What to say about a name not on the list: the nearest known ones, by internal name or by what the menu calls them. */
export function menuCommandHint(name: string): string {
  const n = norm(name);
  const near = [...COMMANDS].map(([id, path]) => {
    const names = [id, path, path.split(' > ').pop()!].map(norm).filter(Boolean);
    return { id, path, d: Math.min(...names.map((x) => distance(n, x))) };
  }).filter((x) => x.d <= 0.5).sort((a, b) => a.d - b.d).slice(0, 5);
  return `Unknown menu command ${JSON.stringify(name)}: names are exact, also in case.`
    + (near.length ? ' Nearest: ' + near.map((x) => JSON.stringify(x.id) + (x.path ? ` (${x.path})` : '')).join(', ') + '.' : '');
}
