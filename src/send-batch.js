import { SendMessageBatchCommand } from "@aws-sdk/client-sqs";
import { createSqsClient, ensureQueue } from "./config.js";
import { buildMessageBody, tryParseJson } from "./message-body.js";

const sqs = createSqsClient();
const { queueUrl } = await ensureQueue(sqs);
const inputs = parseInputs(process.argv.slice(2));
let sentCount = 0;
let failedCount = 0;

for (const chunk of chunkArray(inputs, 10)) {
  const entries = chunk.map((input, index) => {
    const body = buildMessageBody(input);

    return {
      Id: `message-${sentCount + index}`,
      MessageBody: JSON.stringify(body),
      MessageAttributes: {
        source: {
          DataType: "String",
          StringValue: "sqs-sample-batch"
        }
      }
    };
  });

  const result = await sqs.send(
    new SendMessageBatchCommand({
      QueueUrl: queueUrl,
      Entries: entries
    })
  );

  const successful = result.Successful || [];
  const failed = result.Failed || [];

  sentCount += successful.length;
  failedCount += failed.length;

  for (const item of successful) {
    console.log(`Sent: ${item.Id} -> ${item.MessageId}`);
  }

  for (const item of failed) {
    console.error(`Failed: ${item.Id} (${item.Code}) ${item.Message}`);
  }
}

console.log(`Batch send complete. Sent: ${sentCount}. Failed: ${failedCount}.`);

if (failedCount > 0) {
  process.exitCode = 1;
}

function parseInputs(args) {
  if (args.length === 0) {
    return ["batch message 1", "batch message 2", "batch message 3"];
  }

  if (args.length === 1) {
    const parsed = tryParseJson(args[0]);

    if (Array.isArray(parsed)) {
      return parsed.map((item) => (typeof item === "string" ? item : JSON.stringify(item)));
    }
  }

  return args;
}

function chunkArray(items, size) {
  const chunks = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}
