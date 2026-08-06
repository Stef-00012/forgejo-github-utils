import type { ForgejoRepo } from "../types/forgejo";
import type { GitHubRepo } from "../types/github";
import { fetchForgejoRepos } from "../util/forgejo";
import { fetchGithubRepos } from "../util/github";

const requiredEnvs = [
	"GITHUB_TOKEN",
	"GITHUB_USERNAME",
	"FORGEJO_URL",
	"FORGEJO_USERNAME",
	"FORGEJO_TOKEN",
]

async function main() {
	for (const env of requiredEnvs) {
		if (!process.env[env]) return console.error(`\x1b[31mPlease set your \x1b[0m${env} \x1b[31min the .env file before running the script\x1b[0m`);

		console.debug(`\x1b[35mEnv \x1b[34m${env}\x1b[35m: \x1b[0m${process.env[env]}`);
	}

	const githubRepos = await fetchGithubRepos();
	const forgejoRepos = await fetchForgejoRepos();

	const mismatchedRepos: {
		forgejo: ForgejoRepo;
		github: GitHubRepo;
	}[] = [];

	for (const githubRepo of githubRepos) {
		const forgejoRepo = forgejoRepos.find((r) => r.name === githubRepo.name);

		if (!forgejoRepo) {
			console.warn(`\x1b[33mRepository ${githubRepo.name} is missing on Forgejo\x1b[0m`);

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
			"\x1b[32mAll repository visibilities match between GitHub and Forgejo\x1b[0m",
		);
		return;
	}

	for (const mismatch of mismatchedRepos) {
		console.info(
			`\x1b[31mRepository ${mismatch.github.name} has mismatched visibility: GitHub is ${mismatch.github.private ? "private" : "public"}, Forgejo is ${mismatch.forgejo.private ? "private" : "public"}.\x1b[0m`,
		);
	}
}

main().catch((err) => {
	console.error("\x1b[31mError:", err?.response?.data || err);
});
