import { beforeEach, describe, expect, it, vi } from "vitest";

const vscodeMocks = vi.hoisted(() => ({
  getConfiguration: vi.fn(),
  executeCommand: vi.fn(),
  onDidChangeConfiguration: vi.fn(),
}));

const registryMocks = vi.hoisted(() => ({
  register: vi.fn(),
  unregister: vi.fn(),
  dispose: vi.fn(),
}));

const handlerMocks = vi.hoisted(() => ({
  sortLinesAscending: vi.fn(),
  sortLinesDescending: vi.fn(),
  prefixLines: vi.fn(),
  suffixLines: vi.fn(),
}));

vi.mock("vscode", () => ({
  workspace: {
    getConfiguration: vscodeMocks.getConfiguration,
    onDidChangeConfiguration: vscodeMocks.onDidChangeConfiguration,
  },
  commands: {
    executeCommand: vscodeMocks.executeCommand,
  },
}));

vi.mock("../src/sorting", () => ({
  sortLinesAscending: handlerMocks.sortLinesAscending,
  sortLinesDescending: handlerMocks.sortLinesDescending,
}));

vi.mock("../src/affix", () => ({
  prefixLines: handlerMocks.prefixLines,
  suffixLines: handlerMocks.suffixLines,
}));

vi.mock("../src/commandRegistry", () => ({
  CommandRegistry: class {
    register = registryMocks.register;
    unregister = registryMocks.unregister;
    dispose = registryMocks.dispose;
  },
}));

import { activate } from "../src/extension";

describe("extension activate", () => {
  let configurationListener:
    | ((event: { affectsConfiguration(section: string): boolean }) => void)
    | undefined;
  let settings: Record<string, boolean>;

  beforeEach(() => {
    vi.clearAllMocks();
    settings = {};
    configurationListener = undefined;

    vscodeMocks.getConfiguration.mockReturnValue({
      get: vi.fn(
        (setting: string, defaultValue: boolean) =>
          settings[setting] ?? defaultValue,
      ),
    });
    vscodeMocks.onDidChangeConfiguration.mockImplementation(
      (listener: typeof configurationListener) => {
        configurationListener = listener;
        return { dispose: vi.fn() };
      },
    );
  });

  it("registers all commands enabled by default", () => {
    const configurationListenerDisposable = { dispose: vi.fn() };
    vscodeMocks.onDidChangeConfiguration.mockReturnValue(
      configurationListenerDisposable,
    );
    const context = {
      subscriptions: [] as Array<{ dispose: () => void }>,
    } as unknown as import("vscode").ExtensionContext;

    activate(context);

    expect(registryMocks.register).toHaveBeenCalledWith(
      "textshift.sortLinesAscending",
      handlerMocks.sortLinesAscending,
    );
    expect(registryMocks.register).toHaveBeenCalledWith(
      "textshift.sortLinesDescending",
      handlerMocks.sortLinesDescending,
    );
    expect(registryMocks.register).toHaveBeenCalledWith(
      "textshift.prefixLines",
      handlerMocks.prefixLines,
    );
    expect(registryMocks.register).toHaveBeenCalledWith(
      "textshift.suffixLines",
      handlerMocks.suffixLines,
    );
    expect(vscodeMocks.executeCommand).toHaveBeenCalledWith(
      "setContext",
      "textshift.sortLinesAscendingEnabled",
      true,
    );
    expect(context.subscriptions).toContain(configurationListenerDisposable);
    expect(context.subscriptions).toHaveLength(2);
  });

  it("unregisters disabled commands and updates their context", () => {
    settings.enableSortLinesAscending = false;
    settings.enablePrefixLines = false;
    const context = {
      subscriptions: [],
    } as unknown as import("vscode").ExtensionContext;

    activate(context);

    expect(registryMocks.unregister).toHaveBeenCalledWith(
      "textshift.sortLinesAscending",
    );
    expect(registryMocks.unregister).toHaveBeenCalledWith(
      "textshift.prefixLines",
    );
    expect(vscodeMocks.executeCommand).toHaveBeenCalledWith(
      "setContext",
      "textshift.sortLinesAscendingEnabled",
      false,
    );
  });

  it("updates commands when textshift configuration changes", () => {
    const context = {
      subscriptions: [],
    } as unknown as import("vscode").ExtensionContext;
    activate(context);

    expect(configurationListener).toBeDefined();
    settings.enableSuffixLines = false;
    configurationListener?.({
      affectsConfiguration: (section) => section === "textshift",
    });

    expect(registryMocks.unregister).toHaveBeenCalledWith(
      "textshift.suffixLines",
    );
  });

  it("ignores configuration changes outside textshift", () => {
    const context = {
      subscriptions: [],
    } as unknown as import("vscode").ExtensionContext;
    activate(context);
    vi.clearAllMocks();

    configurationListener?.({
      affectsConfiguration: (section) => section === "editor",
    });

    expect(registryMocks.register).not.toHaveBeenCalled();
    expect(registryMocks.unregister).not.toHaveBeenCalled();
  });
});
