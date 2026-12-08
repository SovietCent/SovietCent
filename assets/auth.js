/* Information Centre of the Union: Discord accounts
   ---------------------------------------------------
   Loaded as a module on every page. Sign-in runs through Supabase
   (OAuth 2.0 with PKCE), so the Discord client secret never reaches
   the browser. Requires supabaseUrl and supabaseKey in config.js. */

const config = window.PORTAL || {};
const SUPABASE_URL = String(config.supabaseUrl || "").trim();
const SUPABASE_KEY = String(config.supabaseKey || "").trim();
const INVITE = String(config.discordInvite || "https://discord.gg/SpPFtWF3gd").trim();
const REDIRECT_TO = new URL("account.html", window.location.href).href;
const AVATAR_PATTERN = /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//;
const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const passportHost = document.querySelector("[data-passport]");
let clientPromise = null;

/* ---------------- Supabase client ---------------- */

function connect() {
  if (!clientPromise) {
    clientPromise = (async function () {
      if (!SUPABASE_URL || !SUPABASE_KEY) {
        throw new Error("Supabase is not configured.");
      }
      const module = await import(SUPABASE_CDN);
      return module.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: {
          flowType: "pkce",
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true
        }
      });
    })();
    clientPromise.catch(function () { clientPromise = null; });
  }
  return clientPromise;
}

/* ---------------- small helpers ---------------- */

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function str(value, fallback) {
  if (typeof value !== "string") return fallback || "";
  const trimmed = value.trim();
  return trimmed || (fallback || "");
}

function wait(ms) {
  return new Promise(function (resolve) { window.setTimeout(resolve, ms); });
}

function safeAvatar(value) {
  const url = typeof value === "string" ? value.trim() : "";
  return AVATAR_PATTERN.test(url) ? url : "";
}

function monogram(text, className) {
  const letters = str(text, "?").slice(0, 2).toUpperCase();
  return make("span", className, letters);
}

function formatDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "Not recorded";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function discordIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M20.317 4.369A19.79 19.79 0 0 0 15.432 3c-.21.375-.455.88-.623 1.28a18.27 18.27 0 0 0-5.618 0A12.6 12.6 0 0 0 8.56 3a19.74 19.74 0 0 0-4.886 1.372C.583 9.09-.292 13.69.145 18.223a19.9 19.9 0 0 0 6.028 3.05c.486-.66.92-1.363 1.29-2.1a12.9 12.9 0 0 1-2.03-.98c.17-.124.336-.254.497-.388a14.2 14.2 0 0 0 12.14 0c.162.134.328.264.497.388-.65.386-1.33.714-2.032.98.37.737.804 1.44 1.29 2.1a19.86 19.86 0 0 0 6.03-3.05c.51-5.26-.87-9.82-3.538-13.854ZM8.02 15.33c-1.18 0-2.15-1.09-2.15-2.42 0-1.34.95-2.43 2.15-2.43 1.2 0 2.17 1.1 2.15 2.43 0 1.33-.95 2.42-2.15 2.42Zm7.96 0c-1.18 0-2.15-1.09-2.15-2.42 0-1.34.95-2.43 2.15-2.43 1.2 0 2.17 1.1 2.15 2.43 0 1.33-.94 2.42-2.15 2.42Z");
  svg.append(path);
  return svg;
}

/* ---------------- masthead control ---------------- */

function mountAuthSlot() {
  const tools = document.querySelector(".masthead__tools");
  if (!tools || tools.querySelector("[data-auth]")) return;
  const slot = make("span", "authslot");
  slot.setAttribute("data-auth", "");
  tools.insertBefore(slot, tools.firstElementChild);
}

function paintMastheadSignedOut() {
  const slot = document.querySelector("[data-auth]");
  if (!slot) return;
  slot.replaceChildren();
  const button = make("button", "toolbtn authbtn");
  button.type = "button";
  button.setAttribute("aria-label", "Sign in with Discord");
  button.append(discordIcon(), make("span", "", "Sign in"));
  button.addEventListener("click", function () { beginSignIn(button); });
  slot.append(button);
}

