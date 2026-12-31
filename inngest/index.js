import { inngest } from "./client.js";
import { githubReviewPR } from "./functions/reviewFunction.js";

export { inngest };

export const functions = [githubReviewPR];