TEAM TASK HUB — STARTER FILES

Files:
- index.html: task board
- admin.html: member management page
- style.css: shared design
- app.js: task board logic
- admin.js: member management logic
- firebase.js: Firebase connection

IMPORTANT SECURITY NOTE:
Your Firestore rules are currently `allow read, write: if false;`.
That is safe, but the app will show permission errors until you configure an access model.

You asked for no login. A completely unauthenticated Firestore app cannot securely tell Sifat apart from other visitors or protect admin.html. Hiding the admin link or using a JavaScript password is not real security. Do NOT publish rules allowing unrestricted public read/write for a real team database.

Before enabling database access, choose a secure approach:
1. Individual Firebase sign-in (can be made low-friction).
2. A backend/server-side access system that verifies team members and admin permissions.

The Admin page in this starter is a user interface only; it is NOT access-protected yet.
The Firebase web config is intended to be included in frontend code. Firestore Security Rules are what protect the data.

To run locally, use a local development server (for example VS Code Live Server). Opening index.html directly with file:// may block JavaScript modules.

TASK DELETION:
The task board now includes a Delete button on each task. It asks for confirmation and then permanently deletes that task document from Firestore. To allow this, the tasks Firestore rule must include `delete: if true` as shown in the setup instructions.
