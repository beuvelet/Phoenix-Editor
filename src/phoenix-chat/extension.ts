import * as vscode from 'vscode';
import { PhoenixChatViewProvider } from './webview';
import { PhoenixSettingsManager } from './settings';

export function activate(context: vscode.ExtensionContext) {
    // Register Chat View
    const chatViewProvider = new PhoenixChatViewProvider(context.extensionUri);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(PhoenixChatViewProvider.viewType, chatViewProvider)
    );

    // Register Settings Command
    context.subscriptions.push(
        vscode.commands.registerCommand('phoenix-chat.openSettings', () => {
            const panel = vscode.window.createWebviewPanel(
                'phoenixSettings',
                'Paramètres Phoenix AI',
                vscode.ViewColumn.One,
                { enableScripts: true }
            );

            const fs = require('fs');
            const path = require('path');
            const htmlContent = fs.readFileSync(path.join(context.extensionUri.fsPath, 'ui', 'settings.html'), 'utf8');
            panel.webview.html = htmlContent;

            panel.webview.onDidReceiveMessage(async data => {
                if (data.command === 'saveSettings') {
                    Object.entries(data.settings).forEach(([key, value]) => {
                        PhoenixSettingsManager.updateSetting(key, value);
                    });
                    vscode.window.showInformationMessage('Paramètres Phoenix AI enregistrés !');
                } else if (data.command === 'refreshModels') {
                    const config = PhoenixSettingsManager.getConfiguration();
                    const provider = new PhoenixAIProvider(config);
                    try {
                        const models = await provider.getAvailableModels();
                        panel.webview.postMessage({ command: 'updateModels', models });
                    } catch (err: any) {
                        vscode.window.showErrorMessage(`Erreur lors de la récupération des modèles : ${err.message}`);
                    }
                }
            });

            // Send current settings to webview
            panel.webview.postMessage({
                settings: PhoenixSettingsManager.getConfiguration()
            });
        })
    );
}
