import * as vscode from 'vscode';
import { Tool } from './types';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

export class PhoenixToolRegistry {
    private tools: Map<string, Tool> = new Map();

    constructor() {
        this.registerDefaultTools();
    }

    private registerDefaultTools() {
        this.registerTool({
            id: 'git_status',
            name: 'Git Status',
            description: 'Récupère l\'état actuel du dépôt git.',
            command: 'git status'
        });

        this.registerTool({
            id: 'npm_list',
            name: 'NPM List',
            description: 'Liste les dépendances installées.',
            command: 'npm list --depth=0'
        });

        this.registerTool({
            id: 'ls_dir',
            name: 'List Directory',
            description: 'Liste le contenu d\'un répertoire.',
            command: 'ls -la'
        });
    }

    public registerTool(tool: Tool) {
        this.tools.set(tool.id, tool);
    }

    public async executeTool(toolId: string, args: string = ''): Promise<string> {
        const tool = this.tools.get(toolId);
        if (!tool) throw new Error(`Tool ${toolId} not found`);

        try {
            const fullCommand = `${tool.command} ${args}`;
            const { stdout, stderr } = await execPromise(fullCommand);
            return stdout || stderr;
        } catch (e: any) {
            return `Erreur d'exécution de l'outil ${tool.name}: ${e.message}`;
        }
    }

    public getAllTools(): Tool[] {
        return Array.from(this.tools.values());
    }
}
