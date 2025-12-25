# Birtana MCP Server

MCP (Model Context Protocol) server that enables AI tools (Claude Desktop, etc.) to read, search, and edit code comments in your projects.

## Installation

```bash
cd mcp-server
npm install
npm run build
```

## Claude Desktop Configuration

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "birtana": {
      "command": "node",
      "args": [
        "/path/to/birtana/mcp-server/dist/index.js",
        "/path/to/your/project"
      ]
    }
  }
}
```

> **Note:** The second argument is the path to the project you want to analyze.

## Available Tools

### 1. `list_comments`
Lists all comments in the project.

**Example prompts:**
- "List all comments"
- "Show comments in the src folder"

### 2. `search_comments`
Searches for comments containing specific text.

**Example prompts:**
- "Find all TODO comments"
- "Search for FIXME comments"
- "Find comments about authentication"

### 3. `get_file_comments`
Gets all comments from a specific file.

**Example prompts:**
- "Show comments in src/index.ts"

### 4. `edit_comment`
Edits a single comment.

**Example prompts:**
- "Translate the comment on line 5 to English"
- "Fix the typo in this comment"

### 5. `bulk_edit_comments`
Edits multiple comments at once.

**Example prompts:**
- "Translate all Turkish comments to English"
- "Mark all TODO comments as DONE"

### 6. `delete_comment`
Deletes a comment.

**Example prompts:**
- "Delete the unnecessary comment on line 10"

### 7. `get_comment_stats`
Returns project statistics about comments.

**Example prompts:**
- "Show comment statistics"
- "How many TODO comments are there?"

## Usage Examples

### Translating Comments to English
```
You: "Translate all comments in the project to English"

Claude will:
1. Use list_comments to get all comments
2. Identify non-English comments
3. Use bulk_edit_comments to translate them
```

### Finding and Reporting TODOs
```
You: "Find all TODO comments and create a summary"

Claude will:
1. Use search_comments with "TODO" query
2. Categorize the results
3. Provide a summary report
```

### Understanding Code
```
You: "How does authentication work? Find related comments"

Claude will:
1. Use search_comments for "auth", "login", "session"
2. Analyze found comments
3. Explain the authentication flow
```

## Development

```bash
# Watch mode
npm run dev

# Build
npm run build

# Test manually
node dist/index.js /path/to/project
```

## Supported Languages

JavaScript, TypeScript, Python, Go, Rust, Java, C/C++, C#, Swift, Kotlin, Ruby, PHP, HTML, CSS, SCSS, SQL, Lua, YAML, Shell scripts, and more.

## License

MIT
