# Universal 2D Puppet Studio • rigging guide

Studio v2 reads version 1.0.0 of the [rig schema](universal_rig.schema.json). Use [Mỵ Nương](puppets/02_my_nuong/rig.json) as a worked example.

## Start with the silhouette

A common bone hierarchy lets the cast share performances. The outline of a socket should disappear inside the drawing. In the older build, the geometry used for joints also dominated the visible forms. Similar heads, straight sleeves and rounded cylinders obscured the differences between characters.

1. Match the reference in a T pose. Mark the crown, chin, shoulder line, waist, soles, elbow and wrist. Compare the width of the cheek, belly, cuffs, skirt and shoes at those heights. Check a small silhouette before adding details.
2. Draw the major masses for this character. Leave enough material under a sleeve, skirt or cuff for rotation. Carry the hidden fill past the joint even if the visible decoration stops there. Keep facial features on separate switches.
3. Check each view separately. For the six Vạn Tích leads, the front sheets set the design. Side and action drawings informed the three-quarter views where the reference cells were blank. Preserve near and far differences in the arms, hair, hat and face.
4. Keep editable paths in [build.cjs](tools/art/build.cjs) and character data in [cast.json](tools/art/cast.json) for this cast. Regeneration replaces generated PNGs. Add an entry in the catalog and provide both views for any new puppet. Keep the slug stable. Edit [mla.cjs](tools/art/mla.cjs) and [mla.json](tools/art/mla.json) for MyLittleAsians.

## Coordinates and attachments

Use a 1200 × 1200 transparent drawing, center x = 600 and ground_y = 1035 for this library. Units are pixels. The origin is top left. In the unflipped redraws, _l is screen left and _r is screen right. The new three-quarter drawings face screen right with _l near the viewer. Mirror the completed pose to change facing. In the new cast, head_to_body_ratio is the total standing height in head units, including headwear.

- Put rig.json under puppets/<slug>/ and PNGs in the front/ and three_quarter/ subdirectories. Each view owns its bone positions and draw order.
- Record bbox as [x, y, width, height]. For every crop, bbox origin + pivot_local must equal pivot_canvas. Keep fractional pivot coordinates when rounding the crop. Register replacement hands to the wrist and face parts to head_base, even when transparent space puts the pivot outside a crop.
- Author art in its rest direction. Pose angles are local deltas in degrees. Positive rotation carries a downward vector toward screen right. The parent rotates the child's rest offset and the child inherits its parent's rotation. Do not apply the rest angle twice or scale one limb image after computing its anchors.
- The hip is the root. The torso shares its pivot at the waist. The head starts at the torso tip. Upper arms branch from the torso and thighs from the hip at independently drawn anchors. Their parent must cover the attachment area.
- Connect upper arm → forearm → hand and thigh → lower leg → foot on each side. For each link, copy the parent's tip_canvas to the child's pivot_canvas and match distal_radius to socket_radius. Draw both fills over the joint. Changing a radius in JSON cannot replace missing pixels.
- Store supporting points along the actual shoe outline in sole, relative to the foot pivot. Include both heel and toe. The walk uses the lowest transformed point across the two shoes for vertical grounding.

## Draw order and expressions

List each limb's three bones consecutively in draw_order and assign all three the same weld_group. A sleeve can use upper arm, hand, forearm so the cuff covers the wrist. Use upper arm, forearm, hand when the hand belongs on top. Give the hand switch its arm group and attach it to the hand bone. Keep all four variants registered (open, grip, point and fist).

The renderer draws the group's outlines first and fills second. This covers internal seams while retaining the silhouette. Keep decorative strokes inside the fill if they should remain visible. Keep unrelated art outside the group. In ten MyLittleAsians rigs, an ungrouped hand interrupted the arm pass. Matching the pivots alone could not fix that seam.

Use composite PNGs for inspection and the registered line and fill pair for each welded sprite. Check alpha in the fill, especially under cuffs. Attach eye, brow and mouth options to the same head transform. Check the neutral face and widest mouth in both views.

### Hand direction and clothing in Studio 2.2

