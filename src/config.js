import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  CreateQueueCommand,
  GetQueueAttributesCommand,
  GetQueueUrlCommand,
  SQSClient
} from "@aws-sdk/client-sqs";

loadDotEnv();

export const config = {
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.SQS_ENDPOINT || undefined,
  queueName: process.env.SQS_QUEUE_NAME || "sqs-sample-queue",
  queueUrl: process.env.SQS_QUEUE_URL || undefined,
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379"
};

export function createSqsClient() {
  return new SQSClient({
    region: config.region,
    endpoint: config.endpoint
  });
}

export async function ensureQueue(sqs) {
  const queueUrl = config.queueUrl || (await getOrCreateQueueUrl(sqs));
  const attributes = await sqs.send(
    new GetQueueAttributesCommand({
      QueueUrl: queueUrl,
      AttributeNames: ["QueueArn", "ApproximateNumberOfMessages"]
    })
  );

  return {
    queueUrl,
    attributes: attributes.Attributes || {}
  };
}

async function getOrCreateQueueUrl(sqs) {
  try {
    const result = await sqs.send(
      new GetQueueUrlCommand({
        QueueName: config.queueName
      })
    );

    return result.QueueUrl;
  } catch (error) {
    if (!isQueueMissingError(error)) {
      throw error;
    }

    const result = await sqs.send(
      new CreateQueueCommand({
        QueueName: config.queueName,
        Attributes: {
          VisibilityTimeout: "30",
          MessageRetentionPeriod: "1209600"
        }
      })
    );

    return result.QueueUrl;
  }
}

function isQueueMissingError(error) {
  return error?.name === "QueueDoesNotExist" || error?.Code === "AWS.SimpleQueueService.NonExistentQueue";
}

function loadDotEnv() {
  const envPath = resolve(process.cwd(), ".env");

  if (!existsSync(envPath)) {
    return;
  }

  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1).trim();
    const value = rawValue.replace(/^["']|["']$/g, "");

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}
