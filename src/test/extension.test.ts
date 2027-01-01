import * as assert from "assert";
import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";

const EXTENSION_ID = "siakhooi.textshift";

suite("Extension Test Suite", () => {
  test("extension is installed", () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension);
  });

  test("extension metadata is localized and every catalog has required entries", () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension);

    type Catalog = Record<string, string>;
    type Manifest = {
      displayName: string;
      description: string;
      contributes: {
        commands: Array<{
          command: string;
          category: string;
          title: string;
        }>;
        configuration: {
          title: string;
          properties: Record<string, { description: string }>;
        };
      };
    };

    const extensionPath = extension.extensionPath;
    const catalogFiles = fs
      .readdirSync(extensionPath)
      .filter((file) => /^package\.nls(?:\..+)?\.json$/.test(file));
    const catalogs = new Map<string, Catalog>(
      catalogFiles.map((file) => [
        file,
        JSON.parse(
          fs.readFileSync(path.join(extensionPath, file), "utf8"),
        ) as Catalog,
      ]),
    );
    const requiredKeys = [
      "extension.displayName",
      "extension.description",
      "command.sortLinesAscending",
      "command.sortLinesDescending",
      "command.prefixLines",
      "command.suffixLines",
      "setting.enableSortLinesAscending.description",
      "setting.enableSortLinesDescending.description",
      "setting.enablePrefixLines.description",
      "setting.enableSuffixLines.description",
      "No active text editor found",
      "Enter the prefix to add to each line",
      "Enter the suffix to add to each line",
      "e.g. TODO: ",
      "e.g. <END>",
      "Add Prefix",
      "Add Suffix",
      "Prefix must not exceed {0} characters",
      "Suffix must not exceed {0} characters",
    ];

    assert.ok(catalogs.has("package.nls.json"), "default catalog should exist");
    for (const [file, catalog] of catalogs) {
      for (const key of requiredKeys) {
        assert.ok(
          typeof catalog[key] === "string" && catalog[key].length > 0,
          `${file} should define a non-empty translation for "${key}"`,
        );
      }
    }

    const language = vscode.env.language.toLowerCase();
    const localeCatalog =
      catalogs.get(`package.nls.${language}.json`) ??
      catalogs.get(`package.nls.${language.split("-")[0]}.json`) ??
      catalogs.get("package.nls.json");
    assert.ok(localeCatalog);

    const manifest = extension.packageJSON as Manifest;
    const translate = (key: string) => localeCatalog[key];
    assert.strictEqual(
      manifest.displayName,
      translate("extension.displayName"),
    );
    assert.strictEqual(
      manifest.description,
      translate("extension.description"),
    );
    for (const command of manifest.contributes.commands) {
      const key = command.command.split(".").at(-1);
      assert.ok(key);
      assert.strictEqual(command.category, translate("extension.displayName"));
      assert.strictEqual(command.title, translate(`command.${key}`));
    }
    assert.strictEqual(
      manifest.contributes.configuration.title,
      translate("extension.displayName"),
    );
    for (const [setting, property] of Object.entries(
      manifest.contributes.configuration.properties,
    )) {
      const key = setting.split(".").at(-1);
      assert.ok(key);
      assert.strictEqual(
        property.description,
        translate(`setting.${key}.description`),
      );
    }
  });

  test("sort lines ascending command sorts the current selection", async () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension);
    await extension.activate();

    const document = await vscode.workspace.openTextDocument({
      content: "zebra\napple\nmango",
      language: "plaintext",
    });
    const editor = await vscode.window.showTextDocument(document);
    const lastLine = document.lineAt(document.lineCount - 1);
    const range = new vscode.Range(document.positionAt(0), lastLine.range.end);
    editor.selection = new vscode.Selection(range.start, range.end);

    await vscode.commands.executeCommand("textshift.sortLinesAscending");

    assert.strictEqual(document.getText(), "apple\nmango\nzebra");
  });

  test("sort lines descending command sorts the current selection", async () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension);
    await extension.activate();

    const document = await vscode.workspace.openTextDocument({
      content: "zebra\napple\nmango",
      language: "plaintext",
    });
    const editor = await vscode.window.showTextDocument(document);
    const lastLine = document.lineAt(document.lineCount - 1);
    const range = new vscode.Range(document.positionAt(0), lastLine.range.end);
    editor.selection = new vscode.Selection(range.start, range.end);

    await vscode.commands.executeCommand("textshift.sortLinesDescending");

    assert.strictEqual(document.getText(), "zebra\nmango\napple");
  });

  test("sort lines ascending command sorts only the selected lines", async () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension);
    await extension.activate();

    const document = await vscode.workspace.openTextDocument({
      content: "keep-top\nzebra\napple\nmango\nkeep-bottom",
      language: "plaintext",
    });
    const editor = await vscode.window.showTextDocument(document);
    const start = document.lineAt(1).range.start;
    const end = document.lineAt(3).range.end;
    editor.selection = new vscode.Selection(start, end);

    await vscode.commands.executeCommand("textshift.sortLinesAscending");

    assert.strictEqual(
      document.getText(),
      "keep-top\napple\nmango\nzebra\nkeep-bottom",
    );
  });

  test("sort lines descending command sorts only the selected lines", async () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension);
    await extension.activate();

    const document = await vscode.workspace.openTextDocument({
      content: "keep-top\nzebra\napple\nmango\nkeep-bottom",
      language: "plaintext",
    });
    const editor = await vscode.window.showTextDocument(document);
    const start = document.lineAt(1).range.start;
    const end = document.lineAt(3).range.end;
    editor.selection = new vscode.Selection(start, end);

    await vscode.commands.executeCommand("textshift.sortLinesDescending");

    assert.strictEqual(
      document.getText(),
      "keep-top\nzebra\nmango\napple\nkeep-bottom",
    );
  });

  suite("command enable settings", function () {
    this.timeout(15000);

    const settings = [
      ["enableSortLinesAscending", "textshift.sortLinesAscending"],
      ["enableSortLinesDescending", "textshift.sortLinesDescending"],
      ["enablePrefixLines", "textshift.prefixLines"],
      ["enableSuffixLines", "textshift.suffixLines"],
    ] as const;

    async function waitForCommand(
      command: string,
      expected: boolean,
      timeout = 5000,
    ): Promise<void> {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        const commands = await vscode.commands.getCommands(true);
        if (commands.includes(command) === expected) {
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw new Error(
        `Timeout wating for ${command} to be ${expected ? "registered" : "unregister"}`,
      );
    }
    async function setSetting(
      setting: string,
      command: string,
      value: boolean,
    ): Promise<void> {
      await vscode.workspace
        .getConfiguration("textshift")
        .update(setting, value, vscode.ConfigurationTarget.Global);

      await waitForCommand(command, value);
    }
    async function resetSettings(): Promise<void> {
      const config = vscode.workspace.getConfiguration("textshift");
      for (const [setting, command] of settings) {
        if (config.get<boolean>(setting, true) !== true) {
          await setSetting(setting, command, true);
        }
      }
    }

    suiteSetup(async () => {
      const extension = vscode.extensions.getExtension(EXTENSION_ID);
      assert.ok(extension);
      await extension.activate();
      await resetSettings();
    });

    teardown(async () => {
      await resetSettings();
    });

    test("commands are registered by default", async () => {
      const commands = await vscode.commands.getCommands(true);
      for (const [, command] of settings) {
        assert.ok(
          commands.includes(command),
          `${command} should be registered`,
        );
      }
    });

    test("disabling a setting unregisters the command", async () => {
      for (const [setting, command] of settings) {
        await setSetting(setting, command, false);
        const commands = await vscode.commands.getCommands(true);
        assert.ok(
          !commands.includes(command),
          `${command} should be unregistered while ${setting} is disabled`,
        );
        await setSetting(setting, command, true);
      }
    });

    test("re-enabling a setting registers the command", async () => {
      for (const [setting, command] of settings) {
        await setSetting(setting, command, false);
        await setSetting(setting, command, true);
        const commands = await vscode.commands.getCommands(true);
        assert.ok(
          commands.includes(command),
          `${command} should be registered while ${setting} is enabled`,
        );
      }
    });
  });

  suite("affix commands", () => {
    const windowApi = vscode.window as unknown as {
      showInputBox: typeof vscode.window.showInputBox;
    };
    const originalShowInputBox = windowApi.showInputBox;
    const l10nApi = vscode.l10n as { t: typeof vscode.l10n.t };
    const originalTranslate = l10nApi.t;
    const messageApi = vscode.window as unknown as {
      showInformationMessage: typeof vscode.window.showInformationMessage;
    };
    const originalShowInformationMessage = messageApi.showInformationMessage;
    let lastInputBoxOptions: vscode.InputBoxOptions | undefined;
    let lastInformationMessage: string | undefined;

    function stubInputBox(value: string | undefined) {
      lastInputBoxOptions = undefined;
      windowApi.showInputBox = (async (options?: vscode.InputBoxOptions) => {
        lastInputBoxOptions = options;
        return value;
      }) as typeof vscode.window.showInputBox;
    }

    async function openWithSelection(
      content: string,
      startLine?: number,
      endLine?: number,
    ) {
      const document = await vscode.workspace.openTextDocument({
        content,
        language: "plaintext",
      });
      const editor = await vscode.window.showTextDocument(document);
      const first = document.lineAt(startLine ?? 0).range.start;
      const last = document.lineAt(endLine ?? document.lineCount - 1).range.end;
      editor.selection = new vscode.Selection(first, last);
      return document;
    }

    suiteSetup(async () => {
      const extension = vscode.extensions.getExtension(EXTENSION_ID);
      assert.ok(extension);
      await extension.activate();
    });

    teardown(() => {
      windowApi.showInputBox = originalShowInputBox;
      l10nApi.t = originalTranslate;
      messageApi.showInformationMessage = originalShowInformationMessage;
    });

    test("commands are registered", async () => {
      const commands = await vscode.commands.getCommands(true);
      assert.ok(commands.includes("textshift.prefixLines"));
      assert.ok(commands.includes("textshift.suffixLines"));
    });

    test("prefix lines command prefixes every selected line", async () => {
      stubInputBox("TODO: ");
      const document = await openWithSelection("one\ntwo\nthree");

      await vscode.commands.executeCommand("textshift.prefixLines");

      assert.strictEqual(
        document.getText(),
        "TODO: one\nTODO: two\nTODO: three",
      );
      assert.strictEqual(lastInputBoxOptions?.title, "Add Prefix");
    });

    test("prefix lines command prefixes only the selected lines", async () => {
      stubInputBox("> ");
      const document = await openWithSelection(
        "keep-top\na\nb\nkeep-bottom",
        1,
        2,
      );

      await vscode.commands.executeCommand("textshift.prefixLines");

      assert.strictEqual(document.getText(), "keep-top\n> a\n> b\nkeep-bottom");
    });

    test("prefix lines command does nothing when input is cancelled", async () => {
      stubInputBox(undefined);
      const document = await openWithSelection("one\ntwo");

      await vscode.commands.executeCommand("textshift.prefixLines");

      assert.strictEqual(document.getText(), "one\ntwo");
    });

    test("prefix lines input validation limits length to 20 characters", async () => {
      stubInputBox("x");
      await openWithSelection("one");

      await vscode.commands.executeCommand("textshift.prefixLines");

      const validate = lastInputBoxOptions?.validateInput;
      assert.ok(validate);
      assert.strictEqual(validate("a".repeat(20)), null);
      assert.strictEqual(
        validate("a".repeat(21)),
        "Prefix must not exceed 20 characters",
      );
    });

    test("suffix lines command suffixes every selected line", async () => {
      stubInputBox(";");
      const document = await openWithSelection("one\ntwo\nthree");

      await vscode.commands.executeCommand("textshift.suffixLines");

      assert.strictEqual(document.getText(), "one;\ntwo;\nthree;");
      assert.strictEqual(lastInputBoxOptions?.title, "Add Suffix");
    });

    test("affix prompts and validation use localized strings", async () => {
      l10nApi.t = ((message: string, ...args: (string | number)[]) =>
        `localized:${message}`.replace(/\{(\d+)\}/g, (_match, index) =>
          String(args[Number(index)]),
        )) as typeof vscode.l10n.t;

      stubInputBox("x");
      await openWithSelection("one");
      await vscode.commands.executeCommand("textshift.prefixLines");

      assert.strictEqual(
        lastInputBoxOptions?.prompt,
        "localized:Enter the prefix to add to each line",
      );
      assert.strictEqual(
        lastInputBoxOptions?.placeHolder,
        "localized:e.g. TODO: ",
      );
      assert.strictEqual(lastInputBoxOptions?.title, "localized:Add Prefix");
      assert.strictEqual(
        lastInputBoxOptions?.validateInput?.("a".repeat(21)),
        "localized:Prefix must not exceed 20 characters",
      );

      stubInputBox("x");
      await openWithSelection("one");
      await vscode.commands.executeCommand("textshift.suffixLines");

      assert.strictEqual(
        lastInputBoxOptions?.prompt,
        "localized:Enter the suffix to add to each line",
      );
      assert.strictEqual(
        lastInputBoxOptions?.placeHolder,
        "localized:e.g. <END>",
      );
      assert.strictEqual(lastInputBoxOptions?.title, "localized:Add Suffix");
      assert.strictEqual(
        lastInputBoxOptions?.validateInput?.("a".repeat(21)),
        "localized:Suffix must not exceed 20 characters",
      );
    });

    test("suffix lines command suffixes only the selected lines", async () => {
      stubInputBox(" <END>");
      const document = await openWithSelection(
        "keep-top\na\nb\nkeep-bottom",
        1,
        2,
      );

      await vscode.commands.executeCommand("textshift.suffixLines");

      assert.strictEqual(
        document.getText(),
        "keep-top\na <END>\nb <END>\nkeep-bottom",
      );
    });

    test("suffix lines command does nothing when input is cancelled", async () => {
      stubInputBox(undefined);
      const document = await openWithSelection("one\ntwo");

      await vscode.commands.executeCommand("textshift.suffixLines");

      assert.strictEqual(document.getText(), "one\ntwo");
    });

    test("suffix lines input validation limits length to 20 characters", async () => {
      stubInputBox("x");
      await openWithSelection("one");

      await vscode.commands.executeCommand("textshift.suffixLines");

      const validate = lastInputBoxOptions?.validateInput;
      assert.ok(validate);
      assert.strictEqual(validate("a".repeat(20)), null);
      assert.strictEqual(
        validate("a".repeat(21)),
        "Suffix must not exceed 20 characters",
      );
    });

    test("commands localize the message when no editor is active", async () => {
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      assert.strictEqual(vscode.window.activeTextEditor, undefined);

      l10nApi.t = ((message: string) =>
        `localized:${message}`) as typeof vscode.l10n.t;
      messageApi.showInformationMessage = (async (message: string) => {
        lastInformationMessage = message;
        return undefined;
      }) as typeof vscode.window.showInformationMessage;

      for (const command of [
        "textshift.sortLinesAscending",
        "textshift.sortLinesDescending",
        "textshift.prefixLines",
        "textshift.suffixLines",
      ]) {
        lastInformationMessage = undefined;
        await vscode.commands.executeCommand(command);
        assert.strictEqual(
          lastInformationMessage,
          "localized:No active text editor found",
          `${command} should localize its no-editor message`,
        );
      }
    });
  });
});
