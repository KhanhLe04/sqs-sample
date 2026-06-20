import { SendMessageCommand } from "@aws-sdk/client-sqs";
import { createSqsClient, ensureQueue } from "./config.js";
import { buildMessageBody } from "./message-body.js";

const sqs = createSqsClient();
const { queueUrl } = await ensureQueue(sqs);
const input = process.argv.slice(2).join(" ") || "Hello from the SQS sample";

const body = buildMessageBody(input);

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
