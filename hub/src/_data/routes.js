// Every page of the hub with address, title and description (hubRoutes in @hostelgames/core/routes) – worked out in hub/lib/data.js.
import { hubData } from "../../lib/data.js";
import site from "./site.js";

export default hubData(site).routes;
