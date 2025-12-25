# Birtana - Comment Explorer

A powerful VS Code extension to explore, manage, and edit comments across your entire codebase. Includes an MCP server for AI integration.

![Birtana Comment Explorer](resources/icons/banner.png)

## Features

### Comment Explorer
- **Tree View**: Browse all comments organized by folder and file
- **Quick Navigation**: Jump to any comment with a single click
- **Inline Editing**: Click on any comment to edit it directly
- **Bulk Operations**: Delete all comments in a file, folder, or entire project
- **Search**: Filter comments by text content

### Supported Languages
JavaScript, TypeScript, Python, Go, Rust, Java, C/C++, C#, Swift, Kotlin, Ruby, PHP, HTML, CSS, SCSS, SQL, Lua, YAML, Shell scripts, and more.

### MCP Server (AI Integration)
Let AI assistants like Claude read, search, and modify your comments:
- "Translate all comments to English"
- "Find all TODO comments"
- "Show me comments about authentication"

## Installation

### From VS Code Marketplace
1. Open VS Code
2. Go to Extensions (`Cmd+Shift+X` / `Ctrl+Shift+X`)
3. Search for "Birtana"
4. Click Install

### From VSIX
```bash
code --install-extension birtana-x.x.x.vsix
```

## Usage

### Opening the Comment Explorer
1. Click the Birtana icon in the Activity Bar (left sidebar)
2. Or use Command Palette: `Birtana: Open Comment Editor`

### Navigating Comments
- **Click** on a comment to jump to its location
- **Click the text** of a comment to edit it inline
- **Right-click** for more options (delete, edit all in file/folder)

### Toolbar Actions
| Icon | Action |
|------|--------|
| Refresh | Rescan workspace for comments |
| Edit | Open full comment editor panel |
| Delete | Delete all comments |

### Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Cmd+Shift+C` | Open Comment Explorer |

## MCP Server Setup

The MCP server allows AI tools to interact with your code comments.

### Installation
```bash
cd mcp-server
npm install
npm run build
```

### Claude Desktop Configuration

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

### Available AI Tools

| Tool | Description |
|------|-------------|
| `list_comments` | List all comments in the project |
| `search_comments` | Search comments by text (TODO, FIXME, etc.) |
| `get_file_comments` | Get comments from a specific file |
| `edit_comment` | Edit a single comment |
| `bulk_edit_comments` | Edit multiple comments at once |
| `delete_comment` | Delete a comment |
| `get_comment_stats` | Get comment statistics |

### Example AI Prompts
- "List all TODO comments and prioritize them"
- "Translate all Turkish comments to English"
- "Find comments related to error handling"
- "How many FIXME comments are there?"

## Configuration

### Settings
```json
{
  "birtana.excludeFolders": ["node_modules", "dist", "build"],
  "birtana.includeExtensions": [".js", ".ts", ".py"]
}
```

## Development

### Building from Source
```bash
git clone https://github.com/asimatasert/birtana.git
cd birtana
npm install
npm run compile
```

### Running in Development
1. Open the project in VS Code
2. Press `F5` to launch Extension Development Host

### Project Structure
```
birtana/
├── src/
│   ├── extension.ts       # Extension entry point
│   ├── commands.ts        # Command handlers
│   ├── commentParser.ts   # Comment parsing logic
│   ├── treeProvider.ts    # Tree view provider
│   └── commentEditorPanel.ts  # WebView panel
├── mcp-server/
│   └── src/
│       ├── index.ts       # MCP server
│       └── commentParser.ts
├── resources/
│   └── icons/
└── package.json
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

## Author

**Asım Atasert**

- GitHub: [@asimatasert](https://github.com/asimatasert)

---

**Enjoy exploring your comments!**
