// In the browser: picks up the HTML made at build time and makes it
// interactive. The page data sits in <script id="tb-props">.
import { hydrateRoot } from "react-dom/client";
import { App } from "./App";
import type { PageProps } from "./types";
import "./styles.css";

const data = document.getElementById("tb-props");
const root = document.getElementById("root");
if (data && root) {
  const props = JSON.parse(data.textContent || "{}") as PageProps;
  hydrateRoot(root, <App props={props} />);
}
