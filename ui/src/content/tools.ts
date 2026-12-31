export type ToolGroup = 'Backend' | 'Data' | 'Tests' | 'Platform' | 'Frontend';

export interface ToolEntry {
  name: string;
  version: string;
  group: ToolGroup;
  role: string;
  /** Where the project uses it. */
  usedIn: string;
}

// Versions: backend from pyproject.toml, UI from ui/package-lock.json, images from the Dockerfiles and compose files.
export const TOOLS: ToolEntry[] = [
  { name: 'Python', version: '3.12 (python:3.12-slim)', group: 'Backend', role: 'Runtime for the API and the MCP server.', usedIn: 'Dockerfile, pyproject.toml (requires-python)' },
  { name: 'FastAPI', version: '0.169.0', group: 'Backend', role: 'REST routes, OpenAPI document and Swagger UI at /docs.', usedIn: 'app/main.py' },
  { name: 'Uvicorn', version: '0.38.0', group: 'Backend', role: 'ASGI server that runs the FastAPI app.', usedIn: 'Dockerfile CMD' },
  { name: 'Pydantic', version: '2.14.4', group: 'Backend', role: 'Request and response models (EmbedIn, EmbedOut, SearchIn and others).', usedIn: 'app/main.py' },
  { name: 'pydantic-settings', version: '2.10.1', group: 'Backend', role: 'Settings class that reads EMBED_* environment variables.', usedIn: 'app/config.py' },
  { name: 'MCP Python SDK (FastMCP)', version: '1.30.0', group: 'Backend', role: 'Exposes the three embedding tools over the Model Context Protocol (stdio).', usedIn: 'app/mcp_server.py' },
  { name: 'boto3', version: '1.40.0', group: 'Backend', role: 'bedrock-runtime client for the Bedrock embedder.', usedIn: 'app/llm.py (BedrockEmbedder)' },
  { name: 'Amazon Bedrock (Titan Text Embeddings V2)', version: 'amazon.titan-embed-text-v2:0', group: 'Platform', role: 'Managed embedding model, called only when EMBED_EMBEDDING_PROVIDER=bedrock.', usedIn: 'app/llm.py, app/config.py' },
  { name: 'PostgreSQL', version: '16 (pgvector/pgvector:pg16)', group: 'Data', role: 'Database that holds the embeddings table.', usedIn: 'docker-compose.yml' },
  { name: 'pgvector', version: 'image pgvector/pgvector:pg16', group: 'Data', role: 'vector type, <=> cosine operator and HNSW index.', usedIn: 'app/store.py (PgVectorStore)' },
  { name: 'psycopg (binary)', version: '3.3.11', group: 'Data', role: 'PostgreSQL driver used by PgVectorStore.', usedIn: 'app/store.py' },
  { name: 'pytest', version: '8.4.1', group: 'Tests', role: 'Unit test runner (offline, no AWS, no Docker).', usedIn: 'tests/unit/, pytest.ini' },
  { name: 'pytest-cov', version: '6.2.1', group: 'Tests', role: 'Line coverage of app/.', usedIn: 'README test command' },
  { name: 'httpx', version: '0.29.0', group: 'Tests', role: 'Client used by FastAPI TestClient in the API tests.', usedIn: 'tests/unit/test_api.py' },
  { name: 'Docker Compose', version: 'docker compose (no version key)', group: 'Platform', role: 'Starts the API, PostgreSQL with pgvector, and the UI.', usedIn: 'docker-compose.yml' },
  { name: 'React', version: '18.3.1', group: 'Frontend', role: 'UI components and state.', usedIn: 'ui/src' },
  { name: 'react-dom', version: '18.3.1', group: 'Frontend', role: 'Renders React to the browser DOM.', usedIn: 'ui/src/main.tsx' },
  { name: 'React Router', version: '7.18.8 (react-router-dom)', group: 'Frontend', role: 'Left-menu routes and nested Knowledge Base pages.', usedIn: 'ui/src/App.tsx' },
  { name: 'TypeScript', version: '5.9.3', group: 'Frontend', role: 'Static types for the UI.', usedIn: 'ui/tsconfig.json' },
  { name: 'Vite', version: '7.3.8', group: 'Frontend', role: 'Dev server, production build and preview. Proxies /api to the API.', usedIn: 'ui/vite.config.ts' },
  { name: '@vitejs/plugin-react', version: '4.7.0', group: 'Frontend', role: 'Vite plugin for React (JSX transform and fast refresh).', usedIn: 'ui/vite.config.ts' },
  { name: 'Vitest', version: '3.2.7', group: 'Tests', role: 'UI unit tests, run offline with no backend.', usedIn: 'ui/src/**/*.test.tsx' },
  { name: 'Testing Library (react, dom)', version: '16.3.3 (react)', group: 'Tests', role: 'Renders components and finds them by role and text in tests.', usedIn: 'ui/src/**/*.test.tsx' },
  { name: 'jsdom', version: '31.3.0', group: 'Tests', role: 'Browser-like DOM for Vitest.', usedIn: 'ui/vite.config.ts (test environment)' },
  { name: 'Node.js', version: '22 (node:22-alpine)', group: 'Frontend', role: 'Runs the UI build and the preview server in the ui container.', usedIn: 'ui/Dockerfile' },
];
