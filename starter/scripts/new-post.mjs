#!/usr/bin/env node
import { runNewPostFromArgv } from "./lib/new-post-run.mjs";

runNewPostFromArgv({
	postsRelDir: "./content/posts/",
	postsLabel: "content/posts",
	usageCommand:
		"npm run new-post -- <name> (pnpm: pnpm new-post <name> or pnpm run new-post <name>)",
});
