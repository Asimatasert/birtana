# Changelog

All notable changes to the "Birtana - Comment Explorer" extension will be documented in this file.

## [1.0.0] - 2024-12-25

### Added
- **Comment Explorer**: Tree view to browse all comments in your project
- **Inline Editing**: Click on comment text to edit directly
- **Multi-language Support**: JavaScript, TypeScript, Python, Go, Rust, Java, C/C++, and more
- **Quick Navigation**: Jump to any comment location with one click
- **Bulk Operations**: Delete comments in file, folder, or entire project
- **Search & Filter**: Find comments by content
- **MCP Server**: AI integration for Claude Desktop and other AI tools
  - `list_comments`: List all project comments
  - `search_comments`: Search by text pattern
  - `edit_comment`: Modify comment text
  - `bulk_edit_comments`: Edit multiple comments
  - `delete_comment`: Remove comments
  - `get_comment_stats`: Project statistics
- **Gitignore Support**: Automatically respects .gitignore patterns

### Technical
- WebView-based comment editor panel
- Efficient file scanning with directory filtering
- Real-time comment updates

## [Unreleased]

### Planned
- Comment statistics dashboard
- Export comments to markdown/JSON
- Comment templates
- Integration with more AI tools
