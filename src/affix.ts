import * as vscode from "vscode";
import { getEol } from "./document_eol";

const MAX_PREFIX_LENGTH = 20;
const MAX_SUFFIX_LENGTH = 20;

async function prefixLines() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showInformationMessage(
      vscode.l10n.t("No active text editor found"),
    );
    return;
  }

  const prefix = await vscode.window.showInputBox({
    prompt: vscode.l10n.t("Enter the prefix to add to each line"),
    placeHolder: vscode.l10n.t("e.g. TODO: "),
    title: vscode.l10n.t("Add Prefix"),
    validateInput: (value) => {
      if (value.length > MAX_PREFIX_LENGTH) {
        return vscode.l10n.t(
          "Prefix must not exceed {0} characters",
          MAX_PREFIX_LENGTH,
        );
      }
      return null;
    },
  });
  if (prefix === undefined) {
    return;
  }

  const document = editor.document;
  const eol = getEol(document);
  const selection = editor.selection;
  const text = document.getText(selection);
  const lines = text.split(/\r\n|\r|\n/);
  const affixedLines = lines.map((line) => `${prefix}${line}`);
  const affixedText = affixedLines.join(eol);
  await editor.edit((editBuilder) => {
    editBuilder.replace(selection, affixedText);
  });
}

async function suffixLines() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showInformationMessage(
      vscode.l10n.t("No active text editor found"),
    );
    return;
  }

  const suffix = await vscode.window.showInputBox({
    prompt: vscode.l10n.t("Enter the suffix to add to each line"),
    placeHolder: vscode.l10n.t("e.g. <END>"),
    title: vscode.l10n.t("Add Suffix"),
    validateInput: (value) => {
      if (value.length > MAX_SUFFIX_LENGTH) {
        return vscode.l10n.t(
          "Suffix must not exceed {0} characters",
          MAX_SUFFIX_LENGTH,
        );
      }
      return null;
    },
  });
  if (suffix === undefined) {
    return;
  }
  const document = editor.document;
  const selection = editor.selection;
  const text = document.getText(selection);
  const lines = text.split("\n");
  const affixedLines = lines.map((line) => `${line}${suffix}`);
  const affixedText = affixedLines.join("\n");
  await editor.edit((editBuilder) => {
    editBuilder.replace(selection, affixedText);
  });
}

export { prefixLines, suffixLines };
