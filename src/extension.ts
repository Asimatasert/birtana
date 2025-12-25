import * as vscode from 'vscode';
import { CommentTreeProvider } from './treeProvider';
import { registerCommands } from './commands';

export function activate(context: vscode.ExtensionContext) {
    console.log('Birtana extension is now active');

    // Create tree data provider
    const treeProvider = new CommentTreeProvider();

    // Register tree view
    const treeView = vscode.window.createTreeView('birtanaComments', {
        treeDataProvider: treeProvider,
        showCollapseAll: true
    });

    // Register all commands
    registerCommands(context, treeProvider);

    // Watch for file changes to auto-refresh
    const fileWatcher = vscode.workspace.createFileSystemWatcher('**/*');

    fileWatcher.onDidChange(() => {
        treeProvider.refresh();
    });

    fileWatcher.onDidCreate(() => {
        treeProvider.refresh();
    });

    fileWatcher.onDidDelete(() => {
        treeProvider.refresh();
    });

    context.subscriptions.push(treeView, fileWatcher);

    // Initial scan
    treeProvider.refresh();
}

export function deactivate() {
    console.log('Birtana extension deactivated');
}
