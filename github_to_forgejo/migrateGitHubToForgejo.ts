import { createForgejoPushMirror, fetchForgejoRepos, migrateRepoToForgejo } from "../util/forgejo";
import { fetchGithubRepos } from "../util/github";

const requiredEnvs = [
	"GITHUB_TOKEN",
	"GITHUB_USERNAME",
	"FORGEJO_URL",
	"FORGEJO_USERNAME",
	"FORGEJO_TOKEN",
	"PUSH_MIRROR_INTERVAL",
]

async function main() {
	for (const env of requiredEnvs) {
		if (!process.env[env]) return console.error(`\x1b[31mPlease set your ${env} in the .env file before running the script\x1b[0m`);

		console.debug(`\x1b[35mEnv \x1b[34m${env}\x1b[35m: \x1b[0m${process.env[env]}`);
	}

	const githubRepos = await fetchGithubRepos();
	const forgejoRepos = await fetchForgejoRepos();

	console.log({
		github: githubRepos[0],
		forgejo: forgejoRepos[0],
	})

	const forgejoNames = new Set(forgejoRepos.map(r => r.name));
	const missingRepos = githubRepos.filter(gr =>
		!forgejoNames.has(gr.name)
	);

	console.info(`\x1b[32mFetched \x1b[0m${githubRepos.length} \x1b[32mrepos from GitHub (\x1b[0m${missingRepos.length} \x1b[32mnot on Forgejo)\x1b[0m`);

	for (const repo of missingRepos) {
		console.info(`Migrating repo: \x1b[34m${repo.name} \x1b[0mto Forgejo...`);

		const forgejoRepoInfo = await migrateRepoToForgejo(repo);

		console.info(`\x1b[32mMigrated repo: \x1b[34m${repo.name} \x1b[32mto Forgejo\x1b[0m`);

		if (process.env.CREATE_FORGEJO_PUSH_MIRRORS === "true") {
			await createForgejoPushMirror(
				forgejoRepoInfo.repo,
				repo.clone_url
			);

			console.info(`\x1b[32mPush mirror rule created for repo: \x1b[34m${repo.name}\x1b[0m`);
		}

		console.log("\n-------------------------------\n");
	}
}

main().catch(err => {
	console.error('Error:', err?.response?.data || err);
});
