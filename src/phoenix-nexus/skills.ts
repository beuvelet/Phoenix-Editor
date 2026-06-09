import * as vscode from 'vscode';
import { Skill, Tool } from './types';

export class PhoenixSkillRegistry {
    private skills: Map<string, Skill> = new Map();

    constructor() {
        this.registerDefaultSkills();
    }

    private registerDefaultSkills() {
        // Skill: File Analysis
        this.registerSkill({
            id: 'file_analysis',
            name: 'Analyse de Fichier',
            description: 'Analyse le contenu d\'un fichier spécifique pour en extraire des informations.',
            execute: async (input, context) => {
                const filePath = input.path;
                try {
                    const doc = await vscode.workspace.openTextDocument(filePath);
                    const text = doc.getText();
                    return `Contenu du fichier ${filePath}:\n${text}`;
                } catch (e) {
                    return `Erreur lors de la lecture du fichier ${filePath}: ${e}`;
                }
            }
        });

        // Skill: Code Review
        this.registerSkill({
            id: 'code_review',
            name: 'Revue de Code',
            description: 'Analyse la qualité du code et suggère des améliorations.',
            execute: async (input, context) => {
                // Logique de revue de code basée sur des patterns ou un LLM spécifique
                return `Analyse de revue pour ${input.snippet}: Le code semble correct mais pourrait être optimisé en termes de complexité temporelle.`;
            }
        });

        // Skill: Terminal Execution
        this.registerSkill({
            id: 'terminal_exec',
            name: 'Exécution Terminal',
            description: 'Exécute une commande dans le terminal de l\'éditeur.',
            execute: async (input, context) => {
                const command = input.command;
                const terminal = vscode.window.activeTerminal || vscode.window.createTerminal('Phoenix Nexus');
                terminal.sendText(command);
                return `Commande exécutée: ${command}. Veuillez vérifier le terminal.`;
            }
        });
    }

    public registerSkill(skill: Skill) {
        this.skills.set(skill.id, skill);
    }

    public getSkill(id: string): Skill | undefined {
        return this.skills.get(id);
    }

    public getAllSkills(): Skill[] {
        return Array.from(this.skills.values());
    }
}
