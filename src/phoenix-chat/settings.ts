import * as vscode from 'vscode';
import { PhoenixAIConfig } from './types';

export class PhoenixSettingsManager {
    private static readonly SETTINGS_PREFIX = 'phoenixAI.';

    static getConfiguration(): PhoenixAIConfig {
        const config = vscode.workspace.getConfiguration('phoenixAI');
        return {
            provider: config.get<string>('provider', 'ollama') as any,
            apiKey: config.get<string>('apiKey', ''),
            endpoint: config.get<string>('endpoint', 'http://localhost:11434'),
            model: config.get<string>('model', 'llama3'),
            temperature: config.get<number>('temperature', 0.7),
            maxTokens: config.get<number>('maxTokens', 2048),
            systemPrompt: config.get<string>('systemPrompt', 'You are Phoenix AI, a sovereign and powerful coding assistant integrated into the Phoenix Editor.')
        };
    }

    static updateSetting(key: string, value: any) {
        const config = vscode.workspace.getConfiguration('phoenixAI');
        config.update(key, value, vscode.ConfigurationTarget.Global);
    }
}
