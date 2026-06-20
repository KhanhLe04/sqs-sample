import { config, createSqsClient, ensureQueue } from "./config.js";

const sqs = createSqsClient();
const queue = await ensureQueue(sqs);

console.log("Queue is ready.");
console.log(`Queue name: ${config.queueName}`);
console.log(`Queue URL: ${queue.queueUrl}`);
console.log(`Queue ARN: ${queue.attributes.QueueArn}`);
console.log("");
console.log("You can leave SQS_QUEUE_URL empty. The scripts resolve it from SQS_QUEUE_NAME.");
