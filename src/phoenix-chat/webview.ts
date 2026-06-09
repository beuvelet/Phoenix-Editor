import * as vscode from 'vscode';
import { PhoenixAIProvider } from './provider';
import { PhoenixSettingsManager } from './settings';
import { ChatMessage } from './types';
import * as path from 'path';

export class PhoenixChatViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'phoenix-chat-view';
    private _view?: vscode.WebviewView;

    constructor(private readonly _extensionUri: vscode.Uri) {}

    public resolveWebviewView(webviewView: vscode.WebviewView) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.command) {
                case 'sendMessage':
                    await this.handleSendMessage(data.text);
                    break;
                case 'openSettings':
                    vscode.commands.executeCommand('phoenix-chat.openSettings');
                    break;
            }
        });
    }

    private async handleSendMessage(text: string) {
        if (!this._view) return;

        const config = PhoenixSettingsManager.getConfiguration();
        const provider = new PhoenixAIProvider(config);
        
        // Simple context: current active editor text
        const activeEditor = vscode.window.activeTextEditor;
        let context = '';
        if (activeEditor) {
            const selection = activeEditor.document.getText(activeEditor.selection);
            context = selection ? `Selected code:\n${selection}` : `Active file content:\n${activeEditor.document.getText()}`;
        }

        const messages: ChatMessage[] = [
            { role: 'system', content: config.systemPrompt, timestamp: new Date() },
            { role: 'user', content: `${context}\n\nUser Question: ${text}`, timestamp: new Date() }
        ];

        try {
            const stream = await provider.sendMessage(messages);
            let fullResponse = '';
            
            for await (const chunk of stream) {
                fullResponse += chunk.text;
                this._view.webview.postMessage({
                    role: 'assistant',
                    content: chunk.text // In a real implementation, we'd handle streaming updates to the same message
                });
            }
        } catch (err: any) {
            this._view.webview.postMessage({
                role: 'assistant',
                content: `**Erreur :** ${err.message}`
            });
        }
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        const uri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'ui', 'chat.html'));
        // Since we can't easily read the file and inject it into the HTML string here without fs, 
        // we'll use a helper to read the file content.
        // For this implementation, I'll assume the HTML is loaded via the URI or injected.
        // To make it work immediately, I'll read the file content.
        const fs = require('fs');
        const htmlContent = fs.readFileSync(path.join(this._extensionUri.fsPath, 'ui', 'chat.html'), 'utf8');
        return htmlContent;
    }
}
