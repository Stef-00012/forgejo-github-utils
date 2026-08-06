import type { AxiosError } from "axios";
import { deleteForgejoRepo, fetchForgejoRepos } from "../util/forgejo";

const requiredEnvs = [
	"FORGEJO_URL",
	"FORGEJO_USERNAME",
	"FORGEJO_TOKEN",
]

async function main() {
	for (const env of requiredEnvs) {
		if (!process.env[env]) return console.error(`\x1b[31mPlease set your ${env} in the .env file before running the script\x1b[0m`);

		console.debug(`\x1b[35mEnv \x1b[34m${env}\x1b[35m: \x1b[0m${process.env[env]}`);
	}

	const repos = await fetchForgejoRepos();

	console.log(`\x1b[32mFound ${repos.length} repos for deletion\x1b[0m`);

	for (const repo of repos) {
		try {
			await deleteForgejoRepo(repo.name);
		} catch (e) {
			const err = e as AxiosError;

			console.error(
				`\x1b[31mFailed to delete ${repo.name}:`,
				err?.response?.data || err,
			);
		}
	}
}

main();
