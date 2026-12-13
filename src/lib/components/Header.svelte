<script>
  import { page } from "$app/stores";
  import { onMount } from "svelte";

  let dark = false;

  const nav = [
    { href: "/work", label: "Work" },
    { href: "/blogs", label: "Writing" },
    { href: "/contact", label: "Contact" },
    { href: "/Prem-Mankar-Resume.pdf", label: "Résumé", external: true }
  ];

  onMount(() => {
    dark = document.documentElement.classList.contains("dark");
  });

  function toggleTheme() {
    dark = !dark;
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch (e) {}
  }

  $: path = $page.url.pathname;
</script>

<header class="wrap site-header">
  <a href="/" class="name">Prem Mankar</a>
  <nav aria-label="Main">
    {#each nav as item}
      <a
        href={item.href}
        target={item.external ? "_blank" : undefined}
        rel={item.external ? "noopener" : undefined}
        aria-current={!item.external && path.startsWith(item.href) ? "page" : undefined}
      >{item.label}</a>
    {/each}
    <button type="button" on:click={toggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
      {dark ? "Light" : "Dark"}
    </button>
  </nav>
</header>

<style>
  .site-header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75rem 1.5rem;
    padding-top: 2.5rem;
    padding-bottom: 2.5rem;
    font-family: var(--font-ui);
  }

  .name {
    font-weight: 600;
    font-size: 1.15rem;
    text-decoration: none;
  }

  nav {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 1.1rem;
    font-size: 0.95rem;
  }

  nav a {
    color: var(--muted);
    text-decoration: none;
  }

  nav a:hover,
  nav a[aria-current="page"] {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--accent);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
  }

  button {
    font: inherit;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    color: var(--muted);
    background: none;
    border: 1px solid var(--rule);
    border-radius: 4px;
    padding: 0.1rem 0.5rem;
    cursor: pointer;
  }

  button:hover {
    color: var(--ink);
    border-color: var(--muted);
  }
</style>
