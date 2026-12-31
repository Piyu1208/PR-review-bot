import { inngest } from "../client.js";
import { Octokit } from "@octokit/rest";
import { agent, runner } from "../../agents/githubPRReviewAgent.js"


const octokit = new Octokit({
    auth: process.env.GITHUB_PAT,
    userAgent: "PRBot",
});

export const githubReviewPR = inngest.createFunction(
    { id: "review-pr", triggers: { event: "github/pullrequest.review" } },
    async ({ event, step }) => {
        const { owner, repo, pull_number } = event.data;

        // 1. Fetch PR details
        const pullRequestDetails = await step.run("fetchPullRequest", async () => {
            try {
                const { data } = await octokit.rest.pulls.get({
                    owner,
                    repo,
                    pull_number,
                });

                return {
                    id: data.id,
                    number: data.number,
                    title: data.title,
                    body: data.body,
                    state: data.state,
                    url: data.html_url,
                    changed_files: data.changed_files,
                    head_sha: data.head.sha,
                };
            } catch (error) {
                console.log(error);
                return null;                
            }
        });

        if (!pullRequestDetails) {
            return {
                message: 'PR not found.',
                skipped: 'true'
            }
        }

        if (pullRequestDetails.state === 'closed') {
            return {
                message: 'PR is closed. Skipping the review.',
                skipped: 'true',
                completed: 'false'
            }
        }

        // 2. Fetch PR Changes
        const pullRequestChanges = await step.run("fetchPRChanges", async () => {
            const changeResult = await octokit.paginate(octokit.pulls.listFiles, {
                owner,
                repo,
                pull_number,
                per_page: 100,
            });

            return changeResult.map((change) => ({
                fileName: change.filename,
                status: change.status,
                changes: change.patch,
                patch: change.patch,
                additions: change.additions,
                deletions: change.deletions,
                previous_filename: change.previous_filename,
            }));
        });

        if (pullRequestChanges.length === 0) {
            return {
                message: 'There are no changes in this PR.',
                skipped: 'true',
            }
        }

        // 3. Agent Review
        const agentResponse = await step.run("agentReview", async () => {
            const response = await runner.run(agent, 
                `Pull Request Infromation:
                ${JSON.stringify(pullRequestDetails, null, 2)}
                \n\n
                Changes:
                ${JSON.stringify(pullRequestChanges, null, 2)}
               `
            );

            return {
                result: response.finalOutput
            };
        })


        // 4. Post comment
        await step.run("post-comment", async () => {
            const { criticalFixes, suggestions, content } = agentResponse.result;

            const sections = [content];

            if (criticalFixes?.length) {
                sections.push(
                    `**Critical Changes:**\n${criticalFixes.map((fix) => `- ${fix}`).join('\n')}`,
                );
            }

            if (suggestions?.length) {
                sections.push(
                    `**Suggestions:**\n${suggestions.map((suggestion) => `- ${suggestion}`).join('\n')}`,
                );
            }

            await octokit.rest.issues.createComment({
                owner,
                repo,
                issue_number: pull_number,
                body: sections.join('\n\n'),
            });
        });
    },
);


