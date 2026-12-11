// Thresholds of the filter tags, for texts like "at most {max} minutes" (FILTER_LIMITS) – worked out in hub/lib/data.js.
import { hubData } from "../../lib/data.js";
import site from "./site.js";

export default hubData(site).filterLimits;
