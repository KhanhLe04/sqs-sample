# Amazon SQS Sample

Small Node.js project for learning the core Amazon SQS loop:

1. Create a queue.
2. Send a message.
3. Receive the message with long polling.
4. Delete it after successful processing.

This project can run against LocalStack or real AWS. Start with LocalStack unless you specifically need AWS billing, IAM, and network behavior. Learning SQS by burning real cloud resources on day one is usually a weak move.

The scripts use `SQS_QUEUE_URL` when it is set. Otherwise, they look up the queue by `SQS_QUEUE_NAME` and create it only if it does not already exist.

## Architecture

```mermaid
flowchart LR
  Producer["Producer scripts<br/>send-message.js<br/>send-batch.js"]
  SQS["Amazon SQS Queue<br/>SQS_QUEUE_NAME / SQS_QUEUE_URL"]
  Consumer["Consumer worker<br/>consumer.js"]
  Redis["Redis<br/>key = SQS MessageId<br/>value = SQS MessageBody"]

  Producer -->|"SendMessage / SendMessageBatch"| SQS
  Consumer -->|"ReceiveMessage<br/>long polling"| SQS
  Consumer -->|"SET messageId messageBody"| Redis
  Consumer -->|"DeleteMessage<br/>after Redis write succeeds"| SQS
  SQS -.->|"Retry after VisibilityTimeout<br/>if processing fails"| Consumer
```

## Prerequisites

- Node.js 18 or newer
- Docker, if using LocalStack or the local Redis server
- AWS credentials, only if using real AWS

## Install

```bash
npm install
cp .env.example .env
```

On PowerShell:

```powershell
Copy-Item .env.example .env
```

## Option A: Run With LocalStack

Start LocalStack:

```bash
docker compose up -d
```

This starts both LocalStack and Redis.

Optionally verify the queue is ready:

```bash
npm run setup:queue
```

Send a message:

```bash
npm run send -- "first test message"
```

Send a batch of messages:

```bash
npm run send:batch -- "first" "second" "third"
```

Or pass a JSON array:

```bash
npm run send:batch -- "[{\"type\":\"email\",\"userId\":1},{\"type\":\"sms\",\"userId\":2}]"
```

Receive and delete messages once:

```bash
npm run receive
```

Or keep a consumer running:

```bash
npm run consumer
```

In another terminal, send messages while the consumer is running:

```bash
npm run send -- "message for the running consumer"
npm run send:batch -- "batch message 1" "batch message 2"
```

The consumer saves each processed SQS message into Redis with:

- key: the SQS `MessageId`
- value: the raw SQS `MessageBody`

Inspect Redis:

```bash
docker compose exec redis redis-cli keys "*"
docker compose exec redis redis-cli get "<message-id>"
```

## Option B: Run With AWS

Edit `.env`:

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
SQS_ENDPOINT=
SQS_QUEUE_NAME=sqs-sample-queue
SQS_QUEUE_URL=
REDIS_URL=redis://localhost:6379
```

Then send a message. The queue is looked up by name and created only if missing:

```bash
npm run send -- "first AWS message"
```

Your IAM principal needs at least:

- `sqs:CreateQueue`
- `sqs:GetQueueUrl`
- `sqs:GetQueueAttributes`
- `sqs:SendMessage`
- `sqs:SendMessageBatch`
- `sqs:ReceiveMessage`
- `sqs:DeleteMessage`
- `sqs:PurgeQueue`

## What To Notice

- `ReceiveMessage` does not remove a message from the queue.
- `DeleteMessage` removes it after your code has processed it successfully.
- The sample consumer deletes a message only after `handleMessage` succeeds.
- The sample consumer writes the message to Redis before deleting it from SQS.
- If processing fails, the consumer leaves the message in SQS so it can be retried after `VisibilityTimeout`.
- `VisibilityTimeout` hides a received message temporarily. If your worker crashes before delete, the message becomes visible again.
- `WaitTimeSeconds` enables long polling, which is the sane default for consumers.
- SQS is at-least-once delivery, so your real handlers must be idempotent.

## Test Consumer Retry

The sample consumer treats this payload as a failure:

```json
{"shouldFail":true}
```

Send it:

```bash
npm run send -- "{\"shouldFail\":true}"
```

The consumer will process the message, throw an error, and skip `DeleteMessage`. After the visibility timeout expires, SQS can deliver it again.

## Useful Commands

```bash
npm run setup:queue
npm run send -- "hello"
npm run send:batch -- "one" "two" "three"
npm run receive
npm run consumer
npm run purge
```
