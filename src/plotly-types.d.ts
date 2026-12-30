declare module "plotly.js-basic-dist-min" {
  export interface PlotlyTrace {
    type?: string;
    mode?: string;
    name?: string;
    x?: Array<number | string>;
    y?: Array<number | string>;
    z?: number[][];
    values?: number[];
    labels?: string[];
    text?: string[];
    fill?: string;
    marker?: Record<string, unknown>;
    line?: Record<string, unknown>;
    hovertemplate?: string;
    [key: string]: unknown;
  }

  export interface PlotlyLayout {
    title?: string | Record<string, unknown>;
    xaxis?: Record<string, unknown>;
    yaxis?: Record<string, unknown>;
    paper_bgcolor?: string;
    plot_bgcolor?: string;
    font?: Record<string, unknown>;
    margin?: Record<string, number>;
    legend?: Record<string, unknown>;
    barmode?: string;
    hovermode?: string | false;
    autosize?: boolean;
    height?: number;
    [key: string]: unknown;
  }

  export interface PlotlyConfig {
    responsive?: boolean;
    displayModeBar?: boolean | "hover";
    displaylogo?: boolean;
    modeBarButtonsToRemove?: string[];
    [key: string]: unknown;
  }

  export interface PlotlyStatic {
    newPlot(
      root: HTMLElement | string,
      data: PlotlyTrace[],
      layout?: PlotlyLayout,
      config?: PlotlyConfig
    ): Promise<HTMLElement>;
    react(
      root: HTMLElement | string,
      data: PlotlyTrace[],
      layout?: PlotlyLayout,
      config?: PlotlyConfig
    ): Promise<HTMLElement>;
    purge(root: HTMLElement | string): void;
    Plots?: {
      resize(root: HTMLElement | string): void;
    };
  }

  const Plotly: PlotlyStatic;
  export default Plotly;
}
