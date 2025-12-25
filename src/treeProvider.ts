import * as vscode from 'vscode';
import * as path from 'path';
import { CommentParser, FileComments, Comment } from './commentParser';

export type TreeItemType = 'folder' | 'file' | 'comment';

export class CommentTreeItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly itemType: TreeItemType,
        public readonly filePath?: string,
        public readonly folderPath?: string,
        public readonly comment?: Comment,
        public readonly commentCount?: number
    ) {
        super(label, collapsibleState);

        if (itemType === 'folder') {
            this.contextValue = 'folder';
            this.iconPath = vscode.ThemeIcon.Folder;
            this.description = `${commentCount} comment${commentCount !== 1 ? 's' : ''}`;
            this.tooltip = folderPath;
        } else if (itemType === 'file') {
            this.contextValue = 'file';
            this.iconPath = vscode.ThemeIcon.File;
            this.description = `${commentCount} comment${commentCount !== 1 ? 's' : ''}`;
            this.tooltip = filePath;
        } else if (itemType === 'comment' && comment) {
            this.contextValue = 'comment';
            this.iconPath = new vscode.ThemeIcon('comment');
            this.description = `Line ${comment.line}`;
            this.tooltip = comment.text;

            this.command = {
                command: 'birtana.goToComment',
                title: 'Go to Comment',
                arguments: [comment]
            };
        }
    }
}

interface FolderNode {
    name: string;
    fullPath: string;
    files: FileComments[];
    subfolders: Map<string, FolderNode>;
    totalComments: number;
}

export class CommentTreeProvider implements vscode.TreeDataProvider<CommentTreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<CommentTreeItem | undefined | null | void> = new vscode.EventEmitter<CommentTreeItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<CommentTreeItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private parser: CommentParser | null = null;
    private fileComments: FileComments[] = [];
    private folderTree: FolderNode | null = null;
    private workspaceRoot: string | undefined;

    constructor() {
        this.workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (this.workspaceRoot) {
            this.parser = new CommentParser(this.workspaceRoot);
        }
    }

    refresh(): void {
        if (this.workspaceRoot) {
            this.parser = new CommentParser(this.workspaceRoot);
        }
        this.folderTree = null;
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: CommentTreeItem): vscode.TreeItem {
        return element;
    }

    private buildFolderTree(fileComments: FileComments[]): FolderNode {
        const root: FolderNode = {
            name: path.basename(this.workspaceRoot!),
            fullPath: this.workspaceRoot!,
            files: [],
            subfolders: new Map(),
            totalComments: 0
        };

        for (const fc of fileComments) {
            const relativePath = path.relative(this.workspaceRoot!, fc.filePath);
            const parts = relativePath.split(path.sep);

            let currentNode = root;

            // Navigate/create folder structure
            for (let i = 0; i < parts.length - 1; i++) {
                const folderName = parts[i];
                if (!currentNode.subfolders.has(folderName)) {
                    const folderPath = path.join(this.workspaceRoot!, ...parts.slice(0, i + 1));
                    currentNode.subfolders.set(folderName, {
                        name: folderName,
                        fullPath: folderPath,
                        files: [],
                        subfolders: new Map(),
                        totalComments: 0
                    });
                }
                currentNode = currentNode.subfolders.get(folderName)!;
            }

            // Add file to current folder
            currentNode.files.push(fc);
        }

        // Calculate total comments for each folder
        this.calculateTotalComments(root);

        return root;
    }

    private calculateTotalComments(node: FolderNode): number {
        let total = 0;

        // Count comments in files
        for (const file of node.files) {
            total += file.comments.length;
        }

        // Count comments in subfolders
        for (const subfolder of node.subfolders.values()) {
            total += this.calculateTotalComments(subfolder);
        }

        node.totalComments = total;
        return total;
    }

    private getFolderNode(folderPath: string): FolderNode | null {
        if (!this.folderTree || !this.workspaceRoot) return null;

        if (folderPath === this.workspaceRoot) {
            return this.folderTree;
        }

        const relativePath = path.relative(this.workspaceRoot, folderPath);
        const parts = relativePath.split(path.sep);

        let currentNode = this.folderTree;
        for (const part of parts) {
            if (currentNode.subfolders.has(part)) {
                currentNode = currentNode.subfolders.get(part)!;
            } else {
                return null;
            }
        }

        return currentNode;
    }

    async getChildren(element?: CommentTreeItem): Promise<CommentTreeItem[]> {
        if (!this.workspaceRoot || !this.parser) {
            vscode.window.showInformationMessage('No workspace folder open');
            return [];
        }

        // Root level - build tree and show top-level items
        if (!element) {
            this.fileComments = await this.parser.scanWorkspace();

            if (this.fileComments.length === 0) {
                return [new CommentTreeItem(
                    'No comments found',
                    vscode.TreeItemCollapsibleState.None,
                    'comment'
                )];
            }

            this.folderTree = this.buildFolderTree(this.fileComments);

            return this.getFolderChildren(this.folderTree);
        }

        // Folder level - show subfolders and files
        if (element.itemType === 'folder' && element.folderPath) {
            const folderNode = this.getFolderNode(element.folderPath);
            if (folderNode) {
                return this.getFolderChildren(folderNode);
            }
            return [];
        }

        // File level - show comments
        if (element.itemType === 'file' && element.filePath) {
            const fileComment = this.fileComments.find(fc => fc.filePath === element.filePath);

            if (!fileComment) {
                return [];
            }

            return fileComment.comments.map(comment => {
                let displayText = comment.text;
                if (displayText.length > 50) {
                    displayText = displayText.substring(0, 47) + '...';
                }
                displayText = displayText.replace(/\n/g, ' ');

                return new CommentTreeItem(
                    displayText,
                    vscode.TreeItemCollapsibleState.None,
                    'comment',
                    element.filePath,
                    undefined,
                    comment
                );
            });
        }

        return [];
    }

    private getFolderChildren(folderNode: FolderNode): CommentTreeItem[] {
        const items: CommentTreeItem[] = [];

        // Add subfolders first
        const sortedFolders = Array.from(folderNode.subfolders.values())
            .sort((a, b) => a.name.localeCompare(b.name));

        for (const subfolder of sortedFolders) {
            items.push(new CommentTreeItem(
                subfolder.name,
                vscode.TreeItemCollapsibleState.Collapsed,
                'folder',
                undefined,
                subfolder.fullPath,
                undefined,
                subfolder.totalComments
            ));
        }

        // Add files
        const sortedFiles = [...folderNode.files]
            .sort((a, b) => path.basename(a.filePath).localeCompare(path.basename(b.filePath)));

        for (const file of sortedFiles) {
            items.push(new CommentTreeItem(
                path.basename(file.filePath),
                vscode.TreeItemCollapsibleState.Collapsed,
                'file',
                file.filePath,
                undefined,
                undefined,
                file.comments.length
            ));
        }

        return items;
    }

    getParser(): CommentParser | null {
        return this.parser;
    }

    getFileComments(): FileComments[] {
        return this.fileComments;
    }

    getWorkspaceRoot(): string | undefined {
        return this.workspaceRoot;
    }

    getFilesInFolder(folderPath: string): string[] {
        const files: string[] = [];

        for (const fc of this.fileComments) {
            if (fc.filePath.startsWith(folderPath + path.sep) || fc.filePath === folderPath) {
                files.push(fc.filePath);
            }
        }

        return files;
    }
}
