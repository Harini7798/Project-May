# 🤖 RagBot

A local RAG (Retrieval-Augmented Generation) chatbot that runs as a persistent daemon on your laptop and is accessible via Telegram on your phone — or through a built-in web UI.

## Stack

| Layer | Technology |
|---|---|
| LLM Brain | Claude (Anthropic) or Ollama (local) |
| Embeddings | Ollama `nomic-embed-text` |
| Vector DB | ChromaDB (local) |
| Memory | SQLite (short-term) + Markdown files (long-term) |
| Mobile Channel | Telegram Bot |
| Web UI | Built-in Express static frontend |
| Process Manager | PM2 |

---

## Prerequisites

- Node.js v22+
- [Ollama](https://ollama.com/) installed and running
- [ChromaDB](https://www.trychroma.com/) installed (`pip install chromadb`)
- Anthropic API key (if using Claude)
- Telegram Bot token (from [@BotFather](https://t.me/botfather))

---

## Setup

```bash
# 1. Clone the repo
git clone https://github.com/<your-username>/ragbot.git
cd ragbot

# 2. Install dependencies
npm install

# 3. Pull the embedding model in Ollama
ollama pull nomic-embed-text

# 4. Configure environment
cp .env.example .env
# → Edit .env and fill in your API keys

# 5. Start ChromaDB (separate terminal)
chroma run --path ./chroma_data

# 6. Start the server
npm start
```

---

## Running as a Daemon (PM2)

```bash
npm install -g pm2
pm2 start daemon/ecosystem.config.js
pm2 save
pm2 startup   # auto-start on system boot
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/chat` | Send a message |
| POST | `/ingest` | Upload a document |
| DELETE | `/clear` | Clear session history |
| GET | `/history` | Get session history |
| GET | `/memory` | View long-term memory |
| DELETE | `/memory` | Clear long-term memory |

All routes (except `/health`) require the header: `x-api-key: <API_SECRET_KEY>`

### POST /chat
```json
{ "message": "What is RAG?", "session_id": "user-123" }
```

### POST /ingest
`multipart/form-data` with a `file` field (PDF, TXT, MD, DOCX, code files, images)

---

## Ingesting Documents

Drop files in the `docs/` folder and use the Telegram `/ingest` command, or POST to `/ingest` directly, or use the web UI upload button.

---

## Telegram Commands

| Command | Action |
|---|---|
| `/start` | Greeting |
| `/ingest` | Send a file to ingest into the knowledge base |
| `/clear` | Wipe your conversation history |
| Any text | Chat with the bot |

---

## Agent Tools

RagBot has built-in agentic capabilities. It can:

- **Shell** — Run PowerShell commands on the host PC
- **Filesystem** — Read, write, list, move, copy, delete files
- **Browser** — Visit URLs and extract page text
- **Screenshot** — Capture the current screen
- **Search** — Find files by name pattern
- **System Info** — Get CPU, RAM, disk, uptime stats

---

## Project Structure

```
ragbot/
├── src/
│   ├── gateway/        # Express server + routes
│   ├── rag/            # RAG pipeline (embed, store, retrieve)
│   ├── llm/            # Claude + Ollama wrappers
│   ├── agent/          # Agentic tool-use executor
│   ├── memory/         # SQLite + markdown memory
│   └── channels/
│       └── telegram/   # Telegram bot
├── public/             # Web UI (HTML + CSS + JS)
├── daemon/             # PM2 config + start/stop scripts
├── docs/               # Drop documents here for ingestion
├── agent_workspace/    # Sandboxed dir for agent file ops
└── tests/
```

## License

MIT
