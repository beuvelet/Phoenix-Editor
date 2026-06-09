import * as vscode from 'vscode';
import { PhoenixAIConfig, ChatMessage, PhoenixAIResponse } from './types';

export class PhoenixAIProvider {
    private config: PhoenixAIConfig;

    constructor(config: PhoenixAIConfig) {
        this.config = config;
    }

    async sendMessage(messages: ChatMessage[]): Promise<AsyncGenerator<PhoenixAIResponse>> {
        const { provider, apiKey, endpoint, model } = this.config;
        
        console.log(`[Phoenix AI] Sending request to ${provider} using model ${model}...`);

        if (provider === 'ollama') {
            return this.callOllama(messages);
        } else if (provider === 'openrouter') {
            return this.callOpenRouter(messages, apiKey, endpoint);
        } else if (provider === 'nvidia') {
            return this.callNvidia(messages, apiKey, endpoint);
        } else if (provider === 'opencode') {
            return this.callOpenCode(messages, apiKey, endpoint);
        } else if (provider === 'google') {
            return this.callGoogle(messages, apiKey, endpoint);
        } else {
            throw new Error('Unsupported provider selected in Phoenix settings.');
        }
    }

    async getAvailableModels(): Promise<ModelInfo[]> {
        const { provider, apiKey, endpoint } = this.config;
        
        console.log(`[Phoenix AI] Fetching models for ${provider}...`);

        if (provider === 'ollama') {
            return this.fetchOllamaModels();
        } else if (provider === 'openrouter') {
            return this.fetchOpenRouterModels(apiKey, endpoint);
        } else if (provider === 'nvidia') {
            return this.fetchNvidiaModels(apiKey, endpoint);
        } else if (provider === 'opencode') {
            return this.fetchOpenCodeModels(apiKey, endpoint);
        } else if (provider === 'google') {
            return this.fetchGoogleModels(apiKey, endpoint);
        }
        
        return [];
    }

    private async fetchOllamaModels(): Promise<ModelInfo[]> {
        const response = await fetch(`${this.config.endpoint}/api/tags`);
        const data = await response.json();
        return data.models.map((m: any) => ({ id: m.name }));
    }

    private async fetchGoogleModels(apiKey: string, endpoint: string): Promise<ModelInfo[]> {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const data = await response.json();
        return data.models.map((m: any) => ({ id: m.name, name: m.displayName }));
    }

    private async fetchOpenCodeModels(apiKey: string, endpoint: string): Promise<ModelInfo[]> {
        const response = await fetch(endpoint || 'https://api.opencode.zen/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        const data = await response.json();
        return data.data.map((m: any) => ({ id: m.id, name: m.name }));
    }

    private async fetchOpenRouterModels(apiKey: string, endpoint: string): Promise<ModelInfo[]> {
        const response = await fetch(endpoint || 'https://openrouter.ai/api/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        const data = await response.json();
        return data.data.map((m: any) => ({ id: m.id, name: m.name }));
    }

    private async fetchNvidiaModels(apiKey: string, endpoint: string): Promise<ModelInfo[]> {
        const response = await fetch(endpoint || 'https://integrate.api.nvidia.com/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        const data = await response.json();
        return data.data.map((m: any) => ({ id: m.id, name: m.name }));
    }

    private async *callOllama(messages: ChatMessage[]): AsyncGenerator<PhoenixAIResponse> {
        const response = await fetch(`${this.config.endpoint}/api/chat`, {
            method: 'POST',
            body: JSON.stringify({
                model: this.config.model,
                messages: messages.map(m => ({ role: m.role, content: m.content })),
                stream: true
            })
        });

        const reader = response.body?.getReader();
        if (!reader) throw new Error('Failed to read Ollama stream');

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = new TextDecoder().decode(value);
            const lines = chunk.split('\n');
            
            for (const line of lines) {
                if (!line.trim()) continue;
                try {
                    const json = JSON.parse(line);
                    yield { text: json.message.content, done: json.done };
                } catch (e) {
                    console.error('Error parsing Ollama chunk', e);
                }
            }
        }
    }

    private async *callOpenRouter(messages: ChatMessage[], apiKey: string, endpoint: string): AsyncGenerator<PhoenixAIResponse> {
        const response = await fetch(endpoint || 'https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: this.config.model,
                messages: messages.map(m => ({ role: m.role, content: m.content })),
                stream: true
            })
        });

        const reader = response.body?.getReader();
        if (!reader) throw new Error('Failed to read OpenRouter stream');

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = new TextDecoder().decode(value);
            const lines = chunk.split('\n');
            
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') return;
                    try {
                        const json = JSON.parse(data);
                        yield { text: json.choices[0]?.delta?.content || '', done: false };
                    } catch (e) {
                        console.error('Error parsing OpenRouter chunk', e);
                    }
                }
            }
        }
    }

    private async *callNvidia(messages: ChatMessage[], apiKey: string, endpoint: string): AsyncGenerator<PhoenixAIResponse> {
        // Implementation similaire à OpenRouter avec les spécificités de NVIDIA NIM
        return this.callOpenRouter(messages, apiKey, endpoint); 
    }

    private async *callOpenCode(messages: ChatMessage[], apiKey: string, endpoint: string): AsyncGenerator<PhoenixAIResponse> {
        const response = await fetch(endpoint || 'https://api.opencode.zen/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: this.config.model,
                messages: messages.map(m => ({ role: m.role, content: m.content })),
                stream: true
            })
        });

        const reader = response.body?.getReader();
        if (!reader) throw new Error('Failed to read OpenCode stream');

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = new TextDecoder().decode(value);
            const lines = chunk.split('\n');
            
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') return;
                    try {
                        const json = JSON.parse(data);
                        yield { text: json.choices[0]?.delta?.content || '', done: false };
                    } catch (e) {
                        console.error('Error parsing OpenCode chunk', e);
                    }
                }
            }
        }
    }

    private async *callGoogle(messages: ChatMessage[], apiKey: string, endpoint: string): AsyncGenerator<PhoenixAIResponse> {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.config.model}:streamGenerateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: messages.map(m => ({
                    role: m.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: m.content }]
                }))
            })
        });

        const reader = response.body?.getReader();
        if (!reader) throw new Error('Failed to read Google AI stream');

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = new TextDecoder().decode(value);
            try {
                const json = JSON.parse(chunk);
                if (json.candidates && json.candidates[0]?.content?.parts[0]?.text) {
                    yield { text: json.candidates[0].content.parts[0].text, done: false };
                }
            } catch (e) {
                console.error('Error parsing Google AI chunk', e);
            }
        }
    }
}
