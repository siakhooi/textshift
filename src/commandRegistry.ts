import * as vscode from "vscode";

export class CommandRegistry {
  private readonly commands = new Map<string, vscode.Disposable>();

  register(id: string, handler: (...args: unknown[]) => unknown): void {
    if (this.commands.has(id)) {
      return;
    }

    const disposable = vscode.commands.registerCommand(id, handler);

    this.commands.set(id, disposable);
  }

  unregister(id: string): void {
    this.commands.get(id)?.dispose();
    this.commands.delete(id);
  }

  dispose(): void {
    for (const command of this.commands.values()) {
      command.dispose();
    }
    this.commands.clear();
  }
}
