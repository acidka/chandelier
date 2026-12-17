// MCP tool annotations (0.9.x, from photoshop-mcp): hints a client uses to auto-approve or warn, never trusted for
// safety. Only the hints that differ from the MCP defaults are sent (readOnlyHint false, destructiveHint true,
// idempotentHint false, openWorldHint true): every byte here is re-read on every request (tool-list budget).
// Every tool works on the local Illustrator and local files only, so openWorldHint is false for all of them.
import type { ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';

/** Read the document or files, change nothing (preview save_to and preflight write no document state). */
const READ_ONLY = ['document_info', 'find_items', 'get_items', 'get_tree', 'fonts', 'preview', 'preflight', 'tools'];
/** Add to the document, the session or the selection without removing or overwriting anything. */
const ADDITIVE = ['create_shape', 'create_path', 'create_text', 'duplicate_items', 'place', 'selection', 'configure', 'status', 'events'];
/** The same call twice leaves the same state as once (absolute values, not deltas). */
const IDEMPOTENT = ['selection', 'configure', 'modify_items', 'align_items'];

/** Annotations of one tool: openWorldHint false, plus the hints that differ from the defaults. */
export function annotationsOf(name: string): ToolAnnotations {
  if (READ_ONLY.includes(name)) return { readOnlyHint: true, openWorldHint: false };
  return {
    ...(ADDITIVE.includes(name) ? { destructiveHint: false } : {}),
    ...(IDEMPOTENT.includes(name) ? { idempotentHint: true } : {}),
    openWorldHint: false,
  };
}

export const ANNOTATED = { READ_ONLY, ADDITIVE, IDEMPOTENT };
