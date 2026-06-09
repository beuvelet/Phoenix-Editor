export interface PhoenixAIConfig {
    provider: 'ollama' | 'openrouter' | 'nvidia' | 'opencode' | 'custom';
    apiKey: string;
    endpoint: string;
    model: string;
    temperature: number;
    maxTokens: number;
    systemPrompt: string;
}

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
}

export interface PhoenixAIResponse {
    text: string;
    done: boolean;
    usage?: {
        promptTokens: number;
        completionTokens: number;
    };
}
