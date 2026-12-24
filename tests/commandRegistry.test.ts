import { beforeEach, describe, expect, it, vi } from "vitest";

const vscodeMocks = vi.hoisted(() => ({
  registerCommand: vi.fn(),
}));

vi.mock("vscode", () => ({
  commands: {
    registerCommand: vscodeMocks.registerCommand,
  },
}));

import { CommandRegistry } from "../src/commandRegistry";

describe("CommandRegistry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers a command with its handler", () => {
    const registry = new CommandRegistry();
    const handler = vi.fn();
    const disposable = { dispose: vi.fn() };
    vscodeMocks.registerCommand.mockReturnValue(disposable);

    registry.register("textshift.test", handler);

    expect(vscodeMocks.registerCommand).toHaveBeenCalledOnce();
    expect(vscodeMocks.registerCommand).toHaveBeenCalledWith(
      "textshift.test",
      handler,
    );
  });

  it("ignores duplicate registrations for the same command", () => {
    const registry = new CommandRegistry();
    const firstHandler = vi.fn();
    const secondHandler = vi.fn();
    vscodeMocks.registerCommand.mockReturnValue({ dispose: vi.fn() });

    registry.register("textshift.test", firstHandler);
    registry.register("textshift.test", secondHandler);

    expect(vscodeMocks.registerCommand).toHaveBeenCalledOnce();
    expect(vscodeMocks.registerCommand).toHaveBeenCalledWith(
      "textshift.test",
      firstHandler,
    );
  });

  it("unregisters and disposes a registered command", () => {
    const registry = new CommandRegistry();
    const disposable = { dispose: vi.fn() };
    vscodeMocks.registerCommand.mockReturnValue(disposable);
    registry.register("textshift.test", vi.fn());

    registry.unregister("textshift.test");
    registry.unregister("textshift.test");

    expect(disposable.dispose).toHaveBeenCalledOnce();
  });

  it("does nothing when unregistering an unknown command", () => {
    const registry = new CommandRegistry();

    expect(() => registry.unregister("textshift.unknown")).not.toThrow();
    expect(vscodeMocks.registerCommand).not.toHaveBeenCalled();
  });

  it("disposes all registered commands and clears the registry", () => {
    const registry = new CommandRegistry();
    const firstDisposable = { dispose: vi.fn() };
    const secondDisposable = { dispose: vi.fn() };
    vscodeMocks.registerCommand
      .mockReturnValueOnce(firstDisposable)
      .mockReturnValueOnce(secondDisposable);
    registry.register("textshift.first", vi.fn());
    registry.register("textshift.second", vi.fn());

    registry.dispose();
    registry.dispose();
    registry.unregister("textshift.first");

    expect(firstDisposable.dispose).toHaveBeenCalledOnce();
    expect(secondDisposable.dispose).toHaveBeenCalledOnce();
  });
});
