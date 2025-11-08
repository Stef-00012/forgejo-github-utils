import type { ForgejoRepo } from "./types/forgejo";
import type { GitHubRepo } from "./types/github";
import { fetchForgejoRepos } from "./util/forgejo";
import { fetchGithubRepos } from "./util/github";

async function main() {
	if (process.env.FORGEJO_TOKEN === "XXX")
		return console.error(
			"Please set your FORGEJO_TOKEN before running the script.",
		);
	if (process.env.GITHUB_TOKEN === "XXX")
		return console.error(
			"Please set your GITHUB_TOKEN before running the script.",
		);

	const githubRepos = await fetchGithubRepos();
	const forgejoRepos = await fetchForgejoRepos();

	const mismatchedRepos: {
		forgejo: ForgejoRepo;
		github: GitHubRepo;
	}[] = [];

	for (const githubRepo of githubRepos) {
		const forgejoRepo = forgejoRepos.find((r) => r.name === githubRepo.name);

		if (!forgejoRepo) {
			console.warn(`Repository ${githubRepo.name} is missing on Forgejo.`);

			continue;
		}

		if (forgejoRepo.private !== githubRepo.private) {
			mismatchedRepos.push({
				forgejo: forgejoRepo,
				github: githubRepo,
			});
		}
	}

	if (mismatchedRepos.length === 0) {
		console.info(
			"All repository visibilities match between GitHub and Forgejo.",
		);
		return;
	}

	for (const mismatch of mismatchedRepos) {
		console.info(
			`Repository ${mismatch.github.name} has mismatched visibility: GitHub is ${mismatch.github.private ? "private" : "public"}, Forgejo is ${mismatch.forgejo.private ? "private" : "public"}.`,
		);
	}
}

main().catch((err) => {
	console.error("Error:", err?.response?.data || err);
});
