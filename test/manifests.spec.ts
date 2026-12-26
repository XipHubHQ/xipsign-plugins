import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The plugin's manifests, held to one another and to the published rules of the hosts that list
 * them, each rule quoted where a check keeps something out.
 */

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PLUGIN = 'plugins/xipsign';
/** The skill that calls XipSign's API with the person's key, where an assistant takes no plugin. */
const API_SKILL = 'skills/xipsign';
const API = 'https://api.xipsign.com';
const ICON = `${PLUGIN}/.claude-plugin/icon.png`;
/** The tools of XipSign's MCP server that the skill takes the assistant through. */
const TOOLS = [
  'find_envelopes',
  'get_envelope',
  'get_signed_document',
  'void_envelope',
  'start_envelope',
];
/** XipSign's own hosts, where every link of a listing goes, so that each names one publisher. */
const HOSTS = ['xipsign.com', 'developer.xipsign.com'];
const LINKS = ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL'];
const IMAGE = /\.(png|jpe?g|gif|webp|svg|ico|avif|bmp)$/i;
const FONT = /\.(woff2?|ttf|otf|eot)$/i;

interface Base {
  name: string;
  version: string;
  description: string;
  author: { name: string; url: string };
  homepage: string;
  repository: string;
  keywords: string[];
}

interface OpenAiInterface {
  displayName: string;
  shortDescription: string;
  longDescription: string;
  capabilities: string[];
  websiteURL: string;
  supportURL: string;
  privacyPolicyURL: string;
  termsOfServiceURL: string;
  defaultPrompt: string[];
  composerIcon: string;
  logo: string;
}

interface ClaudeManifest extends Base {
  documentationUrl: string;
  supportUrl: string;
  privacyPolicyUrl: string;
  termsOfServiceUrl: string;
}

interface CodexManifest extends Base {
  skills: string;
  mcpServers: string;
  interface: OpenAiInterface;
}

interface AgentManifest extends Base {
  extensions: { 'com.openai': { interface: OpenAiInterface } };
}

interface CursorManifest {
  name: string;
  version: string;
  description: string;
  author: { name: string };
  homepage: string;
  repository: string;
  license: string;
  keywords: string[];
  logo: string;
}

interface GeminiManifest {
  name: string;
  version: string;
  description: string;
}

interface McpFile {
  mcpServers: Record<string, { type: string; url: string }>;
}

function read(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

function readJson<T>(path: string): T {
  return JSON.parse(read(path)) as T;
}

/** Every file of the repository by its path from the root, but git's and the install's own. */
function files(folder = ''): string[] {
  return readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry): string[] => {
    const path = folder === '' ? entry.name : `${folder}/${entry.name}`;
    if (!entry.isDirectory()) return [path];
    return ['.git', 'node_modules', 'dist'].includes(entry.name) ? [] : files(path);
  });
}

function withoutLinks(face: OpenAiInterface): Record<string, unknown> {
  return Object.fromEntries(Object.entries(face).filter(([key]) => !LINKS.includes(key)));
}

/** A link of one listing: https, on XipSign's own host, with that listing's tags. */
function expectListingLink(link: string, source: string, campaign: string): void {
  const url = new URL(link);
  expect(url.protocol).toBe('https:');
  expect(HOSTS).toContain(url.hostname);
  expect(url.searchParams.get('utm_source')).toBe(source);
  expect(url.searchParams.get('utm_medium')).toBe('referral');
  expect(url.searchParams.get('utm_campaign')).toBe(campaign);
}

const claude = readJson<ClaudeManifest>(`${PLUGIN}/.claude-plugin/plugin.json`);
const codex = readJson<CodexManifest>(`${PLUGIN}/.codex-plugin/plugin.json`);
const agent = readJson<AgentManifest>(`${PLUGIN}/plugin.json`);
const chatgpt = agent.extensions['com.openai'].interface;

