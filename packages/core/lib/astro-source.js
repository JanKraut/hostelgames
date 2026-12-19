// Reading .astro files the way Astro reads them (the parser of its compiler, @astrojs/compiler-rs), for the checks
// and docs/sonderfaelle.md: special parts of a page file, section ids, elements, imports, addresses. No regular expressions
// over the markup, so text like "It's", a "}" in a string or an attribute written over several lines cannot
// confuse them.
//
//   import { readAstro, specialParts, sectionIds, elements, importsFrom, addresses } from "../lib/astro-source.js";
import { readFileSync } from "node:fs";
import { parse } from "@astrojs/compiler-rs";

/** The parsed file ({ ast, source }); a syntax error stops with file, line and message. */
export function parseAstro(source, file = "<source>") {
  const { ast, diagnostics = [] } = parse(source);
  const error = diagnostics.find((d) => d.severity === "error");
  if (error) {
    const at = error.labels?.[0];
    throw new Error(`${file}${at ? `:${at.line}:${at.column}` : ""}: ${error.text}`);
  }
  return { ast, source };
}

export const readAstro = (file) => parseAstro(readFileSync(file, "utf8"), String(file));

/** Every node of the markup (not the frontmatter), depth first. */
function* nodes(node) {
  if (Array.isArray(node)) {
    for (const child of node) yield* nodes(child);
    return;
  }
  if (!node || typeof node !== "object") return;
  if (node.type) yield node;
  for (const [key, value] of Object.entries(node)) if (key !== "frontmatter" && value && typeof value === "object") yield* nodes(value);
}

const nameOf = (opening) => (opening.name.type === "JSXIdentifier" ? opening.name.name : null);
const unwrap = (node) => (node?.type === "ParenthesizedExpression" ? unwrap(node.expression) : node);
const isName = (node) => node?.type === "Identifier" && node.name === "name";
const text = (node) => (node?.type === "Literal" && typeof node.value === "string" ? node.value : null);

/** Elements and components of the markup: [{ name, attributes: { id: "setup" | null (not a plain string) … }, selfClosing, children }]. */
export function elements({ ast }) {
  return [...nodes(ast.body)]
    .filter((node) => node.type === "JSXElement" && nameOf(node.openingElement))
    .map((node) => ({
      name: nameOf(node.openingElement),
      attributes: Object.fromEntries(
        node.openingElement.attributes.filter((a) => a.type === "JSXAttribute" && a.name.type === "JSXIdentifier").map((a) => [a.name.name, text(a.value) ?? (a.value ? null : true)]),
      ),
      selfClosing: node.openingElement.selfClosing,
      children: node.children,
    }));
}

/** Names the frontmatter imports from a module: { local name: imported name }. */
export function importsFrom({ ast }, module) {
  const found = {};
  for (const statement of ast.frontmatter?.program?.body ?? []) {
    if (statement.type !== "ImportDeclaration" || statement.source.value !== module) continue;
    for (const s of statement.specifiers) if (s.type === "ImportSpecifier") found[s.local.name] = s.imported.name;
  }
  return found;
}

/** The names a part is shown for: name === "x" ("x" === name), or ["x", "y"].includes(name). */
function partNames(test) {
  if (test.type === "BinaryExpression" && test.operator === "===") {
    if (isName(test.left) && text(test.right)) return [text(test.right)];
    if (isName(test.right) && text(test.left)) return [text(test.left)];
  }
  if (test.type === "CallExpression" && test.callee.type === "MemberExpression" && test.callee.property?.name === "includes" && isName(test.arguments[0])) {
    const list = test.callee.object;
    if (list.type === "ArrayExpression" && list.elements.every((e) => text(e) !== null)) return list.elements.map(text);
  }
  return null;
}

/** Special parts of a page file (figures/<page>.astro): {name === "<name>" && …}. For each:
 *  { names, component } – component: the core component's name when the part is exactly one self-closing
 *  component imported from @hostelgames/core/components (filled with the game's data), else null (own HTML). */
export function specialParts(file) {
  const core = importsFrom(file, "@hostelgames/core/components");
  const parts = [];
  for (const node of nodes(file.ast.body)) {
    if (node.type !== "JSXExpressionContainer" || node.expression.type !== "LogicalExpression" || node.expression.operator !== "&&") continue;
    const names = partNames(unwrap(node.expression.left));
    if (!names) continue;
    const body = unwrap(node.expression.right);
    const single = body?.type === "JSXElement" && body.openingElement.selfClosing ? nameOf(body.openingElement) : null;
    parts.push({ names, component: single && core[single] ? core[single] : null });
  }
  return parts;
}

// Core components that are a section of the page with a fixed id (or id="…").
const SECTION_COMPONENTS = { Faq: "faq", Variants: "variants", Mistakes: "mistakes", NextSteps: "next-steps" };

/** Section ids of a page: <section id="…">, <ContentSection id="…">, Faq/Variants/Mistakes/NextSteps (their id or the
 *  default) and the quiz block (Quiz: #practice). Ids that are not plain strings (id={…}) are not known here. */
export function sectionIds(file) {
  const ids = [];
  for (const { name, attributes } of elements(file)) {
    const id = typeof attributes.id === "string" ? attributes.id : null;
    if ((name === "section" || name === "ContentSection") && id) ids.push(id);
    else if (name in SECTION_COMPONENTS) ids.push(id ?? SECTION_COMPONENTS[name]);
    else if (name === "Quiz") ids.push("practice");
  }
  return ids;
}

// Attributes that hold an address, on HTML elements (lower-case names; components pass addresses on as props).
const ADDRESS_ATTRIBUTES = new Set(["href", "src", "srcset", "action", "formaction", "poster"]);

/** Addresses written into HTML elements: [{ element, attribute, literal (string or null), prefixed }] – prefixed:
 *  the value is a call of withPrefix(…), the one way a component writes an address of the site (lib/urls.js). */
export function addresses({ ast }) {
  const found = [];
  for (const node of nodes(ast.body)) {
    if (node.type !== "JSXElement") continue;
    const element = nameOf(node.openingElement);
    if (!element || element[0] !== element[0].toLowerCase()) continue;
    for (const a of node.openingElement.attributes) {
      if (a.type !== "JSXAttribute" || a.name.type !== "JSXIdentifier" || !ADDRESS_ATTRIBUTES.has(a.name.name) || !a.value) continue;
      const expression = a.value.type === "JSXExpressionContainer" ? a.value.expression : null;
      const prefixed = expression?.type === "CallExpression" && expression.callee.type === "Identifier" && expression.callee.name === "withPrefix";
      found.push({ element, attribute: a.name.name, literal: text(a.value), prefixed });
    }
  }
  return found;
}
