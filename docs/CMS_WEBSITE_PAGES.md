# Editing the informational website pages

Open [FASOO Sanity Studio](https://fasoo.sanity.studio/) and select **Website Pages — Policies, Support & Partners**.

The seven entries map to the existing URLs: `/privacy`, `/terms`, `/refunds`, `/hygiene`, `/security`, `/support`, and `/partner`. The page addresses are fixed to protect existing links.

## Editing a page

1. Choose the page.
2. **Page Heading** edits the main heading, badge, subtitle/updated-date line, and footer navigation visibility.
3. **Page Components** edits the page body. Open a component to edit it; drag components to change their order. Turn off **Show this Component** to hide one, or add another supported component.
4. **Search & Sharing** edits the search title and description.
5. Click **Publish**, then refresh the website page. Draft edits stay in Studio until published; no website deployment is needed.

## Available components

- **Text Section:** heading, formatted paragraphs, bold/italic text, bullet or numbered lists, and links.
- **Highlight Cards:** editable card headings, descriptions, colours, and icons; cards can be reordered.
- **Frequently Asked Questions:** editable questions and formatted answers; questions can be reordered.
- **Contact Details / Action Button:** contact text, email/telephone/site links, and an optional button.
- **Partner Application Form:** program card copy, form labels, placeholders, vehicle option labels, and application text. Keep this component on the Partner Program page. It retains the application's field types, validation, and submission behavior.

**Shared Page Header & Footer** changes the branding text, home-button label, copyright, and footer links for these seven pages. `{year}` in the copyright becomes the current year. These settings do not edit the homepage footer.

Link destinations accept website paths such as `/orders`, full `https://` URLs, `mailto:` emails, and `tel:` telephone links.

The current website copy was migrated into Sanity and retained in `src/content/` as a fallback for a failed CMS request. Publishing edits updates the website; it does not change that backup or application business rules.

## Verification performed

- Seven routes checked at desktop and mobile widths: HTTP 200, matching original main text and links, no horizontal overflow.
- Partner track selection and bicycle registration requirement checked without submitting an application.
- Published a temporary search-description marker, verified it reached the live privacy page without a deployment, restored it, and verified restoration. The repeatable check is `cms/scripts/verify-information-sync.ts` (run deliberately against the configured Sanity project).