function paintMastheadSignedIn(slot, user) {
  const meta = user.user_metadata || {};
  const name = str(meta.preferred_username || meta.user_name || meta.full_name || meta.name, "Citizen");
  const avatar = safeAvatar(meta.avatar_url || meta.picture);

  slot.replaceChildren();
  const link = document.createElement("a");
  link.className = "authchip";
  link.href = "account.html";
  link.title = "Your citizen account";
  if (avatar) {
    const img = document.createElement("img");
    img.className = "authchip__avatar";
    img.src = avatar;
    img.alt = "";
    img.width = 30;
    img.height = 30;
    link.append(img);
  } else {
    link.append(monogram(name, "authchip__monogram"));
  }
  link.append(make("span", "authchip__name", "@" + name));
  slot.append(link);
}

function updateMasthead(user) {
  const slot = document.querySelector("[data-auth]");
  if (!slot) return;
  if (user) paintMastheadSignedIn(slot, user);
  else paintMastheadSignedOut();
}

/* ---------------- sign-in ---------------- */

async function beginSignIn(button) {
  if (button) {
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
  }
  try {
    const supabase = await connect();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: REDIRECT_TO }
    });
    if (error) throw error;
  } catch (error) {
    if (button) {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
    if (passportHost) {
      passportHost.replaceChildren(emptyPassport("Discord sign-in could not be started. Please try again in a moment."));
    } else {
      window.location.href = "account.html?error=signin";
    }
  }
}

/* ---------------- passport ---------------- */

function passportHead(type) {
  const head = make("div", "passport__head");
  const text = make("div", "passport__headtext");
  text.append(
    make("p", "passport__country", "Союз Советских Суверенных Республик"),
    make("h2", "", "Union citizen passport"),
    make("p", "passport__type", type)
  );
  const emblem = document.createElement("img");
  emblem.className = "passport__emblem";
  emblem.src = "assets/emblem.svg";
  emblem.alt = "";
  emblem.width = 60;
  emblem.height = 60;
  head.append(text, emblem);
  return head;
}

function field(label, value, mono) {
  const row = make("div", "passport__field");
  row.append(make("dt", "", label), make("dd", mono ? "is-mono" : "", value));
  return row;
}

function passportFoot(mrz) {
  const foot = make("div", "passport__foot");
  foot.append(make("p", "passport__mrz", mrz));
  const join = document.createElement("a");
  join.className = "btn btn--red";
  join.href = INVITE;
  join.target = "_blank";
  join.rel = "noopener noreferrer";
  join.setAttribute("data-discord", "");
  join.textContent = "Join the assembly";
  foot.append(join);
  return foot;
}

function passport(profile) {
  const username = str(profile.username, "citizen");
  const displayName = str(profile.display_name, username);
  const discordId = str(profile.discord_id);
  const avatar = safeAvatar(profile.avatar_url);

  const card = make("article", "passport");
  card.append(passportHead("Citizen registration · Information Centre"));

  const body = make("div", "passport__body");
  const photo = make("div", "passport__photo");
  if (avatar) {
    const img = document.createElement("img");
    img.src = avatar;
    img.alt = "Portrait of " + displayName;
    img.addEventListener("error", function () {
      img.replaceWith(monogram(displayName, "passport__monogram"));
    });
    photo.append(img);
  } else {
    photo.append(monogram(displayName, "passport__monogram"));
  }
  photo.append(make("p", "passport__id", "No. " + (discordId ? discordId.slice(-6) : "pending")));

  const fields = make("dl", "passport__fields");
  const ageRow = field("Roleplay age", profile.rp_age === null || profile.rp_age === undefined ? "Not recorded" : String(profile.rp_age));
  ageRow.querySelector("dd").setAttribute("data-rp-age", "");
  fields.append(
    field("Name", displayName),
    field("Username", "@" + username),
    field("Discord user ID", discordId || "Not recorded", true),
    field("Registered", formatDate(profile.created_at)),
    ageRow
  );
  body.append(photo, fields);

  const bio = make("div", "passport__bio");
  bio.append(make("p", "passport__bio-label", "Citizen biography"));
  const bioText = make("p", "passport__bio-text", str(profile.bio, "No biography filed."));
  bioText.setAttribute("data-rp-bio", "");
  bio.append(bioText);
  card.append(body, bio);

  const mrz = [
    "USSR",
    username.toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 18) || "CITIZEN",
    discordId || "000000000000000000"
  ].join("<");

  const actions = make("div", "passport__actions");
  const out = make("button", "btn btn--line", "Sign out");
  out.type = "button";
  out.setAttribute("data-signout", "");
  actions.append(out, make("p", "", "Signed in with Discord. The record is held by the Information Centre."));

  const fragment = document.createDocumentFragment();
  fragment.append(card, actions);
  return fragment;
}

