<script lang="ts">
  import { workItems } from "$lib/utils/work";
</script>

<ul class="work-list">
  {#each workItems as w}
    <li>
      <a href={`/work/${w.slug}`} class="title">{w.title}</a>
      <p class="role"><span>My role:</span> {w.role}</p>
      <p class="summary">{w.summary}</p>
      <p class="meta">{w.year} · {w.tags.join(" · ")}</p>
    </li>
  {/each}
</ul>

<style>
  .work-list {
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

  .role {
    margin: 0.3rem 0 0;
    font-family: var(--font-ui);
    font-size: 0.9rem;
  }

  .role span {
    color: var(--muted);
  }

  .summary {
    margin: 0.3rem 0 0.2rem;
    color: var(--muted);
    font-size: 1rem;
  }

  .meta {
    margin: 0;
  }
</style>
