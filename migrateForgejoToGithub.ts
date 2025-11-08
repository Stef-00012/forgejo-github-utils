import { createForgejoPushMirror, fetchForgejoRepos } from "./util/forgejo";
import { fetchGithubRepos, migrateRepoToGithub } from "./util/github";

async function main() {
	const githubRepos = await fetchGithubRepos();
	const forgejoRepos = await fetchForgejoRepos();

	const githubNames = new Set(githubRepos.map((r) => r.name));
	const missingRepos = forgejoRepos.filter((gr) => !githubNames.has(gr.name));

	console.info(
		`Fetched ${forgejoRepos.length} repos from Forgejo (${missingRepos.length} not on GitHub)`,
	);

	for (const repo of missingRepos) {
		console.info(`Migrating repo: ${repo.name} to GitHub...`);

		const forgejoRepoInfo = await migrateRepoToGithub(repo);

		console.info(`Migrated repo: ${repo.name} to GitHub`);

		if (process.env.MIRROR_REPOS === "true") {
			await createForgejoPushMirror(
				forgejoRepoInfo.repo,
				forgejoRepoInfo.clone_url,
			);

			console.info(`Push mirror rule created for repo: ${repo.name}`);
		}

		console.log("\n-------------------------------\n");
	}
}

main()