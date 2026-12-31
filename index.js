import 'dotenv/config';

import express from "express";
import { serve } from "inngest/express";
import { inngest, functions } from "./inngest/index.js";


const app = express();
const port = 3000;

app.use(express.json());
app.use(
  "/api/inngest",
  serve({ client: inngest, functions })
);

app.get('/', (req, res) => {
    res.send('Hello World');
});

app.listen(port, () => {
    console.log(`App running on port ${port}`);
});