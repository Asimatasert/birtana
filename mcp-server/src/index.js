#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const commentParser_js_1 = require("./commentParser.js");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
// Get workspace from args or current directory
const workspacePath = process.argv[2] || process.cwd();
const parser = new commentParser_js_1.CommentParser(workspacePath);
// Paths in requests are untrusted. Returns the real path of an existing file
// inside the workspace (symlinks resolved), or null for anything else.
function resolveInWorkspace(filePath) {
    if (typeof filePath !== 'string')
        return null;
    try {
        const root = fs.realpathSync(workspacePath);
        const real = fs.realpathSync(path.resolve(workspacePath, filePath));
        const rel = path.relative(root, real);
        const inside = rel !== '' && rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
        return inside ? real : null;
    }
    catch {
        return null;
    }
}
function pathError(filePath) {
    return {
        content: [{ type: 'text', text: `Error: "${filePath}" is not a file in the workspace` }],
        isError: true,
    };
}
const server = new index_js_1.Server({
    name: 'birtana-mcp-server',
    version: '1.0.0',
}, {
    capabilities: {
        tools: {},
        resources: {},
    },
});
// List available tools
server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: 'list_comments',
                description: 'List all comments in the project. Returns file paths and comment details.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        folder: {
                            type: 'string',
                            description: 'Optional folder path to filter comments (relative to workspace)',
                        },
                    },
                },
            },
            {
                name: 'search_comments',
                description: 'Search for comments containing specific text or matching a pattern. Great for finding TODOs, FIXMEs, or specific functionality.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        query: {
                            type: 'string',
                            description: 'Text to search for in comments (case-insensitive)',
                        },
                        type: {
                            type: 'string',
                            enum: ['all', 'single', 'multi'],
                            description: 'Filter by comment type',
                        },
                    },
                    required: ['query'],
                },
            },
            {
                name: 'get_file_comments',
                description: 'Get all comments from a specific file',
                inputSchema: {
                    type: 'object',
                    properties: {
                        filePath: {
                            type: 'string',
                            description: 'Path to the file (relative or absolute)',
                        },
                    },
                    required: ['filePath'],
                },
            },
            {
                name: 'edit_comment',
                description: 'Edit a specific comment. Use this to translate, fix typos, or update comment text.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        filePath: {
                            type: 'string',
                            description: 'Path to the file containing the comment',
                        },
                        line: {
                            type: 'number',
                            description: 'Line number of the comment',
                        },
                        oldText: {
                            type: 'string',
                            description: 'Current comment text (for verification)',
                        },
                        newText: {
                            type: 'string',
                            description: 'New comment text to replace with',
                        },
                    },
                    required: ['filePath', 'line', 'oldText', 'newText'],
                },
            },
            {
                name: 'delete_comment',
                description: 'Delete a specific comment from the code',
                inputSchema: {
                    type: 'object',
                    properties: {
                        filePath: {
                            type: 'string',
                            description: 'Path to the file containing the comment',
                        },
                        line: {
                            type: 'number',
                            description: 'Line number of the comment',
                        },
                        text: {
                            type: 'string',
                            description: 'Comment text (for verification)',
                        },
                    },
                    required: ['filePath', 'line', 'text'],
                },
            },
            {
                name: 'bulk_edit_comments',
                description: 'Edit multiple comments at once. Perfect for translating all comments to English or fixing consistent issues.',
                inputSchema: {
                    type: 'object',
                    properties: {
                        edits: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    filePath: { type: 'string' },
                                    line: { type: 'number' },
                                    oldText: { type: 'string' },
                                    newText: { type: 'string' },
                                },
                                required: ['filePath', 'line', 'oldText', 'newText'],
                            },
                            description: 'Array of edits to apply',
                        },
                    },
                    required: ['edits'],
                },
            },
            {
                name: 'get_comment_stats',
                description: 'Get statistics about comments in the project (count by type, by file, etc.)',
                inputSchema: {
                    type: 'object',
                    properties: {},
                },
            },
        ],
    };
});
// List resources (comments as browsable resources)
server.setRequestHandler(types_js_1.ListResourcesRequestSchema, async () => {
    const allComments = await parser.scanWorkspace();
    return {
        resources: allComments.map(fc => ({
            uri: `comments://${fc.filePath}`,
            name: path.relative(workspacePath, fc.filePath),
            description: `${fc.comments.length} comments`,
            mimeType: 'application/json',
        })),
    };
});
// Read resource
server.setRequestHandler(types_js_1.ReadResourceRequestSchema, async (request) => {
    const uri = request.params.uri;
    const filePath = resolveInWorkspace(uri.replace('comments://', ''));
    if (!filePath)
        throw new Error('Resource is not a file in the workspace');
    const comments = parser.parseFile(filePath);
    return {
        contents: [
            {
                uri,
                mimeType: 'application/json',
                text: JSON.stringify(comments, null, 2),
            },
        ],
    };
});
// Handle tool calls
server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    switch (name) {
        case 'list_comments': {
            const allComments = await parser.scanWorkspace();
            let filtered = allComments;
            if (args?.folder) {
                const folderPath = path.isAbsolute(args.folder)
                    ? args.folder
                    : path.join(workspacePath, args.folder);
                filtered = allComments.filter(fc => fc.filePath.startsWith(folderPath + path.sep) || fc.filePath === folderPath);
            }
            const result = filtered.map(fc => ({
                file: path.relative(workspacePath, fc.filePath),
                comments: fc.comments.map(c => ({
                    line: c.line,
                    type: c.type,
                    text: c.text,
                })),
            }));
            const totalComments = result.reduce((sum, f) => sum + f.comments.length, 0);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Found ${totalComments} comments in ${result.length} files:\n\n${JSON.stringify(result, null, 2)}`,
                    },
                ],
            };
        }
        case 'search_comments': {
            const query = (args?.query || '').toLowerCase();
            const typeFilter = args?.type;
            const allComments = await parser.scanWorkspace();
            const matches = [];
            for (const fc of allComments) {
                for (const comment of fc.comments) {
                    if (typeFilter && typeFilter !== 'all' && comment.type !== typeFilter)
                        continue;
                    if (comment.text.toLowerCase().includes(query)) {
                        matches.push({
                            file: path.relative(workspacePath, fc.filePath),
                            line: comment.line,
                            type: comment.type,
                            text: comment.text,
                        });
                    }
                }
            }
            return {
                content: [
                    {
                        type: 'text',
                        text: `Found ${matches.length} comments matching "${args?.query}":\n\n${JSON.stringify(matches, null, 2)}`,
                    },
                ],
            };
        }
        case 'get_file_comments': {
            const filePath = resolveInWorkspace(args?.filePath);
            if (!filePath)
                return pathError(args?.filePath);
            const comments = parser.parseFile(filePath);
            return {
                content: [
                    {
                        type: 'text',
                        text: `Found ${comments.length} comments in ${args?.filePath}:\n\n${JSON.stringify(comments.map(c => ({ line: c.line, type: c.type, text: c.text })), null, 2)}`,
                    },
                ],
            };
        }
        case 'edit_comment': {
            const filePath = resolveInWorkspace(args?.filePath);
            if (!filePath)
                return pathError(args?.filePath);
            const comments = parser.parseFile(filePath);
            const comment = comments.find(c => c.line === args?.line && c.text.includes(args?.oldText));
            if (!comment) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error: Comment not found at line ${args?.line} with text "${args?.oldText}"`,
                        },
                    ],
                    isError: true,
                };
            }
            const success = parser.editComment(comment, args?.newText);
            return {
                content: [
                    {
                        type: 'text',
                        text: success
                            ? `Successfully updated comment at line ${args?.line}:\n"${args?.oldText}" -> "${args?.newText}"`
                            : 'Failed to update comment',
                    },
                ],
                isError: !success,
            };
        }
        case 'delete_comment': {
            const filePath = resolveInWorkspace(args?.filePath);
            if (!filePath)
                return pathError(args?.filePath);
            const comments = parser.parseFile(filePath);
            const comment = comments.find(c => c.line === args?.line && c.text.includes(args?.text));
            if (!comment) {
                return {
                    content: [
                        {
                            type: 'text',
                            text: `Error: Comment not found at line ${args?.line} with text "${args?.text}"`,
                        },
                    ],
                    isError: true,
                };
            }
            const success = parser.deleteComment(comment);
            return {
                content: [
                    {
                        type: 'text',
                        text: success
                            ? `Successfully deleted comment at line ${args?.line}`
                            : 'Failed to delete comment',
                    },
                ],
                isError: !success,
            };
        }
        case 'bulk_edit_comments': {
            const edits = args?.edits;
            const results = [];
            for (const edit of edits) {
                const filePath = resolveInWorkspace(edit.filePath);
                if (!filePath) {
                    results.push({
                        success: false,
                        file: edit.filePath,
                        line: edit.line,
                        message: 'Not a file in the workspace',
                    });
                    continue;
                }
                const comments = parser.parseFile(filePath);
                const comment = comments.find(c => c.line === edit.line && c.text.includes(edit.oldText));
                if (!comment) {
                    results.push({
                        success: false,
                        file: edit.filePath,
                        line: edit.line,
                        message: 'Comment not found',
                    });
                    continue;
                }
                const success = parser.editComment(comment, edit.newText);
                results.push({
                    success,
                    file: edit.filePath,
                    line: edit.line,
                    message: success ? 'Updated' : 'Failed',
                });
            }
            const successCount = results.filter(r => r.success).length;
            return {
                content: [
                    {
                        type: 'text',
                        text: `Bulk edit complete: ${successCount}/${edits.length} successful\n\n${JSON.stringify(results, null, 2)}`,
                    },
                ],
            };
        }
        case 'get_comment_stats': {
            const allComments = await parser.scanWorkspace();
            let totalComments = 0;
            let singleLine = 0;
            let multiLine = 0;
            const byFile = {};
            const todoCount = { todo: 0, fixme: 0, hack: 0, note: 0, bug: 0 };
            for (const fc of allComments) {
                const relativePath = path.relative(workspacePath, fc.filePath);
                byFile[relativePath] = fc.comments.length;
                totalComments += fc.comments.length;
                for (const comment of fc.comments) {
                    if (comment.type === 'single')
                        singleLine++;
                    else
                        multiLine++;
                    const upperText = comment.text.toUpperCase();
                    if (upperText.includes('TODO'))
                        todoCount.todo++;
                    if (upperText.includes('FIXME'))
                        todoCount.fixme++;
                    if (upperText.includes('HACK'))
                        todoCount.hack++;
                    if (upperText.includes('NOTE'))
                        todoCount.note++;
                    if (upperText.includes('BUG'))
                        todoCount.bug++;
                }
            }
            // Top 10 files by comment count
            const topFiles = Object.entries(byFile)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({
                            totalFiles: allComments.length,
                            totalComments,
                            byType: { singleLine, multiLine },
                            specialComments: todoCount,
                            topFilesByComments: Object.fromEntries(topFiles),
                        }, null, 2),
                    },
                ],
            };
        }
        default:
            return {
                content: [{ type: 'text', text: `Unknown tool: ${name}` }],
                isError: true,
            };
    }
});
// Start the server
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error('Birtana MCP Server running on', workspacePath);
}
main().catch(console.error);
//# sourceMappingURL=index.js.map