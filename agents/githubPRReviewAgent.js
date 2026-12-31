import "dotenv/config";
import OpenAI from "openai";
import {
    Agent,
    Runner,
    setDefaultOpenAIClient,
} from "@openai/agents";
import { z } from "zod";


export const GithubReviewAgentResultSchema = z.object({
  criticalFixes: z
    .array(z.string())
    .optional()
    .nullable()
    .describe('critical fixes if any'),
  suggestions: z
    .array(z.string())
    .optional()
    .nullable()
    .describe('suggestions fixes if any'),
  content: z.string().describe('Actual content for the reply'),
  event: z.enum(['APPROVE', 'COMMENT', 'REQUEST_CHANGES']),
});

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: "https://aicredits.in/v1"
});

setDefaultOpenAIClient(client);

export const agent = new Agent({
    name: "PR_Review_Bot",
    outputType: GithubReviewAgentResultSchema,
    instructions: `You are an expert code reviewer. 
    You are give a pull request details with some basic information about the pull request
    along with changes in the pull request.
    Give a detailed review about the code, suggest some fixes if any, comments, etc.
    Use imojis to make it natural.`,
    model: "gpt-6-luna"
});

export const runner = new Runner();

