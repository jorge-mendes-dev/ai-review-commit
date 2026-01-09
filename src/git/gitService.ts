import * as vscode from 'vscode';

export interface GitChange {
    uri: vscode.Uri;
    status: number;
}

export class GitService {
    private gitExtension: any;
    private git: any;

    constructor() {
        this.initializeGit();
    }

    private initializeGit() {
        const extension = vscode.extensions.getExtension('vscode.git');
        if (extension) {
            this.gitExtension = extension.exports;
            const gitApi = this.gitExtension.getAPI(1);
            this.git = gitApi;
        }
    }

    async hasRepository(): Promise<boolean> {
        if (!this.git) {
            this.initializeGit();
        }
        return this.git && this.git.repositories.length > 0;
    }

    private getRepository() {
        if (!this.git || this.git.repositories.length === 0) {
            throw new Error('No git repository found');
        }
        return this.git.repositories[0];
    }

    async getChanges(): Promise<GitChange[]> {
        const repo = this.getRepository();
        const changes = repo.state.workingTreeChanges || [];
        const indexChanges = repo.state.indexChanges || [];
        
        return [...changes, ...indexChanges];
    }

    async getDiffs(changes: GitChange[]): Promise<string[]> {
        const repo = this.getRepository();
        const diffs: string[] = [];

        for (const change of changes) {
            try {
                const diff = await repo.diffWithHEAD(change.uri.fsPath);
                if (diff) {
                    diffs.push(`File: ${change.uri.fsPath}\n${diff}`);
                }
            } catch (error) {
                console.error(`Error getting diff for ${change.uri.fsPath}:`, error);
            }
        }

        return diffs;
    }

    async stageAll(): Promise<void> {
        const repo = this.getRepository();
        await repo.add([]);
    }

    async commit(message: string): Promise<void> {
        const repo = this.getRepository();
        await repo.commit(message);
    }

    async push(): Promise<void> {
        const repo = this.getRepository();
        try {
            await repo.push();
        } catch (error) {
            throw new Error(`Push failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    async getStatus(): Promise<string> {
        const repo = this.getRepository();
        const branch = repo.state.HEAD?.name || 'unknown';
        const changes = repo.state.workingTreeChanges?.length || 0;
        const staged = repo.state.indexChanges?.length || 0;
        
        return `Branch: ${branch}\nChanges: ${changes}\nStaged: ${staged}`;
    }
}
