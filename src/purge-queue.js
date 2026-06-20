import { PurgeQueueCommand } from "@aws-sdk/client-sqs";
import { createSqsClient, ensureQueue } from "./config.js";

const sqs = createSqsClient();
const { queueUrl } = await ensureQueue(sqs);

await sqs.send(
  new PurgeQueueCommand({
    QueueUrl: queueUrl
  })
);

console.log("Queue purged. SQS may take up to 60 seconds before another purge is allowed.");
