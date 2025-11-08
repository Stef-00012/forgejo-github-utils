import type { AxiosError } from "axios";
import { deleteForgejoRepo, fetchForgejoRepos } from "./util/forgejo";

async function main() {
	if (process.env.FORGEJO_TOKEN === "XXX")
		return console.error(
			"Please set your FORGEJO_TOKEN before running the script.",
		);
	if (process.env.GITHUB_TOKEN === "XXX")
		return console.error(
			"Please set your GITHUB_TOKEN before running the script.",
		);

	const repos = await fetchForgejoRepos();

	console.log(`Found ${repos.length} repos for deletion.`);

	for (const repo of repos) {
		try {
			await deleteForgejoRepo(process.env.FORGEJO_USERNAME || "", repo.name);
		} catch (e) {
			const err = e as AxiosError;

			console.error(
				`Failed to delete ${repo.name}:`,
				err?.response?.data || err,
			);
		}
	}
}

main();
