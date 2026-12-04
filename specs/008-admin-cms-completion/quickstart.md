# Validation Quickstart: Administration and CMS Completion

Run these checks once implementation is available. The [route contracts](contracts/routes.md) and [backend contracts](contracts/backend-functions.md) define expected behavior.

## Prerequisites and commands

- Use Node.js 22+ and the npm lockfile. Configure an isolated development or preview Convex deployment with Clerk and Media Management's test R2 bucket. Use an allow-listed account, a signed-in non-admin test identity, and a signed-out browser session. Never seed production or reuse production credentials.
- Deploy the additive schema and run the implemented internal CMS backfill for all delivered sources. Confirm each scope is ready before timing it. A delivered source with no records must report zero after backfill.
- Run the existing test runner against the feature tests (planned filenames):

```powershell
npm test -- tests/convex/cms.test.ts tests/convex/siteSettings.test.ts tests/convex/auditLog.test.ts tests/lib/siteSettings.test.ts
```

- For integrated checks synchronize the development backend with `npx convex dev`. Run `npm run dev` for functional checks; use a configured preview or `npm run build` followed by `npm run start` for cache, preview metadata and timing checks.

## Validate the workflows

1. **Dashboard and Publishing (SC-001–003).** Populate all four statuses across delivered modules, including 10 Review items across at least three modules, an empty content type, and an absent profile. Compare every count and filtered list against the source fixtures. Follow module, module-count and type-count links; verify the exact matching scope and editor on each path. Edit an item, change its status, and delete an eligible draft through the source editor; verify the dashboard and lists agree. Check tied update times across pages and backfill replay during a concurrent source write. Publish a documentation page under an unpublished space and confirm **Not live**; publish the space and verify the label clears while the count stays unchanged. Confirm the 10 Review items can be identified in under 30 seconds without opening editors.
2. **Public settings (SC-004, SC-008–009).** In a deployment without saved settings, confirm built-in branding and navigation to delivered modules. Save a new title and reordered menu. Verify them on fresh requests within 60 seconds and complete the edit-to-public workflow in under two minutes. Verify invalid links and media reject the whole save, an empty menu is intentional, unavailable links retain not-found behavior, and the unsaved-changes warning works. For changed saves verify one audit row listing only changed fields. A normalized no-op, invalid save, or view must not create one.
3. **Image publication and metadata.** Select a ready image with alt text that previously had no published use. Check the warning, save it, and verify only that image becomes a public default. Use fresh requests for a page with no overrides, a page overriding only description, and a page overriding only image; inspect rendered metadata with a social-preview crawler user agent as well as a browser. Ensure missing, unready, non-image, and alt-less assets cannot produce a default. Attempt deletion while selected; verify it is blocked. Clear or replace the selection, or remove its alt text through the media library; verify no new response uses it as the default after the settings visibility window and other saved settings remain intact. Private routes retain their usual denial or not-found response and do not inherit public previews.
4. **Audit history (SC-005, SC-007).** Seed known actions and entity strings including deleted and unfamiliar types. Check exact matches for all six supported filter combinations (including unfiltered). Load older pages while adding new entries and verify older entries neither skip nor duplicate. Check order for entries sharing visible timestamp precision and reset for a changed filter. Verify no edit/delete/clear controls or callable mutation exists, including for the administrator.
5. **Authorization and accessibility (SC-006).** Invoke every new admin query and settings write as signed-out and non-admin callers; each must deny without returning data. Test that the public function accepts no private identifiers and cannot return non-published settings or unrelated media, independent of user identity. Confirm `noindex, nofollow`; check keyboard navigation, focus, text status labels, narrow menu access, and distinct loading, empty, initialization, and error states.

## Measure under load

Seed **5,000** workflow items spread across delivered sources and **10,000** realistic audit entries in the isolated deployment. Include rare matches, multiple longer pages, and ties; record the deployment region, browser, fixture counts, and network conditions. In a production-mode browser with a valid admin session and no prepopulated page data, measure from opening each route or applying its filter to the first complete result. Check five fresh visits per case: dashboard exact counts, unfiltered audit list, and a matching audit view for each supported filter shape, including a rare match. The dashboard and each first audit page must appear within **2 seconds**. Record timings rather than inferring performance from the number of indexed reads.
