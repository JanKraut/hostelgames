// What is special about Mäxchen Trinkspiel. Head, menus, links, share box, narrow phones, tabs, fact sheet,
// section bar (from "sections" in game.json), FAQ, variants, steps, quiz, language redirect and 404
// are tested for every game in @hostelgames/core/testing. Only add tests for the game's own graphics here.
import { siteTests } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";

siteTests({ languages, site });