describe('the three manifests', () => {
  it('name one plugin, at one version, by one author, with one set of keywords', () => {
    for (const manifest of [codex, agent]) {
      for (const field of [
        'name',
        'version',
        'author',
        'homepage',
        'repository',
        'keywords',
      ] as const) {
        expect(manifest[field]).toEqual(claude[field]);
      }
    }
  });

  it('give Codex and ChatGPT one description and one interface, each with its own links', () => {
    expect(agent.description).toBe(codex.description);
    expect(withoutLinks(chatgpt)).toEqual(withoutLinks(codex.interface));
  });
});

describe('the two marketplace files', () => {
  it('each list the plugin by its name, from its folder', () => {
    const forClaude = readJson<{
      plugins: { name: string; source: string; description: string }[];
    }>('.claude-plugin/marketplace.json');
    const forCodex = readJson<{
      plugins: { name: string; source: { source: string; path: string } }[];
    }>('.agents/plugins/marketplace.json');

    expect(forClaude.plugins.map((each) => [each.name, each.source, each.description])).toEqual([
      [claude.name, `./${PLUGIN}`, claude.description],
    ]);
    expect(
      forCodex.plugins.map((each) => [each.name, each.source.source, each.source.path]),
    ).toEqual([[claude.name, 'local', `./${PLUGIN}`]]);
  });
});

describe('the icon', () => {
  // Claude Code's plugin validator: "Add a square PNG to the plugin folder at
  // .claude-plugin/icon.png". Both OpenAI manifests show that same file, and the plugin carries no
  // other image and no font.
  it('is the one image the repository holds, with no font, and both OpenAI manifests show it', () => {
    const all = files();
    expect(all.filter((path) => IMAGE.test(path))).toEqual([ICON]);
    expect(all.filter((path) => FONT.test(path))).toEqual([]);
    for (const face of [codex.interface, chatgpt]) {
      expect(join(PLUGIN, face.composerIcon)).toBe(ICON);
      expect(join(PLUGIN, face.logo)).toBe(ICON);
    }
  });

  // Claude Code's plugin validator: "a square PNG or JPEG in the plugin: 512 to 2048 px on each side,
  // under 2 MB".
  it('is a square PNG, 512 to 2048 px on each side and under 2 MB', () => {
    const bytes = readFileSync(join(ROOT, ICON));
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    const width = bytes.readUInt32BE(16);
    expect(bytes.readUInt32BE(20)).toBe(width);
    expect(width).toBeGreaterThanOrEqual(512);
    expect(width).toBeLessThanOrEqual(2048);
    expect(bytes.length).toBeLessThan(2 * 1024 * 1024);
  });
});

describe("each listing's links", () => {
  it("carry Claude Code's tags in Claude's manifest and in the plugin's README", () => {
    for (const link of [
      claude.documentationUrl,
      claude.supportUrl,
      claude.privacyPolicyUrl,
      claude.termsOfServiceUrl,
    ]) {
      expectListingLink(link, 'claude-plugins', 'claude-code');
    }
    const links = [...read(`${PLUGIN}/README.md`).matchAll(/\]\((https:[^)\s]+)\)/g)].map(
      (match) => match[1] ?? '',
    );
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expectListingLink(link, 'claude-plugins', 'claude-code');
  });

  it("carry Codex's tags in Codex's manifest and ChatGPT's in the ChatGPT one", () => {
    for (const [face, source, campaign] of [
      [codex.interface, 'codex-plugins', 'codex'],
      [chatgpt, 'chatgpt-apps', 'chatgpt'],
    ] as const) {
      for (const link of [
        face.websiteURL,
        face.supportURL,
        face.privacyPolicyURL,
        face.termsOfServiceURL,
      ]) {
        expectListingLink(link, source, campaign);
      }
    }
  });
});

