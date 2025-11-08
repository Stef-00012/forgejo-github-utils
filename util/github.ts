import axios from "axios";
import { $ } from "bun";
import type { ForgejoRepo } from "../types/forgejo";
import type { GitHubRepo } from "../types/github";

export async function fetchGithubRepos(): Promise<GitHubRepo[]> {
	const repos: GitHubRepo[] = [];

	let page = 1;
	let hasMore = true;

	while (hasMore) {
		const { data } = await axios.get(`https://api.github.com/user/repos`, {
			headers: { Authorization: `token ${process.env.GITHUB_TOKEN}` },
			params: { per_page: 100, page },
		});

		if (data.length === 0) break;

		repos.push(...data);

		page++;
		hasMore = data.length === 100;
	}

	return repos.filter((r) => r.owner === process.env.GITHUB_USERNAME);
}

export async function migrateRepoToGithub(repo: ForgejoRepo) {
	const currentDir = process.cwd();

	console.log(`Migrating repo: ${repo.name} to GitHub...`);

	console.log(`Cloning in ./migration...`);
	await $`git clone --mirror ${process.env.FORGEJO_URL}/${process.env.fORGEJO_USERNAME}/${repo.name} ./migration`;

	console.log(`Entering migrations directory...`);
	process.chdir("./migrations");

	console.log(`Adding GitHub remote...`);
	await $`git remote add origin https://github.com/${process.env.GITHUB_USERNAME}/${repo.name}.git`;

	console.log(`Pushing to GitHub...`);
	await $`git push origin --mirror`;

	console.log(`Returning to original directory...`);
	process.chdir(currentDir);

	console.log(`Migration of repo: ${repo.name} to GitHub completed.`);

	return { repo: repo.name, clone_url: `https://github.com/${process.env.GITHUB_USERNAME}/${repo.name}.git` };
}
