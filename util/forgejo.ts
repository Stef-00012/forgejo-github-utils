import axios from "axios";
import type { ForgejoRepo } from "../types/forgejo";
import type { GitHubRepo } from "../types/github";

export async function fetchForgejoRepos(): Promise<ForgejoRepo[]> {
	const repos: ForgejoRepo[] = [];

	let page = 1;
	let hasMore = true;

	while (hasMore) {
		const { data } = await axios.get(
			`${process.env.FORGEJO_URL}/api/v1/users/${process.env.FORGEJO_USERNAME}/repos`,
			{
				headers: { Authorization: `token ${process.env.FORGEJO_TOKEN}` },
				params: { limit: 50, page },
			},
		);

		if (data.length === 0) break;

		repos.push(...data);

		page++;
		hasMore = data.length === 50;
	}

	return repos;
}

export async function migrateRepoToForgejo(
	repo: GitHubRepo,
): Promise<{ owner: string; repo: string }> {
	const payload = {
		auth_token: process.env.GITHUB_TOKEN,
		clone_addr: repo.clone_url,
		repo_name: repo.name,
		private: repo.private,
		mirror: process.env.MIRROR_REPOS === "true",
		issues: process.env.ISSUES === "true",
		labels: process.env.LABELS === "true",
		pull_requests: process.env.PULL_REQUESTS === "true",
		milestones: process.env.MILESTONES === "true",
		wiki: process.env.WIKI === "true",
		lfs: process.env.LFS === "true",
		releases: process.env.RELEASES === "true",
	};

	await axios.post(
		`${process.env.FORGEJO_URL}/api/v1/repos/migrate`,
		payload,
		{
			headers: { Authorization: `token ${process.env.FORGEJO_TOKEN}` },
			timeout: 60000,
		},
	);

	return { owner: process.env.FORGEJO_USERNAME as string, repo: repo.name };
}

export async function listRepoPushMirrors(repo: string) {
	const { data } = await axios.get(
		`${process.env.FORGEJO_URL}/api/v1/repos/${process.env.FORGEJO_USERNAME}/${repo}/push_mirrors`,
		{
			headers: { Authorization: `token ${process.env.FORGEJO_TOKEN}` },
		},
	);

	return data;
}

export async function createForgejoPushMirror(repo: string, githubUrl: string) {
	const payload = {
		remote_address: githubUrl,
		remote_username: process.env.GITHUB_USERNAME,
		remote_password: process.env.GITHUB_TOKEN,
		sync_on_commit: process.env.PUSH_MIRROR_SYNC_ON_COMMIT === "true",
		interval: process.env.PUSH_MIRROR_INTERVAL || "8h0m0s"
	};

	await axios.post(
		`${process.env.FORGEJO_URL}/api/v1/repos/${process.env.FORGEJO_USERNAME}/${repo}/push_mirrors`,
		payload,
		{
			headers: { Authorization: `token ${process.env.FORGEJO_TOKEN}` }
		}
	);
}

export async function deleteAllForgejoPushMirrors() {
	const repos = await fetchForgejoRepos();

	const reposWithMirror = repos.filter(repo => repo.original_url.length > 0 && !repo.archived);

	for (const repo of reposWithMirror) {
		console.info(`\x1b[36mGetting all push mirrors for ${process.env.FORGEJO_USERNAME}/${repo.name}...\x1b[0m`);

		const mirrors = await listRepoPushMirrors(repo.name);

		for (const mirror of mirrors) {
			console.info(`\x1b[36mDeleting push mirror "${mirror.remote_name}" for ${process.env.FORGEJO_USERNAME}/${repo.name}...\x1b[0m`);

			await axios.delete(
				`${process.env.FORGEJO_URL}/api/v1/repos/${process.env.FORGEJO_USERNAME}/${repo.name}/push_mirrors/${mirror.remote_name}`,
				{
					headers: { Authorization: `token ${process.env.FORGEJO_TOKEN}` }
				}
			);

			console.log(`\x1b[32mDeleted push mirror "${mirror.remote_name}" for ${process.env.FORGEJO_USERNAME}/${repo.name}`);
		}
	}
}

export async function deleteForgejoRepo(repo: string): Promise<void> {
	await axios.delete(`${process.env.FORGEJO_URL}/api/v1/repos/${process.env.FORGEJO_USERNAME}/${repo}`, {
		headers: { Authorization: `token ${process.env.FORGEJO_TOKEN}` },
	});

	console.log(`\x1b[32mDeleted ${process.env.FORGEJO_USERNAME}/${repo}`);
}