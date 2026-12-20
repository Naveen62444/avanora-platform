# Avanora workspace navigation fix

- Home displays the branded landing hero and language showcase.
- Resume, Cover Letter, Applications, Job Match, Prepare and AI Assistant display **only their own workspace**, not the repeated hero or language section.
- Clicking a tab changes the page heading, browser title, active navigation state and URL hash, then scrolls to the top.
- Reloading a `#prepare` or `#ai` URL restores the same workspace.
- The header stays visible while scrolling, including on mobile.
- No changes to existing local CV/application data keys.

Test all tabs, reload and back/forward hash navigation, mobile layouts, language switching and local storage after deployment.
