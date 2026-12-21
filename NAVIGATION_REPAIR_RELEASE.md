# Avanora navigation repair release

Fixed a startup JavaScript exception in app.js: the export binding attempted to set `.onclick` on a missing `letterJpg` element. That stopped the remainder of app.js, including navigation registration. Optional export buttons are now guarded.

Routes: #home, #resume, #letter, #tracker (Applications), #review (Job Match), #prepare, #ai. Homepage-only hero and language showcase remain hidden on workspaces.

This ZIP is rebuilt from the 20 supplied files. The original `assets/` and `backend/` folders were not uploaded. The approved Avanora logo was restored from an earlier supplied image. Social icon SVGs are local replacements; backend is not included. Do not delete an existing backend folder when uploading. Test the live deployment before handling user data.