Set `orient_hands` on each view with matching left and right hand sets. Both renderers select a palm from the wrist's world angle before mirroring the completed drawing. They keep the original wrist transform and the chosen sprite's own local pivot. A near hand crossing the chest in three-quarter view should show its thumb at the top. Check the index finger against the curled fingers. The motion audit also samples the painted hand silhouette in the T pose, point and three-quarter sneak.

The optional rig property `default_eye` selects a character's characteristic eyes for neutral and turnaround frames and cycles that request open eyes. Explicit expressions and automatic blinks take priority. Where shorts extend over the knees, draw the lower leg first, then the upper leg and shoe within one weld group.

### Soft shoulder joins

For the six Vạn Tích and 15 MyLittleAsians rigs, draw_order includes ink:torso and ink:arm_upper_l or ink:arm_upper_r. These entries paint the outside silhouette before the body and arm colors meet. Each base:arm_upper_* entry lays down an opaque fill. Keep the corresponding arm bone in its normal three-piece group. At that bone, limb_ink restores the visible contour toward the elbow and limb_blend applies a feathered color overlay. Use the same crop and pivot for all passes. An importer that only draws composite sprites will show separate shoulder outlines.

Keep the far arm behind the thighs in three-quarter view. To inspect the seams in Studio, compare the T pose and a crossing arm with Two-Pass Weld on and off. The motion audit checks the upper arm socket coverage and its attachment to the torso in every sample. Review the visible blend on the character as well.

## Motion depth in Studio 2.3

A cycle with `front_reach` projects the arm swing and knee lift in front view. Its angle controls are in degrees. The bend and reach set the forearm sweep, hand controls wrist direction and lift sets knee flexion. The optional `hand` selects the starting hand shape. Users can still change either hand. The three-quarter profile uses the normal arm swing.

Apply the parent sprite's local X and Y scale to the child offset before rotating that offset. The child gets its own scale. Use the same transform on the line, fill, shoulder pass, hand switch and X-ray tip. This keeps the wrist registered as a sleeve shortens. The scale changes are a 2D approximation of depth.

In front view the receding arm moves behind the hip and torso. The victory dance brings the rising arm above the face in front view, and always brings the near arm above it in three-quarter view. To review these choices, run `node tools/art/motion_review.cjs --video` and compare the five sequences.

For two-piece shorts, keep the waistband on the hip. Paint each patterned panel and hem on its upper leg and place the lower leg earlier in the same weld group. Check the outer knee during a long stride and the inside seam when the feet cross.

## Reuse a performance

Start from [the pose library](pose_motion_library.json). Supply front and three_quarter angles. Use overrides[IP][view] for reach changes on shorter bodies. Use foreground_arm[IP][view] to bring a complete arm group across the face, as in the facepalm pose. Scrub the motion and check contacts by eye before accepting a pose.

## Acceptance checks

Run from the project root after rebuilding. See [setup and commands](README.md) for prerequisites.

| Check | What to inspect |
| --- | --- |
| .\studio\target\release\puppet_studio_v2.exe validate | Expect two views per character. Check the report for missing files, hierarchy, crop registration, group order and hand variants. |
| node tools/art/audit.cjs | Tests all 21 redraws in both views across every preset and 24 samples per cycle. It checks transformed limb endpoints and 24 points around each joint at 85% of the socket radius. Walk samples must be within 0.05 px of the ground. |
| node tools/art/gallery.cjs | Inspect the cast, part sheets and pose grid. Compare with the reference, including the width and silhouette of the costume. |
| Studio | Try the T pose, facepalm, extreme bend and walk. Pause at maximum bend. Toggle X-Ray Sockets and Two-Pass Weld. Check both facings, every hand shape, hat clearance and prop contact. |

The rest check allows up to 0.5 px of pivot drift and 0.5 px of radius mismatch on matched pairs. Shoulders and hips use their branch registration instead of a parent's end radius. For shared coverage, both sprites need alpha of at least 230 at a sampled pixel. The minimum shared area is 75% of the socket disc for limb links and 5% for waist, neck and branch attachments. Wrist checks use the least covered hand variant.

If the markers separate, correct the anchor, parent or crop first. If they agree but daylight appears, extend the painted overlap. If a dark ring remains, inspect group continuity and the line and fill layers. If a hand disappears behind a face, inspect the pose's draw order. Passing these tests cannot establish likeness, screen-space foot locking, or clearance for arbitrary manual angles and props.
