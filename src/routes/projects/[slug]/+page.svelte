<script lang="ts">
  import Seo from "$lib/components/Seo.svelte";
  import type { PageData } from "./$types";

  export let data: PageData;
</script>

<Seo title={`${data.item.title}: ${data.item.tagline} · Prem Mankar`} description={data.item.summary} type="article" />

<article class="wrap">
  <p class="meta">Open source · {data.item.year} · {data.item.tags.join(" · ")}</p>
  <h1 class="title">{data.item.title}: {data.item.tagline}</h1>
  <p class="links">
    <a href={data.item.repo} target="_blank" rel="noopener noreferrer">Source on GitHub</a>
  </p>
  <div class="prose-body">
    {@html data.html}
  </div>
  <p class="back"><a href="/work">← All work</a></p>
</article>

<style>
  .title {
    font-size: 1.9rem;
    margin: 0.4rem 0 0.6rem;
  }

  .links {
    margin: 0 0 1.5rem;
    font-family: var(--font-ui);
    font-size: 0.95rem;
  }

  .back {
    margin-top: 3rem;
    font-family: var(--font-ui);
    font-size: 0.95rem;
  }
</style>
