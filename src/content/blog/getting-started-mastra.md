---
date: 2026-12-26
title: Getting Started with Mastra
description: A hands-on introduction to Mastra, the TypeScript framework for building AI agents, with agents, typed tools, workflows that wait for a human, memory and Studio.
tags: ['mastra', 'ai-agents', 'typescript']
category: AI
---

Mastra is an open source TypeScript framework for building applications with AI agents. Calling a model is only one part of that work: you also need to give it access to your data, remember the conversation, run processes with several steps, and see what happened when an answer is wrong. Mastra gives you all of those pieces in one framework.

Version 1.0 was released in January 2026. This post uses `@mastra/core` 1.91 and needs Node.js 22.13 or later. Most of the code is under the Apache 2.0 license, except the directories named `ee/`, which have their own [enterprise license](https://github.com/mastra-ai/mastra/blob/main/LICENSE.md).

All the examples build the same thing: a support assistant for an online bookstore that can look up orders and process refunds.

## Creating a Project

The `create-mastra` command creates the project for you. By default it generates a full starter agent, but with `--empty` you get only the minimum, which is easier to follow:

```sh
npx create-mastra@latest bookstore-support --empty
cd bookstore-support
npm install zod @mastra/memory @mastra/libsql
```

Then add the API key of your model provider to a `.env` file (the generated `.gitignore` already excludes it):

```text title=".env"
ANTHROPIC_API_KEY=your-api-key
```

This is how the project looks at the end of the post:

```text
src/mastra/
├── agents/support-agent.ts
├── data/orders.ts
├── tools/get-order.ts
├── workflows/refund-workflow.ts
└── index.ts                       # registers everything
```

To keep it simple, the orders are just an array:

```ts title="src/mastra/data/orders.ts"
export const orders = [
  { id: 'A-100', book: 'The Go Programming Language', total: 35, status: 'delivered' },
  { id: 'A-101', book: 'Designing Data-Intensive Applications', total: 120, status: 'shipped' },
];
```

## Tools

A tool is a function that the agent can decide to call. The model doesn't know anything about your orders, so it needs one to read them:

```ts title="src/mastra/tools/get-order.ts"
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { orders } from '../data/orders';

export const getOrder = createTool({
  id: 'get-order',
  description: 'Finds an order of the bookstore by its id',
  inputSchema: z.object({
    orderId: z.string().describe('The order id, for example A-100'),
  }),
  outputSchema: z.object({
    id: z.string(),
    book: z.string(),
    total: z.number(),
    status: z.string(),
  }),
  execute: async ({ orderId }) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }
    return order;
  },
});
```

- **`description`**: tells the model what the tool does. The model uses it to decide when to call it, so be specific.
- **`inputSchema`**: the arguments of the tool. Mastra validates them before running `execute`, and TypeScript infers their types.
- **`outputSchema`**: the shape of the result, which is validated too.
- **`execute`**: your code. The first parameter is the validated input, and an optional second one has the context of the execution, like the `abortSignal`.

:::caution
The arguments of a tool are written by a model. The schema checks their shape, not whether the user is allowed to see that order. In a real application, check the permissions inside `execute`, using the authenticated user and not an id that comes from the model.
:::

More details here: [tools](https://mastra.ai/docs/agents/tools)

## Agents

An agent is a model with instructions and tools. It receives a message, decides which tools to call, and repeats until it has an answer:

```ts title="src/mastra/agents/support-agent.ts"
import { Agent } from '@mastra/core/agent';
import { getOrder } from '../tools/get-order';

export const supportAgent = new Agent({
  id: 'support-agent',
  name: 'Support Agent',
  instructions: `You are the support assistant of an online bookstore.
Use the getOrder tool to look up orders, never guess their status.
Keep the answers short.`,
  model: 'anthropic/claude-sonnet-5-6',
  tools: { getOrder },
});
```

The `model` is a string with the format `provider/model`. Mastra reads the API key from the environment variable of that provider, so changing to another one means changing the string and the key. The full list is here: [models](https://mastra.ai/models)

Then register the agent in the `Mastra` instance, the central place of the application:

```ts title="src/mastra/index.ts"
import { Mastra } from '@mastra/core/mastra';
import { supportAgent } from './agents/support-agent';

export const mastra = new Mastra({
  agents: { supportAgent },
});
```

Now you can call it from your code. `generate` waits for the complete answer and `stream` gives you the text as it arrives:

```ts title="src/ask.ts"
import { mastra } from './mastra';

const agent = mastra.getAgent('supportAgent');

const response = await agent.generate('Where is my order A-101?');
console.log(response.text);

const stream = await agent.stream('Where is my order A-101?');
for await (const chunk of stream.textStream) {
  process.stdout.write(chunk);
}
```

```sh
npx tsx --env-file=.env src/ask.ts
```

More details here: [agents](https://mastra.ai/docs/agents/overview)

## Studio

Studio is a local web UI to test your agents, tools and workflows without building a frontend first. It comes with the development server:

```sh
npm run dev
```

Open `http://localhost:4111` and you can:

- Chat with the agent and see each tool call with its input and output.
- Run a tool alone, without a model.
- See a workflow as a graph and run it from a form generated from its input schema.

The same server exposes everything you register as a REST API under `/api`, with its documentation in `/swagger-ui`.

More details here: [Studio](https://mastra.ai/docs/studio/overview)

## Workflows

With an agent, the model decides the next step. That is useful for open questions, but not for a process like a refund, where the steps must always be the same. For that you have workflows: steps with typed inputs and outputs that run in the order you define.

In this example, refunds of more than $50 need the approval of a person:

```ts title="src/mastra/workflows/refund-workflow.ts" "suspend" "resumeData"
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { orders } from '../data/orders';

const findOrder = createStep({
  id: 'find-order',
  inputSchema: z.object({ orderId: z.string() }),
  outputSchema: z.object({ orderId: z.string(), total: z.number() }),
  execute: async ({ inputData }) => {
    const order = orders.find((o) => o.id === inputData.orderId);
    if (!order) {
      throw new Error(`Order ${inputData.orderId} not found`);
    }
    return { orderId: order.id, total: order.total };
  },
});

const approveRefund = createStep({
  id: 'approve-refund',
  inputSchema: z.object({ orderId: z.string(), total: z.number() }),
  outputSchema: z.object({ message: z.string() }),
  suspendSchema: z.object({ reason: z.string() }),
  resumeSchema: z.object({ approved: z.boolean() }),
  execute: async ({ inputData, resumeData, suspend }) => {
    const { orderId, total } = inputData;

    if (total > 50 && !resumeData) {
      return await suspend({ reason: `Refund of $${total} needs approval` });
    }
    if (resumeData?.approved === false) {
      return { message: `Refund for ${orderId} rejected` };
    }
    return { message: `Refunded $${total} for ${orderId}` };
  },
});

export const refundWorkflow = createWorkflow({
  id: 'refund-workflow',
  inputSchema: z.object({ orderId: z.string() }),
  outputSchema: z.object({ message: z.string() }),
})
  .then(findOrder)
  .then(approveRefund)
  .commit();
```

- **`.then()`**: adds the next step. The output of one step must match the input of the next one, and TypeScript checks it. There are also methods like `.parallel()` and `.branch()`.
- **`.commit()`**: closes the definition of the workflow.
- **`suspend()`**: pauses the workflow and saves its state. The `reason` is what you show to the person who has to approve it.
- **`resumeData`**: is `undefined` the first time, and has the decision when the workflow is resumed.

A suspended workflow can wait for days, so its state must be saved in a real storage. By default Mastra keeps it in memory. Here I use LibSQL with a local file, and register the workflow at the same time:

```ts title="src/mastra/index.ts" ins={2,4,8-12}
import { Mastra } from '@mastra/core/mastra';
import { LibSQLStore } from '@mastra/libsql';
import { supportAgent } from './agents/support-agent';
import { refundWorkflow } from './workflows/refund-workflow';

export const mastra = new Mastra({
  agents: { supportAgent },
  workflows: { refundWorkflow },
  storage: new LibSQLStore({
    id: 'mastra-storage',
    url: 'file:./mastra.db',
  }),
});
```

:::note
A relative path depends on the directory of the process. With `mastra dev` the file is created in `src/mastra/public`, but a script that you run from the root creates another one there. Use an absolute path if both need to share the data.
:::

### Suspend and Resume

To run the workflow, create a run and start it. If it stops to wait for the approval, the status is `suspended`:

```ts title="src/refund.ts"
import { mastra } from './mastra';

const workflow = mastra.getWorkflow('refundWorkflow');

const run = await workflow.createRun();
const result = await run.start({ inputData: { orderId: 'A-101' } });

if (result.status === 'suspended') {
  console.log(result.suspendPayload);

  // later, for example in the endpoint that receives the approval
  const sameRun = await workflow.createRun({ runId: run.runId });
  const resumed = await sameRun.resume({
    step: 'approve-refund',
    resumeData: { approved: true },
  });

  if (resumed.status === 'success') {
    console.log(resumed.result.message);
  }
}
```

There is no model in this workflow, so you can run it without an API key:

```sh
$ npx tsx src/refund.ts
{ 'approve-refund': { reason: 'Refund of $120 needs approval' } }
Refunded $120 for A-101
```

The only thing you need to continue is the `runId`. Save it next to the refund request and you can resume the workflow from another process. The order `A-100` costs $35, so its refund finishes without asking anyone.

More details here: [suspend and resume](https://mastra.ai/docs/workflows/suspend-and-resume)

## Memory

Until now, each call to the agent starts from zero. To remember the previous messages, add a `Memory` to the agent. It uses the storage that we already configured:

```ts title="src/mastra/agents/support-agent.ts" ins={2,8-10}
import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { getOrder } from '../tools/get-order';

export const supportAgent = new Agent({
  // id, name, instructions and model as before
  tools: { getOrder },
  memory: new Memory({
    options: { lastMessages: 20 },
  }),
});
```

And tell the agent which conversation each message belongs to:

```ts
const memory = { resource: 'user-1', thread: 'conversation-1' };

await agent.generate('Hi, my order is A-101', { memory });
const reply = await agent.generate('Has it been shipped?', { memory });
```

- **`resource`**: the owner of the conversation, normally the user.
- **`thread`**: one conversation of that user.
- **`lastMessages`**: how many previous messages are sent to the model.

The second message doesn't include the order id, but the agent receives the first one as part of the history. Mastra also has working memory, semantic recall and observational memory for longer conversations. More details here: [memory](https://mastra.ai/docs/memory/overview)

## Calling It from an App

If your backend is written in TypeScript, you can import the `mastra` instance and use it as in the examples above. From a browser or another service, use the client with the Mastra server:

```sh
npm install @mastra/client-js
```

```ts
import { MastraClient } from '@mastra/client-js';

const client = new MastraClient({ baseUrl: 'http://localhost:4111' });

const agent = client.getAgent('supportAgent');
const stream = await agent.stream('Where is my order A-101?', {
  memory: { resource: 'user-1', thread: 'conversation-1' },
});

await stream.processDataStream({
  onChunk: async (chunk) => {
    if (chunk.type === 'text-delta') {
      console.log(chunk.payload.text);
    }
  },
});
```

The stream has more than text: tool calls and their results also arrive as chunks, so you can show them in the UI.

:::caution
The project we created has no authentication, so anyone who can reach the server can call your agents and spend your tokens. Configure [auth](https://mastra.ai/docs/auth/overview) before you deploy it, and take the `resource` from the authenticated user, not from the browser.
:::

## Evals and Observability

Two more pieces are worth knowing before production. `@mastra/evals` has scorers that rate the answers of your agents, for example their relevancy, and `@mastra/observability` records traces of each model call, tool call and workflow step. You can see both in Studio. More details here: [evals](https://mastra.ai/docs/evals/overview) and [observability](https://mastra.ai/docs/observability/overview)

## Conclusion

Mastra covers the parts around the model that you would otherwise write yourself, and everything is normal TypeScript with typed schemas. A good rule to start: use an agent when the steps are not known in advance, a workflow when they are, and test both in Studio before connecting them to your application.

The full documentation is here: [mastra.ai/docs](https://mastra.ai/docs)
