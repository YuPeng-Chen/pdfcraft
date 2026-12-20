import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const viewer = readFileSync('public/pdfjs-viewer/viewer.html', 'utf8');
const script = readFileSync('public/pdfjs-viewer/pdfcraft-viewer.js', 'utf8');

describe('viewer text size', () => {
  let slider: HTMLInputElement;
  let box: HTMLInputElement;
  let sizes: number[];
  let emit: (event: string, detail?: unknown) => void;

  beforeEach(async () => {
    const page = new DOMParser().parseFromString(viewer, 'text/html');
    document.body.innerHTML = page.querySelector('#editorFreeTextParamsToolbar')!.outerHTML;
    slider = document.querySelector('#editorFreeTextFontSize')!;
    box = document.querySelector('#editorFreeTextFontSizeValue')!;
    sizes = [];
    slider.addEventListener('input', () => sizes.push(slider.valueAsNumber));

    const handlers: Record<string, (detail?: unknown) => void> = {};
    emit = (event, detail) => handlers[event]?.(detail);
    Object.assign(window, {
      PDFViewerApplication: {
        initializedPromise: Promise.resolve(),
        eventBus: { on: (event: string, handler: () => void) => { handlers[event] = handler; } },
      },
      PDFViewerApplicationOptions: { get: () => 'pdf.worker.mjs', set: vi.fn() },
    });
    new Function(script)();
    document.dispatchEvent(new CustomEvent('webviewerloaded', { detail: { source: window } }));
    await Promise.resolve();
  });

  const type = (value: string) => {
    box.focus();
    box.value = value;
    box.dispatchEvent(new Event('input', { bubbles: true }));
  };

  it('applies a typed size below 5, including half points', () => {
    type('3.5');
    expect(sizes).toEqual([3.5]);
  });

  it('ignores an empty or out of range value', () => {
    for (const value of ['', '0', '101']) type(value);
    expect(sizes).toEqual([]);
  });

  it('shows the size chosen with the slider', () => {
    slider.value = '8';
    slider.dispatchEvent(new Event('input'));
    expect(box.value).toBe('8');
  });

  it('shows the size of the selected text', () => {
    slider.value = '4';
    emit('annotationeditorparamschanged');
    expect(box.value).toBe('4');
  });
});
