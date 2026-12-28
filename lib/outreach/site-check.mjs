// Only the public home and contact pages of a directory website are candidates.
// No cookies, form submissions, directory addresses in URLs, or third-party APIs.
import { get } from "node:https";
import { lookup } from "node:dns";
import { isIPv4 } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { validEmail } from "./model.mjs";

const agent = "WhoKnowsAProDirectoryAudit";
const normalize = (s) => s.toLowerCase().replace(/^www\./, "");
export function site(value) {
  try {
    const url = new URL(value);
    const host = normalize(url.hostname);
    if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password ||
        !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(host) ||
        /(^|\.)(localhost|internal|local|test|invalid|example|onion|home|arpa|whoknowsapro\.com|facebook\.com|instagram\.com|linkedin\.com|x\.com|linktr\.ee|yelp\.com|google\.com|sites\.google\.com|wixsite\.com|wordpress\.com|square\.site|weebly\.com)$/.test(host)) return "";
    return host;
  } catch {
    return "";
  }
}

// Reject non-public networks, including metadata addresses. Pass only the checked
// address to the TLS socket, retaining the original hostname for SNI/certificates.
export function publicV4(ip) {
  if (!isIPv4(ip)) return false;
  const [a,b,c] = ip.split(".").map(Number);
  return a > 0 && a < 224 && a !== 10 && a !== 127 &&
    !(a === 100 && b >= 64 && b <= 127) && !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && (b === 168 || (b === 0 && [0,2].includes(c)) || (b === 88 && c === 99))) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113);
}
function publicLookup(host, options, done) {
  lookup(host, { family: 4, all: true }, (err, rows) => {
    if (err || !rows?.length || rows.some((r) => !publicV4(r.address)))
      return done(new Error("Unavailable site"));
    if (options.all) return done(null, rows);
    done(null, rows[0].address, 4);
  });
}

function request(url, signal) {
  return new Promise((resolve, reject) => {
    const req = get(url, {
      signal, agent: false, family: 4, lookup: publicLookup,
      headers: { "User-Agent": agent + "/1.0 (+https://whoknowsapro.com/)", Accept: "text/html,text/plain" },
    }, (res) => {
      const { statusCode: status, headers } = res;
      res.on("error", reject);
      if (status !== 200) {
        res.destroy();
        resolve({ status, location: headers.location });
        return;
      }
      const max = url.pathname === "/robots.txt" ? 128000 : 1200000;
      let length = 0;
      const parts = [];
      res.on("data", (chunk) => {
        length += chunk.length;
        if (length > max) res.destroy(new Error("Response too large"));
        else parts.push(chunk);
      });
      res.on("end", () => resolve({
        status, type: headers["content-type"] || "", body: Buffer.concat(parts).toString("utf8"),
      }));
    });
    req.on("error", reject);
  });
}

// Conservatively combine applicable directives. When a rule cannot be
// interpreted reliably, put that site aside for a person to check.
export function policy(text) {
  const denied = [];
  let applies = false, rules = false, delay = 1050;
  for (const row of text.split(/\r?\n/)) {
    const line = row.split("#")[0].trim();
    const i = line.indexOf(":");
    if (i < 0) continue;
    const name = line.slice(0, i).trim().toLowerCase(), val = line.slice(i + 1).trim();
    if (name === "user-agent") {
      if (rules) applies = false;
      applies ||= val === "*" || agent.toLowerCase().includes(val.toLowerCase());
      rules = false;
    } else if (["allow", "disallow", "crawl-delay"].includes(name)) {
      rules = true;
      if (!applies || !val) continue;
      if (name === "disallow") denied.push(val.split(/[*$]/)[0]);
      if (name === "crawl-delay") delay = Math.max(delay, Number(val) * 1000);
    }
  }
  return { delay, allows: (path) => delay <= 3000 && !denied.some((p) => path.startsWith(p)) };
}

const plainName = (s) => s.toLowerCase().replace(/&amp;|&/g, " and ")
  .replace(/[^a-z0-9]+/g, " ").replace(/\b(inc|corp|llc|ltd)\b/g, " ").replace(/\s+/g, " ").trim();

