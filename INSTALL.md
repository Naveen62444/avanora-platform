# Avanora navigation repair

1. Upload `navigation-repair.js` to the root of the repository.
2. In `index.html`, insert this immediately before `</body>`, AFTER all other JavaScript scripts:

   <script src="navigation-repair.js?v=navfix-04" defer></script>

3. Commit and wait for GitHub Pages to publish. Hard refresh with Ctrl+Shift+R.
4. Test Home, Resume Studio, Cover Letter, Applications, Job Match, Prepare, AI Assistant; refresh on #resume and use Back/Forward.

This patch intercepts navigation clicks, displays only the selected section and keeps home-only content on Home. It does not alter CV data or account credentials. If a section ID differs from the aliases in the script, update the `routes` map. It is an integration patch, not a complete website replacement. Do not delete existing source files.
