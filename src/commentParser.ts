import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import ignore, { Ignore } from 'ignore';

export interface Comment {
    text: string;
    line: number;
    startChar: number;
    endChar: number;
    filePath: string;
    type: 'single' | 'multi';
}

export interface FileComments {
    filePath: string;
    comments: Comment[];
}

interface CommentPattern {
    single?: RegExp;
    multiStart?: RegExp;
    multiEnd?: RegExp;
}

const languagePatterns: Record<string, CommentPattern> = {
    // JavaScript, TypeScript, C, C++, Java, Go, Rust, Swift, Kotlin
    'js': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'ts': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'jsx': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*|{\s*\/\*/g,
        multiEnd: /\*\/|\*\/\s*}/g
    },
    'tsx': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*|{\s*\/\*/g,
        multiEnd: /\*\/|\*\/\s*}/g
    },
    'c': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'cpp': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'java': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'go': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'rs': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'swift': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'kt': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'cs': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    // Python, Ruby, Shell, YAML, Perl
    'py': {
        single: /#(.*)$/gm,
        multiStart: /'''/g,
        multiEnd: /'''/g
    },
    'rb': {
        single: /#(.*)$/gm,
        multiStart: /=begin/g,
        multiEnd: /=end/g
    },
    'sh': {
        single: /#(.*)$/gm
    },
    'bash': {
        single: /#(.*)$/gm
    },
    'zsh': {
        single: /#(.*)$/gm
    },
    'yaml': {
        single: /#(.*)$/gm
    },
    'yml': {
        single: /#(.*)$/gm
    },
    'pl': {
        single: /#(.*)$/gm
    },
    'r': {
        single: /#(.*)$/gm
    },
    // HTML, XML, Vue, Svelte
    'html': {
        multiStart: /<!--/g,
        multiEnd: /-->/g
    },
    'xml': {
        multiStart: /<!--/g,
        multiEnd: /-->/g
    },
    'vue': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*|<!--/g,
        multiEnd: /\*\/|-->/g
    },
    'svelte': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*|<!--/g,
        multiEnd: /\*\/|-->/g
    },
    // CSS, SCSS, Less
    'css': {
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'scss': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    'less': {
        single: /\/\/(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    // SQL
    'sql': {
        single: /--(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
    // Lua
    'lua': {
        single: /--(.*)$/gm,
        multiStart: /--\[\[/g,
        multiEnd: /\]\]/g
    },
    // PHP
    'php': {
        single: /\/\/(.*)$|#(.*)$/gm,
        multiStart: /\/\*/g,
        multiEnd: /\*\//g
    },
};

// Extension to language mapping
const extensionMap: Record<string, string> = {
    '.js': 'js',
    '.mjs': 'js',
    '.cjs': 'js',
    '.ts': 'ts',
    '.mts': 'ts',
    '.cts': 'ts',
    '.jsx': 'jsx',
    '.tsx': 'tsx',
    '.c': 'c',
    '.h': 'c',
    '.cpp': 'cpp',
    '.cc': 'cpp',
    '.cxx': 'cpp',
    '.hpp': 'cpp',
    '.java': 'java',
    '.go': 'go',
    '.rs': 'rs',
    '.swift': 'swift',
    '.kt': 'kt',
    '.kts': 'kt',
    '.cs': 'cs',
    '.py': 'py',
    '.pyw': 'py',
    '.rb': 'rb',
    '.sh': 'sh',
    '.bash': 'bash',
    '.zsh': 'zsh',
    '.yaml': 'yaml',
    '.yml': 'yml',
    '.pl': 'pl',
    '.pm': 'pl',
    '.r': 'r',
    '.R': 'r',
    '.html': 'html',
    '.htm': 'html',
    '.xml': 'xml',
    '.vue': 'vue',
    '.svelte': 'svelte',
    '.css': 'css',
    '.scss': 'scss',
    '.sass': 'scss',
    '.less': 'less',
    '.sql': 'sql',
    '.lua': 'lua',
    '.php': 'php',
};

export class CommentParser {
    private ig: Ignore | null = null;
    private workspaceRoot: string;

    constructor(workspaceRoot: string) {
        this.workspaceRoot = workspaceRoot;
        this.loadGitignore();
    }

    private loadGitignore(): void {
        const gitignorePath = path.join(this.workspaceRoot, '.gitignore');
        if (fs.existsSync(gitignorePath)) {
            const gitignoreContent = fs.readFileSync(gitignorePath, 'utf-8');
            this.ig = ignore().add(gitignoreContent);
            // Always ignore common directories
            this.ig.add(['node_modules', '.git', 'dist', 'build', 'out', '.next', '__pycache__', '.vscode']);
        } else {
            this.ig = ignore().add(['node_modules', '.git', 'dist', 'build', 'out', '.next', '__pycache__', '.vscode']);
        }
    }

    private isIgnored(filePath: string): boolean {
        if (!this.ig) return false;
        const relativePath = path.relative(this.workspaceRoot, filePath);
        return this.ig.ignores(relativePath);
    }

    private getLanguage(filePath: string): string | null {
        const ext = path.extname(filePath).toLowerCase();
        return extensionMap[ext] || null;
    }

    public parseFile(filePath: string): Comment[] {
        const comments: Comment[] = [];
        const language = this.getLanguage(filePath);

        if (!language || !languagePatterns[language]) {
            return comments;
        }

        const pattern = languagePatterns[language];
        let content: string;

        try {
            content = fs.readFileSync(filePath, 'utf-8');
        } catch {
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
                    // Check if it's inside a string
                    const beforeMatch = line.substring(0, match.index);
                    if (this.isInsideString(beforeMatch)) {
                        continue;
                    }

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

                            // Check if comment ends on same line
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
                } else {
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
                    } else {
                        commentText += '\n' + line;
                    }
                }
            }
        }

        return comments;
    }

    private isInsideString(text: string): boolean {
        let inSingle = false;
        let inDouble = false;
        let inTemplate = false;

        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const prevChar = i > 0 ? text[i - 1] : '';

            if (prevChar === '\\') continue;

            if (char === "'" && !inDouble && !inTemplate) {
                inSingle = !inSingle;
            } else if (char === '"' && !inSingle && !inTemplate) {
                inDouble = !inDouble;
            } else if (char === '`' && !inSingle && !inDouble) {
                inTemplate = !inTemplate;
            }
        }

        return inSingle || inDouble || inTemplate;
    }

    public async scanWorkspace(): Promise<FileComments[]> {
        const results: FileComments[] = [];

        await this.scanDirectory(this.workspaceRoot, results);

        return results.filter(fc => fc.comments.length > 0);
    }

    private async scanDirectory(dirPath: string, results: FileComments[]): Promise<void> {
        let entries: fs.Dirent[];

        try {
            entries = fs.readdirSync(dirPath, { withFileTypes: true });
        } catch {
            return;
        }

        for (const entry of entries) {
            const fullPath = path.join(dirPath, entry.name);

            if (this.isIgnored(fullPath)) {
                continue;
            }

            if (entry.isDirectory()) {
                await this.scanDirectory(fullPath, results);
            } else if (entry.isFile()) {
                const language = this.getLanguage(fullPath);
                if (language) {
                    const comments = this.parseFile(fullPath);
                    if (comments.length > 0) {
                        results.push({
                            filePath: fullPath,
                            comments
                        });
                    }
                }
            }
        }
    }

    public removeComment(comment: Comment): boolean {
        try {
            const content = fs.readFileSync(comment.filePath, 'utf-8');
            const lines = content.split('\n');

            if (comment.type === 'single') {
                const line = lines[comment.line - 1];
                const beforeComment = line.substring(0, comment.startChar).trimEnd();
                const afterComment = line.substring(comment.endChar);

                if (beforeComment.length === 0 && afterComment.trim().length === 0) {
                    // Remove entire line if only comment
                    lines.splice(comment.line - 1, 1);
                } else {
                    lines[comment.line - 1] = beforeComment + afterComment;
                }
            } else {
                // Multi-line comment removal
                const commentLines = comment.text.split('\n');
                const startLine = comment.line - 1;
                const endLine = startLine + commentLines.length - 1;

                const firstLine = lines[startLine];
                const lastLine = lines[endLine];

                const beforeComment = firstLine.substring(0, comment.startChar);
                const afterComment = lastLine.substring(comment.endChar);

                if (beforeComment.trim().length === 0 && afterComment.trim().length === 0) {
                    // Remove all comment lines
                    lines.splice(startLine, commentLines.length);
                } else {
                    // Keep content around comment
                    lines[startLine] = beforeComment + afterComment;
                    if (commentLines.length > 1) {
                        lines.splice(startLine + 1, commentLines.length - 1);
                    }
                }
            }

            fs.writeFileSync(comment.filePath, lines.join('\n'), 'utf-8');
            return true;
        } catch {
            return false;
        }
    }

    public removeAllCommentsInFile(filePath: string): boolean {
        const comments = this.parseFile(filePath);

        // Sort comments by line number in descending order to avoid index shifts
        comments.sort((a, b) => b.line - a.line);

        for (const comment of comments) {
            this.removeComment(comment);
        }

        return true;
    }
}
