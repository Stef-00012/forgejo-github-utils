import { createForgejoPushMirror, fetchForgejoRepos, listRepoPushMirrors } from "../util/forgejo";
import { fetchGithubRepos, migrateRepoToGithub } from "../util/github";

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

	const githubNames = new Set(githubRepos.map((r) => r.name.toLowerCase()));

	const missingRepos = forgejoRepos.filter(
		(gr) => !githubNames.has(gr.name.toLowerCase()) && !gr.archived
	);

	const availableRepos = forgejoRepos.filter(
		(gr) => githubNames.has(gr.name.toLowerCase()) && !gr.archived
	);

	console.info(
		`\x1b[32mFetched \x1b[0m${forgejoRepos.length} \x1b[32mrepos from Forgejo (\x1b[0m${missingRepos.length} \x1b[32mnot on GitHub)\x1b[0m`,
	);

	for (const repo of missingRepos) {
		console.info(`Migrating repo: \x1b[34m${repo.name} \x1b[0mto GitHub...`);

		const forgejoRepoInfo = await migrateRepoToGithub(repo);

		console.info(`\x1b[32mMigrated repo: \x1b[34m${repo.name} \x1b[32mto GitHub\x1b[0m`);

		if (process.env.CREATE_FORGEJO_PUSH_MIRRORS === "true") {
			await createForgejoPushMirror(
				forgejoRepoInfo.repo,
				forgejoRepoInfo.clone_url,
			);

			console.info(`\x1b[32mPush mirror rule created for repo: \x1b[34m${repo.name}\x1b[0m`);
		}

		console.log("\n-------------------------------\n");
	}

	for (const repo of availableRepos) {
		const repoMirrors = await listRepoPushMirrors(repo.name);

		if (repoMirrors.length > 0) {
			console.info(`Repo: \x1b[34m${repo.name} \x1b[0malready has push mirrors, skipping...`);
			continue;
		}

		const githubUrl = githubRepos.find(r => r.name.toLowerCase() === repo.name.toLowerCase())?.clone_url;

		if (!githubUrl) {
			console.error(`\x1b[31mCould not find GitHub URL for repo: \x1b[34m${repo.name}\x1b[0m`);
			continue;
		}

		console.info(`Repo: \x1b[34m${repo.name} \x1b[0malready exists on GitHub, creating push mirror...`);

		await createForgejoPushMirror(
			repo.name,
			githubUrl,
		);

		console.info(`\x1b[32mPush mirror rule created for repo: \x1b[34m${repo.name}\x1b[0m`);

		console.log("\n-------------------------------\n");
	}
}

main()