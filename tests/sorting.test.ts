import { beforeEach, describe, expect, it, vi } from "vitest";
import * as vscode from "vscode";

const vscodeMocks = vi.hoisted(() => {
  const showInformationMessage = vi.fn();
  const replace = vi.fn();
  const getText = vi.fn();
  const edit = vi.fn(
    (callback: (editBuilder: { replace: typeof replace }) => void) => {
      callback({ replace });
      return Promise.resolve(true);
    },
  );
  const l10n={ t: vi.fn((message: string, ...args: (string | number)[]) => message.replace(/\{(\d)\}/g,(_, idenx)=>String (args[parseInt(idenx)]))) };


  let activeTextEditor: {
    document: { getText: typeof getText };
    selection: unknown;
    edit: typeof edit;
  } | null = null;

  return {
    showInformationMessage,
    replace,
    getText,
    edit,
    l10n,
    setActiveTextEditor(editor: typeof activeTextEditor) {
      activeTextEditor = editor;
    },
    getActiveTextEditor() {
      return activeTextEditor;
    },
  };
});

vi.mock("vscode", () => ({
  window: {
    get activeTextEditor() {
      return vscodeMocks.getActiveTextEditor();
    },
    showInformationMessage: vscodeMocks.showInformationMessage,
  },
  EndOfLine: {
    LF: 1,
    CRLF: 2,
  },
  l10n: vscodeMocks.l10n,
}));

import { sortLinesAscending, sortLinesDescending } from "../src/sorting";

describe("sortLinesAscending", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vscodeMocks.setActiveTextEditor(null);
  });

  it("sorts selected lines ascending and replaces the selection", async () => {
    const selection = { start: {}, end: {} };
    vscodeMocks.getText.mockReturnValue("zebra\napple\nmango");
    vscodeMocks.setActiveTextEditor({
      document: { getText: vscodeMocks.getText },
      selection,
      edit: vscodeMocks.edit,
    });

    await sortLinesAscending();

    expect(vscodeMocks.getText).toHaveBeenCalledWith(selection);
    expect(vscodeMocks.replace).toHaveBeenCalledWith(
      selection,
      "apple\nmango\nzebra",
    );
    expect(vscodeMocks.showInformationMessage).not.toHaveBeenCalled();
  });

  it("sorts a single line without changing content", async () => {
    const selection = { start: {}, end: {} };
    vscodeMocks.getText.mockReturnValue("only");
    vscodeMocks.setActiveTextEditor({
      document: { getText: vscodeMocks.getText },
      selection,
      edit: vscodeMocks.edit,
    });

    await sortLinesAscending();

    expect(vscodeMocks.replace).toHaveBeenCalledWith(selection, "only");
  });

  it("shows a message when there is no active editor", async () => {
    await sortLinesAscending();

    expect(vscodeMocks.showInformationMessage).toHaveBeenCalledWith(
      "No active text editor found",
    );
    expect(vscodeMocks.edit).not.toHaveBeenCalled();
  });
});

describe("sortLinesDescending", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vscodeMocks.setActiveTextEditor(null);
  });

  it("sorts selected lines descending and replaces the selection", async () => {
    const selection = { start: {}, end: {} };
    vscodeMocks.getText.mockReturnValue("zebra\napple\nmango");
    vscodeMocks.setActiveTextEditor({
      document: { getText: vscodeMocks.getText },
      selection,
      edit: vscodeMocks.edit,
    });

    await sortLinesDescending();

    expect(vscodeMocks.getText).toHaveBeenCalledWith(selection);
    expect(vscodeMocks.replace).toHaveBeenCalledWith(
      selection,
      "zebra\nmango\napple",
    );
    expect(vscodeMocks.showInformationMessage).not.toHaveBeenCalled();
  });

  it("sorts a single line without changing content", async () => {
    const selection = { start: {}, end: {} };
    vscodeMocks.getText.mockReturnValue("only");
    vscodeMocks.setActiveTextEditor({
      document: { getText: vscodeMocks.getText },
      selection,
      edit: vscodeMocks.edit,
    });

    await sortLinesDescending();

    expect(vscodeMocks.replace).toHaveBeenCalledWith(selection, "only");
  });

  it("keeps duplicate lines together after sorting", async () => {
    const selection = { start: {}, end: {} };
    vscodeMocks.getText.mockReturnValue("b\na\nb\nc");
    vscodeMocks.setActiveTextEditor({
      document: { getText: vscodeMocks.getText },
      selection,
      edit: vscodeMocks.edit,
    });

    await sortLinesDescending();

    expect(vscodeMocks.replace).toHaveBeenCalledWith(selection, "c\nb\nb\na");
  });

  it("sorts already-descending lines without rearranging them", async () => {
    const selection = { start: {}, end: {} };
    vscodeMocks.getText.mockReturnValue("zebra\nmango\napple");
    vscodeMocks.setActiveTextEditor({
      document: { getText: vscodeMocks.getText },
      selection,
      edit: vscodeMocks.edit,
    });

    await sortLinesDescending();

    expect(vscodeMocks.replace).toHaveBeenCalledWith(
      selection,
      "zebra\nmango\napple",
    );
  });

  it("shows a message when there is no active editor", async () => {
    await sortLinesDescending();

    expect(vscodeMocks.showInformationMessage).toHaveBeenCalledWith(
      "No active text editor found",
    );
    expect(vscodeMocks.edit).not.toHaveBeenCalled();
  });
});
