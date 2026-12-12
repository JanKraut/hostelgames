// The languages of the hub with their texts (hubLanguages in hub/lib/data.js), for the translation check
// (scripts/lib/sites.js: check-i18n --languages lib/languages.js).
import { hubData } from "./data.js";
import site from "./site.js";

export default hubData(site).languages;