export function inspectPages(c, pages) {
  const host = site(c.website);
  const found = new Map();
  let named = false, florida = false;
  const name = plainName(c.name);
  for (const { url, html } of pages) {
    if (!host || site(url) !== host) return { issue: "Website changed" };
    const content = html.replace(/<!--[\s\S]*?-->|<(script|style|svg|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/&#(?:64|x40);|&commat;/gi, "@").replace(/&nbsp;/gi, " ");
    const visible = content.replace(/<[^>]{0,8192}>/g, " ").replace(/\s+/g, " ");
    if (/no (?:unsolicited|solicitation|marketing emails?|sales (?:calls?|emails?)|scraping|harvesting)|do not (?:solicit|harvest|scrape|use (?:this|our|the) (?:address|email|information) for (?:sales|marketing))|unsolicited (?:commercial|marketing|email)|(?:scrap(?:ing|ers)|harvesting) (?:is )?(?:prohibited|forbidden)/i.test(visible))
      return { issue: "Check website contact restrictions" };
    named ||= name.length >= 4 && (" " + plainName(visible) + " ").includes(" " + name + " ");
    florida ||= /\bFlorida\b|\bFL[ ,]+\d{5}\b/i.test(visible);
    const links = [...content.matchAll(/\bhref\s*=\s*["']mailto:([^"'\s?#]+)/gi)].map((m) => m[1]);
    const emails = visible.match(/[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,189}\.[a-z]{2,63}\b/gi) || [];
    for (const address of [...emails,...links]) {
      const email = address.toLowerCase();
      if (validEmail(email)) found.set(email, url);
    }
  }
  if (!named || !florida) return { issue: "Confirm the business name and Florida location" };
  if (!found.size) return { issue: "No public email found" };
  if (found.size !== 1) return { issue: "Multiple addresses on the website" };
  const [[email, source]] = found;
  if (email.split("@")[1] !== host || /^(?:abuse|billing|careers?|compliance|copyright|dmca|do-?not-?reply|hr|jobs?|legal|no-?reply|privacy|security|spam|webmaster|admin-?alerts|unsubscribe|accounting|payments?|invoices?|hiring|recruiting|emergenc(?:y|ies)|claims|returns|disputes|complaints)(?:[+._-][^@]+)?@/i.test(email))
    return { issue: "Confirm the mailbox or domain" };
  if (c.email && c.email !== email) return { issue: "Website and saved address differ" };
  return { email, source };
}

export async function inspectSite(c, read = request, pause = sleep, inspect = inspectPages) {
  const host = site(c.website);
  if (!host) return { issue: "Check the official website" };
  const signal = AbortSignal.timeout(11000);
  try {
    let origin = "https://" + new URL(c.website).hostname;
    let rules, last = 0;
    const load = async (url) => {
      if (url.protocol !== "https:" || site(url) !== host || url.search || url.hash)
        throw Error("External or unsupported URL");
      const wait = last + (rules?.delay || 1050) - Date.now();
      if (wait > 0) await pause(wait, undefined, { signal });
      last = Date.now();
      return read(url, signal);
    };
    const robots = async () => {
      const r = await load(new URL("/robots.txt", origin));
      if (r.status === 404) return policy("");
      if (r.status !== 200 || /<html|<!doctype/i.test(r.body)) throw Error("Policy unavailable");
      return policy(r.body);
    };
    // Accept a canonical www redirect only after checking that host's rules.
    rules = await robots();
    async function page(path, redirects = 0) {
      if (!rules.allows(path) || redirects > 2) throw Error("Restricted or redirected");
      const url = new URL(path, origin);
      const r = await load(url);
      if ([301,302,307,308].includes(r.status) && r.location) {
        const next = new URL(r.location, url);
        if (next.protocol !== "https:" || site(next) !== host || next.search ||
            next.hash || next.pathname.replace(/\/$/, "") !== path.replace(/\/$/, ""))
          throw Error("Check redirect");
        if (next.origin !== origin) {
          origin = next.origin;
          rules = await robots();
        }
        return page(next.pathname, redirects + 1);
      }
      if (r.status !== 200 || !/^text\/html\b/i.test(r.type)) throw Error("Unavailable page");
      return { url: url.href, html: r.body };
    }
    const root = await page("/");
    const pages = [root];
    for (const m of root.html.matchAll(/\bhref\s*=\s*["']([^"']{1,500})["']/gi)) {
      let link;
      try { link = new URL(m[1], root.url); } catch { continue; }
      if (link.origin === origin && /^\/(?:contact|contact-us|get-in-touch)(?:\.html?)?\/?$/i.test(link.pathname)) {
        pages.push(await page(link.pathname));
        break;
      }
    }
    return inspect(c, pages);
  } catch {
    return { issue: "Website unavailable or restricted" };
  }
}
