import * as vscode from "vscode";
import { sortLinesAscending, sortLinesDescending } from "./sorting";
import { prefixLines, suffixLines } from "./affix";
import { CommandRegistry } from "./commandRegistry";

const commandRegistry = new CommandRegistry();

function updateCommands(): void {
  const config = vscode.workspace.getConfiguration("textshift");
  const definitions = [
    {
      id: "textshift.sortLinesAscending",
      setting: "enableSortLinesAscending",
      context: "textshift.sortLinesAscendingEnabled",
      handler: sortLinesAscending,
    },
    {
      id: "textshift.sortLinesDescending",
      setting: "enableSortLinesDescending",
      context: "textshift.sortLinesDescendingEnabled",
      handler: sortLinesDescending,
    },
    {
      id: "textshift.prefixLines",
      setting: "enablePrefixLines",
      context: "textshift.prefixLinesEnabled",
      handler: prefixLines,
    },
    {
      id: "textshift.suffixLines",
      setting: "enablesuffixLines",
      context: "textshift.suffixLinesEnabled",
      handler: suffixLines,
    },
  ];

  for (const command of definitions) {
    const enabled = config.get<boolean>(command.setting, true);
    if (enabled) {
      commandRegistry.register(command.id, command.handler);
    } else {
      commandRegistry.unregister(command.id);
    }
    void vscode.commands.executeCommand("setContext", command.context, enabled);
  }
}

export function activate(context: vscode.ExtensionContext): void {
  console.log('Congratulations, your extension "textshift" is now active!');

  updateCommands();
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("textshift")) {
        updateCommands();
      }
    }),
  );

  context.subscriptions.push(commandRegistry);
}
