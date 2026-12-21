// Used only at build time by ../../build.mjs: turns the page into HTML.
import { renderToString } from "react-dom/server";
import { App } from "./App";
import type { PageProps } from "./types";

export function render(props: PageProps): string {
  return renderToString(<App props={props} />);
}
