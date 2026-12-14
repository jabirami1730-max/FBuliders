# FBuliders setup
1. Create a project at console.firebase.google.com and add a Web app.
2. Authentication: enable Email/Password. Add two users: <yourname>@fbuliders.app (the part before @ is the username).
3. Authentication > Settings > User actions: turn OFF "Enable create (sign-up)".
4. Create a Firestore database (production mode).
5. Paste the config and both UIDs into src/firebase.js, and the UIDs into firestore.rules.
6. Publish firestore.rules in Firestore > Rules.
7. Run: npm install && npm run dev
8. To deploy: npm run build, then host the dist folder with Firebase Hosting.
