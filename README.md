# Amazon SQS Sample

Small Node.js project for learning the core Amazon SQS loop:

1. Create a queue.
2. Send a message.
3. Receive the message with long polling.
4. Delete it after successful processing.

This project can run against LocalStack or real AWS. Start with LocalStack unless you specifically need AWS billing, IAM, and network behavior. Learning SQS by burning real cloud resources on day one is usually a weak move.

The scripts use `SQS_QUEUE_URL` when it is set. Otherwise, they look up the queue by `SQS_QUEUE_NAME` and create it only if it does not already exist.

## Prerequisites

- Node.js 18 or newer
- Docker, if using LocalStack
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

Optionally verify the queue is ready:

```bash
npm run setup:queue
```

Send a message:

```bash
npm run send -- "first test message"
```

Receive and delete messages once:

```bash
npm run receive
```

Or keep a consumer running:

```bash
npm run consumer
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
- `sqs:ReceiveMessage`
- `sqs:DeleteMessage`
- `sqs:PurgeQueue`

## What To Notice

- `ReceiveMessage` does not remove a message from the queue.
- `DeleteMessage` removes it after your code has processed it successfully.
- `VisibilityTimeout` hides a received message temporarily. If your worker crashes before delete, the message becomes visible again.
- `WaitTimeSeconds` enables long polling, which is the sane default for consumers.
- SQS is at-least-once delivery, so your real handlers must be idempotent.

## Useful Commands

```bash
npm run setup:queue
npm run send -- "hello"
npm run receive
npm run consumer
npm run purge
```
