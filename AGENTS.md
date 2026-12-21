Set up Sanity using the `sanity-best-practices` skill's `getting-started` reference.

If the skill can't be found, install it by running `npx skills add sanity-io/agent-toolkit --skill sanity-best-practices -y`. If the install fails, stop and ask me to run it.

Context:
- Project: Crabs (dz7jrj26)
- Dataset: production
- Framework: Next.js
- Connect Sanity to my existing Next.js app — the Studio lives in `studio-crabs`, a sibling folder next to my app folder
- First, confirm `studio-crabs` and my app folder are both in your working directory. If you only see my app's source code, stop and ask me to restart you from the parent folder.
- If you're not sure which folder is my app, ask me
- Keep the Studio standalone — do not embed it in or move it into my app

When setup is finished, suggest one next step that fits what the user is building, for example a Sanity Function that runs when content is published, and don't repeat it if they say no.