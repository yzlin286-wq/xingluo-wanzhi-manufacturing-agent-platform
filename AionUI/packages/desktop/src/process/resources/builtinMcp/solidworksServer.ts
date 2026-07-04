/**
 * @license
 * Copyright 2026 Xingluo Wanzhi Team
 * SPDX-License-Identifier: Apache-2.0
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  captureSolidWorksScreenshot,
  executeSolidWorksCSharp,
  exportSolidWorksDrawing,
  isSupportedSolidWorksPlatform,
  type SolidWorksExportFormat,
} from './cad/solidworksCore';
import { BUILTIN_SOLIDWORKS_NAME } from './constants';

const formatResult = (result: Awaited<ReturnType<typeof executeSolidWorksCSharp>>) => {
  if (!result.ok) {
    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(result, null, 2),
        },
      ],
      isError: true,
    };
  }

  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
};

async function main() {
  const server = new McpServer({
    name: BUILTIN_SOLIDWORKS_NAME,
    version: '1.0.0',
  });

  server.tool(
    'solidworks_status',
    `Check whether the current machine can run the SolidWorks connector. This is a real preflight: it only succeeds on Windows and only reports the live SolidWorks COM session. Do not treat an unavailable session as a reason to fabricate CAD output.`,
    {},
    async () => {
      if (!isSupportedSolidWorksPlatform()) {
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  ok: false,
                  code: 'unsupported_platform',
                  message: 'SolidWorks automation is Windows-only.',
                },
                null,
                2
              ),
            },
          ],
          isError: true,
        };
      }

      const result = await executeSolidWorksCSharp({
        code: `
if (swModel == null)
{
    throw new InvalidOperationException("NO_ACTIVE_DOCUMENT: SolidWorks is running but no document is active.");
}
Console.WriteLine("revision=" + swApp.RevisionNumber());
Console.WriteLine("title=" + swModel.GetTitle());
Console.WriteLine("path=" + swModel.GetPathName());
Console.WriteLine("type=" + swModel.GetType());
`,
        timeoutMs: 30_000,
      });
      return formatResult(result);
    }
  );

  server.tool(
    'solidworks_execute',
    `Run a C# snippet against the live SolidWorks COM session. The snippet runs inside a method where dynamic swApp and dynamic swModel are already available. Use this only for real SolidWorks inspection or mutation. Never use it to generate pretend CAD artifacts. If SolidWorks is closed, the tool fails and the user must open SolidWorks with all referenced files available.`,
    {
      code: z
        .string()
        .min(1)
        .describe('C# statements to execute. swApp is the live SolidWorks application; swModel is swApp.ActiveDoc.'),
      timeout_ms: z.number().int().positive().optional().describe('Optional timeout in milliseconds.'),
    },
    async ({ code, timeout_ms }) => {
      const result = await executeSolidWorksCSharp({ code, timeoutMs: timeout_ms });
      return formatResult(result);
    }
  );

  server.tool(
    'solidworks_screenshot',
    `Capture the active SolidWorks viewport to a real bitmap file. This requires SolidWorks to be running with an active document. The file is saved under workspace_dir/connectors/solidworks unless output_path is absolute.`,
    {
      workspace_dir: z.string().optional().describe('Workspace directory used for relative output paths.'),
      output_path: z.string().optional().describe('Absolute path or filename for the bitmap output.'),
      width: z.number().int().positive().optional().describe('Bitmap width in pixels.'),
      height: z.number().int().positive().optional().describe('Bitmap height in pixels.'),
      timeout_ms: z.number().int().positive().optional().describe('Optional timeout in milliseconds.'),
    },
    async ({ workspace_dir, output_path, width, height, timeout_ms }) => {
      const result = await captureSolidWorksScreenshot({
        workspaceDir: workspace_dir,
        outputPath: output_path,
        width,
        height,
        timeoutMs: timeout_ms,
      });
      return formatResult(result);
    }
  );

  server.tool(
    'solidworks_export_drawing',
    `Export the active SolidWorks drawing as PDF, DXF, or PNG. This is a real export path and requires the active document to be a drawing. Use this after creating or updating drawing views and dimensions; do not call it when only an uploaded SLDASM exists in chat unless the assembly and all references are open on the local Windows machine.`,
    {
      output_format: z.enum(['pdf', 'dxf', 'png']).describe('Drawing export format.'),
      workspace_dir: z.string().optional().describe('Workspace directory used for relative output paths.'),
      output_path: z.string().optional().describe('Absolute path or filename for the exported drawing.'),
      timeout_ms: z.number().int().positive().optional().describe('Optional timeout in milliseconds.'),
    },
    async ({ output_format, workspace_dir, output_path, timeout_ms }) => {
      const result = await exportSolidWorksDrawing({
        outputFormat: output_format as SolidWorksExportFormat,
        workspaceDir: workspace_dir,
        outputPath: output_path,
        timeoutMs: timeout_ms,
      });
      return formatResult(result);
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('[SolidWorksMCP] Fatal error:', error);
  process.exit(1);
});
