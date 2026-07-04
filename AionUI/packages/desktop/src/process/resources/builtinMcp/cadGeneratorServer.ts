/**
 * @license
 * Copyright 2026 Xingluo Wanzhi Team
 * SPDX-License-Identifier: Apache-2.0
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { defaultCadWorkspaceDir, generateSpiralTube } from './cad/cadGeneratorCore';
import { BUILTIN_CAD_GENERATOR_NAME } from './constants';

async function main() {
  const server = new McpServer({
    name: BUILTIN_CAD_GENERATOR_NAME,
    version: '1.0.0',
  });

  server.tool(
    'cad_generate_elliptical_spiral_tube',
    `Generate a real parametric STEP model for an elliptical helical tube. This tool writes a build123d/OpenCascade Python source file, runs it with a real Python CAD kernel, validates that STEP and facts files exist, and optionally creates a PNG preview. If Python, build123d, OpenCascade, or preview dependencies are missing, the tool fails instead of returning a fabricated model.`,
    {
      length_mm: z
        .number()
        .positive()
        .describe('Overall outside envelope length in millimeters, along the helix axis.'),
      width_mm: z.number().positive().describe('Overall outside envelope width in millimeters.'),
      height_mm: z.number().positive().describe('Overall outside envelope height in millimeters.'),
      tube_outer_diameter_mm: z.number().positive().describe('Tube outside diameter in millimeters.'),
      wall_thickness_mm: z.number().positive().describe('Tube wall thickness in millimeters.'),
      turns: z.number().int().positive().describe('Number of helix turns.'),
      material: z.string().optional().describe('Material note stored in the generated facts JSON.'),
      basename: z.string().optional().describe('File-safe basename for generated source, STEP, facts, and PNG files.'),
      workspace_dir: z
        .string()
        .optional()
        .describe('Directory where generated CAD files are written. Defaults to the OS temp CAD workspace.'),
      require_preview: z
        .boolean()
        .optional()
        .describe('When true, preview PNG generation is required and missing preview dependencies make the tool fail.'),
      timeout_ms: z.number().int().positive().optional().describe('Optional timeout in milliseconds.'),
    },
    async ({
      length_mm,
      width_mm,
      height_mm,
      tube_outer_diameter_mm,
      wall_thickness_mm,
      turns,
      material,
      basename,
      workspace_dir,
      require_preview,
      timeout_ms,
    }) => {
      const result = await generateSpiralTube({
        lengthMm: length_mm,
        widthMm: width_mm,
        heightMm: height_mm,
        tubeOuterDiameterMm: tube_outer_diameter_mm,
        wallThicknessMm: wall_thickness_mm,
        turns,
        material,
        basename,
        workspaceDir: workspace_dir || process.env.AIONUI_CAD_WORKSPACE || defaultCadWorkspaceDir(),
        requirePreview: require_preview,
        timeoutMs: timeout_ms,
      });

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
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error('[CadGeneratorMCP] Fatal error:', error);
  process.exit(1);
});
