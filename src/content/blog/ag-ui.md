---
date: 2026-12-29
title: 'AG-UI: Connecting AI Agents to Your Frontend'
description: A practical introduction to AG-UI, the open protocol that connects AI agents to user interfaces through a stream of events, with a small server, a small client, shared state and human approvals.
tags: ['ai', 'ag-ui', 'agents', 'typescript']
category: AI
---

AG-UI (Agent-User Interaction Protocol) is an open protocol that defines how an AI agent talks to the application in front of the user. The frontend sends one request with the conversation, and the agent answers with a stream of typed events: a piece of text, a tool call, a change in the state.

A normal request and response is not enough for an agent. It can run for minutes, stream text, call tools, change data that the user is looking at, and stop to ask for permission. Every agent framework has its own format for all of that, so without a common protocol you write a new adapter for each one. With AG-UI, the frontend only has to understand one set of events.

The examples in this post use version 1.0 of the protocol and the `1.0.8` packages. 1.0 was released in September 2026 and is the first version with a formal [specification](https://docs.ag-ui.com/spec/1.0/index).

## Where It Fits

AG-UI is usually mentioned together with two other protocols. They don't compete, each one covers a different connection:

| Protocol  | Connects                                       |
| --------- | ---------------------------------------------- |
| **MCP**   | An agent with tools and data                   |
| **A2A**   | An agent with other agents                     |
| **AG-UI** | An agent with the user, through an application |

More details here: [MCP, A2A, and AG-UI](https://docs.ag-ui.com/agentic-protocols)

## The Events

The unit of work is a **run**. The client sends a `POST` with a `RunAgentInput` (the thread id, the run id, the messages, the state and the available tools), and the agent emits events until the run finishes. The default transport is SSE (Server-Sent Events), where each `data:` line is one event in JSON.

These are the events you will use the most:

| Group             | Events                                                                      |
| ----------------- | --------------------------------------------------------------------------- |
| **Lifecycle**     | `RUN_STARTED`, `RUN_FINISHED`, `RUN_ERROR`, `STEP_STARTED`, `STEP_FINISHED` |
| **Text messages** | `TEXT_MESSAGE_START`, `TEXT_MESSAGE_CONTENT`, `TEXT_MESSAGE_END`            |
| **Tool calls**    | `TOOL_CALL_START`, `TOOL_CALL_ARGS`, `TOOL_CALL_END`, `TOOL_CALL_RESULT`    |
| **State**         | `STATE_SNAPSHOT`, `STATE_DELTA`, `MESSAGES_SNAPSHOT`                        |

- Text messages and tool calls follow the same pattern: **start**, one or more pieces of **content**, and **end**. An id (`messageId` or `toolCallId`) links the pieces.
- A stream begins with `RUN_STARTED`, or with `RUN_ERROR` if the run fails before it starts.
- Everything a run opens must be closed before `RUN_FINISHED`.

There are more, for reasoning, activities and subagents. You can see all of them here: [events](https://docs.ag-ui.com/concepts/events)

## A Small Server

Let's build a shopping list assistant. It is a scripted agent, without a real model, so you can run it without an API key and focus on the protocol.

```sh
pnpm add @ag-ui/core @ag-ui/encoder @ag-ui/client zod express
pnpm add -D --allow-build=esbuild tsx typescript @types/express @types/node
```

pnpm blocks the build scripts of dependencies by default, and `--allow-build=esbuild` allows the one that `tsx` needs.

The code uses ES modules, so add `"type": "module"` to your `package.json`.

The agent is an async generator that receives the input and yields events:

```ts title="agent.ts"
import { randomUUID } from 'node:crypto';
import { EventType, PROTOCOL_VERSION } from '@ag-ui/core';
import type { AGUIEvent, RunAgentInput } from '@ag-ui/core';

export async function* shoppingAgent(
  input: RunAgentInput,
): AsyncGenerator<AGUIEvent> {
  const { threadId, runId } = input;
  yield {
    type: EventType.RUN_STARTED,
    threadId,
    runId,
    protocolVersion: PROTOCOL_VERSION,
  };

  const items: string[] = input.state?.items ?? [];
  yield {
    type: EventType.STATE_SNAPSHOT,
    snapshot: { items, status: 'editing' },
  };
  yield {
    type: EventType.STATE_DELTA,
    delta: [{ op: 'add', path: '/items/-', value: 'basil' }],
  };

  yield* say('I added basil to your list. Do you want me to place the order?');

  yield {
    type: EventType.RUN_FINISHED,
    threadId,
    runId,
    outcome: { type: 'success' },
  };
}

async function* say(text: string): AsyncGenerator<AGUIEvent> {
  const messageId = randomUUID();
  yield { type: EventType.TEXT_MESSAGE_START, messageId, role: 'assistant' };
  for (const delta of text.split(/(?<= )/)) {
    yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta };
  }
  yield { type: EventType.TEXT_MESSAGE_END, messageId };
}
```

- **`protocolVersion`**: a 1.0 agent must declare the version it speaks. The SDK doesn't add it for you.
- **`say`**: splits the text into words. With a real model, each `delta` would be a chunk of its response.

The server validates the input and writes each event to the response:

```ts title="server.ts"
import express from 'express';
import { EventType } from '@ag-ui/core';
import { RunAgentInputSchema } from '@ag-ui/core/schemas';
import { EventEncoder } from '@ag-ui/encoder';
import { shoppingAgent } from './agent.js';

const app = express();
app.use(express.json());

app.post('/agent', async (req, res) => {
  const input = RunAgentInputSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: 'Invalid RunAgentInput' });
    return;
  }

  const encoder = new EventEncoder();
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');

  try {
    for await (const event of shoppingAgent(input.data)) {
      res.write(encoder.encode(event));
    }
  } catch (error) {
    console.error(error);
    res.write(
      encoder.encode({
        type: EventType.RUN_ERROR,
        message: 'The agent failed',
      }),
    );
  }
  res.end();
});

app.listen(8000);
```

- **`RunAgentInputSchema`**: the zod schema of the input. In 1.0 the schemas live in `@ag-ui/core/schemas`.
- **`EventEncoder`**: converts an event to an SSE line (`data: {...}`).
- **`RUN_ERROR`**: once the stream is open the HTTP status is already `200`, so this event is the way to report a failure.

Start it with `pnpm tsx server.ts`.

You don't need a client to try it. The agent is a normal HTTP endpoint, so `curl` is enough:

```sh
curl -N http://localhost:8000/agent \
  -H 'Content-Type: application/json' \
  -d '{
    "threadId": "thread-1",
    "runId": "run-1",
    "state": { "items": ["tomatoes", "pasta"] },
    "messages": [{ "id": "msg-1", "role": "user", "content": "I want to cook pasta tonight" }],
    "tools": [],
    "context": []
  }'
```

The `-N` flag turns off the buffering of `curl`, so you see each event when it arrives. This is the response, with shorter ids and without some of the text events:

```text
data: {"type":"RUN_STARTED","threadId":"thread-1","runId":"run-1","protocolVersion":"1.0"}

data: {"type":"STATE_SNAPSHOT","snapshot":{"items":["tomatoes","pasta"],"status":"editing"}}

data: {"type":"STATE_DELTA","delta":[{"op":"add","path":"/items/-","value":"basil"}]}

data: {"type":"TEXT_MESSAGE_START","messageId":"9639692d","role":"assistant"}

data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"9639692d","delta":"I "}

data: {"type":"TEXT_MESSAGE_CONTENT","messageId":"9639692d","delta":"added "}

...

data: {"type":"TEXT_MESSAGE_END","messageId":"9639692d"}

data: {"type":"RUN_FINISHED","threadId":"thread-1","runId":"run-1","outcome":{"type":"success"}}
```

If the input is not valid, the server answers with a `400` before it opens the stream:

```sh
curl -i http://localhost:8000/agent \
  -H 'Content-Type: application/json' \
  -d '{ "threadId": "thread-1" }'
```

```text
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":"Invalid RunAgentInput"}
```

:::tip
You rarely write these events by hand in a real project. LangGraph, Mastra, Google ADK, Pydantic AI and others have [integrations](https://docs.ag-ui.com/integrations) that translate their own events to AG-UI.
:::

## A Small Client

`HttpAgent` from `@ag-ui/client` sends the request, reads the stream, and keeps `messages` and `state` up to date. You subscribe to the events you care about:

```ts title="client.ts"
import { randomUUID } from 'node:crypto';
import { HttpAgent } from '@ag-ui/client';

const agent = new HttpAgent({
  url: 'http://localhost:8000/agent',
  initialState: { items: ['tomatoes', 'pasta'] },
});

agent.subscribe({
  onTextMessageContentEvent: ({ event }) => {
    process.stdout.write(event.delta);
  },
  onTextMessageEndEvent: () => console.log(),
  onStateChanged: ({ state }) => console.log('state:', state),
  onRunErrorEvent: ({ event }) => console.error('error:', event.message),
});

agent.addMessage({
  id: randomUUID(),
  role: 'user',
  content: 'I want to cook pasta tonight',
});
await agent.runAgent();
```

Run it in another terminal with `pnpm tsx client.ts`:

```text
state: { items: [ 'tomatoes', 'pasta' ], status: 'editing' }
state: { items: [ 'tomatoes', 'pasta', 'basil' ], status: 'editing' }
I added basil to your list. Do you want me to place the order?
```

- **`addMessage`**: adds the user message to the history. The whole history is sent in each run.
- **`runAgent`**: starts the run, and resolves when the stream ends.

`HttpAgent` is not tied to any UI framework. In a web application the subscriber would update your components instead of calling `console.log`.

:::caution
`runAgent()` also resolves when the agent sends a `RUN_ERROR`. If you only use `try/catch`, you will miss those failures, so handle `onRunErrorEvent` too.
:::

## Shared State

The state is a JSON object that both sides can read and change. Here it is the shopping list.

From the agent to the user, there are two events:

- **`STATE_SNAPSHOT`**: the complete state. The client replaces what it has.
- **`STATE_DELTA`**: only the changes, as a list of [JSON Patch](https://datatracker.ietf.org/doc/html/rfc6902) operations. In our agent, `/items/-` means "at the end of the `items` array".

From the user to the agent there is no event. The client changes its local copy, and the new state is sent with the next run:

```ts
agent.setState({ ...agent.state, items: ['tomatoes', 'pasta', 'olive oil'] });
await agent.runAgent();
```

The agent receives the new list and adds basil to it: `tomatoes`, `pasta`, `olive oil`, `basil`.

If you added this snippet to `client.ts`, remove it before you continue. In the next section the agent waits for an answer, and this second run would throw an error.

:::note
The state comes from the client, so the server should treat it like any other user input: validate it, and don't use it for prices or permissions. Our agent skips the validation to keep the example short.
:::

More details here: [state management](https://docs.ag-ui.com/concepts/state)

## Human in the Loop

Placing an order costs money, so the agent should ask first. AG-UI solves this with **interrupts**. They started as a draft and are now part of the 1.0 specification.

The run doesn't stay open while the user decides. It ends with an `interrupt` outcome, and the answer arrives in a new run on the same thread.

Let's add it to the agent. First, add `Interrupt` to the type import:

```ts title="agent.ts"
import type { AGUIEvent, Interrupt, RunAgentInput } from '@ag-ui/core';
```

Then replace the last `RUN_FINISHED` with a tool call and an interrupt:

```ts title="agent.ts"
const toolCallId = randomUUID();
const args = JSON.stringify({ items: [...items, 'basil'] });
yield { type: EventType.TOOL_CALL_START, toolCallId, toolCallName: 'placeOrder' };
yield { type: EventType.TOOL_CALL_ARGS, toolCallId, delta: args };
yield { type: EventType.TOOL_CALL_END, toolCallId };

const interrupt: Interrupt = {
  id: randomUUID(),
  reason: 'tool_call',
  message: 'Place the order?',
  toolCallId,
  responseSchema: {
    type: 'object',
    properties: { approved: { type: 'boolean' } },
    required: ['approved'],
  },
};
pending.set(threadId, interrupt);
yield {
  type: EventType.RUN_FINISHED,
  threadId,
  runId,
  outcome: { type: 'interrupt', interrupts: [interrupt] },
};
```

- **`reason`**: tells the client what kind of question it is. `tool_call`, `input_required` and `confirmation` are the common values, but you can use your own.
- **`toolCallId`**: the tool call that needs the approval.
- **`responseSchema`**: a JSON Schema with the shape of the answer, so the client can build a form for it.

The server has to remember what it asked. Without that check, any client could send `approved: true` without being asked first. Add the `pending` map and the function that handles the answer:

```ts title="agent.ts"
const pending = new Map<string, Interrupt>();

async function* resumeOrder(input: RunAgentInput, interrupt: Interrupt): AsyncGenerator<AGUIEvent> {
  const { threadId, runId } = input;
  const answer = input.resume?.find((entry) => entry.interruptId === interrupt.id);
  if (!answer) {
    yield { type: EventType.RUN_ERROR, message: 'There is an order waiting for approval' };
    return;
  }
  pending.delete(threadId);

  const approved = answer.status === 'resolved' && answer.payload?.approved === true;
  // the real order would be placed here, only if approved is true
  yield {
    type: EventType.TOOL_CALL_RESULT,
    messageId: randomUUID(),
    toolCallId: interrupt.toolCallId!,
    content: approved ? 'Order placed' : 'The user rejected the order',
  };
  if (approved) {
    yield { type: EventType.STATE_DELTA, delta: [{ op: 'replace', path: '/status', value: 'ordered' }] };
  }
  yield* say(approved ? 'Done, your order is on its way.' : 'Ok, I did not order anything.');
  yield { type: EventType.RUN_FINISHED, threadId, runId, outcome: { type: 'success' } };
}
```

And call it right after `RUN_STARTED`:

```ts title="agent.ts"
const waiting = pending.get(threadId);
if (waiting) {
  yield* resumeOrder(input, waiting);
  return;
}
```

The second run doesn't repeat the tool call, it only sends the `TOOL_CALL_RESULT` with the original `toolCallId`.

On the client, add a handler to `agent.subscribe` to show the tool call. `onToolCallEndEvent` gives you the arguments already joined and parsed:

```ts title="client.ts"
onToolCallEndEvent: ({ toolCallName, toolCallArgs }) => {
  console.log('tool:', toolCallName, toolCallArgs);
},
```

The open interrupts are in `agent.pendingInterrupts`. Add this import to `client.ts`, and the rest at the end of the file:

```ts title="client.ts"
import { createInterface } from 'node:readline/promises';
```

```ts title="client.ts"
const [interrupt] = agent.pendingInterrupts;
if (interrupt) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const reply = await rl.question(`${interrupt.message} (yes/no) `);
  rl.close();
  const approved = ['y', 'yes'].includes(reply.trim().toLowerCase());
  await agent.runAgent({
    resume: [
      { interruptId: interrupt.id, status: 'resolved', payload: { approved } },
    ],
  });
}
```

The answer goes in `resume`, where each entry has a `status`:

- **`resolved`**: the user answered. A "no" is also an answer: `{ approved: false }`.
- **`cancelled`**: the user left without answering.

`resume` must include an entry for every open interrupt. If one is missing, `runAgent()` throws an error.

A real application would show a dialog instead of a question in the terminal. Restart the server and run the client again. This is the output of the complete example:

```text
state: { items: [ 'tomatoes', 'pasta' ], status: 'editing' }
state: { items: [ 'tomatoes', 'pasta', 'basil' ], status: 'editing' }
I added basil to your list. Do you want me to place the order?
tool: placeOrder { items: [ 'tomatoes', 'pasta', 'basil' ] }
Place the order? (yes/no) yes
state: { items: [ 'tomatoes', 'pasta', 'basil' ], status: 'ordered' }
Done, your order is on its way.
```

:::caution
The approval must be checked on the server, as we do with `pending`. In production, save it in a database together with the arguments that the user approved, and check that the thread belongs to the user who sends the answer.
:::

If you use a framework, check how it supports interrupts. For example, the LangGraph integration still sends its older custom event by default, and the new outcome is opt-in. More details here: [interrupts](https://docs.ag-ui.com/concepts/interrupts)

## Conclusion

We built an agent that streams text, updates a shopping list, and waits for the user before it places an order. The client never needed to know how the agent works inside, it only reacts to events. That is the main reason to use AG-UI: you can replace our scripted agent with a real one, built with any framework that supports the protocol, and keep the same frontend.

To see more features in action, try the [AG-UI Dojo](https://dojo.ag-ui.com), which has examples for different agent frameworks.
