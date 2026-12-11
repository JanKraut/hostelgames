// Every page of the hub with its address, title and description (lib/routes.js: hubRoutes):
// routes.start (start page per language) and routes.page.<key> (each page of hubpages.js per
// language, translated folder from <key>.slug). The templates paginate over these lists
// (alias route); src.11tydata.js sets permalink, lang, textKey, subpath, title and description from it.
import { hubRoutes } from "@hostelgames/core/routes";
import hubPages from "./hubpages.js";
import languages from "./languages.js";

export default hubRoutes(languages, hubPages.list.map((page) => page.key));
