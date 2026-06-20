import { DeleteMessageCommand, ReceiveMessageCommand } from "@aws-sdk/client-sqs";
import { createSqsClient, ensureQueue } from "./config.js";
import { createRedisClient } from "./redis-client.js";

const sqs = createSqsClient();
const { queueUrl } = await ensureQueue(sqs);
const redis = await createRedisClient();
let shouldStop = false;

process.on("SIGINT", () => {
  shouldStop = true;
  console.log("\nStopping consumer after the current poll...");
});

console.log(`Consumer started for queue: ${queueUrl}`);
console.log("Press Ctrl+C to stop.");

while (!shouldStop) {
  await pollOnce();
}

await redis.quit();
console.log("Consumer stopped.");

async function pollOnce() {
  try {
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
      return;
    }

    console.log(`Received ${messages.length} message(s).`);

    for (const message of messages) {
      await processAndDelete(message);
    }
  } catch (error) {
    console.error("Consumer poll failed:", error.message);
    await sleep(3000);
  }
}

async function processAndDelete(message) {
  try {
    const payload = parseMessageBody(message.Body);
    await handleMessage(payload, message);
    await deleteMessage(message);
  } catch (error) {
    console.error(`Message failed: ${message.MessageId}`);
    console.error(error.message);
    console.error("The message was not deleted, so SQS can retry it after the visibility timeout.");
  }
}

async function handleMessage(payload, message) {
  const receiveCount = message.Attributes?.ApproximateReceiveCount || "unknown";
  const redisKey = message.MessageId;
  const redisValue = message.Body;

  console.log("Processing message:");
  console.log(
    JSON.stringify(
      {
        messageId: message.MessageId,
        receiveCount,
        sentAt: formatSqsTimestamp(message.Attributes?.SentTimestamp),
        redisKey,
        payload
      },
      null,
      2
    )
  );

  if (payload?.shouldFail === true) {
    throw new Error("Sample handler failed because payload.shouldFail is true.");
  }

  await saveMessageToRedis(redisKey, redisValue);
  await sleep(500);
  console.log(`Processed message: ${message.MessageId}`);
}

async function saveMessageToRedis(key, value) {
  if (!key) {
    throw new Error("Cannot save message to Redis because SQS MessageId is missing.");
  }

  await redis.set(key, value || "");
  console.log(`Saved message to Redis with key: ${key}`);
}

async function deleteMessage(message) {
  await sqs.send(
    new DeleteMessageCommand({
      QueueUrl: queueUrl,
      ReceiptHandle: message.ReceiptHandle
    })
  );

  console.log(`Deleted message: ${message.MessageId}`);
}

function parseMessageBody(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function formatSqsTimestamp(value) {
  if (!value) {
    return undefined;
  }

  return new Date(Number(value)).toISOString();
}

function sleep(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