describe('the MCP server', () => {
  it("is one server at one https address in both files, the one each README's sign-in names", () => {
    const forClaudeAndCodex = readJson<McpFile>(`${PLUGIN}/.mcp.json`);
    const forAgents = readJson<McpFile>(`${PLUGIN}/mcp.json`);
    const names = Object.keys(forClaudeAndCodex.mcpServers);
    expect(names).toHaveLength(1);
    expect(Object.keys(forAgents.mcpServers)).toEqual(names);

    const name = names[0] ?? '';
    const server = forClaudeAndCodex.mcpServers[name];
    expect(server?.type).toBe('http');
    expect(forAgents.mcpServers[name]?.type).toBe('streamable-http');
    expect(forAgents.mcpServers[name]?.url).toBe(server?.url);
    expect(new URL(server?.url ?? '').protocol).toBe('https:');
    expect(join(PLUGIN, codex.mcpServers)).toBe(`${PLUGIN}/.mcp.json`);
    for (const readme of ['README.md', `${PLUGIN}/README.md`]) {
      expect(read(readme)).toContain(`plugin:${claude.name}:${name}`);
    }
  });
});

describe('the words OpenAI lists', () => {
  // OpenAI's rules for a listing's words: "Do not advertise pricing, subscriptions, free trials,
  // discounts, or promotions", and no "MCP" or "Plugin" in the name.
  it('advertise no price, subscription, free trial, discount or promotion', () => {
    for (const face of [codex.interface, chatgpt]) {
      const words = [
        codex.description,
        face.displayName,
        face.shortDescription,
        face.longDescription,
        ...face.capabilities,
        ...face.defaultPrompt,
      ].join('\n');
      expect(words).not.toMatch(
        /\$|\bfree\b|\bprices?\b|\bpricing\b|\bsubscri|\btrials?\b|\bdiscounts?\b|\bpromo/i,
      );
    }
  });

  // OpenAI's table of listing metadata, for the subtitle: "Subtitle shown with the name; required,
  // at most 30 characters."
  it('keep the subtitle within 30 characters', () => {
    for (const face of [codex.interface, chatgpt]) {
      expect(face.shortDescription.length).toBeLessThanOrEqual(30);
    }
  });

  it('keep "MCP" and "Plugin" out of the name', () => {
    for (const face of [codex.interface, chatgpt]) {
      expect(face.displayName).not.toMatch(/mcp|plugin/i);
    }
  });
});

describe('the skill', () => {
  it("is named for its folder, has a description, and takes the assistant through the server's tools", () => {
    const folder = join(PLUGIN, codex.skills);
    const skills = readdirSync(join(ROOT, folder));
    expect(skills.length).toBeGreaterThan(0);
    const bodies = skills.map((skill) => {
      const body = read(join(folder, skill, 'SKILL.md'));
      const front = /^---\n([\s\S]*?)\n---\n/.exec(body)?.[1] ?? '';
      expect(front).toMatch(new RegExp(`^name: ${skill}$`, 'm'));
      expect(front).toMatch(/^description: \S/m);
      return body;
    });
    for (const tool of TOOLS) expect(bodies.join('\n')).toContain(`\`${tool}\``);
  });
});

describe('the skill that calls the API with a key', () => {
  const body = read(`${API_SKILL}/SKILL.md`);
  const front = /^---\n([\s\S]*?)\n---\n/.exec(body)?.[1] ?? '';
  const commands = [...body.matchAll(/```bash\n([\s\S]*?)```/g)].flatMap(([, block = '']) =>
    block
      .replace(/\\\n\s*/g, '')
      .split('\n')
      .filter((line) => /^\s*curl /.test(line)),
  );
  const section = (heading: string): string =>
    (body.split(`\n## ${heading}\n`)[1]?.split('\n## ')[0] ?? '').replace(/\s+/g, ' ');

  // ClawHub's skill format: "ClawHub's security analysis checks that what your skill declares
  // matches what it actually does", and "Do not add conflicting license terms in `SKILL.md`".
  it('is named for its folder, declares the key it reads, and sets no license', () => {
    expect(front).toMatch(/^name: xipsign$/m);
    expect(front).toMatch(/^description: \S/m);
    expect(front).toMatch(/requires:\n\s+env:\n\s+- XIPSIGN_KEY\n/);
    expect(front).toMatch(/primaryEnv: XIPSIGN_KEY$/m);
    expect(front).not.toMatch(/^license:/m);
  });

  it("sends the key to XipSign's API and nowhere else", () => {
    const keyed = commands.filter((command) => command.includes('XIPSIGN_KEY'));
    expect(keyed.length).toBeGreaterThan(0);
    for (const command of keyed) {
      const origins = [...command.matchAll(/https?:\/\/[^\s'"]+/g)].map(
        ([url]) => new URL(url).origin,
      );
      expect(origins).toEqual([API]);
    }
    for (const command of commands.filter((each) => !keyed.includes(each))) {
      expect(command).not.toContain('Authorization');
    }
  });

  // ClawHub's acceptable use bars "spending/charging tools without clear human approval": a live
  // key's envelope is billed.
  it('has the assistant ask before it sends', () => {
    expect(section('Send a document for signature')).toContain('send only once they say yes');
  });

  // A cancel can't be undone.
  it('has the assistant ask before it cancels', () => {
    expect(section('Cancel an envelope')).toContain('only once they say to cancel it');
  });

  // The one skill folder is listed in several places, so its links name the skill, not one of them.
  it('tags each link as the shared skill', () => {
    const links = [
      ...body.matchAll(/\]\((https:[^)\s]+)\)/g),
      ...front.matchAll(/homepage: (https:\S+)/g),
    ].map((match) => match[1] ?? '');
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expectListingLink(link, 'agent-skill', 'agent-skill');
  });
});

