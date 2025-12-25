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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentParser = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const ignore_1 = __importDefault(require("ignore"));
const languagePatterns = {
    'js': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'ts': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'jsx': { single: /\/\/(.*)$/gm, multiStart: /\/\*|{\s*\/\*/g, multiEnd: /\*\/|\*\/\s*}/g },
    'tsx': { single: /\/\/(.*)$/gm, multiStart: /\/\*|{\s*\/\*/g, multiEnd: /\*\/|\*\/\s*}/g },
    'py': { single: /#(.*)$/gm, multiStart: /'''/g, multiEnd: /'''/g },
    'rb': { single: /#(.*)$/gm, multiStart: /=begin/g, multiEnd: /=end/g },
    'go': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'rs': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'java': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'c': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'cpp': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'cs': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'swift': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'kt': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'sh': { single: /#(.*)$/gm },
    'yaml': { single: /#(.*)$/gm },
    'yml': { single: /#(.*)$/gm },
    'html': { multiStart: /<!--/g, multiEnd: /-->/g },
    'xml': { multiStart: /<!--/g, multiEnd: /-->/g },
    'vue': { single: /\/\/(.*)$/gm, multiStart: /\/\*|<!--/g, multiEnd: /\*\/|-->/g },
    'css': { multiStart: /\/\*/g, multiEnd: /\*\//g },
    'scss': { single: /\/\/(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'sql': { single: /--(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
    'php': { single: /\/\/(.*)$|#(.*)$/gm, multiStart: /\/\*/g, multiEnd: /\*\//g },
};
const extensionMap = {
    '.js': 'js', '.mjs': 'js', '.cjs': 'js',
    '.ts': 'ts', '.mts': 'ts', '.cts': 'ts',
    '.jsx': 'jsx', '.tsx': 'tsx',
    '.py': 'py', '.pyw': 'py',
    '.rb': 'rb',
    '.go': 'go', '.rs': 'rs',
    '.java': 'java',
    '.c': 'c', '.h': 'c',
    '.cpp': 'cpp', '.cc': 'cpp', '.cxx': 'cpp', '.hpp': 'cpp',
    '.cs': 'cs',
    '.swift': 'swift',
    '.kt': 'kt', '.kts': 'kt',
    '.sh': 'sh', '.bash': 'sh', '.zsh': 'sh',
    '.yaml': 'yaml', '.yml': 'yml',
    '.html': 'html', '.htm': 'html',
    '.xml': 'xml',
    '.vue': 'vue', '.svelte': 'vue',
    '.css': 'css', '.scss': 'scss', '.sass': 'scss', '.less': 'scss',
    '.sql': 'sql',
    '.php': 'php',
};
class CommentParser {
    ig = null;
    workspaceRoot;
    constructor(workspaceRoot) {
        this.workspaceRoot = workspaceRoot;
        this.loadGitignore();
    }
    loadGitignore() {
        const gitignorePath = path.join(this.workspaceRoot, '.gitignore');
        if (fs.existsSync(gitignorePath)) {
            const gitignoreContent = fs.readFileSync(gitignorePath, 'utf-8');
            this.ig = (0, ignore_1.default)().add(gitignoreContent);
            this.ig.add(['node_modules', '.git', 'dist', 'build', 'out', '.next', '__pycache__', '.vscode']);
        }
        else {
            this.ig = (0, ignore_1.default)().add(['node_modules', '.git', 'dist', 'build', 'out', '.next', '__pycache__', '.vscode']);
        }
    }
    isIgnored(filePath) {
        if (!this.ig)
            return false;
        const relativePath = path.relative(this.workspaceRoot, filePath);
        return this.ig.ignores(relativePath);
    }
    getLanguage(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return extensionMap[ext] || null;
    }
    parseFile(filePath) {
        const comments = [];
        const language = this.getLanguage(filePath);
        if (!language || !languagePatterns[language]) {
            return comments;
        }
        const pattern = languagePatterns[language];
        let content;
        try {
            content = fs.readFileSync(filePath, 'utf-8');
        }
        catch {
            return comments;
        }
        const lines = content.split('\n');
        // Parse single-line comments
        if (pattern.single) {
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const regex = new RegExp(pattern.single.source, 'g');
                let match;
                while ((match = regex.exec(line)) !== null) {
                    const beforeMatch = line.substring(0, match.index);
                    if (this.isInsideString(beforeMatch))
                        continue;
                    comments.push({
                        text: match[0].trim(),
                        line: i + 1,
                        startChar: match.index,
                        endChar: match.index + match[0].length,
                        filePath,
                        type: 'single'
                    });
                }
            }
        }
        // Parse multi-line comments
        if (pattern.multiStart && pattern.multiEnd) {
            const multiStartRegex = new RegExp(pattern.multiStart.source, 'g');
            const multiEndRegex = new RegExp(pattern.multiEnd.source, 'g');
            let inMultiComment = false;
            let commentStartLine = 0;
            let commentStartChar = 0;
            let commentText = '';
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                if (!inMultiComment) {
                    const startMatch = multiStartRegex.exec(line);
                    if (startMatch) {
                        const beforeMatch = line.substring(0, startMatch.index);
                        if (!this.isInsideString(beforeMatch)) {
                            inMultiComment = true;
                            commentStartLine = i + 1;
                            commentStartChar = startMatch.index;
                            commentText = line.substring(startMatch.index);
                            multiEndRegex.lastIndex = startMatch.index + startMatch[0].length;
                            const endMatch = multiEndRegex.exec(line);
                            if (endMatch) {
                                commentText = line.substring(startMatch.index, endMatch.index + endMatch[0].length);
                                comments.push({
                                    text: commentText.trim(),
                                    line: commentStartLine,
                                    startChar: commentStartChar,
                                    endChar: endMatch.index + endMatch[0].length,
                                    filePath,
                                    type: 'multi'
                                });
                                inMultiComment = false;
                                commentText = '';
                            }
                        }
                    }
                    multiStartRegex.lastIndex = 0;
                }
                else {
                    multiEndRegex.lastIndex = 0;
                    const endMatch = multiEndRegex.exec(line);
                    if (endMatch) {
                        commentText += '\n' + line.substring(0, endMatch.index + endMatch[0].length);
                        comments.push({
                            text: commentText.trim(),
                            line: commentStartLine,
                            startChar: commentStartChar,
                            endChar: endMatch.index + endMatch[0].length,
                            filePath,
                            type: 'multi'
                        });
                        inMultiComment = false;
                        commentText = '';
                    }
                    else {
                        commentText += '\n' + line;
                    }
                }
            }
        }
        return comments;
    }
    isInsideString(text) {
        let inSingle = false;
        let inDouble = false;
        let inTemplate = false;
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const prevChar = i > 0 ? text[i - 1] : '';
            if (prevChar === '\\')
                continue;
            if (char === "'" && !inDouble && !inTemplate)
                inSingle = !inSingle;
            else if (char === '"' && !inSingle && !inTemplate)
                inDouble = !inDouble;
            else if (char === '`' && !inSingle && !inDouble)
                inTemplate = !inTemplate;
        }
        return inSingle || inDouble || inTemplate;
    }
    async scanWorkspace() {
        const results = [];
        await this.scanDirectory(this.workspaceRoot, results);
        return results.filter(fc => fc.comments.length > 0);
    }
    async scanDirectory(dirPath, results) {
        let entries;
        try {
            entries = fs.readdirSync(dirPath, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const entry of entries) {
            const fullPath = path.join(dirPath, entry.name);
            if (this.isIgnored(fullPath))
                continue;
            if (entry.isDirectory()) {
                await this.scanDirectory(fullPath, results);
            }
            else if (entry.isFile()) {
                const language = this.getLanguage(fullPath);
                if (language) {
                    const comments = this.parseFile(fullPath);
                    if (comments.length > 0) {
                        results.push({ filePath: fullPath, comments });
                    }
                }
            }
        }
    }
    editComment(comment, newText) {
        try {
            const content = fs.readFileSync(comment.filePath, 'utf-8');
            const lines = content.split('\n');
            const line = lines[comment.line - 1];
            const beforeComment = line.substring(0, comment.startChar);
            const afterComment = line.substring(comment.endChar);
            lines[comment.line - 1] = beforeComment + newText + afterComment;
            fs.writeFileSync(comment.filePath, lines.join('\n'), 'utf-8');
            return true;
        }
        catch {
            return false;
        }
    }
    deleteComment(comment) {
        try {
            const content = fs.readFileSync(comment.filePath, 'utf-8');
            const lines = content.split('\n');
            if (comment.type === 'single') {
                const line = lines[comment.line - 1];
                const beforeComment = line.substring(0, comment.startChar).trimEnd();
                const afterComment = line.substring(comment.endChar);
                if (beforeComment.length === 0 && afterComment.trim().length === 0) {
                    lines.splice(comment.line - 1, 1);
                }
                else {
                    lines[comment.line - 1] = beforeComment + afterComment;
                }
            }
            else {
                const commentLines = comment.text.split('\n');
                const startLine = comment.line - 1;
                const endLine = startLine + commentLines.length - 1;
                const firstLine = lines[startLine];
                const lastLine = lines[endLine];
                const beforeComment = firstLine.substring(0, comment.startChar);
                const afterComment = lastLine.substring(comment.endChar);
                if (beforeComment.trim().length === 0 && afterComment.trim().length === 0) {
                    lines.splice(startLine, commentLines.length);
                }
                else {
                    lines[startLine] = beforeComment + afterComment;
                    if (commentLines.length > 1) {
                        lines.splice(startLine + 1, commentLines.length - 1);
                    }
                }
            }
            fs.writeFileSync(comment.filePath, lines.join('\n'), 'utf-8');
            return true;
        }
        catch {
            return false;
        }
    }
}
exports.CommentParser = CommentParser;
//# sourceMappingURL=commentParser.js.map