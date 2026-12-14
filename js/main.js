/* ==========================================================================
   Devindu Charles — Portfolio
   Interactions
   ========================================================================== */
(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[ch]));

  /* ---------------------------------------------------------------------
     Preloader
  --------------------------------------------------------------------- */
  const preloader = $("#preloader");
  let revealsInitialised = false;

  function initReveals() {
    if (revealsInitialised) return;
    revealsInitialised = true;
    const items = $$("[data-reveal]");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    items.forEach((el) => observer.observe(el));
  }

  let preloaderHidden = false;
  function hidePreloader() {
    if (preloaderHidden) return;
    preloaderHidden = true;
    if (preloader) preloader.classList.add("is-done");
    window.setTimeout(initReveals, 70);
    updateScrollUI();
  }

  if (document.readyState === "complete") {
    window.setTimeout(hidePreloader, 450);
  } else {
    window.addEventListener("load", () => window.setTimeout(hidePreloader, 450));
  }
  // Safety net: never keep the overlay up if an asset hangs.
  window.setTimeout(hidePreloader, 2600);

  /* ---------------------------------------------------------------------
     Header, scroll spy, progress ring, back to top
  --------------------------------------------------------------------- */
  const header = $("#site-header");
  const nav = $("#primary-nav");
  const navToggle = $("#nav-toggle");
  const navLinks = $$(".nav__link", nav);
  const toTop = $("#to-top");
  const progressCircle = $(".to-top__progress", toTop);
  const sections = $$("main section[id]");
  const ringCircumference = 2 * Math.PI * 19;

  let ticking = false;
  function updateScrollUI() {
    const y = window.scrollY || document.documentElement.scrollTop;

    header.classList.toggle("is-scrolled", y > 8);
    toTop.classList.toggle("is-visible", y > 620);

    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (progressCircle) {
      progressCircle.style.strokeDasharray = String(ringCircumference);
      progressCircle.style.strokeDashoffset = String(ringCircumference * (1 - progress));
    }

    const spyLine = y + header.offsetHeight + 140;
    let current = "";
    sections.forEach((section) => {
      if (section.offsetTop <= spyLine) current = section.id;
    });
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === "#" + current;
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    ticking = false;
  }

  function requestScrollUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);
  updateScrollUI();

  toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  /* ---------------------------------------------------------------------
     Mobile navigation
  --------------------------------------------------------------------- */
  function closeNav() {
    header.classList.remove("nav-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  }

  navToggle.addEventListener("click", () => {
    const open = header.classList.toggle("nav-open");
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });

  $$("a", nav).forEach((link) => link.addEventListener("click", closeNav));

  document.addEventListener("click", (event) => {
    if (header.classList.contains("nav-open") && !header.contains(event.target)) closeNav();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.classList.contains("nav-open")) closeNav();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 980) closeNav();
  });

  /* ---------------------------------------------------------------------
     Skill filters
  --------------------------------------------------------------------- */
  const filterButtons = $$(".filter");
  const skillCards = $$(".skill-card");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((btn) => {
        const isActive = btn === button;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });
      skillCards.forEach((card) => {
        const show = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !show);
      });
    });
  });

  /* ---------------------------------------------------------------------
     Journey tabs
  --------------------------------------------------------------------- */
  const tabs = $$(".tab");
  const tabPanels = $$(".tabpanel");

  function activateTab(tab, focus = false) {
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
      t.tabIndex = active ? 0 : -1;
    });
    tabPanels.forEach((panel) => {
      panel.hidden = panel.id !== tab.getAttribute("aria-controls");
    });
    if (focus) tab.focus();
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => activateTab(tab));
    tab.addEventListener("keydown", (event) => {
      const index = tabs.indexOf(tab);
      let next = null;
      if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
      else if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
      else if (event.key === "Home") next = tabs[0];
      else if (event.key === "End") next = tabs[tabs.length - 1];
      if (!next) return;
      event.preventDefault();
      activateTab(next, true);
    });
  });

  /* ---------------------------------------------------------------------
     Project + note data
  --------------------------------------------------------------------- */
  const PROJECTS = {
    "server-lab": {
      badge: "Personal Project",
      kicker: "Personal Project · 2025 · VMware Workstation",
      title: "Enterprise Windows Server Infrastructure Home Lab",
      overview:
        "A virtual enterprise environment built to practise real-world Windows administration end to end. One Windows Server 2019 domain controller provides centralized identity, networking, deployment, and update services for five Windows client machines.",
      highlights: [
        "Designed and deployed a virtual enterprise infrastructure using Windows Server 2019 and five Windows client machines inside VMware Workstation.",
        "Configured Active Directory Domain Services, DNS, DHCP, Windows Deployment Services, WSUS, and Group Policy to provide centralized identity, network, deployment, and update management.",
        "Implemented domain administration including users, computers, Organizational Units, and security groups, plus client domain integration and automated IP addressing.",
      ],
      stack: [
        "VMware Workstation", "Windows Server 2019", "Active Directory (AD DS)",
        "DNS", "DHCP", "WDS", "WSUS", "Group Policy",
      ],
    },
    startreck: {
      badge: "Academic Project",
      kicker: "Academic Project · NIBM · Apr 2026 – Present",
      title: "Network Design & Implementation for StarTreck Business Solutions",
      overview:
        "A secure, scalable multi-tenant enterprise network designed for a simulated business, following a hierarchical Core–Distribution–Access architecture with VLAN segmentation, VLSM addressing, and dual-ISP redundancy.",
      highlights: [
        "Designed a hierarchical Core–Distribution–Access topology with VLAN segmentation, VTP, inter-VLAN routing, IPv4 addressing (VLSM), and Layer 2 / Layer 3 switching.",
        "Implemented DHCP, DNS, NAT, ACLs, EtherChannel, SSH, Syslog, TFTP, dual-ISP redundancy, and automated configuration backups for availability, fault tolerance, and secure remote administration.",
        "Designed a centralized server farm supporting DNS, DHCP, email, NTP, and application servers, along with full IP addressing schemes, topology diagrams, hardware selection, and infrastructure documentation.",
      ],
      stack: [
        "Cisco Switching & Routing", "VLANs & VTP", "Inter-VLAN Routing",
        "IPv4 / VLSM", "ACLs & NAT", "EtherChannel", "Dual ISP", "Syslog & TFTP",
      ],
    },
    navy: {
      badge: "Hardware Project",
      kicker: "Hardware Project · NIBM · Oct 2025 – Jan 2026",
      title: "Navy Vessel Intelligent Monitoring and Automation System",
      overview:
        "A digital-logic monitoring and automation system for naval vessels, built around four independent subsystems: emergency alert, access authorization, engine and propulsion protection, and navigation and stability monitoring.",
      highlights: [
        "Designed four independent subsystems for Emergency Alert, Access Authorization, Engine & Propulsion Protection, and Navigation & Stability Monitoring to improve operational safety.",
        "Designed and optimized combinational logic circuits using Boolean algebra, truth tables, Karnaugh maps, and logic gate design for priority-based decisions from multiple sensor inputs.",
        "Built and validated a functional hardware prototype with Arduino Uno, 7404 / 7408 / 7432 logic ICs, an ultrasonic sensor, matrix keypad, LEDs, buzzers, and switches, then performed functional testing for reliability.",
      ],
      stack: [
        "Digital Logic", "Boolean Algebra & K-Maps", "Arduino Uno",
        "7404 / 7408 / 7432 ICs", "Ultrasonic Sensor", "Matrix Keypad", "Hardware Prototyping",
      ],
    },
  };

  const NOTES = {
    startreck: {
      kicker: "Engineering Note · Network Design",
      title: "Designing a secure multi-tenant enterprise network",
      meta: "6 min read · 2026",
      body: `
        <p>For my first-year network engineering project at NIBM, I designed a multi-tenant enterprise network for a simulated company, StarTreck Business Solutions. The brief was open-ended: make it secure, scalable, and resilient. These notes capture the main design decisions.</p>
        <h3>Start with hierarchy</h3>
        <p>The topology follows the Core–Distribution–Access model. Access switches aggregate endpoints and enforce port-level VLAN membership; distribution handles routing, policy, and aggregation; the core moves traffic between distribution blocks. Separating those jobs makes the network easier to scale one block at a time — and much easier to troubleshoot when something breaks.</p>
        <h3>Segment early with VLANs and VLSM</h3>
        <p>Each tenant and functional group gets its own VLAN, with VTP keeping the VLAN database consistent across switches. Inter-VLAN routing at the distribution layer keeps broadcast domains small and creates natural policy boundaries. VLSM keeps the IPv4 plan efficient, and the addressing scheme, topology, and hardware choices are documented together. A design is only maintainable when the addressing plan is legible.</p>
        <h3>Protect and observe the edge</h3>
        <p>NAT and ACLs control traffic at the boundary, while dual-ISP redundancy keeps the business reachable if one link fails. EtherChannel adds link-level resilience between switches. For operations, SSH provides secure remote administration, Syslog centralizes events, and TFTP plus automated configuration backups make recovery repeatable.</p>
        <h3>Centralize what the business depends on</h3>
        <p>A server farm hosts DNS, DHCP, email, NTP, and application services, so every tenant consumes shared services from one controlled segment. The design includes full infrastructure documentation — topology, IP addressing, and hardware selection — because the handover is part of the engineering work, not an afterthought.</p>
        <h3>What I took away</h3>
        <p>A clean network is mostly a documentation and naming problem before it is a configuration problem. Deciding the hierarchy, VLAN plan, and address space first made every later configuration step simpler, and made the finished design explainable to someone else.</p>
      `,
    },
    "server-lab": {
      kicker: "Engineering Note · Systems",
      title: "Building an enterprise Windows Server lab in VMware",
      meta: "5 min read · 2025",
      body: `
        <p>A Windows domain is the clearest way to see how identity, networking, and policy interact in an enterprise. For a personal lab, I built a virtual environment in VMware Workstation: one Windows Server 2019 domain controller and five Windows client machines.</p>
        <h3>The lab shape</h3>
        <p>One server role does a lot of heavy lifting. AD DS provides the domain, DNS resolves it, DHCP hands out addressing, WDS handles client deployment, WSUS centralizes update management, and Group Policy applies configuration to users and computers. Five clients give enough surface area to practise domain joins and policy targeting without becoming unmanageable.</p>
        <h3>Identity before services</h3>
        <p>I set up Organizational Units, users, computers, and security groups first, then integrated clients into the domain. Designing OUs around how Group Policy is applied — rather than around a simple list of names — made policy targeting much clearer, and made it obvious where to look when a setting did not land.</p>
        <h3>Deploy, update, repeat</h3>
        <p>WDS automates the client build, WSUS centralizes update approvals, and DHCP removes manual IP configuration. Together they turn a lab that takes hours to rebuild into one that resets in a fraction of the time — which is the whole point of a lab. Automated IP addressing and domain joins also expose configuration mistakes quickly, in a safe environment.</p>
        <h3>What I took away</h3>
        <p>When a domain join fails, check DNS first. When policy does not apply, check the OU and group membership before rewriting the GPO. And take a snapshot before every major change — the fastest way to learn is to have a clean point to return to.</p>
      `,
    },
  };

  /* ---------------------------------------------------------------------
     Modal
  --------------------------------------------------------------------- */
  const modal = $("#detail-modal");
  const modalContent = $("#modal-content");
  const modalDialog = $(".modal__dialog", modal);
  const modalClose = $(".modal__close", modal);
  let lastFocused = null;

  function openModal(html) {
    modalContent.innerHTML = html;
    modalDialog.scrollTop = 0;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    lastFocused = document.activeElement;
    window.requestAnimationFrame(() => {
      modalClose.focus();
      window.setTimeout(() => {
        if (modal.classList.contains("is-open") && !modalDialog.contains(document.activeElement)) {
          modalClose.focus();
        }
      }, 80);
    });
  }

  function closeModal() {
    if (!modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  document.addEventListener("focusin", (event) => {
    if (!modal.classList.contains("is-open")) return;
    if (!modalDialog.contains(event.target)) modalClose.focus();
  });

  function projectModal(project) {
    return `
      <span class="modal-kicker">${escapeHtml(project.badge)}</span>
      <h2 id="modal-title">${escapeHtml(project.title)}</h2>
      <p class="modal-meta"><span>${escapeHtml(project.kicker)}</span></p>
      <h3 class="modal-subheading">Overview</h3>
      <p>${escapeHtml(project.overview)}</p>
      <h3 class="modal-subheading">What I built</h3>
      <ul class="modal-list">
        ${project.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
      <h3 class="modal-subheading">Stack</h3>
      <ul class="chips">
        ${project.stack.map((item) => `<li class="chip">${escapeHtml(item)}</li>`).join("")}
      </ul>
    `;
  }

  function noteModal(note) {
    return `
      <span class="modal-kicker">${escapeHtml(note.kicker)}</span>
      <h2 id="modal-title">${escapeHtml(note.title)}</h2>
      <p class="modal-meta"><span>${escapeHtml(note.meta)}</span></p>
      <div class="note-body">${note.body}</div>
    `;
  }

  document.addEventListener("click", (event) => {
    const projectTrigger = event.target.closest(".js-project");
    if (projectTrigger) {
      const project = PROJECTS[projectTrigger.dataset.project];
      if (project) openModal(projectModal(project));
      return;
    }

    const noteTrigger = event.target.closest(".js-note");
    if (noteTrigger) {
      const note = NOTES[noteTrigger.dataset.note];
      if (note) openModal(noteModal(note));
      return;
    }

    if (event.target.closest("[data-modal-close]")) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (!modal.classList.contains("is-open")) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key !== "Tab") return;
    const focusables = $$(
      'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])',
      modalDialog
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ---------------------------------------------------------------------
     Toast + copy email
  --------------------------------------------------------------------- */
  const toast = $("#toast");
  let toastTimer = null;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  const copyEmail = $("#copy-email");
  if (copyEmail) {
    copyEmail.addEventListener("click", async () => {
      const email = copyEmail.dataset.email;
      try {
        await navigator.clipboard.writeText(email);
        showToast("Email copied to clipboard");
      } catch (error) {
        const helper = document.createElement("textarea");
        helper.value = email;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        try {
          document.execCommand("copy");
          showToast("Email copied to clipboard");
        } catch (fallbackError) {
          showToast(email);
        }
        helper.remove();
      }
    });
  }

  /* ---------------------------------------------------------------------
     Contact form — mailto compose
  --------------------------------------------------------------------- */
  const contactForm = $("#contact-form");
  const formStatus = $("#form-status");

  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }
      const data = new FormData(contactForm);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const subject = String(data.get("subject") || "").trim() || `Portfolio inquiry from ${name}`;
      const message = String(data.get("message") || "").trim();
      const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
      const mailto = `mailto:ashandevin@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      if (formStatus) formStatus.textContent = "Opening your email app…";
      window.location.href = mailto;
    });
  }

  /* ---------------------------------------------------------------------
     GitHub live stats (static values in the HTML are the fallback)
  --------------------------------------------------------------------- */
  const GH_USER = "ashandevin";
  const LANG_CLASS = {
    PHP: "lang-php",
    CSS: "lang-css",
    HTML: "lang-html",
    JavaScript: "lang-js",
  };

  function repoIconNode() {
    const wrapper = document.createElement("span");
    wrapper.className = "repo__icon";
    wrapper.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-code"></use></svg>';
    return wrapper;
  }

  function repoNode(repo) {
    let url;
    try {
      url = new URL(repo.html_url);
      if (url.protocol !== "https:" || url.hostname !== "github.com") return null;
    } catch (error) {
      return null;
    }

    const li = document.createElement("li");
    const link = document.createElement("a");
    link.className = "repo";
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const main = document.createElement("span");
    main.className = "repo__main";
    const name = document.createElement("strong");
    name.textContent = String(repo.name || "repository");
    const desc = document.createElement("span");
    desc.className = "repo__desc";
    desc.textContent = String(
      repo.description || (repo.language ? `${repo.language} repository` : "Public repository")
    );
    main.append(name, desc);

    const lang = document.createElement("span");
    lang.className = "repo__lang";
    if (repo.language) {
      const dot = document.createElement("i");
      dot.className = "lang-dot " + (LANG_CLASS[repo.language] || "");
      dot.setAttribute("aria-hidden", "true");
      lang.append(dot, document.createTextNode(String(repo.language)));
    } else {
      lang.textContent = "Repo";
    }

    link.append(repoIconNode(), main, lang);
    li.append(link);
    return li;
  }

  function renderRepos(repos) {
    const list = $("#repo-list");
    if (!list || !Array.isArray(repos)) return;
    const ignored = new Set([`${GH_USER}.github.io`, GH_USER]);
    const nodes = repos
      .filter((repo) => repo && !repo.fork && !ignored.has(String(repo.name || "").toLowerCase()))
      .slice(0, 3)
      .map(repoNode)
      .filter(Boolean);
    if (nodes.length) list.replaceChildren(...nodes);
  }

  const GITHUB_TIMEOUT_MS = 6000;

  async function fetchGitHubJson(path) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), GITHUB_TIMEOUT_MS);
    try {
      const response = await fetch(`https://api.github.com/${path}`, {
        headers: { Accept: "application/vnd.github+json" },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`GitHub API ${response.status}`);
      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function loadGitHubProfile() {
    try {
      const user = await fetchGitHubJson(`users/${GH_USER}`);
      if (typeof user.public_repos === "number") {
        $$("[data-gh-repos]").forEach((el) => {
          el.textContent = String(user.public_repos);
        });
      }
      if (typeof user.created_at === "string") {
        const year = new Date(user.created_at).getFullYear();
        if (Number.isFinite(year)) {
          $$("[data-gh-since]").forEach((el) => {
            el.textContent = String(year);
          });
        }
      }
    } catch (error) {
      // Static, last-known profile values remain in place.
    }
  }

  async function loadGitHubRepos() {
    try {
      const repos = await fetchGitHubJson(`users/${GH_USER}/repos?per_page=100&sort=updated`);
      if (Array.isArray(repos)) renderRepos(repos);
    } catch (error) {
      // Static, last-known repository list remains in place.
    }
  }

  function loadGitHub() {
    loadGitHubProfile();
    loadGitHubRepos();
  }

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(loadGitHub, { timeout: 3000 });
  } else {
    window.setTimeout(loadGitHub, 1500);
  }

  /* ---------------------------------------------------------------------
     Footer year
  --------------------------------------------------------------------- */
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  window.__portfolioReady = true;
})();
