import { suntoryCollections } from "./collections";

export const collections: ReturnType<typeof suntoryCollections> =
	suntoryCollections({ contentRoot: "src/content", pagesDirectory: "spec" });
