import {
  remarkMarimo,
  type RemarkMarimoOptions,
} from "@marimo-team/mdx-marimo/remark";

export { remarkMarimo, type RemarkMarimoOptions };

export interface ConceptsMdxOptionsInit {
  /** Post slug used for deterministic marimo page identity & compile cache */
  slug?: string;
  /** Working directory for marimo compiler cache resolution */
  cwd?: string;
  /** Optional extra remark plugins to run alongside remarkMarimo */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  remarkPlugins?: any[];
  /** Optional extra rehype plugins */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rehypePlugins?: any[];
  /** Optional overrides passed to remarkMarimo */
  marimo?: Omit<RemarkMarimoOptions, "cwd" | "identity">;
}

/**
 * Builds `options` for `next-mdx-remote/rsc` `<MDXRemote />` with `remarkMarimo`
 * pre-configured. Posts without `marimo` code fences incur zero Python/compiler
 * overhead; posts with `python marimo`, `sql marimo`, or `markdown marimo` fences
 * compile initial outputs at build/render time and hydrate via Pyodide in the browser.
 */
export function createConceptsMdxOptions(init: ConceptsMdxOptionsInit = {}) {
  const marimoOptions: RemarkMarimoOptions = {
    ...init.marimo,
    ...(init.cwd ? { cwd: init.cwd } : {}),
    ...(init.slug ? { identity: `concepts:${init.slug}` } : {}),
  };

  return {
    mdxOptions: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      remarkPlugins: [[remarkMarimo, marimoOptions] as any, ...(init.remarkPlugins ?? [])],
      ...(init.rehypePlugins ? { rehypePlugins: init.rehypePlugins } : {}),
    },
  };
}
