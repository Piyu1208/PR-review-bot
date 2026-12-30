import 'dotenv/config';

import express from "express";
import { serve } from "inngest/express";
import { inngest } from "./inngest/client.js";
import { processTask } from "./inngest/functions/reviewFunction.js";

const app = express();
const port = 3000;

app.use(express.json());
app.use(
  "/api/inngest",
  serve({ client: inngest, functions: [processTask] })
);

app.get('/', (req, res) => {
    res.send('Hello World');
});

app.listen(port, () => {
    console.log(`App running on port ${port}`);
});