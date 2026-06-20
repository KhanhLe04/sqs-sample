import { randomUUID } from "node:crypto";
import { SendMessageCommand } from "@aws-sdk/client-sqs";
import { createSqsClient, ensureQueue } from "./config.js";

const sqs = createSqsClient();
const { queueUrl } = await ensureQueue(sqs);
const text = process.argv.slice(2).join(" ") || "Hello from the SQS sample";

const body = {
  id: randomUUID(),
  text,
  createdAt: new Date().toISOString()
};

const result = await sqs.send(
  new SendMessageCommand({
    QueueUrl: queueUrl,
    MessageBody: JSON.stringify(body),
    MessageAttributes: {
      source: {
        DataType: "String",
        StringValue: "sqs-sample"
      }
    }
  })
);

console.log("Message sent.");
console.log(`Message ID: ${result.MessageId}`);
console.log(`Body: ${JSON.stringify(body)}`);
