# UI Contract: Public Portfolio Home

**Entry point:** `GET /`, no account required. The existing Convex public and admin interfaces are unchanged. Existing anchors `#top`, `#main`, `#experience`, `#education`, `#skills`, `#certifications`, and `#contact` keep their meaning wherever the corresponding content renders.

| Published state | Visible result |
| --- | --- |
| Loading | Existing accessible loading state in the new theme. |
| Nothing published | Themed empty state; no fabricated profile, hero or section links. |
| No profile, at least one section | Generic accessible `h1`, present sections and matched navigation only. |
| Published profile | Published display name as the only `h1`, existing headline and available excerpt. Complete published Markdown bio remains accessible; authored headings are subordinate to the page title. Visual art is decorative and has no accessible name. |
| Profile but missing prose, location, links, or skills | Omit unavailable hero elements without placeholders. Skills show at most three distinct published names in published order. Existing link and email safety behavior is unchanged. |
| Contact and/or experience exists | Only the corresponding hero actions are shown: primary “Get in touch” to `#contact`, secondary “View experience” to `#experience`. |

## Navigation and accessibility

- Header and mobile destinations are in rendered section order; no future or empty destinations. Skip and back-to-top links remain usable. Use normal hash links and keep anchors clear of the header.
- Mark the current section with `aria-current="location"` and a visible shape or underline, not just colour. Use a valid hash on arrival; as the user scrolls, choose the section at the header offset (or the final visible section at page end). Leave current unset above the first section, and never write history for passive scroll.
- The mobile Sheet opens by keyboard or touch, contains focus while open, closes on Escape or link selection, and returns focus to its trigger. Selection takes the visitor to the matching section and updates the fragment; browser Back/Forward still works.
- Core content and rendered links work without JavaScript; mobile users can still reach all content by native scrolling, even without the enhanced menu. Reduce-motion disables decorative animation; forced colours and visible keyboard focus remain usable.
- The shared theme also reaches sign-in and admin without changing their routes, permissions, forms, or publication behavior. Photography policy changes only after the separate amendment and do not add a photo to this hero.
