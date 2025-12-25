import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { CommentTreeProvider } from './treeProvider';
import { Comment, FileComments } from './commentParser';

export class CommentEditorPanel {
    public static currentPanel: CommentEditorPanel | undefined;
    public static readonly viewType = 'birtanaCommentEditor';

    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private readonly _treeProvider: CommentTreeProvider;
    private _folderPath: string | undefined;
    private _disposables: vscode.Disposable[] = [];

    public static createOrShow(extensionUri: vscode.Uri, treeProvider: CommentTreeProvider, folderPath?: string) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;

        // If there's already a panel, update it with new folder
        if (CommentEditorPanel.currentPanel) {
            CommentEditorPanel.currentPanel._folderPath = folderPath;
            CommentEditorPanel.currentPanel._panel.reveal(column);
            CommentEditorPanel.currentPanel._update();
            return;
        }

        const title = folderPath
            ? `Comments: ${path.basename(folderPath)}`
            : 'Comment Editor';

        const panel = vscode.window.createWebviewPanel(
            CommentEditorPanel.viewType,
            title,
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [extensionUri]
            }
        );

        CommentEditorPanel.currentPanel = new CommentEditorPanel(panel, extensionUri, treeProvider, folderPath);
    }

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, treeProvider: CommentTreeProvider, folderPath?: string) {
        this._panel = panel;
        this._extensionUri = extensionUri;
        this._treeProvider = treeProvider;
        this._folderPath = folderPath;

        this._update();

        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

        this._panel.webview.onDidReceiveMessage(
            async message => {
                switch (message.command) {
                    case 'goToComment':
                        await this._goToComment(message.comment);
                        break;
                    case 'deleteComment':
                        await this._deleteComment(message.comment);
                        break;
                    case 'editComment':
                        await this._editComment(message.comment, message.newText);
                        break;
                    case 'deleteAllComments':
                        await this._deleteAllComments();
                        break;
                    case 'refresh':
                        this._treeProvider.refresh();
                        setTimeout(() => this._update(), 500);
                        break;
                }
            },
            null,
            this._disposables
        );
    }

    private async _goToComment(comment: Comment) {
        const document = await vscode.workspace.openTextDocument(comment.filePath);
        const editor = await vscode.window.showTextDocument(document, vscode.ViewColumn.One);

        const position = new vscode.Position(comment.line - 1, comment.startChar);
        const endPosition = new vscode.Position(comment.line - 1, comment.endChar);

        editor.selection = new vscode.Selection(position, endPosition);
        editor.revealRange(
            new vscode.Range(position, endPosition),
            vscode.TextEditorRevealType.InCenter
        );
    }

    private async _deleteComment(comment: Comment) {
        const parser = this._treeProvider.getParser();
        if (!parser) return;

        const success = parser.removeComment(comment);
        if (success) {
            vscode.window.showInformationMessage('Comment deleted');
            this._treeProvider.refresh();
            setTimeout(() => this._update(), 500);
        }
    }

    private async _editComment(comment: Comment, newText: string) {
        try {
            const content = fs.readFileSync(comment.filePath, 'utf-8');
            const lines = content.split('\n');

            const line = lines[comment.line - 1];
            const beforeComment = line.substring(0, comment.startChar);
            const afterComment = line.substring(comment.endChar);

            lines[comment.line - 1] = beforeComment + newText + afterComment;

            fs.writeFileSync(comment.filePath, lines.join('\n'), 'utf-8');

            vscode.window.showInformationMessage('Comment updated');
            this._treeProvider.refresh();
            setTimeout(() => this._update(), 500);
        } catch (error) {
            vscode.window.showErrorMessage('Failed to update comment');
        }
    }

    private async _deleteAllComments() {
        const parser = this._treeProvider.getParser();
        if (!parser) return;

        const fileComments = await this._getFilteredComments();
        const totalComments = fileComments.reduce((sum, fc) => sum + fc.comments.length, 0);

        const scopeText = this._folderPath
            ? `in folder "${path.basename(this._folderPath)}"`
            : 'in project';

        const confirm = await vscode.window.showWarningMessage(
            `Delete all ${totalComments} comments ${scopeText}?`,
            { modal: true },
            'Delete All'
        );

        if (confirm !== 'Delete All') return;

        let deletedCount = 0;
        for (const fc of fileComments) {
            if (parser.removeAllCommentsInFile(fc.filePath)) {
                deletedCount += fc.comments.length;
            }
        }

        vscode.window.showInformationMessage(`Deleted ${deletedCount} comments`);
        this._treeProvider.refresh();
        setTimeout(() => this._update(), 500);
    }

    private async _getFilteredComments(): Promise<FileComments[]> {
        const allComments = await this._treeProvider.getParser()?.scanWorkspace() || [];

        if (!this._folderPath) {
            return allComments;
        }

        // Filter by folder path
        return allComments.filter(fc =>
            fc.filePath.startsWith(this._folderPath + path.sep) ||
            fc.filePath === this._folderPath
        );
    }

    private async _update() {
        const fileComments = await this._getFilteredComments();

        // Update panel title
        const title = this._folderPath
            ? `Comments: ${path.basename(this._folderPath)}`
            : 'Comment Editor';
        this._panel.title = title;

        this._panel.webview.html = this._getHtmlForWebview(fileComments);
    }

    private _getHtmlForWebview(fileComments: FileComments[]) {
        const workspaceRoot = this._treeProvider.getWorkspaceRoot() || '';
        const totalComments = fileComments.reduce((sum, fc) => sum + fc.comments.length, 0);

        const scopeText = this._folderPath
            ? path.relative(workspaceRoot, this._folderPath) || path.basename(this._folderPath)
            : 'Project';

        let commentsHtml = '';

        for (const fc of fileComments) {
            const relativePath = this._folderPath
                ? path.relative(this._folderPath, fc.filePath)
                : path.relative(workspaceRoot, fc.filePath);

            commentsHtml += `
                <div class="file-section">
                    <div class="file-header">
                        <span class="file-icon">&#128196;</span>
                        <span class="file-path">${this._escapeHtml(relativePath)}</span>
                        <span class="comment-count">${fc.comments.length} comments</span>
                    </div>
                    <div class="comments-list">
            `;

            for (const comment of fc.comments) {
                const commentJson = JSON.stringify(comment).replace(/"/g, '&quot;');
                commentsHtml += `
                    <div class="comment-item" data-comment="${commentJson}">
                        <div class="comment-header">
                            <span class="line-number">Line ${comment.line}</span>
                            <span class="comment-type ${comment.type}">${comment.type}</span>
                            <div class="comment-actions">
                                <button class="btn btn-go" onclick="goToComment(this)" title="Go to comment">&#128269;</button>
                                <button class="btn btn-delete" onclick="deleteComment(this)" title="Delete comment">&#128465;</button>
                            </div>
                        </div>
                        <div class="comment-text" onclick="editComment(this)" title="Click to edit">
                            <pre>${this._escapeHtml(comment.text)}</pre>
                        </div>
                        <div class="comment-edit-form" style="display: none;">
                            <textarea class="edit-textarea">${this._escapeHtml(comment.text)}</textarea>
                            <div class="edit-actions">
                                <button class="btn btn-save" onclick="saveComment(this)">Save</button>
                                <button class="btn btn-cancel" onclick="cancelEdit(this)">Cancel</button>
                            </div>
                        </div>
                    </div>
                `;
            }

            commentsHtml += `
                    </div>
                </div>
            `;
        }

        if (fileComments.length === 0) {
            commentsHtml = '<div class="no-comments">No comments found</div>';
        }

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Comment Editor</title>
    <style>
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            font-family: var(--vscode-font-family);
            font-size: var(--vscode-font-size);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 20px;
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }

        .header-left h1 {
            font-size: 1.5em;
            font-weight: 600;
        }

        .header-left .scope {
            color: var(--vscode-descriptionForeground);
            font-size: 12px;
            margin-top: 4px;
        }

        .stats {
            color: var(--vscode-descriptionForeground);
        }

        .toolbar {
            display: flex;
            gap: 10px;
            margin-bottom: 20px;
        }

        .btn {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 6px 12px;
            cursor: pointer;
            border-radius: 3px;
            font-size: 13px;
        }

        .btn:hover {
            background-color: var(--vscode-button-hoverBackground);
        }

        .btn-go {
            background-color: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }

        .btn-delete {
            background-color: #c42b1c;
        }

        .btn-danger {
            background-color: #c42b1c;
        }

        .btn-save {
            background-color: #0e7a0d;
        }

        .btn-cancel {
            background-color: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }

        .file-section {
            margin-bottom: 20px;
            border: 1px solid var(--vscode-panel-border);
            border-radius: 5px;
            overflow: hidden;
        }

        .file-header {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 15px;
            background-color: var(--vscode-sideBar-background);
            border-bottom: 1px solid var(--vscode-panel-border);
        }

        .file-icon {
            font-size: 16px;
        }

        .file-path {
            flex: 1;
            font-weight: 500;
            color: var(--vscode-textLink-foreground);
        }

        .comment-count {
            color: var(--vscode-descriptionForeground);
            font-size: 12px;
        }

        .comments-list {
            padding: 10px;
        }

        .comment-item {
            background-color: var(--vscode-input-background);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            margin-bottom: 10px;
            overflow: hidden;
        }

        .comment-item:last-child {
            margin-bottom: 0;
        }

        .comment-header {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 12px;
            background-color: var(--vscode-editor-lineHighlightBackground);
            border-bottom: 1px solid var(--vscode-input-border);
        }

        .line-number {
            font-weight: 600;
            color: var(--vscode-editorLineNumber-foreground);
        }

        .comment-type {
            font-size: 11px;
            padding: 2px 6px;
            border-radius: 3px;
            text-transform: uppercase;
        }

        .comment-type.single {
            background-color: #2d5a27;
            color: #fff;
        }

        .comment-type.multi {
            background-color: #4a4a8a;
            color: #fff;
        }

        .comment-actions {
            margin-left: auto;
            display: flex;
            gap: 5px;
        }

        .comment-actions .btn {
            padding: 4px 8px;
            font-size: 12px;
        }

        .comment-text {
            padding: 12px;
            cursor: pointer;
            transition: background-color 0.15s ease;
            border-radius: 0 0 4px 4px;
        }

        .comment-text:hover {
            background-color: var(--vscode-list-hoverBackground);
        }

        .comment-text:hover::after {
            content: '  ✏️ Click to edit';
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            opacity: 0.7;
        }

        .comment-text pre {
            white-space: pre-wrap;
            word-wrap: break-word;
            font-family: var(--vscode-editor-font-family);
            font-size: var(--vscode-editor-font-size);
            line-height: 1.5;
            color: var(--vscode-editor-foreground);
            display: inline;
        }

        .comment-edit-form {
            padding: 12px;
            border-top: 1px solid var(--vscode-input-border);
        }

        .edit-textarea {
            width: 100%;
            min-height: 80px;
            padding: 10px;
            font-family: var(--vscode-editor-font-family);
            font-size: var(--vscode-editor-font-size);
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 3px;
            resize: vertical;
        }

        .edit-textarea:focus {
            outline: 1px solid var(--vscode-focusBorder);
        }

        .edit-actions {
            display: flex;
            gap: 10px;
            margin-top: 10px;
        }

        .no-comments {
            text-align: center;
            padding: 40px;
            color: var(--vscode-descriptionForeground);
            font-size: 14px;
        }

        .search-box {
            flex: 1;
            padding: 8px 12px;
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 3px;
        }

        .search-box:focus {
            outline: 1px solid var(--vscode-focusBorder);
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="header-left">
            <h1>Comment Editor</h1>
            <div class="scope">${this._escapeHtml(scopeText)}</div>
        </div>
        <div class="stats">${totalComments} comments in ${fileComments.length} files</div>
    </div>

    <div class="toolbar">
        <input type="text" class="search-box" placeholder="Search comments..." oninput="filterComments(this.value)">
        <button class="btn" onclick="refreshComments()">Refresh</button>
        <button class="btn btn-danger" onclick="deleteAllComments()">Delete All</button>
    </div>

    <div id="comments-container">
        ${commentsHtml}
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        function getCommentData(element) {
            const item = element.closest('.comment-item');
            return JSON.parse(item.dataset.comment.replace(/&quot;/g, '"'));
        }

        function goToComment(btn) {
            const comment = getCommentData(btn);
            vscode.postMessage({ command: 'goToComment', comment });
        }

        function deleteComment(btn) {
            if (confirm('Are you sure you want to delete this comment?')) {
                const comment = getCommentData(btn);
                vscode.postMessage({ command: 'deleteComment', comment });
            }
        }

        function editComment(btn) {
            const item = btn.closest('.comment-item');
            const textDiv = item.querySelector('.comment-text');
            const formDiv = item.querySelector('.comment-edit-form');

            textDiv.style.display = 'none';
            formDiv.style.display = 'block';
        }

        function cancelEdit(btn) {
            const item = btn.closest('.comment-item');
            const textDiv = item.querySelector('.comment-text');
            const formDiv = item.querySelector('.comment-edit-form');
            const textarea = item.querySelector('.edit-textarea');
            const comment = getCommentData(btn);

            textarea.value = comment.text;
            textDiv.style.display = 'block';
            formDiv.style.display = 'none';
        }

        function saveComment(btn) {
            const item = btn.closest('.comment-item');
            const textarea = item.querySelector('.edit-textarea');
            const comment = getCommentData(btn);
            const newText = textarea.value;

            vscode.postMessage({ command: 'editComment', comment, newText });
        }

        function refreshComments() {
            vscode.postMessage({ command: 'refresh' });
        }

        function deleteAllComments() {
            vscode.postMessage({ command: 'deleteAllComments' });
        }

        function filterComments(query) {
            const items = document.querySelectorAll('.comment-item');
            const sections = document.querySelectorAll('.file-section');

            query = query.toLowerCase();

            items.forEach(item => {
                const text = item.querySelector('.comment-text pre').textContent.toLowerCase();
                item.style.display = text.includes(query) ? 'block' : 'none';
            });

            sections.forEach(section => {
                const visibleItems = section.querySelectorAll('.comment-item[style="display: block"], .comment-item:not([style])');
                const hasVisible = Array.from(visibleItems).some(item => item.style.display !== 'none');
                section.style.display = hasVisible ? 'block' : 'none';
            });
        }
    </script>
</body>
</html>`;
    }

    private _escapeHtml(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    public dispose() {
        CommentEditorPanel.currentPanel = undefined;

        this._panel.dispose();

        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) {
                x.dispose();
            }
        }
    }
}
