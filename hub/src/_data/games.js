// The games shown on the hub: in the preview all of them (drafts marked), on hostelgames.com only live ones – worked out in hub/lib/data.js.
import { hubData } from "../../lib/data.js";
import site from "./site.js";

export default hubData(site).games;