describe("the skill's listings in Cursor and Gemini CLI", () => {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(read(`${API_SKILL}/SKILL.md`))?.[1] ?? '';
  const sentence = /^description: (.+?\.) Use when/m.exec(front)?.[1];
  // Cursor: "`name` is unique, lowercase, kebab-case", and "All paths in manifest are relative and
  // valid (no `..`, no absolute paths)". Its manifest is at the plugin root, whose `skills/` folder
  // it finds on its own.
  const cursor = readJson<CursorManifest>('.cursor-plugin/plugin.json');
  // Gemini CLI: "Ensure your `gemini-extension.json` file is in the absolute root of the
  // repository", its `name` "lowercase or numbers and use dashes instead of underscores or
  // spaces", and "Place skill definitions in a `skills/` directory".
  const gemini = readJson<GeminiManifest>('gemini-extension.json');

  it("name the skill's folder, at the plugin's version, with the skill's own first sentence", () => {
    expect(sentence).toBeDefined();
    for (const manifest of [cursor, gemini]) {
      expect(manifest.name).toBe('xipsign');
      expect(API_SKILL).toBe(`skills/${manifest.name}`);
      expect(manifest.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(manifest.version).toBe(claude.version);
      expect(manifest.description).toBe(sentence);
    }
    expect(/^version: (.+)$/m.exec(front)?.[1]).toBe(claude.version);
    expect(cursor.author.name).toBe(claude.author.name);
    expect(cursor.repository).toBe(claude.repository);
    expect(claude.keywords).toEqual(expect.arrayContaining(cursor.keywords));
  });

  // Neither host sends a client ID metadata document, so neither signs in to XipSign's MCP server
  // yet: each lists the skill alone, and a manifest that named a server would offer a sign-in that
  // cannot finish.
  it('name no MCP server', () => {
    for (const manifest of [cursor, gemini]) {
      expect(Object.keys(manifest).filter((key) => /mcp/i.test(key))).toEqual([]);
    }
    expect(
      files().filter(
        (path) => /(^|\/)\.?mcp[^/]*\.json$/.test(path) && !path.startsWith(`${PLUGIN}/`),
      ),
    ).toEqual([]);
  });

  it("show the plugin's one icon, by a path inside the repository", () => {
    expect(cursor.logo).toBe(ICON);
    expect(cursor.logo).not.toMatch(/^\/|\.\./);
  });

  it("carry each directory's own tags", () => {
    expectListingLink(cursor.homepage, 'cursor-marketplace', 'cursor-marketplace');
    const section = read('README.md').split('\n## Gemini CLI\n')[1]?.split('\n## ')[0] ?? '';
    expect(section).toContain(`gemini extensions install ${claude.repository}\n`);
    const links = [...section.matchAll(/\]\((https:[^)\s]+)\)/g)].map((match) => match[1] ?? '');
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expectListingLink(link, 'gemini-cli-extensions', 'gemini-cli-extensions');
    }
  });
});
