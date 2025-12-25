import * as vscode from 'vscode';
import * as path from 'path';
import { Comment } from './commentParser';
import { CommentTreeProvider, CommentTreeItem } from './treeProvider';
import { CommentEditorPanel } from './commentEditorPanel';

export function registerCommands(context: vscode.ExtensionContext, treeProvider: CommentTreeProvider): void {
    // Refresh command
    const refreshCommand = vscode.commands.registerCommand('birtana.refresh', () => {
        treeProvider.refresh();
        vscode.window.showInformationMessage('Comments refreshed');
    });

    // Go to comment command
    const goToCommentCommand = vscode.commands.registerCommand('birtana.goToComment', async (comment: Comment) => {
        if (!comment || !comment.filePath) {
            return;
        }

        const document = await vscode.workspace.openTextDocument(comment.filePath);
        const editor = await vscode.window.showTextDocument(document);

        const position = new vscode.Position(comment.line - 1, comment.startChar);
        const endPosition = new vscode.Position(comment.line - 1, comment.endChar);

        editor.selection = new vscode.Selection(position, endPosition);
        editor.revealRange(
            new vscode.Range(position, endPosition),
            vscode.TextEditorRevealType.InCenter
        );
    });

    // Delete single comment command
    const deleteCommentCommand = vscode.commands.registerCommand('birtana.deleteComment', async (item: CommentTreeItem) => {
        if (!item || !item.comment) {
            return;
        }

        const confirm = await vscode.window.showWarningMessage(
            'Are you sure you want to delete this comment?',
            { modal: true },
            'Delete'
        );

        if (confirm !== 'Delete') {
            return;
        }

        const parser = treeProvider.getParser();
        if (!parser) {
            vscode.window.showErrorMessage('Parser not initialized');
            return;
        }

        const success = parser.removeComment(item.comment);

        if (success) {
            vscode.window.showInformationMessage('Comment deleted');
            treeProvider.refresh();
        } else {
            vscode.window.showErrorMessage('Failed to delete comment');
        }
    });

    // Delete all comments in file command
    const deleteFileCommentsCommand = vscode.commands.registerCommand('birtana.deleteFileComments', async (item: CommentTreeItem) => {
        if (!item || !item.filePath) {
            return;
        }

        const confirm = await vscode.window.showWarningMessage(
            `Are you sure you want to delete all comments in this file?`,
            { modal: true },
            'Delete All'
        );

        if (confirm !== 'Delete All') {
            return;
        }

        const parser = treeProvider.getParser();
        if (!parser) {
            vscode.window.showErrorMessage('Parser not initialized');
            return;
        }

        const success = parser.removeAllCommentsInFile(item.filePath);

        if (success) {
            vscode.window.showInformationMessage('All comments in file deleted');
            treeProvider.refresh();
        } else {
            vscode.window.showErrorMessage('Failed to delete comments');
        }
    });

    // Delete all comments in folder command
    const deleteFolderCommentsCommand = vscode.commands.registerCommand('birtana.deleteFolderComments', async (item: CommentTreeItem) => {
        if (!item || !item.folderPath) {
            return;
        }

        const files = treeProvider.getFilesInFolder(item.folderPath);
        const fileComments = treeProvider.getFileComments();

        let totalComments = 0;
        for (const filePath of files) {
            const fc = fileComments.find(f => f.filePath === filePath);
            if (fc) {
                totalComments += fc.comments.length;
            }
        }

        const folderName = path.basename(item.folderPath);

        const confirm = await vscode.window.showWarningMessage(
            `Are you sure you want to delete all ${totalComments} comments in folder "${folderName}" (${files.length} files)?`,
            { modal: true },
            'Delete All'
        );

        if (confirm !== 'Delete All') {
            return;
        }

        const parser = treeProvider.getParser();
        if (!parser) {
            vscode.window.showErrorMessage('Parser not initialized');
            return;
        }

        let deletedCount = 0;
        for (const filePath of files) {
            if (parser.removeAllCommentsInFile(filePath)) {
                const fc = fileComments.find(f => f.filePath === filePath);
                if (fc) {
                    deletedCount += fc.comments.length;
                }
            }
        }

        vscode.window.showInformationMessage(`Deleted ${deletedCount} comments from ${files.length} files in "${folderName}"`);
        treeProvider.refresh();
    });

    // Delete all comments in project command
    const deleteAllCommentsCommand = vscode.commands.registerCommand('birtana.deleteAllComments', async () => {
        const fileComments = treeProvider.getFileComments();
        const totalComments = fileComments.reduce((sum, fc) => sum + fc.comments.length, 0);

        if (totalComments === 0) {
            vscode.window.showInformationMessage('No comments to delete');
            return;
        }

        const confirm = await vscode.window.showWarningMessage(
            `Are you sure you want to delete ALL ${totalComments} comments in ${fileComments.length} files? This action cannot be undone.`,
            { modal: true },
            'Delete All'
        );

        if (confirm !== 'Delete All') {
            return;
        }

        const parser = treeProvider.getParser();
        if (!parser) {
            vscode.window.showErrorMessage('Parser not initialized');
            return;
        }

        let deletedCount = 0;

        for (const fc of fileComments) {
            if (parser.removeAllCommentsInFile(fc.filePath)) {
                deletedCount += fc.comments.length;
            }
        }

        vscode.window.showInformationMessage(`Deleted ${deletedCount} comments from ${fileComments.length} files`);
        treeProvider.refresh();
    });

    // Open comment editor panel
    const openEditorCommand = vscode.commands.registerCommand('birtana.openEditor', () => {
        CommentEditorPanel.createOrShow(context.extensionUri, treeProvider);
    });

    // Edit folder comments
    const editFolderCommentsCommand = vscode.commands.registerCommand('birtana.editFolderComments', (item: CommentTreeItem) => {
        if (!item || !item.folderPath) {
            return;
        }
        CommentEditorPanel.createOrShow(context.extensionUri, treeProvider, item.folderPath);
    });

    // Edit file comments
    const editFileCommentsCommand = vscode.commands.registerCommand('birtana.editFileComments', (item: CommentTreeItem) => {
        if (!item || !item.filePath) {
            return;
        }
        // Use parent folder for single file
        const folderPath = path.dirname(item.filePath);
        CommentEditorPanel.createOrShow(context.extensionUri, treeProvider, folderPath);
    });

    context.subscriptions.push(
        refreshCommand,
        goToCommentCommand,
        deleteCommentCommand,
        deleteFileCommentsCommand,
        deleteFolderCommentsCommand,
        deleteAllCommentsCommand,
        openEditorCommand,
        editFolderCommentsCommand,
        editFileCommentsCommand
    );
}
