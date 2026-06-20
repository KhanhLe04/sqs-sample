import { DeleteMessageCommand, ReceiveMessageCommand } from "@aws-sdk/client-sqs";
import { createSqsClient, ensureQueue } from "./config.js";

const sqs = createSqsClient();
const { queueUrl } = await ensureQueue(sqs);

const result = await sqs.send(
  new ReceiveMessageCommand({
    QueueUrl: queueUrl,
    MaxNumberOfMessages: 5,
    WaitTimeSeconds: 10,
    MessageAttributeNames: ["All"],
    AttributeNames: ["ApproximateReceiveCount", "SentTimestamp"]
  })
);

const messages = result.Messages || [];

if (messages.length === 0) {
  console.log("No messages available.");
  process.exit(0);
}

for (const message of messages) {
  console.log("Received message:");
  console.log(JSON.stringify(formatMessage(message), null, 2));

  await sqs.send(
    new DeleteMessageCommand({
      QueueUrl: queueUrl,
      ReceiptHandle: message.ReceiptHandle
    })
  );

  console.log(`Deleted message: ${message.MessageId}`);
}

function formatMessage(message) {
  return {
    messageId: message.MessageId,
    body: tryParseJson(message.Body),
    attributes: message.Attributes,
    messageAttributes: message.MessageAttributes
  };
}

function tryParseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
