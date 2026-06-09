import * as vscode from 'vscode';
import { Workflow, AgentConfig, NexusContext, Edge } from './types';
import { PhoenixAIProvider } from '../phoenix-chat/provider';
import { PhoenixSettingsManager } from '../phoenix-chat/settings';

export class NexusEngine {
    private activeWorkflows: Map<string, Workflow> = new Map();

    constructor() {}

    async executeWorkflow(workflowId: string, initialInput: any) {
        const workflow = this.activeWorkflows.get(workflowId);
        if (!workflow) throw new Error(`Workflow ${workflowId} not found`);

        console.log(`[Phoenix Nexus] Starting workflow: ${workflow.name} in ${workflow.executionMode} mode`);

        const context: NexusContext = {
            workflowId: workflow.id,
            currentAgentId: workflow.startNodeId,
            sharedMemory: new Map(),
            executionHistory: [],
            editorState: {} // To be populated with active editor content
        };

        return await this.processNode(workflow, context, initialInput);
    }

    private async processNode(workflow: Workflow, context: NexusContext, input: any) {
        const agent = workflow.agents.get(context.currentAgentId);
        if (!agent) throw new Error(`Agent ${context.currentAgentId} not found in workflow`);

        console.log(`[Phoenix Nexus] Agent ${agent.name} (${agent.role}) is processing...`);

        // 1. Setup AI Provider based on agent's LLM choice
        const config = PhoenixSettingsManager.getConfiguration();
        // Override model for this specific agent
        config.model = agent.llmModel;
        const provider = new PhoenixAIProvider(config);

        // 2. Construct Prompt with Skills and Tools context
        const prompt = this.buildAgentPrompt(agent, input, context);

        // 3. Execute AI call
        const stream = await provider.sendMessage([{ 
            role: 'system', 
            content: agent.systemPrompt, 
            timestamp: new Date() 
        }, { 
            role: 'user', 
            content: prompt, 
            timestamp: new Date() 
        }]);

        let finalResponse = '';
        for await (const chunk of stream) {
            finalResponse += chunk.text;
        }

        // 4. Update Shared Memory
        context.sharedMemory.set(agent.id, finalResponse);
        context.executionHistory.push({ agentId: agent.id, response: finalResponse });

        // 5. Determine Next Node (Edge traversal)
        const edge = workflow.edges.find(e => e.sourceAgentId === agent.id);
        if (edge) {
            context.currentAgentId = edge.targetAgentId;
            return await this.processNode(workflow, context, finalResponse);
        }

        return finalResponse;
    }

    private buildAgentPrompt(agent: AgentConfig, input: any, context: NexusContext): string {
        return `
            Current Task: ${input}
            Your Role: ${agent.role}
            Available Skills: ${agent.skills.join(', ')}
            Available Tools: ${agent.tools.join(', ')}
            Shared Memory: ${JSON.stringify(Array.from(context.sharedMemory.entries()))}
            
            Please provide your expert analysis and output.
        `;
    }

    public registerWorkflow(workflow: Workflow) {
        this.activeWorkflows.set(workflow.id, workflow);
    }
}
