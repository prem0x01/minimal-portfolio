<script lang="ts">
    import { marked } from "marked";
    import { formatDate } from "$lib/utils/blog";
    import Seo from "$lib/components/Seo.svelte";
    import type { PageData } from "./$types";

    export let data: PageData;

    $: html = marked.parse(data.content, { async: false }) as string;
</script>

<Seo title={`${data.post.title} · Prem Mankar`} description={data.post.description} type="article" />

<article class="wrap">
    <p class="meta">{formatDate(data.post.date)} · {data.post.readTime} min read · {data.post.tags.join(" · ")}</p>
    <h1 class="title">{data.post.title}</h1>
    <div class="prose-body">
        {@html html}
    </div>
    <p class="back"><a href="/blogs">← All writing</a></p>
</article>

<style>
    .title {
        font-size: 1.9rem;
        margin: 0.4rem 0 1.5rem;
    }

    .back {
        margin-top: 3rem;
        font-family: var(--font-ui);
        font-size: 0.95rem;
    }
</style>
