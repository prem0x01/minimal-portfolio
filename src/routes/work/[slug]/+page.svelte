<script lang="ts">
  import Seo from "$lib/components/Seo.svelte";
  import type { PageData } from "./$types";

  export let data: PageData;
</script>

<Seo title={`${data.item.title} · Prem Mankar`} description={data.item.summary} type="article" />

<article class="wrap">
  <p class="meta">Case study · {data.item.year} · {data.item.tags.join(" · ")}</p>
  <h1 class="title">{data.item.title}</h1>
  <p class="role"><span>My role:</span> {data.item.role}</p>
  <div class="prose-body">
    {@html data.html}
  </div>
  <p class="back"><a href="/work">← All work</a></p>
</article>

<style>
  .title {
    font-size: 1.9rem;
    margin: 0.4rem 0 1.5rem;
  }

  .role {
    margin: -0.75rem 0 1.5rem;
    font-family: var(--font-ui);
    font-size: 0.95rem;
  }

  .role span {
    color: var(--muted);
  }

  .back {
    margin-top: 3rem;
    font-family: var(--font-ui);
    font-size: 0.95rem;
  }
</style>
