export interface SiteConfig {
  readonly basePath: string;
  readonly siteUrl: string;
  withBasePath: (routePath: string) => string;
  absoluteUrl: (routePath: string) => string;
  markdownAlternates: (mdRoutePath: string) => {
    types: { "text/markdown": string };
  };
}

export function createSiteConfig(options: {
  defaultSiteUrl: string;
  siteUrl?: string;
  basePath?: string;
}): SiteConfig {
  const basePath = options.basePath ?? "";
  const siteUrl = (options.siteUrl ?? options.defaultSiteUrl).replace(
    /\/+$/,
    ""
  );

  const normalize = (routePath: string) =>
    routePath.startsWith("/") ? routePath : `/${routePath}`;

  const withBasePath = (routePath: string) => `${basePath}${normalize(routePath)}`;
  const absoluteUrl = (routePath: string) => `${siteUrl}${normalize(routePath)}`;
  const markdownAlternates = (mdRoutePath: string) => ({
    types: {
      "text/markdown": absoluteUrl(mdRoutePath),
    },
  });

  return {
    basePath,
    siteUrl,
    withBasePath,
    absoluteUrl,
    markdownAlternates,
  };
}
