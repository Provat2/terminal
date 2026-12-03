TERMINAL — UPDATED TASK MANAGEMENT PROJECT

Files:
- index.html: task board and Get Task view
- admin.html: member management page
- style.css: shared design and status colors
- app.js: task board, task creation, claiming, status updates, and deletion
- admin.js: member management
- firebase.js: existing Firebase connection

GET TASK
- Task creation is available only in the Get Task tab.
- Each task must have a unique four-digit ID.
- New Task entries appear in the New Task table.
- Reused Task entries appear in the Reused Task table.
- Creating a Reused Task permanently deletes every existing task document with the same task ID, then creates a fresh entry in the Reused Task table.
- Claim opens a list of member buttons. Selecting a member assigns the task, sets User Status to Task Claimed, and opens that member's tab.
- Once claimed, the task is no longer shown in either Get Task table.

STATUSES
User Status:
- Task Claimed (yellow)
- In Progress (pink)
- ZIP Uploaded (green)
- Prompt Run (blue)

Admin Status:
- No Status
- Run Uploaded (purple)
- Submitted (blue)
- Approved (green)
- HDM Approved (deep green)
- Rework (red)
- Signed Off (gray)

Prompt Run is blocked in the website interface unless Admin Status is not No Status.

FIRESTORE RULES
The task collection needs read/create/update/delete permission for the current app features, and members need read/create/update permission. If your current rules block deletion, update the tasks rule to allow delete.

SECURITY WARNING
This project currently has no sign-in/authentication. Public Firestore rules allow anyone who can access the website to read or change database records. The admin page is not protected by real admin authentication. Do not store sensitive information or use unrestricted rules for important production data.

DEPLOYMENT
Replace the files in your existing GitHub repository with these updated files, then allow Vercel to redeploy. Keep your existing Firebase project and configuration.
