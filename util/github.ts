import axios from "axios";
import { $ } from "bun";
import fs from "node:fs";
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

	return repos.filter((r) => r.owner.login === process.env.GITHUB_USERNAME);
}

export async function migrateRepoToGithub(repo: ForgejoRepo) {
	const currentDir = process.cwd();

	console.log(`Migrating repo: \x1b[34m${repo.name} \x1b[0mto GitHub...`);

	if (fs.existsSync(`${currentDir}/migration`)) {
		console.log("\x1b[33mDeleting existing migration folder...\x1b[0m");

		fs.rmSync(`${currentDir}/migration`, {
			recursive: true,
			force: true,
		});
	}

	console.log(`Creating GitHub repository...`);
	await createGithubRepository(repo);

	console.log(`Cloning in ./migration...`);
	await $`git clone --mirror ${process.env.FORGEJO_URL}/${process.env.FORGEJO_USERNAME}/${repo.name} ./migration`;

	console.log(`Entering migrations directory...`);
	process.chdir(`${currentDir}/migration`);

	console.log(`Removing Forgejo remote...`);
	await $`git remote rm origin`;

	console.log(`Adding GitHub remote...`);
	await $`git remote add origin https://github.com/${process.env.GITHUB_USERNAME}/${repo.name}.git`;

	console.log(`Pushing to GitHub...`);
	await $`git push origin --mirror`;

	console.log(`Returning to original directory...`);
	process.chdir(currentDir);

	console.log(`Removing migrations directory...`);
	await $`rm -rf ./migrations`;

	console.log("Deleting the migration folder...");

	fs.rmSync(`${currentDir}/migration`, {
		recursive: true,
		force: true,
	});

	console.log(
		`\x1b[32mMigration of repo: \x1b[34m${repo.name} \x1b[32mto GitHub completed\x1b[0m`,
	);

	return {
		repo: repo.name,
		clone_url: `https://github.com/${process.env.GITHUB_USERNAME}/${repo.name}.git`,
	};
}

export async function createGithubRepository(repo: ForgejoRepo) {
	await axios.post(
		"https://api.github.com/user/repos",
		{
			name: repo.name,
			description: repo.description,
			private: repo.private,
			has_issues: repo.has_issues,
			has_projects: repo.has_projects,
			has_wiki: repo.has_wiki,
			allow_squash_merge: repo.allow_squash_merge,
			allow_merge_commit: repo.allow_merge_commits,
			allow_rebase_merge: repo.allow_rebase,
			delete_branch_on_merge: repo.default_delete_branch_after_merge,
			is_template: repo.template,
		},
		{
			headers: { Authorization: `token ${process.env.GITHUB_TOKEN}` },
		},
	);
}
