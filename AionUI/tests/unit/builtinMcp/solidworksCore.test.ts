import { describe, expect, it } from 'vitest';
import path from 'node:path';

import {
  buildSolidWorksCSharpSource,
  csharpStringLiteral,
  classifySolidWorksFailure,
  executeSolidWorksCSharp,
  resolveSolidWorksOutputPath,
} from '@/process/resources/builtinMcp/cad/solidworksCore';

describe('solidworksCore', () => {
  it('rejects non-Windows execution instead of fabricating a CAD result', async () => {
    const result = await executeSolidWorksCSharp({
      code: 'Console.WriteLine("hello");',
      platform: 'linux',
    });

    expect(result).toEqual({
      ok: false,
      code: 'unsupported_platform',
      message: 'SolidWorks automation is Windows-only and requires a running local SolidWorks COM session.',
    });
  });

  it('wraps user C# with a live SolidWorks COM lookup', () => {
    const source = buildSolidWorksCSharpSource('Console.WriteLine(swModel.GetTitle());');

    expect(source).toContain('Marshal.GetActiveObject("SldWorks.Application")');
    expect(source).toContain('private sealed class ComDispatch : DynamicObject');
    expect(source).toContain('dynamic swApp = Wrap(rawSwApp);');
    expect(source).toContain('dynamic swModel = swApp.ActiveDoc;');
    expect(source).toContain('Console.WriteLine(swModel.GetTitle());');
  });

  it('escapes C# verbatim string literals for Windows paths', () => {
    expect(csharpStringLiteral('C:\\CAD\\a "quoted" drawing.pdf')).toBe('@"C:\\CAD\\a ""quoted"" drawing.pdf"');
  });

  it('classifies hard SolidWorks failures from tool output', () => {
    expect(classifySolidWorksFailure('SOLIDWORKS_NOT_RUNNING: closed')).toBe('solidworks_not_running');
    expect(classifySolidWorksFailure('TYPE_E_ELEMENTNOTFOUND 0x8002802B')).toBe('solidworks_com_unavailable');
    expect(classifySolidWorksFailure('NO_ACTIVE_DOCUMENT: open a file')).toBe('no_active_document');
    expect(classifySolidWorksFailure('NOT_A_DRAWING: active part')).toBe('not_a_drawing');
    expect(classifySolidWorksFailure('FILE_NOT_CREATED: export failed')).toBe('file_not_created');
    expect(classifySolidWorksFailure('CS1002 ; expected')).toBe('compile_or_runtime_error');
  });

  it('keeps relative SolidWorks outputs inside the connector artifact directory', () => {
    const workspace = path.resolve('work');
    const outputPath = resolveSolidWorksOutputPath(workspace, 'drawing.pdf', 'pdf');

    expect(outputPath).toBe(path.join(workspace, 'connectors', 'solidworks', 'drawing.pdf'));
  });
});
