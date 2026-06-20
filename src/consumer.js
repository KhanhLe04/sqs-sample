import { DeleteMessageCommand, ReceiveMessageCommand } from "@aws-sdk/client-sqs";
import { createSqsClient, ensureQueue } from "./config.js";

const sqs = createSqsClient();
const { queueUrl } = await ensureQueue(sqs);
let shouldStop = false;

process.on("SIGINT", () => {
  shouldStop = true;
  console.log("\nStopping consumer after the current poll...");
});

console.log("Consumer started. Press Ctrl+C to stop.");

while (!shouldStop) {
  const result = await sqs.send(
    new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 10,
      WaitTimeSeconds: 20,
      VisibilityTimeout: 30,
      MessageAttributeNames: ["All"],
      AttributeNames: ["ApproximateReceiveCount", "SentTimestamp"]
    })
  );

  const messages = result.Messages || [];

  if (messages.length === 0) {
    console.log("No messages. Polling again...");
    continue;
  }

  for (const message of messages) {
    await handleMessage(message);

    await sqs.send(
      new DeleteMessageCommand({
        QueueUrl: queueUrl,
        ReceiptHandle: message.ReceiptHandle
      })
    );

    console.log(`Deleted message: ${message.MessageId}`);
  }
}

async function handleMessage(message) {
  console.log("Processing message:");
  console.log(
    JSON.stringify(
      {
        messageId: message.MessageId,
        receiveCount: message.Attributes?.ApproximateReceiveCount,
        body: tryParseJson(message.Body)
      },
      null,
      2
    )
  );
}

function tryParseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
