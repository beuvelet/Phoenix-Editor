export type AgentRole = 'architect' | 'coder' | 'reviewer' | 'security' | 'devops' | 'manager' | 'custom';

export interface AgentConfig {
    id: string;
    name: string;
    role: AgentRole;
    llmModel: string;
    skills: string[];
    tools: string[];
    systemPrompt: string;
    memoryLimit: number;
}

export interface Skill {
    id: string;
    name: string;
    description: string;
    execute: (input: any, context: NexusContext) => Promise<any>;
}

export interface Tool {
    id: string;
    name: string;
    description: string;
    command: string;
}

export interface Edge {
    id: string;
    sourceAgentId: string;
    targetAgentId: string;
    condition?: string;
}

export interface Workflow {
    id: string;
    name: string;
    startNodeId: string;
    agents: Map<string, AgentConfig>;
    edges: Edge[];
    executionMode: 'individual' | 'group' | 'goal';
    globalContext: any;
}

export interface NexusContext {
    workflowId: string;
    currentAgentId: string;
    sharedMemory: Map<string, any>;
    executionHistory: any[];
    editorState: any;
}