function emptyPassport(message) {
  const card = make("article", "passport passport--empty");
  card.append(passportHead("Citizen account · Not presented"));

  const body = make("div", "passport__body passport__body--single");
  const inner = make("div", "passport__empty");
  if (message) inner.append(make("p", "passport__error", message));
  inner.append(
    make("h3", "", "No document is presented"),
    make("p", "", "Sign in with Discord to view the citizen record held for your account. Any Discord account may sign in; the record is filed automatically on first arrival.")
  );

  const button = make("button", "btn btn--red");
  button.type = "button";
  button.append(discordIcon(), make("span", "", "Sign in with Discord"));
  button.addEventListener("click", function () { beginSignIn(button); });
  inner.append(button, make("p", "passport__hint", "Your Discord username, display name, avatar and account ID are used to present the document."));

  body.append(inner);
  card.append(body, passportFoot("USSR · INFORMATION CENTRE · PUBLIC RECORD"));
  return card;
}

function status(text) {
  return make("p", "passport__status", text);
}

function readError() {
  const value = new URLSearchParams(window.location.search).get("error");
  return value ? "Discord sign-in could not be started. Please try again." : "";
}

/* ---------------- account data ---------------- */

function fallbackProfile(user) {
  const meta = user.user_metadata || {};
  const claims = meta.custom_claims || {};
  const username = str(meta.preferred_username || meta.user_name || meta.full_name || meta.name, "citizen");
  return {
    id: user.id,
    discord_id: str(meta.provider_id || meta.sub),
    username: username,
    display_name: str(claims.global_name || meta.global_name || meta.full_name, username),
    avatar_url: str(meta.avatar_url || meta.picture),
    created_at: user.created_at
  };
}

/* The stored record is refreshed from the Discord account on every sign-in.
   If that call is unavailable, the live session data still wins below. */
async function refreshProfile(supabase) {
  try {
    await supabase.rpc("refresh_own_profile");
  } catch (error) {
    /* Rendering falls back to the Discord metadata already held in the session. */
  }
}

function mergeLiveIdentity(profile, user) {
  const live = fallbackProfile(user);
  return {
    ...profile,
    username: str(live.username, profile.username),
    display_name: str(live.display_name, profile.display_name),
    avatar_url: str(live.avatar_url, profile.avatar_url),
    discord_id: str(profile.discord_id, live.discord_id)
  };
}

async function loadProfile(supabase, user) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, discord_id, username, display_name, avatar_url, created_at, bio, rp_age")
      .eq("id", user.id)
      .maybeSingle();
    if (!error && data) return data;
    if (attempt < 2) await wait(700);
  }
  return fallbackProfile(user);
}

