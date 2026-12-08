/* Information Centre of the Union: site behaviour
   Plain ES5-friendly JavaScript. No dependencies, no build step. */

(function () {
  "use strict";

  var config = window.PORTAL || {};

  /* ---------------- mobile navigation ---------------- */

  var toggle = document.querySelector(".navtoggle");
  var nav = document.getElementById("site-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---------------- Moscow clock ---------------- */

  var clock = document.getElementById("moscow-time");
  var offset = typeof config.moscowOffsetHours === "number" ? config.moscowOffsetHours : 3;

  function tick() {
    if (!clock) return;
    var now = new Date();
    var utc = now.getTime() + now.getTimezoneOffset() * 60000;
    var local = new Date(utc + offset * 3600000);
    var h = local.getHours();
    var m = local.getMinutes();
    clock.textContent = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
    clock.setAttribute("datetime", local.toISOString());
  }
  tick();
  if (clock) setInterval(tick, 30000);

  /* ---------------- community invitation ---------------- */

  var invite = (config.discordInvite || "").trim();
  var joinLinks = document.querySelectorAll("[data-discord]");

  Array.prototype.forEach.call(joinLinks, function (link) {
    if (!invite) return;
    link.href = invite;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });

  /* ---------------- site search ---------------- */

  var INDEX = [
    { t: "Overview of the Union", u: "union.html", d: "Territory, population, languages and the constitutional basis of the Union.", k: "ussr soviet union overview country facts population republics map" },
    { t: "History and the New Union Treaty", u: "union.html#history", d: "From 1917 to the 1991 treaty and the reforms that followed.", k: "history 1917 revolution 1991 treaty perestroika timeline" },
    { t: "Symbols of the Union", u: "union.html#symbols", d: "The flag, the emblem and the anthem.", k: "flag emblem anthem symbols red banner cog hammer sickle" },
    { t: "President of the Union", u: "government.html#president", d: "Head of state, elections, powers and term limits.", k: "president head of state election term" },
    { t: "Supreme Soviet", u: "government.html#supreme-soviet", d: "The bicameral legislature: Soviet of the Union and Soviet of Republics.", k: "parliament legislature supreme soviet deputies law" },
    { t: "Council of Ministers", u: "government.html#ministers", d: "The government of the Union and its ministries.", k: "government ministers premier council cabinet ministries" },
    { t: "Constitutional Court", u: "government.html#court", d: "Judicial review and the protection of the Union Treaty.", k: "court justice law constitution review" },
    { t: "Citizenship and rights", u: "government.html#citizenship", d: "Union and republic citizenship, movement and language rights.", k: "citizenship passport rights language movement" },
    { t: "Political parties", u: "government.html#parties", d: "The ruling market socialists, the three opposition parties, and how to found a party.", k: "parties party system market socialists eco marxist council communist leninist ruling opposition application founding join" },
    { t: "The fifteen republics", u: "republics.html", d: "Capitals, populations and the status of each constituent republic.", k: "republics russia ukraine belarus kazakhstan georgia armenia azerbaijan baltic moldova central asia" },
    { t: "Economy of the Union", u: "economy.html", d: "The socialist market model, key sectors and current indicators.", k: "economy gdp ruble industry agriculture trade reform market" },
    { t: "Citizen services", u: "services.html", d: "Passports, housing, work, family, education, business, travel and health.", k: "services passport housing pension benefits permits documents apply" },
    { t: "Passport and registration", u: "services.html#identity", d: "Internal passport, Union passport and propiska registration.", k: "passport propiska registration identity documents" },
    { t: "Housing and utilities", u: "services.html#housing", d: "Housing queue registration, privatisation and tariff appeals.", k: "housing flat apartment queue utilities rent privatisation" },
    { t: "Pensions and labour records", u: "services.html#work", d: "Labour book, pension record and employment exchange.", k: "pension work labour book employment job wages" },
    { t: "Chronicle of the Union", u: "news.html", d: "Official communiqués, decrees and sessions of the Supreme Soviet.", k: "news chronicle decrees announcements press 2026" },
    { t: "About this portal", u: "about.html", d: "How the portal is published and what kind of project it belongs to.", k: "about editorial note disclaimer mock government roleplay discord" }
  ];

  var panel = document.querySelector(".searchpanel");
  var input = panel ? panel.querySelector("input[type='search']") : null;
  var results = panel ? panel.querySelector(".searchresults") : null;
  var lastFocus = null;

  function render(query) {
    if (!results) return;
    var q = query.trim().toLowerCase();
    results.innerHTML = "";

    if (!q) {
      results.innerHTML = '<li class="nohit">Type a word such as <em>passport</em>, <em>republics</em> or <em>treaty</em>.</li>';
      return;
    }

    var hits = INDEX.filter(function (item) {
      return (item.t + " " + item.d + " " + item.k).toLowerCase().indexOf(q) !== -1;
    }).slice(0, 8);

    if (!hits.length) {
      results.innerHTML = '<li class="nohit">No pages match “' + query.replace(/[<>&]/g, "") + '”.</li>';
      return;
    }

    hits.forEach(function (item) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = item.u;
      var strong = document.createElement("strong");
      strong.textContent = item.t;
      var span = document.createElement("span");
      span.textContent = item.d;
      a.appendChild(strong);
      a.appendChild(span);
      li.appendChild(a);
      results.appendChild(li);
    });
  }

  function openSearch() {
    if (!panel) return;
    lastFocus = document.activeElement;
    panel.hidden = false;
    document.body.style.overflow = "hidden";
    if (input) {
      input.value = "";
      render("");
      window.setTimeout(function () { input.focus(); }, 20);
    }
  }

  function closeSearch() {
    if (!panel) return;
    panel.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-search-open]"), function (btn) {
    btn.addEventListener("click", openSearch);
  });

  if (panel) {
    panel.addEventListener("click", function (event) {
      if (event.target === panel || event.target.hasAttribute("data-search-close")) closeSearch();
    });
    if (input) {
      input.addEventListener("input", function () { render(input.value); });
    }
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && panel && !panel.hidden) {
      closeSearch();
      return;
    }
    var tag = (event.target && event.target.tagName) || "";
    var typing = tag === "INPUT" || tag === "TEXTAREA" || (event.target && event.target.isContentEditable);
    if (event.key === "/" && !typing && (!panel || panel.hidden)) {
      event.preventDefault();
      openSearch();
    }
  });

  /* ---------------- service category filter ---------------- */

  var chips = document.querySelectorAll("[data-filter]");
  var services = document.querySelectorAll("[data-cat]");
  var filterNote = document.querySelector("[data-filter-note]");
  var emptyState = document.querySelector("[data-empty]");

  if (chips.length && services.length) {
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener("click", function () {
        var value = chip.getAttribute("data-filter");

        Array.prototype.forEach.call(chips, function (other) {
          other.setAttribute("aria-pressed", other === chip ? "true" : "false");
        });

        var shown = 0;
        Array.prototype.forEach.call(services, function (card) {
          var match = value === "all" || card.getAttribute("data-cat") === value;
          card.hidden = !match;
          if (match) shown += 1;
        });

        if (filterNote) {
          filterNote.textContent = value === "all"
            ? "Showing all " + shown + " services."
            : "Showing " + shown + " service" + (shown === 1 ? "" : "s") + " in this category.";
        }
        if (emptyState) emptyState.hidden = shown !== 0;
      });
    });
  }
})();
