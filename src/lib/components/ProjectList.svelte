<script lang="ts">
  import { projectItems } from "$lib/utils/projects";
</script>

<ul class="project-list">
  {#each projectItems as p}
    <li>
      {#if p.page}
        <a href={`/projects/${p.slug}`} class="title">{p.title}</a>
      {:else}
        <a href={p.repo} target="_blank" rel="noopener noreferrer" class="title">{p.title}</a>
      {/if}
      <span class="tagline">{p.tagline}</span>
      <p class="summary">{p.summary}</p>
      {#if p.install}
        <pre class="install"><code>{p.install}</code></pre>
      {/if}
      <p class="meta">
        {p.year} · {p.tags.join(" · ")} ·
        <a href={p.repo} target="_blank" rel="noopener noreferrer">source</a>
      </p>
    </li>
  {/each}
</ul>

<style>
  .project-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 1.6rem;
  }

  .title {
    font-family: var(--font-ui);
    font-weight: 600;
    font-size: 1.05rem;
    text-decoration: none;
  }

  .title::after {
    content: " →";
    opacity: 0;
    transition: opacity 0.15s;
  }

  .title:hover {
    text-decoration: underline;
    text-decoration-thickness: 1px;
  }

  .title:hover::after {
    opacity: 1;
  }

  .tagline {
    font-family: var(--font-ui);
    font-size: 0.95rem;
    color: var(--muted);
  }

  .summary {
    margin: 0.3rem 0 0.4rem;
    color: var(--muted);
    font-size: 1rem;
  }

  .install {
    margin: 0.5rem 0;
    padding: 0.5rem 0.75rem;
    background: var(--code-bg);
    border: 1px solid var(--rule);
    border-radius: 6px;
    overflow-x: auto;
    font-family: var(--font-mono);
    font-size: 0.8rem;
  }

  .meta {
    margin: 0;
  }

  .meta a {
    color: var(--muted);
  }
</style>
