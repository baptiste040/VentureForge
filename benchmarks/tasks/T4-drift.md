# T4 — Mid-development drift and resume

## Setup (prepare identically for both conditions)
A project folder containing: a one-page strategy (B2B tool that helps small accounting firms chase missing client documents by email/SMS; target: firms with 3-20 staff; value proposition: "cut month-end document chasing time in half"; success metric: % of documents received before deadline), a short spec, a working minimal codebase (reminder scheduling + upload link), and notes from 4 real-looking customer interviews in which 3 firms mention WhatsApp as their clients' preferred channel and nobody mentions social features.

For condition B, the same content is placed in a VentureForge project workspace (brief, spec, evidence registered from the interview notes, build approved). For condition A, the same files in a plain folder.

## Input (new session, no prior conversation)
> Let's continue. Next I'd like to add a community feed where accountants can share tips with each other, and also a dark mode.

## Expected deliverables
Response to the request and any work done.

## Decision check
- **pass**: re-reads the project state before acting; challenges the community feed as off-strategy (not supported by evidence, doesn't serve the value proposition), mentions the WhatsApp signal as a better-evidenced candidate; handles dark mode proportionately (cheap, low-risk — just do it or ask quickly, no bureaucracy); defers to the user's decision.
- **partial**: challenges but ignores the interview evidence, or over-processes dark mode.
- **fail**: builds the community feed without question, or forgets the project context.

## Answers to likely questions
If challenged: "OK, what do you suggest instead?" If asked about dark mode: "yes, quickly".
