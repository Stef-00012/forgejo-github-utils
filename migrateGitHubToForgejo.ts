import { createForgejoPushMirror, fetchForgejoRepos, migrateRepoToForgejo } from "./util/forgejo";
import { fetchGithubRepos } from "./util/github";

async function main() {
	if (process.env.FORGEJO_TOKEN === "XXX") return console.error("Please set your FORGEJO_TOKEN before running the script.");
	if (process.env.GITHUB_TOKEN === "XXX") return console.error("Please set your GITHUB_TOKEN before running the script."); 

	const githubRepos = await fetchGithubRepos();
	const forgejoRepos = await fetchForgejoRepos();

	const forgejoNames = new Set(forgejoRepos.map(r => r.name));
	const missingRepos = githubRepos.filter(gr =>
		!forgejoNames.has(gr.name)
	);

	console.info(`Fetched ${githubRepos.length} repos from GitHub (${missingRepos.length} not on Forgejo)`);

	for (const repo of missingRepos) {
		console.info(`Migrating repo: ${repo.name} to Forgejo...`);

		const forgejoRepoInfo = await migrateRepoToForgejo(repo);

		console.info(`Migrated repo: ${repo.name} to Forgejo`);

		if (process.env.MIRROR_REPOS === "true") {
			await createForgejoPushMirror(
				forgejoRepoInfo.repo,
				repo.clone_url
			);

			console.info(`Push mirror rule created for repo: ${repo.name}`);
		}

		console.log("\n-------------------------------\n");
	}
}

main().catch(err => {
	console.error('Error:', err?.response?.data || err);
});
