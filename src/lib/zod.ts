/**
 * Single entry point for validation schemas: the tree-shakeable `zod/mini` API.
 *
 * Unlike classic `zod`, `zod/mini` does not register a locale, so default
 * messages would all read "Invalid input". Register English once here to keep
 * the same default messages as before. Import `z` from this module, not from
 * "zod/mini" directly.
 */
import * as z from "zod/mini";
import { en } from "zod/locales";

z.config(en());

export { z };