function roleplayEditor(supabase, profile) {
  const panel = make("section", "passport-edit");
  const heading = make("h2", "", "Roleplay details");
  heading.id = "roleplay-heading";
  panel.setAttribute("aria-labelledby", "roleplay-heading");
  panel.append(
    heading,
    make("p", "passport-edit__intro", "Your roleplay age and biography are printed on the passport above. They are stored with your account, so they stay when you come back. Only you can change them.")
  );

  const form = make("form", "passport-edit__form");
  form.noValidate = true;

  const ageField = make("div", "passport-edit__field passport-edit__field--age");
  const ageLabel = make("label", "", "Roleplay age");
  ageLabel.htmlFor = "rp-age";
  const ageInput = document.createElement("input");
  ageInput.id = "rp-age";
  ageInput.name = "rp_age";
  ageInput.type = "number";
  ageInput.min = "16";
  ageInput.max = "120";
  ageInput.step = "1";
  ageInput.inputMode = "numeric";
  ageInput.placeholder = "16 to 120";
  ageInput.value = profile.rp_age === null || profile.rp_age === undefined ? "" : String(profile.rp_age);
  ageField.append(ageLabel, ageInput, make("p", "passport-edit__hint", "Optional. A whole number from 16 to 120."));

  const bioField = make("div", "passport-edit__field passport-edit__field--bio");
  const bioLabel = make("label", "", "Short biography");
  bioLabel.htmlFor = "rp-bio";
  const bioInput = document.createElement("textarea");
  bioInput.id = "rp-bio";
  bioInput.name = "bio";
  bioInput.rows = 4;
  bioInput.maxLength = 280;
  bioInput.placeholder = "A line or two about your role in the Union.";
  bioInput.value = str(profile.bio);
  const count = make("span", "", String(bioInput.value.length));
  const countLine = make("p", "passport-edit__count");
  countLine.append(count, document.createTextNode(" / 280 characters"));
  bioField.append(bioLabel, bioInput, countLine);

  const actions = make("div", "passport-edit__actions");
  const save = make("button", "btn btn--red", "Save details");
  save.type = "submit";
  const statusMsg = make("p", "passport-edit__status");
  statusMsg.setAttribute("role", "status");
  statusMsg.setAttribute("aria-live", "polite");
  actions.append(save, statusMsg);

  form.append(ageField, bioField, actions);
  panel.append(form);

  function say(text, tone) {
    statusMsg.textContent = text;
    statusMsg.className = "passport-edit__status" + (tone ? " is-" + tone : "");
  }

  function paintCount() {
    count.textContent = String(bioInput.value.length);
  }

  bioInput.addEventListener("input", paintCount);

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const rawAge = ageInput.value.trim();
    const age = rawAge === "" ? null : Number(rawAge);
    if (age !== null && (!Number.isInteger(age) || age < 16 || age > 120)) {
      say("Enter a whole age between 16 and 120.", "error");
      ageInput.focus();
      return;
    }

    save.disabled = true;
    say("Saving…", "");
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ bio: bioInput.value.trim() || null, rp_age: age })
        .eq("id", profile.id)
        .select("bio, rp_age")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("No record was updated.");

      const ageCell = document.querySelector("[data-rp-age]");
      if (ageCell) ageCell.textContent = data.rp_age === null || data.rp_age === undefined ? "Not recorded" : String(data.rp_age);
      const bioCell = document.querySelector("[data-rp-bio]");
      if (bioCell) bioCell.textContent = str(data.bio, "No biography filed.");
      bioInput.value = data.bio || "";
      paintCount();
      say("Details saved.", "ok");
    } catch (error) {
      say("The details could not be saved. Please try again.", "error");
    } finally {
      save.disabled = false;
    }
  });

  return panel;
}

async function renderAccount(supabase, user) {
  if (!passportHost) return;

  if (!user) {
    passportHost.replaceChildren(emptyPassport(readError()));
    return;
  }

  passportHost.replaceChildren(status("Presenting the citizen record…"));
  await refreshProfile(supabase);
  const profile = mergeLiveIdentity(await loadProfile(supabase, user), user);
  passportHost.replaceChildren(passport(profile));
  passportHost.append(roleplayEditor(supabase, profile));

  const signOut = passportHost.querySelector("[data-signout]");
  if (signOut) {
    signOut.addEventListener("click", async function () {
      signOut.disabled = true;
      try {
        await supabase.auth.signOut({ scope: "local" });
      } finally {
        window.location.reload();
      }
    });
  }
}

/* ---------------- start ---------------- */

async function startSession() {
  let supabase;
  try {
    supabase = await connect();
  } catch (error) {
    if (passportHost) {
      passportHost.replaceChildren(emptyPassport("Sign-in is unavailable right now. Please try again later."));
    }
    return;
  }

  const { data } = await supabase.auth.getSession();
  const session = data ? data.session : null;

  updateMasthead(session ? session.user : null);
  if (passportHost) await renderAccount(supabase, session ? session.user : null);

  supabase.auth.onAuthStateChange(function (_event, nextSession) {
    updateMasthead(nextSession ? nextSession.user : null);
    if (passportHost) renderAccount(supabase, nextSession ? nextSession.user : null);
  });
}

mountAuthSlot();
paintMastheadSignedOut();
if (passportHost) passportHost.replaceChildren(status("Presenting the citizen record…"));
startSession();
