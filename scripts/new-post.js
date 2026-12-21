import { runNewPostFromArgv } from "./lib/new-post-run.mjs";

runNewPostFromArgv({
	postsRelDir: "./src/content/posts/",
	postsLabel: "src/content/posts",
	usageCommand: "pnpm new-post <name>",
});
